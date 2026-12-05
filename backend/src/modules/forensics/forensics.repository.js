const pool = require('../../config/db');

const q = async (sql, params) => (await pool.query(sql, params)).rows;

const findVersion = async (investigationId, evidenceId, versionId) =>
    (await q(
        `SELECT ev.id, ev.storage_key, ev.original_filename, ev.version_number, ev.sha256_hash
         FROM evidence_versions ev
         JOIN evidence e ON e.id = ev.evidence_id
         WHERE ev.id = $1 AND e.id = $2 AND e.investigation_id = $3`,
        [versionId, evidenceId, investigationId]
    ))[0];

const replay = (investigationId, limit) =>
    q(
        `SELECT actor_label, event_type, details, created_at
         FROM audit_logs
         WHERE investigation_id = $1
         ORDER BY created_at ASC
         LIMIT $2`,
        [investigationId, limit]
    );

const resolveRefs = (investigationId, prefixes) =>
    q(
        `SELECT e.id, e.title, e.status, s.title AS source_title,
                v.version_number, v.sha256_hash, v.created_at AS uploaded_at,
                EXISTS (SELECT 1 FROM reviews r
                        WHERE r.target_type = 'evidence' AND r.target_id = e.id
                          AND r.status = 'approved') AS approved
         FROM evidence e
         LEFT JOIN sources s ON s.id = e.source_id
         LEFT JOIN LATERAL (
             SELECT version_number, sha256_hash, created_at
             FROM evidence_versions WHERE evidence_id = e.id
             ORDER BY version_number DESC LIMIT 1
         ) v ON true
         WHERE e.investigation_id = $1 AND left(e.id::text, 8) = ANY($2::text[])`,
        [investigationId, prefixes]
    );

const entities = (investigationId) =>
    q(
        `SELECT id, name, entity_type FROM entities
         WHERE investigation_id = $1 ORDER BY created_at LIMIT 500`,
        [investigationId]
    );

const caseFile = async (investigationId) => {
    const [members, sources, evidence, versions, timeline, ents, relationships, reports, reviews] =
        await Promise.all([
            q(`SELECT u.email, im.role FROM investigation_members im
               JOIN users u ON u.id = im.user_id
               WHERE im.investigation_id = $1 AND im.status = 'active'`, [investigationId]),
            q(`SELECT id, title, source_type, url, publisher FROM sources
               WHERE investigation_id = $1 ORDER BY created_at`, [investigationId]),
            q(`SELECT e.id, e.title, e.status, e.created_at, s.title AS source_title
               FROM evidence e LEFT JOIN sources s ON s.id = e.source_id
               WHERE e.investigation_id = $1 ORDER BY e.created_at`, [investigationId]),
            q(`SELECT v.evidence_id, v.version_number, v.original_filename, v.mime_type,
                      v.file_size, v.sha256_hash, v.scan_status, v.created_at,
                      u.email AS uploaded_by_email
               FROM evidence_versions v
               JOIN evidence e ON e.id = v.evidence_id
               LEFT JOIN users u ON u.id = v.uploaded_by
               WHERE e.investigation_id = $1
               ORDER BY v.evidence_id, v.version_number`, [investigationId]),
            q(`SELECT id, title, description, occurred_at, date_is_approximate
               FROM timeline_events WHERE investigation_id = $1
               ORDER BY occurred_at, created_at`, [investigationId]),
            q(`SELECT id, name, entity_type FROM entities
               WHERE investigation_id = $1 ORDER BY created_at`, [investigationId]),
            q(`SELECT r.id, r.relationship_type, a.name AS from_name, b.name AS to_name,
                      EXISTS (SELECT 1 FROM relationship_evidence re
                              WHERE re.relationship_id = r.id) AS has_evidence
               FROM relationships r
               JOIN entities a ON a.id = r.from_entity_id
               JOIN entities b ON b.id = r.to_entity_id
               WHERE r.investigation_id = $1 ORDER BY r.created_at`, [investigationId]),
            q(`SELECT id, title, status, content, finalized_at FROM reports
               WHERE investigation_id = $1 ORDER BY created_at`, [investigationId]),
            q(`SELECT r.target_type, r.target_id, r.status, r.comments, r.reviewed_at,
                      u.email AS reviewer_email
               FROM reviews r JOIN users u ON u.id = r.reviewer_id
               WHERE r.investigation_id = $1 ORDER BY r.created_at`, [investigationId])
        ]);

    return { members, sources, evidence, versions, timeline, entities: ents, relationships, reports, reviews };
};

module.exports = { findVersion, replay, resolveRefs, entities, caseFile };