package com.sch.poc02.service;

import com.sch.poc02.domain.AuditEntity;
import com.sch.poc02.domain.AuditRepository;
import java.time.Instant;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditService {
  private final AuditRepository audits;

  public AuditService(AuditRepository audits) {
    this.audits = audits;
  }

  @Transactional(propagation = Propagation.REQUIRES_NEW)
  public void record(
      String actor, String action, String resource, boolean success, String detail, String clientIp) {
    AuditEntity row = new AuditEntity();
    row.setOccurredAt(Instant.now());
    row.setActor(actor);
    row.setAction(action);
    row.setResource(resource);
    row.setSuccess(success);
    row.setDetail(detail == null ? null : detail.substring(0, Math.min(detail.length(), 2000)));
    row.setClientIp(clientIp);
    audits.save(row);
  }
}
