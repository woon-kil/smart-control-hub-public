package com.sch.poc02.domain;

import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface AuditRepository extends JpaRepository<AuditEntity, Long> {
  List<AuditEntity> findAllByOrderByIdDesc(Pageable pageable);

  long countByActionAndSuccess(String action, boolean success);

  /**
   * Demo-scope audit rows only. Harness/load history stays in DB (never deleted).
   *
   * <p>EVENT_ACK visibility is tied to event provenance: detail {@code src=demo-*} or a live
   * non-harness {@code events} row. Orphan ACK rows (deleted harness events with only {@code
   * acked_by=…}) are hidden from demo without deleting audit history (F-039).
   */
  @Query(
      value =
          """
          SELECT * FROM audit_log a
           WHERE a.resource NOT ILIKE 'soak-%'
             AND a.resource NOT ILIKE '%/soak-%'
             AND a.resource NOT ILIKE 'uidisp%'
             AND a.resource NOT ILIKE '%uidisp%'
             AND a.resource NOT ILIKE 'd020%'
             AND a.resource NOT ILIKE '%d020%'
             AND a.resource NOT ILIKE 'r2d020%'
             AND a.resource NOT ILIKE 'r2-%'
             AND a.resource NOT ILIKE '%r2-ack%'
             AND a.resource NOT ILIKE 'harness-%'
             AND a.resource NOT ILIKE '%harness-%'
             AND a.resource NOT ILIKE 'close-demo-%'
             AND a.resource NOT ILIKE 'final-%'
             AND a.resource NOT ILIKE '%/final-%'
             AND a.resource NOT ILIKE '%final-ack%'
             AND a.resource NOT ILIKE 'fl-%'
             AND a.resource NOT ILIKE '%/fl-%'
             AND a.resource NOT ILIKE '%demo-alarm-r1-%'
             AND a.resource NOT ILIKE '%demo-alarm-runtime-%'
             AND a.resource NOT ILIKE '%map-act-%'
             AND a.resource NOT ILIKE '%map-fin-%'
             AND a.resource NOT ILIKE '%lab-ca-%'
             AND a.resource NOT ILIKE '%lab-fin-%'
             AND a.resource NOT ILIKE 'ca-ops%'
             AND a.resource NOT ILIKE '%/ca-ops%'
             AND a.detail NOT ILIKE '%soak-%'
             AND a.detail NOT ILIKE '%uidisp%'
             AND a.detail NOT ILIKE '%d020%'
             AND a.detail NOT ILIKE '%r2-ack%'
             AND a.detail NOT ILIKE '%src=r2-%'
             AND a.detail NOT ILIKE '%harness-%'
             AND a.detail NOT ILIKE '%src=harness-%'
             AND a.detail NOT ILIKE '%src=close-demo-%'
             AND a.detail NOT ILIKE '%final-ack%'
             AND a.detail NOT ILIKE '%demo-alarm-r1-%'
             AND a.detail NOT ILIKE '%demo-alarm-runtime-%'
             AND a.detail NOT ILIKE '%src=map-act-%'
             AND a.detail NOT ILIKE '%src=lab-fin-%'
             AND a.detail NOT ILIKE '%src=lab-ca-%'
             AND a.detail NOT ILIKE '%lab-ca-%'
             AND (
               a.action <> 'EVENT_ACK'
               OR a.detail ILIKE '%src=demo-%'
               OR EXISTS (
                 SELECT 1 FROM events e
                  WHERE a.resource = concat('event:', e.id)
                    AND e.source_event_id NOT ILIKE 'r2-%'
                    AND e.source_event_id NOT ILIKE 'harness-%'
                    AND e.source_event_id NOT ILIKE 'soak-%'
                    AND e.source_event_id NOT ILIKE 'd020%'
                    AND e.source_event_id NOT ILIKE 'uidisp%'
                    AND e.source_event_id NOT ILIKE 'close-demo-%'
                    AND e.source_event_id NOT ILIKE 'final-%'
                    AND e.source_event_id NOT ILIKE 'fl-%'
                    AND e.source_event_id NOT ILIKE 'demo-alarm-r1-%'
                    AND e.source_event_id NOT ILIKE 'demo-alarm-runtime-%'
                    AND e.device_id NOT ILIKE 'd020%'
                    AND e.device_id NOT ILIKE 'r2-%'
                    AND e.device_id NOT ILIKE 'harness-%'
                    AND e.device_id NOT ILIKE 'soak-%'
                    AND e.device_id NOT ILIKE 'uidisp%'
                    AND e.device_id NOT ILIKE 'map-act-%'
                    AND e.device_id NOT ILIKE 'map-fin-%'
               )
             )
             AND NOT EXISTS (
               SELECT 1 FROM events e
                WHERE a.action = 'EVENT_ACK'
                  AND a.resource = concat('event:', e.id)
                  AND (
                    e.source_event_id ILIKE 'r2-%'
                    OR e.source_event_id ILIKE 'harness-%'
                    OR e.source_event_id ILIKE 'soak-%'
                    OR e.source_event_id ILIKE 'd020%'
                    OR e.source_event_id ILIKE 'uidisp%'
                    OR e.source_event_id ILIKE 'close-demo-%'
                    OR e.source_event_id ILIKE 'final-%'
                    OR e.source_event_id ILIKE 'fl-%'
                    OR e.device_id ILIKE 'd020%'
                    OR e.device_id ILIKE 'r2-%'
                    OR e.device_id ILIKE 'harness-%'
                    OR e.device_id ILIKE 'soak-%'
                    OR e.device_id ILIKE 'uidisp%'
                  )
             )
           ORDER BY a.id DESC
          """,
      countQuery =
          """
          SELECT count(*) FROM audit_log a
           WHERE a.resource NOT ILIKE 'soak-%'
             AND a.resource NOT ILIKE '%/soak-%'
             AND a.resource NOT ILIKE 'uidisp%'
             AND a.resource NOT ILIKE '%uidisp%'
             AND a.resource NOT ILIKE 'd020%'
             AND a.resource NOT ILIKE '%d020%'
             AND a.resource NOT ILIKE 'r2d020%'
             AND a.resource NOT ILIKE 'r2-%'
             AND a.resource NOT ILIKE '%r2-ack%'
             AND a.resource NOT ILIKE 'harness-%'
             AND a.resource NOT ILIKE '%harness-%'
             AND a.resource NOT ILIKE 'close-demo-%'
             AND a.resource NOT ILIKE 'final-%'
             AND a.resource NOT ILIKE '%/final-%'
             AND a.resource NOT ILIKE '%final-ack%'
             AND a.resource NOT ILIKE 'fl-%'
             AND a.resource NOT ILIKE '%/fl-%'
             AND a.resource NOT ILIKE '%demo-alarm-r1-%'
             AND a.resource NOT ILIKE '%demo-alarm-runtime-%'
             AND a.resource NOT ILIKE '%map-act-%'
             AND a.resource NOT ILIKE '%map-fin-%'
             AND a.resource NOT ILIKE '%lab-ca-%'
             AND a.resource NOT ILIKE '%lab-fin-%'
             AND a.resource NOT ILIKE 'ca-ops%'
             AND a.resource NOT ILIKE '%/ca-ops%'
             AND a.detail NOT ILIKE '%soak-%'
             AND a.detail NOT ILIKE '%uidisp%'
             AND a.detail NOT ILIKE '%d020%'
             AND a.detail NOT ILIKE '%r2-ack%'
             AND a.detail NOT ILIKE '%src=r2-%'
             AND a.detail NOT ILIKE '%harness-%'
             AND a.detail NOT ILIKE '%src=harness-%'
             AND a.detail NOT ILIKE '%src=close-demo-%'
             AND a.detail NOT ILIKE '%final-ack%'
             AND a.detail NOT ILIKE '%demo-alarm-r1-%'
             AND a.detail NOT ILIKE '%demo-alarm-runtime-%'
             AND a.detail NOT ILIKE '%src=map-act-%'
             AND a.detail NOT ILIKE '%src=lab-fin-%'
             AND a.detail NOT ILIKE '%src=lab-ca-%'
             AND a.detail NOT ILIKE '%lab-ca-%'
             AND (
               a.action <> 'EVENT_ACK'
               OR a.detail ILIKE '%src=demo-%'
               OR EXISTS (
                 SELECT 1 FROM events e
                  WHERE a.resource = concat('event:', e.id)
                    AND e.source_event_id NOT ILIKE 'r2-%'
                    AND e.source_event_id NOT ILIKE 'harness-%'
                    AND e.source_event_id NOT ILIKE 'soak-%'
                    AND e.source_event_id NOT ILIKE 'd020%'
                    AND e.source_event_id NOT ILIKE 'uidisp%'
                    AND e.source_event_id NOT ILIKE 'close-demo-%'
                    AND e.source_event_id NOT ILIKE 'final-%'
                    AND e.source_event_id NOT ILIKE 'fl-%'
                    AND e.source_event_id NOT ILIKE 'demo-alarm-r1-%'
                    AND e.source_event_id NOT ILIKE 'demo-alarm-runtime-%'
                    AND e.device_id NOT ILIKE 'd020%'
                    AND e.device_id NOT ILIKE 'r2-%'
                    AND e.device_id NOT ILIKE 'harness-%'
                    AND e.device_id NOT ILIKE 'soak-%'
                    AND e.device_id NOT ILIKE 'uidisp%'
                    AND e.device_id NOT ILIKE 'map-act-%'
                    AND e.device_id NOT ILIKE 'map-fin-%'
               )
             )
             AND NOT EXISTS (
               SELECT 1 FROM events e
                WHERE a.action = 'EVENT_ACK'
                  AND a.resource = concat('event:', e.id)
                  AND (
                    e.source_event_id ILIKE 'r2-%'
                    OR e.source_event_id ILIKE 'harness-%'
                    OR e.source_event_id ILIKE 'soak-%'
                    OR e.source_event_id ILIKE 'd020%'
                    OR e.source_event_id ILIKE 'uidisp%'
                    OR e.source_event_id ILIKE 'close-demo-%'
                    OR e.source_event_id ILIKE 'final-%'
                    OR e.source_event_id ILIKE 'fl-%'
                    OR e.device_id ILIKE 'd020%'
                    OR e.device_id ILIKE 'r2-%'
                    OR e.device_id ILIKE 'harness-%'
                    OR e.device_id ILIKE 'soak-%'
                    OR e.device_id ILIKE 'uidisp%'
                  )
             )
          """,
      nativeQuery = true)
  List<AuditEntity> findDemoScopeByOrderByIdDesc(Pageable pageable);
}
