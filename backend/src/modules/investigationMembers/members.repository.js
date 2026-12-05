const pool = require('../../config/db');

const findOrgUserByEmail = async (organizationId, email) => {
    const result = await pool.query(
        `SELECT u.id, u.email
         FROM users u
         JOIN organization_members om
           ON om.user_id = u.id
          AND om.organization_id = $1
          AND om.status = 'active'
         WHERE lower(u.email) = lower($2)
           AND u.status = 'active'`,
        [organizationId, email]
    );

    return result.rows[0];
};

const findMember = async (investigationId, userId) => {
    const result = await pool.query(
        `SELECT id, user_id, role, status
         FROM investigation_members
         WHERE investigation_id = $1 AND user_id = $2`,
        [investigationId, userId]
    );

    return result.rows[0];
};

const insertMember = async (investigationId, userId, role) => {
    const result = await pool.query(
        `INSERT INTO investigation_members (investigation_id, user_id, role, is_external)
         VALUES ($1, $2, $3, false)
         RETURNING id, user_id, role, status, added_at`,
        [investigationId, userId, role]
    );

    return result.rows[0];
};

const reactivateMember = async (memberRowId, role) => {
    const result = await pool.query(
        `UPDATE investigation_members
         SET status = 'active', role = $1
         WHERE id = $2
         RETURNING id, user_id, role, status, added_at`,
        [role, memberRowId]
    );

    return result.rows[0];
};

const listMembers = async (investigationId) => {
    const result = await pool.query(
        `SELECT im.user_id, u.email, im.role, im.is_external, im.added_at
         FROM investigation_members im
         JOIN users u ON u.id = im.user_id
         WHERE im.investigation_id = $1 AND im.status = 'active'
         ORDER BY im.added_at ASC`,
        [investigationId]
    );

    return result.rows;
};

const updateRole = async (investigationId, userId, role) => {
    const result = await pool.query(
        `UPDATE investigation_members
         SET role = $1
         WHERE investigation_id = $2 AND user_id = $3
         RETURNING user_id, role, status`,
        [role, investigationId, userId]
    );

    return result.rows[0];
};

const deleteMember = async (investigationId, userId) => {
    await pool.query(
        `DELETE FROM investigation_members
         WHERE investigation_id = $1 AND user_id = $2`,
        [investigationId, userId]
    );
};

module.exports = {
    findOrgUserByEmail,
    findMember,
    insertMember,
    reactivateMember,
    listMembers,
    updateRole,
    deleteMember
};