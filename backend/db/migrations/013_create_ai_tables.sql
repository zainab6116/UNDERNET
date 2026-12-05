
CREATE TABLE ai_analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    investigation_id UUID NOT NULL
        REFERENCES investigations(id) ON DELETE RESTRICT,
    evidence_version_id UUID NOT NULL
        REFERENCES evidence_versions(id) ON DELETE RESTRICT,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    initiated_by UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ai_findings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    analysis_id UUID NOT NULL
        REFERENCES ai_analyses(id) ON DELETE RESTRICT,
    finding_type TEXT NOT NULL,
    finding_text TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'suggested'
        CHECK (status IN ('suggested', 'accepted', 'rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ai_finding_citations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    finding_id UUID NOT NULL
        REFERENCES ai_findings(id) ON DELETE RESTRICT,
    chunk_id UUID NOT NULL
        REFERENCES evidence_chunks(id) ON DELETE RESTRICT,
    quoted_text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX ai_analyses_investigation_index
ON ai_analyses (investigation_id);

CREATE INDEX ai_findings_analysis_index
ON ai_findings (analysis_id);

CREATE INDEX ai_citations_finding_index
ON ai_finding_citations (finding_id);
