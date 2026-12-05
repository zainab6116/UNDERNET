
CREATE TABLE discussions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    investigation_id UUID NOT NULL
        REFERENCES investigations(id) ON DELETE RESTRICT,
    title TEXT NOT NULL,
    created_by UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE discussion_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    discussion_id UUID NOT NULL
        REFERENCES discussions(id) ON DELETE RESTRICT,
    author_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    investigation_id UUID NOT NULL
        REFERENCES investigations(id) ON DELETE RESTRICT,
    target_type TEXT NOT NULL,
    target_id UUID NOT NULL,
    reviewer_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
    comments TEXT,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX discussions_investigation_index
ON discussions (investigation_id);

CREATE INDEX discussion_posts_discussion_index
ON discussion_posts (discussion_id);

CREATE INDEX reviews_investigation_index
ON reviews (investigation_id);

CREATE INDEX reviews_target_index
ON reviews (target_type, target_id);
