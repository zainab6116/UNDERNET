CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES users(id) ON DELETE RESTRICT,
    actor_label TEXT NOT NULL,
    organization_id UUID REFERENCES organizations(id) ON DELETE RESTRICT,
    investigation_id UUID,
    event_type TEXT NOT NULL,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX audit_logs_organization_index
ON audit_logs (organization_id, created_at);

CREATE INDEX audit_logs_investigation_index
ON audit_logs (investigation_id, created_at);

CREATE INDEX audit_logs_actor_index
ON audit_logs (actor_id, created_at);