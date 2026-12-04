CREATE TABLE events (
    id              BIGSERIAL PRIMARY KEY,
    device_id       VARCHAR(64)  NOT NULL,
    source_event_id VARCHAR(128) NOT NULL,
    event_type      VARCHAR(64)  NOT NULL,
    payload_json    TEXT         NOT NULL,
    occurred_at     TIMESTAMPTZ  NOT NULL,
    received_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_events_device_source UNIQUE (device_id, source_event_id)
);

CREATE TABLE event_outbox (
    id              BIGSERIAL PRIMARY KEY,
    event_id        BIGINT       NOT NULL REFERENCES events(id),
    payload_json    TEXT         NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    publish_seq     BIGINT       UNIQUE,
    published_at    TIMESTAMPTZ
);

CREATE INDEX idx_event_outbox_unpublished
    ON event_outbox (id)
    WHERE publish_seq IS NULL;

CREATE TABLE outbox_seq (
    id              INT PRIMARY KEY CHECK (id = 1),
    next_seq        BIGINT NOT NULL
);

INSERT INTO outbox_seq (id, next_seq) VALUES (1, 1);
