
CREATE TABLE entities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    investigation_id UUID NOT NULL
        REFERENCES investigations(id) ON DELETE RESTRICT,
    name TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    description TEXT,
    created_by UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE relationships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    investigation_id UUID NOT NULL
        REFERENCES investigations(id) ON DELETE RESTRICT,
    from_entity_id UUID NOT NULL
        REFERENCES entities(id) ON DELETE RESTRICT,
    to_entity_id UUID NOT NULL
        REFERENCES entities(id) ON DELETE RESTRICT,
    relationship_type TEXT NOT NULL,
    description TEXT,
    created_by UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (from_entity_id <> to_entity_id)
);

CREATE TABLE relationship_evidence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    relationship_id UUID NOT NULL
        REFERENCES relationships(id) ON DELETE RESTRICT,
    evidence_id UUID NOT NULL
        REFERENCES evidence(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (relationship_id, evidence_id)
);

CREATE INDEX entities_investigation_index
ON entities (investigation_id);

CREATE INDEX relationships_investigation_index
ON relationships (investigation_id);

CREATE INDEX relationship_evidence_index
ON relationship_evidence (evidence_id);
