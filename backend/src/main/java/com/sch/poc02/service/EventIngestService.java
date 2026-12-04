package com.sch.poc02.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sch.poc02.api.EventMessage;
import com.sch.poc02.api.IngestRequest;
import com.sch.poc02.domain.DeviceRepository;
import com.sch.poc02.domain.EventEntity;
import com.sch.poc02.domain.EventRepository;
import com.sch.poc02.domain.OutboxEntity;
import com.sch.poc02.domain.OutboxRepository;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class EventIngestService {
  private final EventRepository eventRepository;
  private final OutboxRepository outboxRepository;
  private final DeviceRepository deviceRepository;
  private final ObjectMapper objectMapper;

  public EventIngestService(
      EventRepository eventRepository,
      OutboxRepository outboxRepository,
      DeviceRepository deviceRepository,
      ObjectMapper objectMapper) {
    this.eventRepository = eventRepository;
    this.outboxRepository = outboxRepository;
    this.deviceRepository = deviceRepository;
    this.objectMapper = objectMapper;
  }

  @Transactional
  public EventEntity ingest(IngestRequest request) {
    if (!deviceRepository.existsByDeviceKeyAndDeletedAtIsNull(request.deviceId())) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "device not registered");
    }
    if (eventRepository.existsByDeviceIdAndSourceEventId(
        request.deviceId(), request.sourceEventId())) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "duplicate source event");
    }
    Instant now = Instant.now();
    EventEntity event = new EventEntity();
    event.setDeviceId(request.deviceId());
    event.setSourceEventId(request.sourceEventId());
    event.setEventType(request.eventType());
    event.setOccurredAt(request.occurredAt());
    event.setReceivedAt(now);
    event.setPayloadJson(request.payload() == null ? "{}" : request.payload());
    try {
      event = eventRepository.saveAndFlush(event);
    } catch (DataIntegrityViolationException ex) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "duplicate source event", ex);
    }

    EventMessage message =
        new EventMessage(
            0L,
            event.getId(),
            event.getDeviceId(),
            event.getSourceEventId(),
            event.getEventType(),
            event.getOccurredAt(),
            event.getReceivedAt(),
            event.getPayloadJson());

    OutboxEntity outbox = new OutboxEntity();
    outbox.setEventId(event.getId());
    outbox.setCreatedAt(now);
    outbox.setPayloadJson(toJson(message));
    outboxRepository.saveAndFlush(outbox);
    return event;
  }

  /** Intentionally fails after writing event+outbox to prove rollback does not publish. */
  @Transactional
  public void ingestThenRollback(IngestRequest request) {
    ingest(request);
    throw new IllegalStateException("forced rollback");
  }

  private String toJson(EventMessage message) {
    try {
      Map<String, Object> map = new LinkedHashMap<>();
      map.put("eventId", message.eventId());
      map.put("deviceId", message.deviceId());
      map.put("sourceEventId", message.sourceEventId());
      map.put("eventType", message.eventType());
      map.put("occurredAt", message.occurredAt().toString());
      map.put("receivedAt", message.receivedAt().toString());
      map.put("payload", message.payload());
      return objectMapper.writeValueAsString(map);
    } catch (JsonProcessingException e) {
      throw new IllegalStateException(e);
    }
  }
}
