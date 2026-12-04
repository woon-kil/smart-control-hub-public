package com.sch.poc02.domain;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface EventRepository extends JpaRepository<EventEntity, Long> {
  Optional<EventEntity> findByDeviceIdAndSourceEventId(String deviceId, String sourceEventId);

  boolean existsByDeviceIdAndSourceEventId(String deviceId, String sourceEventId);

  List<EventEntity> findAllByOrderByIdDesc(Pageable pageable);

  /**
   * Demo console events. Harness/load sourceEventId prefixes stay in DB but are hidden when
   * scope=demo (F-039). History is not deleted.
   */
  @Query(
      value =
          """
          SELECT * FROM events e
           WHERE e.source_event_id NOT ILIKE 'r2-%'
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
           ORDER BY e.id DESC
          """,
      nativeQuery = true)
  List<EventEntity> findDemoScopeByOrderByIdDesc(Pageable pageable);
}
