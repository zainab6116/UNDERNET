const pool = require('../config/db');

const requireInvestigationAccess = async (req, res, next) => {
    try {
        const result = await pool.query(
            `SELECT i.id, i.organization_id, i.title, i.description, i.status,
                    i.created_by, i.created_at, i.updated_at,
                    om.role AS org_role,
                    im.role AS investigation_role
             FROM investigations i
             JOIN organization_members om
                ON om.organization_id = i.organization_id
               AND om.user_id = $2
               AND om.status = 'active'
             LEFT JOIN investigation_members im
                ON im.investigation_id = i.id
               AND im.user_id = $2
               AND im.status = 'active'
             WHERE i.id = $1`,
            [req.params.investigationId, req.user.id]
        );

        const row = result.rows[0];

        const isOrgAdmin = row && ['owner', 'admin'].includes(row.org_role);

        if (!row || (!row.investigation_role && !isOrgAdmin)) {
            return res.status(404).json({
                status: 'error',
                message: 'Investigation not found'
            });
        }

        const { org_role, investigation_role, ...investigation } = row;

        req.investigation = investigation;
        req.investigationAccess = {
            orgRole: org_role,
            investigationRole: investigation_role || null,
                       canEdit: investigation_role === 'lead' || isOrgAdmin,
            canContribute:
                ['lead', 'investigator'].includes(investigation_role) || isOrgAdmin
        };

        next();
    } catch (error) {
        next(error);
    }
};

module.exports = requireInvestigationAccess;