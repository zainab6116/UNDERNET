const pool = require('../../config/db');
const runTransaction = require('../../shared/utils/transaction');

const countEvidenceInInvestigation = async (investigationId, evidenceIds) => {
    if (evidenceIds.length === 0) return 0;

    const result = await pool.query(
        `SELECT COUNT(*)::int AS count
         FROM evidence
         WHERE investigation_id = $1
           AND id = ANY($2::uuid[])`,
        [investigationId, evidenceIds]
    );

    return result.rows[0].count;
};

const createEvent = async (investigationId, userId, data) => {
    return runTransaction(async (client) => {
        const eventResult = await client.query(
            `INSERT INTO timeline_events
             (investigation_id, title, description, occurred_at,
              date_is_approximate, created_by)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [
                investigationId,
                data.title,
                data.description,
                data.occurredAt,
                data.dateIsApproximate,
                userId
            ]
        );

        const event = eventResult.rows[0];

        for (const evidenceId of data.evidenceIds) {
            await client.query(
                `INSERT INTO timeline_event_evidence
                 (timeline_event_id, evidence_id)
                 VALUES ($1, $2)`,
                [event.id, evidenceId]
            );
        }

        return event;
    });
};

const listEvents = async (investigationId) => {
    const result = await pool.query(
        `SELECT te.id, te.title, te.description, te.occurred_at,
                te.date_is_approximate, te.created_by, te.created_at,
                COALESCE(
                    json_agg(json_build_object('id', e.id, 'title', e.title))
                    FILTER (WHERE e.id IS NOT NULL),
                    '[]'
                ) AS evidence
         FROM timeline_events te
         LEFT JOIN timeline_event_evidence tee
            ON tee.timeline_event_id = te.id
         LEFT JOIN evidence e
            ON e.id = tee.evidence_id
         WHERE te.investigation_id = $1
         GROUP BY te.id
         ORDER BY te.occurred_at ASC, te.created_at ASC`,
        [investigationId]
    );

    return result.rows;
};

const findEvent = async (investigationId, eventId) => {
    const result = await pool.query(
        `SELECT id, title
         FROM timeline_events
         WHERE id = $1 AND investigation_id = $2`,
        [eventId, investigationId]
    );

    return result.rows[0];
};

const deleteEvent = async (eventId) => {
    return runTransaction(async (client) => {
        await client.query(
            'DELETE FROM timeline_event_evidence WHERE timeline_event_id = $1',
            [eventId]
        );

        await client.query(
            'DELETE FROM timeline_events WHERE id = $1',
            [eventId]
        );
    });
};

module.exports = {
    countEvidenceInInvestigation,
    createEvent,
    listEvents,
    findEvent,
    deleteEvent
};