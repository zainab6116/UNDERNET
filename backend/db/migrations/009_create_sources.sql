CREATE TABLE sources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    investigation_id UUID NOT NULL
        REFERENCES investigations(id) ON DELETE RESTRICT,
    title TEXT NOT NULL,
    source_type TEXT NOT NULL
        CHECK (source_type IN ('website', 'document', 'interview', 'dataset', 'other')),
    url TEXT,
    publisher TEXT,
    published_at TIMESTAMPTZ,
    notes TEXT,
    created_by UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX sources_investigation_index
ON sources (investigation_id);