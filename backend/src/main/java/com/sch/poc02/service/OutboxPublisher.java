package com.sch.poc02.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sch.poc02.api.EventMessage;
import com.sch.poc02.domain.OutboxEntity;
import com.sch.poc02.domain.OutboxRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OutboxPublisher {
  private static final Logger log = LoggerFactory.getLogger(OutboxPublisher.class);

  private final OutboxRepository outboxRepository;
  private final SseHub sseHub;
  private final ObjectMapper objectMapper;

  @PersistenceContext private EntityManager entityManager;

  @Value("${sch.outbox.batch-size:100}")
  private int batchSize;

  public OutboxPublisher(
      OutboxRepository outboxRepository, SseHub sseHub, ObjectMapper objectMapper) {
    this.outboxRepository = outboxRepository;
    this.sseHub = sseHub;
    this.objectMapper = objectMapper;
  }

  @Scheduled(fixedDelayString = "${sch.outbox.poll-ms:200}")
  public void poll() {
    List<EventMessage> published = assignAndPersist();
    for (EventMessage message : published) {
      sseHub.broadcast(message);
    }
  }

  @Transactional
  public List<EventMessage> assignAndPersist() {
    List<OutboxEntity> rows = outboxRepository.lockUnpublished(batchSize);
    if (rows.isEmpty()) {
      return List.of();
    }
    List<EventMessage> messages = new ArrayList<>(rows.size());
    for (OutboxEntity row : rows) {
      long seq = nextSeq();
      row.setPublishSeq(seq);
      row.setPublishedAt(Instant.now());
      messages.add(toMessage(row, seq));
    }
    outboxRepository.saveAll(rows);
    outboxRepository.flush();
    log.debug("assigned publish_seq to {} outbox rows", rows.size());
    return messages;
  }

  private long nextSeq() {
    Number n =
        (Number)
            entityManager
                .createNativeQuery(
                    "UPDATE outbox_seq SET next_seq = next_seq + 1 WHERE id = 1 RETURNING next_seq - 1")
                .getSingleResult();
    return n.longValue();
  }

  private EventMessage toMessage(OutboxEntity row, long seq) {
    try {
      JsonNode node = objectMapper.readTree(row.getPayloadJson());
      return new EventMessage(
          seq,
          node.path("eventId").asLong(),
          node.path("deviceId").asText(),
          node.path("sourceEventId").asText(),
          node.path("eventType").asText(),
          Instant.parse(node.path("occurredAt").asText()),
          Instant.parse(node.path("receivedAt").asText()),
          node.path("payload").asText("{}"));
    } catch (Exception e) {
      throw new IllegalStateException("corrupt outbox payload id=" + row.getId(), e);
    }
  }

  @Transactional(readOnly = true)
  public List<EventMessage> replayAfter(long afterSeq) {
    return outboxRepository.findPublishedAfter(afterSeq).stream()
        .map(row -> toMessage(row, row.getPublishSeq()))
        .toList();
  }

  @Transactional(readOnly = true)
  public long maxSeq() {
    return outboxRepository.maxPublishSeq();
  }
}
