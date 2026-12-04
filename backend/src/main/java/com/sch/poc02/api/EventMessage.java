package com.sch.poc02.api;

import java.time.Instant;

public record EventMessage(
    long publishSeq,
    long eventId,
    String deviceId,
    String sourceEventId,
    String eventType,
    Instant occurredAt,
    Instant receivedAt,
    String payload) {}
