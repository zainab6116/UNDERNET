const pool = require('../../config/db');

const logEvent = async ({
    actorId = null,
    actorLabel,
    organizationId = null,
    investigationId = null,
    eventType,
    details = {}
}) => {
    try {
        await pool.query(
            `INSERT INTO audit_logs
             (actor_id, actor_label, organization_id, investigation_id, event_type, details)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [
                actorId,
                actorLabel,
                organizationId,
                investigationId,
                eventType,
                JSON.stringify(details)
            ]
        );
    } catch (error) {
        console.error('Audit log failed:', error.message);
    }
};

module.exports = { logEvent };