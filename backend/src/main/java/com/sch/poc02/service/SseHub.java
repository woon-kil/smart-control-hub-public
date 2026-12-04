package com.sch.poc02.service;

import com.sch.poc02.api.EventMessage;
import java.io.IOException;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@Component
public class SseHub {
  private static final Logger log = LoggerFactory.getLogger(SseHub.class);
  private final CopyOnWriteArrayList<SseEmitter> emitters = new CopyOnWriteArrayList<>();

  public void register(SseEmitter emitter) {
    // P-003 AC: 10 concurrent operator sessions. Do not shrink this to browser
    // HTTP/1.1's ~6 conn/host — that is a client concern (sseGate / HTTP/2).
    // Cap only bounds reconnect storms / zombies above the AC headroom.
    final int maxSubscribers = 32;
    pruneDeadEmitters();
    while (emitters.size() >= maxSubscribers) {
      SseEmitter oldest = emitters.remove(0);
      try {
        oldest.complete();
      } catch (Exception ignored) {
        // already dead
      }
      log.info("SSE subscriber cap {}: completed oldest emitter", maxSubscribers);
    }
    emitters.add(emitter);
    emitter.onCompletion(() -> emitters.remove(emitter));
    emitter.onTimeout(() -> emitters.remove(emitter));
    emitter.onError(ex -> emitters.remove(emitter));
  }

  /** Drop emitters that already fail a no-op send (client gone, list stale). */
  private void pruneDeadEmitters() {
    for (SseEmitter emitter : List.copyOf(emitters)) {
      try {
        emitter.send(SseEmitter.event().comment("ping"));
      } catch (IOException | IllegalStateException ex) {
        emitters.remove(emitter);
        try {
          emitter.completeWithError(ex);
        } catch (Exception ignored) {
          // already dead
        }
      }
    }
  }

  public void broadcast(EventMessage message) {
    List<SseEmitter> snapshot = List.copyOf(emitters);
    for (SseEmitter emitter : snapshot) {
      try {
        emitter.send(
            SseEmitter.event()
                .id(Long.toString(message.publishSeq()))
                .name("event")
                .data(message));
      } catch (IOException | IllegalStateException ex) {
        emitters.remove(emitter);
        try {
          emitter.completeWithError(ex);
        } catch (Exception ignored) {
          // already dead
        }
        log.debug("removed dead SSE subscriber: {}", ex.toString());
      }
    }
  }

  public int subscriberCount() {
    return emitters.size();
  }
}
