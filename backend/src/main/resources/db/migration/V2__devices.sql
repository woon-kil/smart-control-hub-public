CREATE TABLE devices (
    id              BIGSERIAL PRIMARY KEY,
    device_key      VARCHAR(64)  NOT NULL,
    name            VARCHAR(128) NOT NULL,
    stream_path     VARCHAR(64),
    latitude        DOUBLE PRECISION,
    longitude       DOUBLE PRECISION,
    status          VARCHAR(32)  NOT NULL DEFAULT 'UNKNOWN',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,
    CONSTRAINT uq_devices_key UNIQUE (device_key)
);

CREATE INDEX idx_devices_active ON devices (id) WHERE deleted_at IS NULL;
