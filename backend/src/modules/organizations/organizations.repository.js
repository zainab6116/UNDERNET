
const pool = require('../../config/db');

const runTransaction = async (callback) => {
    const client = await pool.connect();
    let transactionStarted = false;

    try {
        await client.query('BEGIN');
        transactionStarted = true;

        const result = await callback(client);

        await client.query('COMMIT');
        transactionStarted = false;

        return result;
    } catch (error) {
        if (transactionStarted) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackError) {
                console.error('Rollback failed:', rollbackError.message);
            }
        }

        throw error;
    } finally {
        client.release();
    }
};

const createOrganization = async (name, userId) => {
    return runTransaction(async (client) => {
        const organizationResult = await client.query(
            `INSERT INTO organizations (name, created_by)
             VALUES ($1, $2)
             RETURNING *`,
            [name, userId]
        );

        const organization = organizationResult.rows[0];

        await client.query(
            `INSERT INTO organization_members
             (organization_id, user_id, role, status)
             VALUES ($1, $2, 'owner', 'active')`,
            [organization.id, userId]
        );

        const userResult = await client.query(
            `SELECT email FROM users WHERE id = $1`,
            [userId]
        );

        await client.query(
            `INSERT INTO audit_logs
             (actor_id, actor_label, organization_id, event_type, details)
             VALUES ($1, $2, $3, $4, $5)`,
            [
                userId,
                userResult.rows[0]?.email || 'Unknown user',
                organization.id,
                'organization.created',
                JSON.stringify({
                    organization_name: name
                })
            ]
        );

        return organization;
    });
};

const findOrganizationsByUserId = async (userId) => {
    const result = await pool.query(
        `SELECT
            o.id,
            o.name,
            o.created_at,
            om.role,
            om.status AS membership_status
         FROM organizations o
         JOIN organization_members om
            ON om.organization_id = o.id
         WHERE om.user_id = $1
           AND om.status = 'active'
         ORDER BY o.created_at DESC`,
        [userId]
    );

    return result.rows;
};

const findOrganizationById = async (organizationId, userId) => {
    const result = await pool.query(
        `SELECT
            o.id,
            o.name,
            o.created_at,
            om.role
         FROM organizations o
         JOIN organization_members om
            ON om.organization_id = o.id
         WHERE o.id = $1
           AND om.user_id = $2
           AND om.status = 'active'`,
        [organizationId, userId]
    );

    return result.rows[0];
};

const findOrganizationMembers = async (organizationId) => {
    const result = await pool.query(
        `SELECT
            om.id,
            u.id AS user_id,
            u.email,
            up.full_name,
            om.role,
            om.status,
            om.created_at
         FROM organization_members om
         JOIN users u ON u.id = om.user_id
         LEFT JOIN user_profiles up ON up.user_id = u.id
         WHERE om.organization_id = $1
         ORDER BY om.created_at ASC`,
        [organizationId]
    );

    return result.rows;
};

const findUserByEmail = async (email) => {
    const result = await pool.query(
        `SELECT id, email, status
         FROM users
         WHERE LOWER(email) = LOWER($1)`,
        [email]
    );

    return result.rows[0];
};

const addOrganizationMember = async (organizationId, userId, role, actorId) => {
    if (!['admin', 'member'].includes(role)) {
        const error = new Error('Invalid member role');
        error.statusCode = 400;
        throw error;
    }

    return runTransaction(async (client) => {
        const actorResult = await client.query(
            `SELECT role, status
             FROM organization_members
             WHERE organization_id = $1
             AND user_id = $2
             FOR UPDATE`,
            [organizationId, actorId]
        );

        const actor = actorResult.rows[0];

        if (!actor || actor.status !== 'active') {
            const error = new Error('Active organization membership required');
            error.statusCode = 404;
            throw error;
        }

        if (!['owner', 'admin'].includes(actor.role)) {
            const error = new Error('You do not have permission to add members');
            error.statusCode = 403;
            throw error;
        }

        const userResult = await client.query(
            `SELECT id, status FROM users WHERE id = $1`,
            [userId]
        );

        if (!userResult.rows[0] || userResult.rows[0].status !== 'active') {
            const error = new Error('Active user not found');
            error.statusCode = 404;
            throw error;
        }

        const existingResult = await client.query(
            `SELECT id, status
             FROM organization_members
             WHERE organization_id = $1
             AND user_id = $2
             FOR UPDATE`,
            [organizationId, userId]
        );

        const existingMember = existingResult.rows[0];
        let result;
        let eventType;

        if (existingMember) {
            if (existingMember.status === 'active') {
                const error = new Error('User is already an organization member');
                error.statusCode = 409;
                throw error;
            }

            result = await client.query(
                `UPDATE organization_members
                 SET role = $1, status = 'active'
                 WHERE id = $2
                 RETURNING id, organization_id, user_id, role, status, created_at`,
                [role, existingMember.id]
            );

            eventType = 'organization.member_reactivated';
        } else {
            result = await client.query(
                `INSERT INTO organization_members
                 (organization_id, user_id, role, status)
                 VALUES ($1, $2, $3, 'active')
                 RETURNING id, organization_id, user_id, role, status, created_at`,
                [organizationId, userId, role]
            );

            eventType = 'organization.member_added';
        }

        const actorEmail = await client.query(
            `SELECT email FROM users WHERE id = $1`,
            [actorId]
        );

        await client.query(
            `INSERT INTO audit_logs
             (actor_id, actor_label, organization_id, event_type, details)
             VALUES ($1, $2, $3, $4, $5)`,
            [
                actorId,
                actorEmail.rows[0]?.email || 'Unknown user',
                organizationId,
                eventType,
                JSON.stringify({
                    added_user_id: userId,
                    role
                })
            ]
        );

        return result.rows[0];
    });
};

