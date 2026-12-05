const pool = require('../../config/db');
const runTransaction = require('../../shared/utils/transaction');

const findOrganizationRole = async (organizationId, userId) => {
    const result = await pool.query(
        `SELECT role
         FROM organization_members
         WHERE organization_id = $1
           AND user_id = $2
           AND status = 'active'`,
        [organizationId, userId]
    );

    return result.rows[0]?.role;
};

const createInvestigation = async (organizationId, userId, title, description) => {
    return runTransaction(async (client) => {
        const investigationResult = await client.query(
            `INSERT INTO investigations
             (organization_id, title, description, created_by)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [organizationId, title, description, userId]
        );

        const investigation = investigationResult.rows[0];

        await client.query(
            `INSERT INTO investigation_members
             (investigation_id, user_id, role)
             VALUES ($1, $2, 'lead')`,
            [investigation.id, userId]
        );

        const userResult = await client.query(
            'SELECT email FROM users WHERE id = $1',
            [userId]
        );

        await client.query(
            `INSERT INTO audit_logs
             (actor_id, actor_label, organization_id, investigation_id, event_type, details)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [
                userId,
                userResult.rows[0]?.email || 'Unknown user',
                organizationId,
                investigation.id,
                'investigation.created',
                JSON.stringify({ title })
            ]
        );

        return investigation;
    });
};

const listAllInOrganization = async (organizationId) => {
    const result = await pool.query(
        `SELECT id, title, description, status, created_by, created_at, updated_at
         FROM investigations
         WHERE organization_id = $1
         ORDER BY created_at DESC`,
        [organizationId]
    );

    return result.rows;
};

const listForMember = async (organizationId, userId) => {
    const result = await pool.query(
        `SELECT i.id, i.title, i.description, i.status, i.created_by,
                i.created_at, i.updated_at, im.role AS my_role
         FROM investigations i
         JOIN investigation_members im
            ON im.investigation_id = i.id
         WHERE i.organization_id = $1
           AND im.user_id = $2
           AND im.status = 'active'
         ORDER BY i.created_at DESC`,
        [organizationId, userId]
    );

    return result.rows;
};

const updateInvestigation = async (investigation, userId, title, description, status) => {
    return runTransaction(async (client) => {
        const result = await client.query(
            `UPDATE investigations
             SET title = $1, description = $2, status = $3, updated_at = NOW()
             WHERE id = $4
             RETURNING *`,
            [title, description, status, investigation.id]
        );

        const userResult = await client.query(
            'SELECT email FROM users WHERE id = $1',
            [userId]
        );

        await client.query(
            `INSERT INTO audit_logs
             (actor_id, actor_label, organization_id, investigation_id, event_type, details)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [
                userId,
                userResult.rows[0]?.email || 'Unknown user',
                investigation.organization_id,
                investigation.id,
                'investigation.updated',
                JSON.stringify({
                    old: {
                        title: investigation.title,
                        status: investigation.status
                    },
                    new: { title, status }
                })
            ]
        );

        return result.rows[0];
    });
};

module.exports = {
    findOrganizationRole,
    createInvestigation,
    listAllInOrganization,
    listForMember,
    updateInvestigation
};