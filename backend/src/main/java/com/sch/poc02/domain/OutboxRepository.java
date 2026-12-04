package com.sch.poc02.domain;

import jakarta.persistence.LockModeType;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OutboxRepository extends JpaRepository<OutboxEntity, Long> {
  @Query(
      value =
          """
          SELECT * FROM event_outbox
          WHERE publish_seq IS NULL
          ORDER BY id
          LIMIT :limit
          FOR UPDATE SKIP LOCKED
          """,
      nativeQuery = true)
  List<OutboxEntity> lockUnpublished(@Param("limit") int limit);

  @Query(
      """
      SELECT o FROM OutboxEntity o
      WHERE o.publishSeq IS NOT NULL AND o.publishSeq > :afterSeq
      ORDER BY o.publishSeq ASC
      """)
  List<OutboxEntity> findPublishedAfter(@Param("afterSeq") long afterSeq);

  @Query("SELECT COALESCE(MAX(o.publishSeq), 0) FROM OutboxEntity o")
  long maxPublishSeq();

  long countByPublishSeqIsNotNull();
}
