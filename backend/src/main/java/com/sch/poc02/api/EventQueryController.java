package com.sch.poc02.api;

import com.sch.poc02.domain.EventEntity;
import com.sch.poc02.domain.EventRepository;
import com.sch.poc02.domain.UserEntity;
import com.sch.poc02.domain.UserRepository;
import com.sch.poc02.service.AuditService;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/events")
public class EventQueryController {
  private final EventRepository events;
  private final UserRepository users;
  private final AuditService audit;

  public EventQueryController(EventRepository events, UserRepository users, AuditService audit) {
    this.events = events;
    this.users = users;
    this.audit = audit;
  }

  @GetMapping
  public List<Map<String, Object>> list(
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(required = false) String scope) {
    int pageSize = Math.min(Math.max(limit, 1), 200);
    var page = PageRequest.of(0, pageSize);
    // scope=demo excludes harness/load events without deleting history (F-039).
    var rows =
        "demo".equalsIgnoreCase(scope)
            ? events.findDemoScopeByOrderByIdDesc(page)
            : events.findAllByOrderByIdDesc(page);
    return rows.stream().map(this::toMap).toList();
  }

  @PatchMapping("/{id}/ack")
  public Map<String, Object> ack(
      @PathVariable long id, Authentication auth, HttpServletRequest request) {
    EventEntity event =
        events
            .findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "event not found"));
    if (event.getAckedAt() != null) {
      audit.record(
          auth.getName(),
          "EVENT_ACK",
          "event:" + id,
          true,
          "already_acked",
          request.getRemoteAddr());
      return toMap(event);
    }
    UserEntity user =
        users
            .findByUsername(auth.getName())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "user"));
    event.setAckedAt(Instant.now());
    event.setAckedBy(user.getId());
    Map<String, Object> body = toMap(events.save(event));
    // Include sourceEventId so scope=demo can hide harness ACK rows without deleting history.
    audit.record(
        auth.getName(),
        "EVENT_ACK",
        "event:" + id,
        true,
        "acked_by=" + user.getId() + ";src=" + event.getSourceEventId(),
        request.getRemoteAddr());
    return body;
  }

  private Map<String, Object> toMap(EventEntity e) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", e.getId());
    m.put("deviceId", e.getDeviceId());
    m.put("sourceEventId", e.getSourceEventId());
    m.put("eventType", e.getEventType());
    m.put("payload", e.getPayloadJson());
    m.put("occurredAt", e.getOccurredAt().toString());
    m.put("receivedAt", e.getReceivedAt().toString());
    m.put("ackedAt", e.getAckedAt() == null ? null : e.getAckedAt().toString());
    m.put("ackedBy", e.getAckedBy());
    return m;
  }
}
