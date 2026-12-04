-- P-003 audit trail for authz, ingest, and ack actions.
CREATE TABLE audit_log (
    id              BIGSERIAL PRIMARY KEY,
    occurred_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actor           VARCHAR(64),
    action          VARCHAR(64)  NOT NULL,
    resource        VARCHAR(128),
    success         BOOLEAN      NOT NULL,
    detail          TEXT,
    client_ip       VARCHAR(64)
);

CREATE INDEX idx_audit_occurred ON audit_log (occurred_at DESC);
CREATE INDEX idx_audit_action ON audit_log (action, occurred_at DESC);

-- Hot-path indexes for load/soak (verify with EXPLAIN if needed).
-- uq_events_device_source already covers (device_id, source_event_id)
CREATE INDEX IF NOT EXISTS idx_events_received ON events (received_at DESC);
