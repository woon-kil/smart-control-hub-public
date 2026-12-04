CREATE TABLE users (
    id              BIGSERIAL PRIMARY KEY,
    username        VARCHAR(64)  NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    role            VARCHAR(32)  NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_users_username UNIQUE (username)
);

-- bcrypt cost 10. Dev-only seed passwords match usernames (operator/viewer). Rotate before Release.
INSERT INTO users (username, password_hash, role) VALUES
  ('operator', '$2b$10$MQxFspnuOWE/u1gZZmsJCOJ2bha6kIuwOuZLFutYiX.5OSZ6Qqm/m', 'OPERATOR'),
  ('viewer',   '$2b$10$MBHW19ppfwaMOhAgPz8aW.G1c5zeDOx5Z2MNhDJ.N9YYS3jFGFe0u', 'VIEWER');

ALTER TABLE events
    ADD COLUMN acked_at TIMESTAMPTZ,
    ADD COLUMN acked_by BIGINT REFERENCES users(id);

CREATE INDEX idx_events_acked ON events (id) WHERE acked_at IS NULL;
