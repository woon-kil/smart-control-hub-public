package com.sch.poc02.api;

import com.sch.poc02.domain.EventEntity;
import com.sch.poc02.service.AuditService;
import com.sch.poc02.service.EventIngestService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/ingest")
public class EventIngestController {
  private final EventIngestService ingestService;
  private final AuditService audit;

  public EventIngestController(EventIngestService ingestService, AuditService audit) {
    this.ingestService = ingestService;
    this.audit = audit;
  }

  @PostMapping("/events")
  @ResponseStatus(HttpStatus.CREATED)
  public Map<String, Object> ingest(
      @Valid @RequestBody IngestRequest request,
      Authentication auth,
      HttpServletRequest httpRequest) {
    String actor = auth == null ? null : auth.getName();
    String ip = httpRequest.getRemoteAddr();
    try {
      EventEntity event = ingestService.ingest(request);
      audit.record(
          actor,
          "EVENT_INGEST",
          request.deviceId() + "/" + request.sourceEventId(),
          true,
          "eventId=" + event.getId(),
          ip);
      return Map.of(
          "eventId", event.getId(),
          "deviceId", event.getDeviceId(),
          "sourceEventId", event.getSourceEventId());
    } catch (ResponseStatusException ex) {
      audit.record(
          actor,
          "EVENT_INGEST",
          request.deviceId() + "/" + request.sourceEventId(),
          false,
          ex.getStatusCode() + " " + ex.getReason(),
          ip);
      throw ex;
    }
  }
}
