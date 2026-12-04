package com.sch.poc02.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;

@Entity
@Table(
    name = "events",
    uniqueConstraints = @UniqueConstraint(name = "uq_events_device_source", columnNames = {"device_id", "source_event_id"}))
public class EventEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "device_id", nullable = false, length = 64)
  private String deviceId;

  @Column(name = "source_event_id", nullable = false, length = 128)
  private String sourceEventId;

  @Column(name = "event_type", nullable = false, length = 64)
  private String eventType;

  @Column(name = "payload_json", nullable = false, columnDefinition = "TEXT")
  private String payloadJson;

  @Column(name = "occurred_at", nullable = false)
  private Instant occurredAt;

  @Column(name = "received_at", nullable = false)
  private Instant receivedAt;

  @Column(name = "acked_at")
  private Instant ackedAt;

  @Column(name = "acked_by")
  private Long ackedBy;

  public Long getId() {
    return id;
  }

  public String getDeviceId() {
    return deviceId;
  }

  public void setDeviceId(String deviceId) {
    this.deviceId = deviceId;
  }

  public String getSourceEventId() {
    return sourceEventId;
  }

  public void setSourceEventId(String sourceEventId) {
    this.sourceEventId = sourceEventId;
  }

  public String getEventType() {
    return eventType;
  }

  public void setEventType(String eventType) {
    this.eventType = eventType;
  }

  public String getPayloadJson() {
    return payloadJson;
  }

  public void setPayloadJson(String payloadJson) {
    this.payloadJson = payloadJson;
  }

  public Instant getOccurredAt() {
    return occurredAt;
  }

  public void setOccurredAt(Instant occurredAt) {
    this.occurredAt = occurredAt;
  }

  public Instant getReceivedAt() {
    return receivedAt;
  }

  public void setReceivedAt(Instant receivedAt) {
    this.receivedAt = receivedAt;
  }

  public Instant getAckedAt() {
    return ackedAt;
  }

  public void setAckedAt(Instant ackedAt) {
    this.ackedAt = ackedAt;
  }

  public Long getAckedBy() {
    return ackedBy;
  }

  public void setAckedBy(Long ackedBy) {
    this.ackedBy = ackedBy;
  }
}
