
CREATE TABLE reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    investigation_id UUID NOT NULL
        REFERENCES investigations(id) ON DELETE RESTRICT,
    title TEXT NOT NULL,
    content TEXT,
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'finalized')),
    created_by UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,
    finalized_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,
    investigation_id UUID
        REFERENCES investigations(id) ON DELETE RESTRICT,
    organization_id UUID
        REFERENCES organizations(id) ON DELETE RESTRICT,
    notification_type TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX reports_investigation_index
ON reports (investigation_id);

CREATE INDEX notifications_user_index
ON notifications (user_id, created_at DESC);

CREATE INDEX notifications_investigation_index
ON notifications (investigation_id);
