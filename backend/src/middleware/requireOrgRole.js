const pool = require('../config/db');

// Usage: router.patch('/:orgId', requireAuth, requireOrgRole('owner', 'admin'), handler)
// Responds 404 rather than 403 so non-members cannot probe which orgs exist.
const requireOrgRole = (...allowedRoles) => async (req, res, next) => {
    try {
        const result = await pool.query(
            `SELECT role
             FROM organization_members
             WHERE organization_id = $1
               AND user_id = $2
               AND status = 'active'`,
            [req.params.orgId, req.user.id]
        );

        const role = result.rows[0]?.role;

        if (!role) {
            return res.status(404).json({ status: 'error', message: 'Organization not found' });
        }

        if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
            return res.status(403).json({ status: 'error', message: 'You do not have permission to do this' });
        }

        req.orgRole = role;
        next();
    } catch (error) {
        next(error);
    }
};

module.exports = requireOrgRole;
