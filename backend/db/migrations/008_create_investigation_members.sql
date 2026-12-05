CREATE TABLE investigation_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    investigation_id UUID NOT NULL
        REFERENCES investigations(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,
    role TEXT NOT NULL
        CHECK (role IN ('lead', 'investigator', 'reviewer', 'viewer')),
    is_external BOOLEAN NOT NULL DEFAULT FALSE,
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'deactivated')),
    added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (investigation_id, user_id)
);

CREATE INDEX investigation_members_user_index
ON investigation_members (user_id, status);