package com.sch.poc02.api;

import com.sch.poc02.domain.AuditEntity;
import com.sch.poc02.domain.AuditRepository;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/audit")
public class AuditQueryController {
  private final AuditRepository audits;

  public AuditQueryController(AuditRepository audits) {
    this.audits = audits;
  }

  @GetMapping
  public List<Map<String, Object>> list(
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(required = false) String scope) {
    int pageSize = Math.min(Math.max(limit, 1), 200);
    var page = PageRequest.of(0, pageSize);
    // scope=demo excludes harness/load rows without deleting audit history.
    var rows =
        "demo".equalsIgnoreCase(scope)
            ? audits.findDemoScopeByOrderByIdDesc(page)
            : audits.findAllByOrderByIdDesc(page);
    return rows.stream().map(this::toMap).toList();
  }

  private Map<String, Object> toMap(AuditEntity a) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", a.getId());
    m.put("occurredAt", a.getOccurredAt().toString());
    m.put("actor", a.getActor());
    m.put("action", a.getAction());
    m.put("resource", a.getResource());
    m.put("success", a.isSuccess());
    m.put("detail", a.getDetail());
    m.put("clientIp", a.getClientIp());
    return m;
  }
}
