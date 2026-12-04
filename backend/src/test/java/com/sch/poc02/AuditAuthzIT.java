package com.sch.poc02;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/** P-003: extended authz + audit log on REAL Postgres. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AuditAuthzIT {
  @DynamicPropertySource
  static void props(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", () -> "jdbc:postgresql://127.0.0.1:5433/sch_poc02");
    registry.add("spring.datasource.username", () -> "sch");
    registry.add("spring.datasource.password", () -> "sch");
  }

  @LocalServerPort int port;
  private final HttpClient http =
      HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
  private final ObjectMapper mapper = new ObjectMapper();

  private String basic(String user, String pass) {
    return "Basic "
        + Base64.getEncoder().encodeToString((user + ":" + pass).getBytes(StandardCharsets.UTF_8));
  }

  @Test
  void viewer_cannot_ack_or_patch_status_or_read_audit() throws Exception {
    String viewer = basic("viewer", "viewer");
    HttpResponse<String> ack =
        http.send(
            HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1/events/1/ack"))
                .header("Authorization", viewer)
                .method("PATCH", HttpRequest.BodyPublishers.noBody())
                .build(),
            HttpResponse.BodyHandlers.ofString());
    assertThat(ack.statusCode()).isEqualTo(403);

    HttpResponse<String> status =
        http.send(
            HttpRequest.newBuilder(
                    URI.create("http://127.0.0.1:" + port + "/api/v1/devices/map-01/status"))
                .header("Authorization", viewer)
                .header("Content-Type", "application/json")
                .method("PATCH", HttpRequest.BodyPublishers.ofString("{\"status\":\"ALARM\"}"))
                .build(),
            HttpResponse.BodyHandlers.ofString());
    assertThat(status.statusCode()).isEqualTo(403);

    HttpResponse<String> audit =
        http.send(
            HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1/audit"))
                .header("Authorization", viewer)
                .GET()
                .build(),
            HttpResponse.BodyHandlers.ofString());
    assertThat(audit.statusCode()).isEqualTo(403);
  }

  @Test
  void operator_ingest_ack_writes_audit() throws Exception {
    String op = basic("operator", "operator");
    String key = "aud-" + UUID.randomUUID().toString().substring(0, 8);
    HttpResponse<String> create =
        http.send(
            HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1/devices"))
                .header("Authorization", op)
                .header("Content-Type", "application/json")
                .POST(
                    HttpRequest.BodyPublishers.ofString(
                        "{\"deviceKey\":\"" + key + "\",\"name\":\"a\",\"streamPath\":\"\"}"))
                .build(),
            HttpResponse.BodyHandlers.ofString());
    assertThat(create.statusCode()).isEqualTo(201);

    String src = "src-" + UUID.randomUUID();
    String body =
        "{\"deviceId\":\""
            + key
            + "\",\"sourceEventId\":\""
            + src
            + "\",\"eventType\":\"ALARM\",\"occurredAt\":\""
            + Instant.now()
            + "\",\"payload\":\"{}\"}";
    HttpResponse<String> ingest =
        http.send(
            HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1/ingest/events"))
                .header("Authorization", op)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build(),
            HttpResponse.BodyHandlers.ofString());
    assertThat(ingest.statusCode()).isEqualTo(201);
    long eventId = mapper.readTree(ingest.body()).path("eventId").asLong();

    HttpResponse<String> ack =
        http.send(
            HttpRequest.newBuilder(
                    URI.create("http://127.0.0.1:" + port + "/api/v1/events/" + eventId + "/ack"))
                .header("Authorization", op)
                .method("PATCH", HttpRequest.BodyPublishers.noBody())
                .build(),
            HttpResponse.BodyHandlers.ofString());
    assertThat(ack.statusCode()).isEqualTo(200);

    HttpResponse<String> audit =
        http.send(
            HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1/audit?limit=20"))
                .header("Authorization", op)
                .GET()
                .build(),
            HttpResponse.BodyHandlers.ofString());
    assertThat(audit.statusCode()).isEqualTo(200);
    JsonNode arr = mapper.readTree(audit.body());
    boolean ingestOk = false;
    boolean ackOk = false;
    for (JsonNode n : arr) {
      if ("EVENT_INGEST".equals(n.path("action").asText()) && n.path("success").asBoolean()) {
        ingestOk = true;
      }
      if ("EVENT_ACK".equals(n.path("action").asText()) && n.path("success").asBoolean()) {
        ackOk = true;
      }
    }
    assertThat(ingestOk).isTrue();
    assertThat(ackOk).isTrue();
  }

  @Test
  void unauthenticated_sse_is_401() throws Exception {
    HttpResponse<String> res =
        http.send(
            HttpRequest.newBuilder(
                    URI.create("http://127.0.0.1:" + port + "/api/v1/events/stream"))
                .GET()
                .timeout(Duration.ofSeconds(3))
                .build(),
            HttpResponse.BodyHandlers.ofString());
    assertThat(res.statusCode()).isEqualTo(401);
  }
}
