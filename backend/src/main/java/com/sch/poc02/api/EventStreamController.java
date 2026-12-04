package com.sch.poc02.api;

import com.sch.poc02.service.OutboxPublisher;
import com.sch.poc02.service.SseHub;
import java.io.IOException;
import java.util.List;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/api/v1/events")
public class EventStreamController {
  private final OutboxPublisher outboxPublisher;
  private final SseHub sseHub;
  private final ScheduledExecutorService heartbeats = Executors.newSingleThreadScheduledExecutor();

  @Value("${sch.sse.heartbeat-ms:15000}")
  private long heartbeatMs;

  public EventStreamController(OutboxPublisher outboxPublisher, SseHub sseHub) {
    this.outboxPublisher = outboxPublisher;
    this.sseHub = sseHub;
  }

  @GetMapping(path = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
  public SseEmitter stream(
      @RequestHeader(value = "Last-Event-ID", required = false) String lastEventIdHeader)
      throws IOException {
    long afterSeq = parseLastEventId(lastEventIdHeader);
    SseEmitter emitter = new SseEmitter(0L);
    AtomicBoolean open = new AtomicBoolean(true);
    emitter.onCompletion(() -> open.set(false));
    emitter.onTimeout(() -> open.set(false));
    emitter.onError(ex -> open.set(false));

    // 1) initial replay
    long cursor = afterSeq;
    cursor = sendReplay(emitter, cursor);

    // 2) subscribe to live before gap fill (ARCHITECTURE: verify replay/live race)
    sseHub.register(emitter);

    // 3) publish any pending outbox now that this emitter is subscribed, then
    //    drain replay until stable (covers assign-between-replay-and-subscribe).
    outboxPublisher.poll();
    for (int i = 0; i < 8; i++) {
      long before = cursor;
      cursor = sendReplay(emitter, cursor);
      if (cursor == before) {
        break;
      }
    }

    emitter.send(SseEmitter.event().name("ready").data("{\"afterSeq\":" + cursor + "}"));

    heartbeats.scheduleAtFixedRate(
        () -> {
          if (!open.get()) {
            return;
          }
          try {
            emitter.send(SseEmitter.event().comment("heartbeat"));
          } catch (Exception ex) {
            open.set(false);
            try {
              emitter.complete();
            } catch (Exception ignored) {
              // ignore
            }
          }
        },
        heartbeatMs,
        heartbeatMs,
        TimeUnit.MILLISECONDS);

    return emitter;
  }

  private long sendReplay(SseEmitter emitter, long afterSeq) throws IOException {
    List<EventMessage> batch = outboxPublisher.replayAfter(afterSeq);
    long cursor = afterSeq;
    for (EventMessage message : batch) {
      emitter.send(
          SseEmitter.event()
              .id(Long.toString(message.publishSeq()))
              .name("event")
              .data(message));
      cursor = message.publishSeq();
    }
    return cursor;
  }

  private static long parseLastEventId(String header) {
    if (header == null || header.isBlank()) {
      return 0L;
    }
    try {
      return Long.parseLong(header.trim());
    } catch (NumberFormatException ex) {
      return 0L;
    }
  }
}
