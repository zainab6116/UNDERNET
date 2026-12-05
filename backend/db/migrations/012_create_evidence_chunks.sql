
CREATE TABLE evidence_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    evidence_version_id UUID NOT NULL
        REFERENCES evidence_versions(id) ON DELETE RESTRICT,
    chunk_index INTEGER NOT NULL,
    page_number INTEGER,
    start_offset INTEGER NOT NULL,
    end_offset INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (evidence_version_id, chunk_index),
    CHECK (start_offset >= 0),
    CHECK (end_offset >= start_offset)
);

CREATE INDEX evidence_chunks_version_index
ON evidence_chunks (evidence_version_id);

