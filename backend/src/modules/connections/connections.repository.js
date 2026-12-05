const pool = require('../../config/db');
const runTransaction = require('../../shared/utils/transaction');

const countRows = async (table, investigationId, ids) => {
    if (ids.length === 0) return 0;

    const result = await pool.query(
        `SELECT COUNT(*)::int AS count FROM ${table}
         WHERE investigation_id = $1 AND id = ANY($2::uuid[])`,
        [investigationId, ids]
    );

    return result.rows[0].count;
};

const countEntities = (investigationId, ids) =>
    countRows('entities', investigationId, ids);

const countEvidence = (investigationId, ids) =>
    countRows('evidence', investigationId, ids);

const createEntity = async (investigationId, userId, data) => {
    const result = await pool.query(
        `INSERT INTO entities
         (investigation_id, name, entity_type, description, created_by)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [investigationId, data.name, data.entityType, data.description, userId]
    );

    return result.rows[0];
};

const listEntities = async (investigationId) => {
    const result = await pool.query(
        `SELECT id, name, entity_type, description, created_at
         FROM entities
         WHERE investigation_id = $1
         ORDER BY created_at ASC`,
        [investigationId]
    );

    return result.rows;
};

const findEntity = async (investigationId, entityId) => {
    const result = await pool.query(
        `SELECT id, name FROM entities
         WHERE id = $1 AND investigation_id = $2`,
        [entityId, investigationId]
    );

    return result.rows[0];
};

const countRelationshipsForEntity = async (entityId) => {
    const result = await pool.query(
        `SELECT COUNT(*)::int AS count FROM relationships
         WHERE from_entity_id = $1 OR to_entity_id = $1`,
        [entityId]
    );

    return result.rows[0].count;
};

const deleteEntity = async (entityId) => {
    await pool.query('DELETE FROM entities WHERE id = $1', [entityId]);
};

const createRelationship = async (investigationId, userId, data) => {
    return runTransaction(async (client) => {
        const result = await client.query(
            `INSERT INTO relationships
             (investigation_id, from_entity_id, to_entity_id,
              relationship_type, description, created_by)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [
                investigationId,
                data.fromEntityId,
                data.toEntityId,
                data.relationshipType,
                data.description,
                userId
            ]
        );

        const relationship = result.rows[0];

        for (const evidenceId of data.evidenceIds) {
            await client.query(
                `INSERT INTO relationship_evidence (relationship_id, evidence_id)
                 VALUES ($1, $2)`,
                [relationship.id, evidenceId]
            );
        }

        return relationship;
    });
};

const listRelationships = async (investigationId) => {
    const result = await pool.query(
        `SELECT r.id, r.from_entity_id, r.to_entity_id, r.relationship_type,
                r.description, r.created_at,
                COALESCE(
                    json_agg(json_build_object('id', e.id, 'title', e.title))
                    FILTER (WHERE e.id IS NOT NULL),
                    '[]'
                ) AS evidence
         FROM relationships r
         LEFT JOIN relationship_evidence re ON re.relationship_id = r.id
         LEFT JOIN evidence e ON e.id = re.evidence_id
         WHERE r.investigation_id = $1
         GROUP BY r.id
         ORDER BY r.created_at ASC`,
        [investigationId]
    );

    return result.rows;
};

const findRelationship = async (investigationId, relationshipId) => {
    const result = await pool.query(
        `SELECT id, relationship_type FROM relationships
         WHERE id = $1 AND investigation_id = $2`,
        [relationshipId, investigationId]
    );

    return result.rows[0];
};

const deleteRelationship = async (relationshipId) => {
    return runTransaction(async (client) => {
        await client.query(
            'DELETE FROM relationship_evidence WHERE relationship_id = $1',
            [relationshipId]
        );

        await client.query(
            'DELETE FROM relationships WHERE id = $1',
            [relationshipId]
        );
    });
};

module.exports = {
    countEntities,
    countEvidence,
    createEntity,
    listEntities,
    findEntity,
    countRelationshipsForEntity,
    deleteEntity,
    createRelationship,
    listRelationships,
    findRelationship,
    deleteRelationship
};