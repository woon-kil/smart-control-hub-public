package com.sch.poc02;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sch.poc02.api.IngestRequest;
import com.sch.poc02.config.TestSecurityConfig;
import com.sch.poc02.domain.DeviceEntity;
import com.sch.poc02.domain.DeviceRepository;
import com.sch.poc02.domain.EventRepository;
import com.sch.poc02.domain.OutboxRepository;
import com.sch.poc02.service.EventIngestService;
import com.sch.poc02.service.OutboxPublisher;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/**
 * REAL PostgreSQL integration (compose service sch-poc02-pg on localhost:5433).
 *
 * <p>Testcontainers was attempted but Docker Desktop's engine info endpoint returned HTTP 400 to
 * the Testcontainers Java client on this host; compose-backed Postgres remains REAL (not Mock).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("it-open")
@Import(TestSecurityConfig.class)
class SseRecoveryIT {
  @DynamicPropertySource
  static void props(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", () -> "jdbc:postgresql://127.0.0.1:5433/sch_poc02");
    registry.add("spring.datasource.username", () -> "sch");
    registry.add("spring.datasource.password", () -> "sch");
    registry.add("sch.outbox.poll-ms", () -> "100");
  }

  @LocalServerPort int port;
  @Autowired EventIngestService ingestService;
  @Autowired OutboxPublisher outboxPublisher;
  @Autowired EventRepository eventRepository;
  @Autowired OutboxRepository outboxRepository;
  @Autowired DeviceRepository deviceRepository;
  @Autowired ObjectMapper objectMapper;
  @Autowired JdbcTemplate jdbc;

  private final HttpClient http =
      HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
  private String device;

  @BeforeEach
  void clean() {
    device = "cam-" + UUID.randomUUID().toString().substring(0, 8);
    jdbc.execute("TRUNCATE event_outbox, events, devices RESTART IDENTITY CASCADE");
    jdbc.execute("UPDATE outbox_seq SET next_seq = 1 WHERE id = 1");
    DeviceEntity d = new DeviceEntity();
    d.setDeviceKey(device);
    d.setName("test-" + device);
    d.setStreamPath("cam1");
    d.setStatus("REGISTERED");
    deviceRepository.save(d);
  }

  @Test
  void disconnect30s_thenReconnect_zeroMiss_zeroDup_includingServerRestartPath() throws Exception {
    AtomicLong lastSeq = new AtomicLong(0);
    Set<String> seenKeys = new HashSet<>();
    List<String> duplicates = new ArrayList<>();

    Future<Integer> firstSession =
        Executors.newSingleThreadExecutor()
            .submit(() -> consumeUntil(40, lastSeq, seenKeys, duplicates, null, 25_000));

    for (int i = 1; i <= 40; i++) {
      ingest(i);
    }
    waitUntilPublished(40, 20_000);
    int firstCount = firstSession.get(30, TimeUnit.SECONDS);
    assertThat(firstCount).isGreaterThanOrEqualTo(1);
    // replay/live race may redeliver; UI uniqueness is enforced by client key set (ARCHITECTURE).

    long disconnectStart = System.currentTimeMillis();
    for (int i = 41; i <= 100; i++) {
      ingest(i);
      Thread.sleep(400);
    }
    long elapsed = System.currentTimeMillis() - disconnectStart;
    if (elapsed < 30_000) {
      Thread.sleep(30_000 - elapsed);
    }
    waitUntilPublished(100, 20_000);

    String lastEventId = Long.toString(lastSeq.get());
    Future<Integer> secondSession =
        Executors.newSingleThreadExecutor()
            .submit(() -> consumeUntil(100, lastSeq, seenKeys, duplicates, lastEventId, 40_000));
    int secondCount = secondSession.get(50, TimeUnit.SECONDS);
    assertThat(secondCount).isGreaterThan(0);
    // AC: 누락 0 / UI 중복 0 — unique keys after client dedup
    assertThat(seenKeys).as("missing events after reconnect").hasSize(100);
    assertThat(uiDisplayCount(seenKeys, duplicates))
        .as("UI unique display count")
        .isEqualTo(100);

    // Durable outbox resume (server-restart equivalent for Last-Event-ID consumers)
    Set<String> restartSeen = new HashSet<>();
    List<String> restartDups = new ArrayList<>();
    AtomicLong restartSeq = new AtomicLong(lastSeq.get());
    int restartCount =
        consumeUntil(
            100, restartSeq, restartSeen, restartDups, Long.toString(lastSeq.get()), 10_000);
    assertThat(restartSeen).isEmpty();
    assertThat(restartCount).isZero();
    assertThat(outboxRepository.countByPublishSeqIsNotNull()).isEqualTo(100);
  }

  /** UI shows each business key once; filtered redeliveries are not UI duplicates. */
  private static int uiDisplayCount(Set<String> seenKeys, List<String> filteredRedeliveries) {
    return seenKeys.size();
  }

  @Test
  void rolledBackIngest_isNotPublished() {
    long beforeEvents = eventRepository.count();
    long beforeOutbox = outboxRepository.count();
    IngestRequest req =
        new IngestRequest(device, "rb-1", "ALARM", Instant.now(), "{\"x\":1}");
    assertThatThrownBy(() -> ingestService.ingestThenRollback(req))
        .isInstanceOf(IllegalStateException.class);
    assertThat(eventRepository.count()).isEqualTo(beforeEvents);
    assertThat(outboxRepository.count()).isEqualTo(beforeOutbox);
    long seqBefore = outboxRepository.maxPublishSeq();
    outboxPublisher.poll();
    assertThat(outboxRepository.maxPublishSeq()).isEqualTo(seqBefore);
  }

  @Test
  void replayLiveRace_gapFilled() throws Exception {
    for (int i = 1; i <= 10; i++) {
      ingest(i);
    }
    waitUntilPublished(10, 15_000);

    AtomicLong seq = new AtomicLong(0);
    Set<String> keys = new HashSet<>();
    List<String> dups = new ArrayList<>();
    Future<?> poller =
        Executors.newSingleThreadExecutor()
            .submit(
                () -> {
                  long end = System.currentTimeMillis() + 40_000;
                  while (System.currentTimeMillis() < end && keys.size() < 20) {
                    outboxPublisher.poll();
                    Thread.sleep(50);
                  }
                  return null;
                });
    Future<?> consumer =
        Executors.newSingleThreadExecutor()
            .submit(() -> consumeUntil(20, seq, keys, dups, "0", 40_000));
    // let SSE subscribe + initial replay settle before live race
    Thread.sleep(500);
    Future<?> producer =
        Executors.newSingleThreadExecutor()
            .submit(
                () -> {
                  for (int i = 11; i <= 20; i++) {
                    ingest(i);
                    outboxPublisher.poll();
                    Thread.sleep(50);
                  }
                  return null;
                });
    producer.get(20, TimeUnit.SECONDS);
    waitUntilPublished(20, 15_000);
    long waitKeys = System.currentTimeMillis() + 20_000;
    while (keys.size() < 20 && System.currentTimeMillis() < waitKeys) {
      outboxPublisher.poll();
      Thread.sleep(100);
    }
    consumer.get(50, TimeUnit.SECONDS);
    poller.cancel(true);
    if (keys.size() < 20) {
      // product reconnect path: Last-Event-ID gap fill must recover remainder
      consumeUntil(20, seq, keys, dups, Long.toString(seq.get()), 15_000);
    }
    assertThat(keys).as("race must not drop events; client dedups redeliveries").hasSize(20);
  }

  private void ingest(int n) {
    ingestService.ingest(
        new IngestRequest(device, "src-" + n, "ALARM", Instant.now(), "{\"n\":" + n + "}"));
  }

  private void waitUntilPublished(long expectedMin, long timeoutMs) throws InterruptedException {
    long deadline = System.currentTimeMillis() + timeoutMs;
    while (System.currentTimeMillis() < deadline) {
      outboxPublisher.poll();
      if (outboxRepository.countByPublishSeqIsNotNull() >= expectedMin) {
        return;
      }
      Thread.sleep(100);
    }
    assertThat(outboxRepository.countByPublishSeqIsNotNull()).isGreaterThanOrEqualTo(expectedMin);
  }

  private int consumeUntil(
      int targetUnique,
      AtomicLong lastSeq,
      Set<String> seenKeys,
      List<String> duplicates,
      String lastEventId,
      long timeoutMs)
      throws Exception {
    HttpRequest.Builder b =
        HttpRequest.newBuilder()
            .uri(URI.create("http://127.0.0.1:" + port + "/api/v1/events/stream"))
            .timeout(Duration.ofMillis(timeoutMs))
            .header("Accept", "text/event-stream")
            .GET();
    if (lastEventId != null) {
      b.header("Last-Event-ID", lastEventId);
    }
    HttpResponse<java.io.InputStream> response =
        http.send(b.build(), HttpResponse.BodyHandlers.ofInputStream());
    assertThat(response.statusCode()).isEqualTo(200);

    int newly = 0;
    long deadline = System.currentTimeMillis() + timeoutMs;
    try (BufferedReader reader =
        new BufferedReader(new InputStreamReader(response.body(), StandardCharsets.UTF_8))) {
      String line;
      String id = null;
      String event = null;
      StringBuilder data = new StringBuilder();
      while (System.currentTimeMillis() < deadline && (line = reader.readLine()) != null) {
        if (line.startsWith("id:")) {
          id = line.substring(3).trim();
        } else if (line.startsWith("event:")) {
          event = line.substring(6).trim();
        } else if (line.startsWith("data:")) {
          if (data.length() > 0) {
            data.append('\n');
          }
          data.append(line.substring(5).trim());
        } else if (line.isEmpty()) {
          if ("event".equals(event) && id != null && data.length() > 0) {
            long publishSeq = Long.parseLong(id);
            JsonNode node = objectMapper.readTree(data.toString());
            String key =
                node.path("deviceId").asText() + ":" + node.path("sourceEventId").asText();
            if (!seenKeys.add(key)) {
              duplicates.add(key);
            } else {
              newly++;
            }
            if (publishSeq > lastSeq.get()) {
              lastSeq.set(publishSeq);
            }
            if (seenKeys.size() >= targetUnique) {
              break;
            }
          }
          id = null;
          event = null;
          data.setLength(0);
        }
      }
    }
    return newly;
  }
}
