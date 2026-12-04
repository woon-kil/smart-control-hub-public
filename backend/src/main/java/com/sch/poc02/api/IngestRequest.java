package com.sch.poc02.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;

public record IngestRequest(
    @NotBlank String deviceId,
    @NotBlank String sourceEventId,
    @NotBlank String eventType,
    @NotNull Instant occurredAt,
    String payload) {}
