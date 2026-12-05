
CREATE TABLE timeline_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    investigation_id UUID NOT NULL
        REFERENCES investigations(id) ON DELETE RESTRICT,
    title TEXT NOT NULL,
    description TEXT,
    occurred_at TIMESTAMPTZ NOT NULL,
    date_is_approximate BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE timeline_event_evidence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    timeline_event_id UUID NOT NULL
        REFERENCES timeline_events(id) ON DELETE RESTRICT,
    evidence_id UUID NOT NULL
        REFERENCES evidence(id) ON DELETE RESTRICT,
    UNIQUE (timeline_event_id, evidence_id)
);

CREATE INDEX timeline_events_investigation_index
ON timeline_events (investigation_id, occurred_at);

CREATE INDEX timeline_event_evidence_index
ON timeline_event_evidence (evidence_id);
