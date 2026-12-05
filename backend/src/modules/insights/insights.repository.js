const pool = require('../../config/db');

const findOrgRole = async (organizationId, userId) => {
    const result = await pool.query(
        `SELECT role FROM organization_members
         WHERE organization_id = $1 AND user_id = $2 AND status = 'active'`,
        [organizationId, userId]
    );

    return result.rows[0]?.role;
};

const orgStats = async (organizationId, userId, seesAll) => {
    const result = await pool.query(
        `WITH inv AS (
            SELECT i.id, i.status FROM investigations i
            WHERE i.organization_id = $1
              AND ($3::boolean OR EXISTS (
                    SELECT 1 FROM investigation_members im
                    WHERE im.investigation_id = i.id
                      AND im.user_id = $2 AND im.status = 'active'))
         )
         SELECT
            (SELECT COUNT(*)::int FROM inv WHERE status = 'active') AS active_investigations,
            (SELECT COUNT(*)::int FROM inv) AS total_investigations,
            (SELECT COUNT(*)::int FROM evidence e JOIN inv ON inv.id = e.investigation_id) AS evidence,
            (SELECT COUNT(*)::int FROM entities n JOIN inv ON inv.id = n.investigation_id) AS entities,
            (SELECT COUNT(*)::int FROM reviews r JOIN inv ON inv.id = r.investigation_id
                WHERE r.status = 'pending') AS pending_reviews,
            (SELECT COUNT(*)::int FROM reviews r JOIN inv ON inv.id = r.investigation_id
                WHERE r.status = 'pending' AND r.reviewer_id = $2) AS my_pending_reviews`,
        [organizationId, userId, seesAll]
    );

    return result.rows[0];
};

const activity = async (investigationId, limit) => {
    const result = await pool.query(
        `SELECT actor_label, event_type, details, created_at
         FROM audit_logs
         WHERE investigation_id = $1
         ORDER BY created_at DESC
         LIMIT $2`,
        [investigationId, limit]
    );

    return result.rows;
};

const search = async (investigationId, pattern) => {
    const result = await pool.query(
        `SELECT 'evidence' AS type, id, title AS label FROM evidence
           WHERE investigation_id = $1 AND title ILIKE $2
         UNION ALL
         SELECT 'timeline_event', id, title FROM timeline_events
           WHERE investigation_id = $1 AND (title ILIKE $2 OR description ILIKE $2)
         UNION ALL
         SELECT 'entity', id, name FROM entities
           WHERE investigation_id = $1 AND name ILIKE $2
         UNION ALL
         SELECT 'report', id, title FROM reports
           WHERE investigation_id = $1 AND title ILIKE $2
         UNION ALL
         SELECT 'source', id, title FROM sources
           WHERE investigation_id = $1 AND title ILIKE $2
         UNION ALL
         SELECT 'discussion', id, title FROM discussions
           WHERE investigation_id = $1 AND title ILIKE $2
         LIMIT 30`,
        [investigationId, pattern]
    );

    return result.rows;
};

const rows = async (sql, investigationId) =>
    (await pool.query(sql, [investigationId])).rows;

const gaps = async (investigationId) => {
    const [relationships, events, orphans, unreviewed, noFile] = await Promise.all([
        rows(
            `SELECT r.id, r.relationship_type AS label FROM relationships r
             WHERE r.investigation_id = $1
               AND NOT EXISTS (SELECT 1 FROM relationship_evidence re WHERE re.relationship_id = r.id)
             LIMIT 20`, investigationId),
        rows(
            `SELECT te.id, te.title AS label FROM timeline_events te
             WHERE te.investigation_id = $1
               AND NOT EXISTS (SELECT 1 FROM timeline_event_evidence t WHERE t.timeline_event_id = te.id)
             LIMIT 20`, investigationId),
        rows(
            `SELECT e.id, e.title AS label FROM evidence e
             WHERE e.investigation_id = $1 AND e.status = 'active'
               AND NOT EXISTS (SELECT 1 FROM timeline_event_evidence t WHERE t.evidence_id = e.id)
               AND NOT EXISTS (SELECT 1 FROM relationship_evidence re WHERE re.evidence_id = e.id)
             LIMIT 20`, investigationId),
        rows(
            `SELECT e.id, e.title AS label FROM evidence e
             WHERE e.investigation_id = $1 AND e.status = 'active'
               AND NOT EXISTS (SELECT 1 FROM reviews rv
                    WHERE rv.target_type = 'evidence' AND rv.target_id = e.id AND rv.status = 'approved')
             LIMIT 20`, investigationId),
        rows(
            `SELECT e.id, e.title AS label FROM evidence e
             WHERE e.investigation_id = $1 AND e.status = 'active'
               AND NOT EXISTS (SELECT 1 FROM evidence_versions v WHERE v.evidence_id = e.id)
             LIMIT 20`, investigationId)
    ]);

    return { relationships, events, orphans, unreviewed, noFile };
};

const myPendingReviews = async (userId) => {
    const result = await pool.query(
        `SELECT r.id, r.investigation_id, i.title AS investigation_title,
                r.target_type, r.target_id, r.created_at
         FROM reviews r
         JOIN investigations i ON i.id = r.investigation_id
         JOIN investigation_members im
           ON im.investigation_id = r.investigation_id
          AND im.user_id = r.reviewer_id AND im.status = 'active'
         WHERE r.reviewer_id = $1 AND r.status = 'pending'
         ORDER BY r.created_at DESC`,
        [userId]
    );

    return result.rows;
};

module.exports = {
    findOrgRole,
    orgStats,
    activity,
    search,
    gaps,
    myPendingReviews
};