const updateMemberRole = async (organizationId, userId, role, actorId) => {
    if (!['admin', 'member'].includes(role)) {
        const error = new Error('Invalid member role');
        error.statusCode = 400;
        throw error;
    }

    return runTransaction(async (client) => {
        const actorResult = await client.query(
            `SELECT role, status
             FROM organization_members
             WHERE organization_id = $1
             AND user_id = $2
             FOR UPDATE`,
            [organizationId, actorId]
        );

        const actor = actorResult.rows[0];

        if (!actor || actor.status !== 'active') {
            const error = new Error('Active organization membership required');
            error.statusCode = 404;
            throw error;
        }

        if (actor.role !== 'owner') {
            const error = new Error('Only the owner can change member roles');
            error.statusCode = 403;
            throw error;
        }

        const existingResult = await client.query(
            `SELECT role, status
             FROM organization_members
             WHERE organization_id = $1
             AND user_id = $2
             FOR UPDATE`,
            [organizationId, userId]
        );

        const existingMember = existingResult.rows[0];

        if (!existingMember || existingMember.status !== 'active') {
            const error = new Error('Active organization member not found');
            error.statusCode = 404;
            throw error;
        }

        if (existingMember.role === 'owner') {
            const error = new Error('The owner role cannot be changed');
            error.statusCode = 400;
            throw error;
        }

        const result = await client.query(
            `UPDATE organization_members
             SET role = $1
             WHERE organization_id = $2
             AND user_id = $3
             AND status = 'active'
             AND role <> 'owner'
             RETURNING id, organization_id, user_id, role, status`,
            [role, organizationId, userId]
        );

        const actorEmail = await client.query(
            `SELECT email FROM users WHERE id = $1`,
            [actorId]
        );

        await client.query(
            `INSERT INTO audit_logs
             (actor_id, actor_label, organization_id, event_type, details)
             VALUES ($1, $2, $3, $4, $5)`,
            [
                actorId,
                actorEmail.rows[0]?.email || 'Unknown user',
                organizationId,
                'organization.member_role_changed',
                JSON.stringify({
                    target_user_id: userId,
                    old_role: existingMember.role,
                    new_role: role
                })
            ]
        );

        return result.rows[0];
    });
};

const findOrganizationMember = async (organizationId, userId) => {
    const result = await pool.query(
        `SELECT id, organization_id, user_id, role, status
         FROM organization_members
         WHERE organization_id = $1
         AND user_id = $2`,
        [organizationId, userId]
    );

    return result.rows[0];
};

const removeOrganizationMember = async (organizationId, userId, actorId) => {
    return runTransaction(async (client) => {
        const actorResult = await client.query(
            `SELECT role, status
             FROM organization_members
             WHERE organization_id = $1
             AND user_id = $2
             FOR UPDATE`,
            [organizationId, actorId]
        );

        const actor = actorResult.rows[0];

        if (!actor || actor.status !== 'active') {
            const error = new Error('Active organization membership required');
            error.statusCode = 404;
            throw error;
        }

        if (!['owner', 'admin'].includes(actor.role)) {
            const error = new Error('You do not have permission to remove members');
            error.statusCode = 403;
            throw error;
        }

        const memberResult = await client.query(
            `SELECT role, status
             FROM organization_members
             WHERE organization_id = $1
             AND user_id = $2
             FOR UPDATE`,
            [organizationId, userId]
        );

        const targetMember = memberResult.rows[0];

        if (!targetMember || targetMember.status !== 'active') {
            const error = new Error('Active organization member not found');
            error.statusCode = 404;
            throw error;
        }

        if (targetMember.role === 'owner') {
            const error = new Error('The organization owner cannot be removed');
            error.statusCode = 400;
            throw error;
        }

        if (actor.role === 'admin' && targetMember.role !== 'member') {
            const error = new Error('Admins can only remove regular members');
            error.statusCode = 403;
            throw error;
        }

        const result = await client.query(
            `UPDATE organization_members
             SET status = 'deactivated'
             WHERE organization_id = $1
             AND user_id = $2
             AND status = 'active'
             RETURNING id, organization_id, user_id, role, status`,
            [organizationId, userId]
        );

        await client.query(
            `UPDATE investigation_members im
             SET status = 'deactivated'
             FROM investigations i
             WHERE im.investigation_id = i.id
             AND i.organization_id = $1
             AND im.user_id = $2
             AND im.is_external = false
             AND im.status = 'active'`,
            [organizationId, userId]
        );

        const actorEmail = await client.query(
            `SELECT email FROM users WHERE id = $1`,
            [actorId]
        );

        await client.query(
            `INSERT INTO audit_logs
             (actor_id, actor_label, organization_id, event_type, details)
             VALUES ($1, $2, $3, $4, $5)`,
            [
                actorId,
                actorEmail.rows[0]?.email || 'Unknown user',
                organizationId,
                'organization.member_removed',
                JSON.stringify({
                    removed_user_id: userId
                })
            ]
        );

        return result.rows[0];
    });
};

module.exports = {
    createOrganization,
    findOrganizationsByUserId,
    findOrganizationById,
    updateMemberRole,
    findOrganizationMembers,
    findUserByEmail,
    addOrganizationMember,
    findOrganizationMember,
    removeOrganizationMember
};
