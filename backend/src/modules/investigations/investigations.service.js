const repository = require('./investigations.repository');

const fail = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    throw error;
};

const requireOrgMember = async (organizationId, userId) => {
    const role = await repository.findOrganizationRole(organizationId, userId);

    if (!role) fail('Organization not found', 404);

    return role;
};

const validateTitle = (value) => {
    if (typeof value !== 'string') fail('Title must be text', 400);

    const title = value.trim();

    if (title.length < 2 || title.length > 200) {
        fail('Title must be between 2 and 200 characters', 400);
    }

    return title;
};

const validateDescription = (value) => {
    if (value === null) return null;

    if (typeof value !== 'string') fail('Description must be text', 400);

    const description = value.trim() || null;

    if (description && description.length > 2000) {
        fail('Description cannot exceed 2000 characters', 400);
    }

    return description;
};

const createInvestigation = async (organizationId, userId, data) => {
    await requireOrgMember(organizationId, userId);

    if (!data || data.title === undefined) fail('Title is required', 400);

    const title = validateTitle(data.title);
    const description =
        data.description === undefined ? null : validateDescription(data.description);

    return repository.createInvestigation(
        organizationId,
        userId,
        title,
        description
    );
};

const listInvestigations = async (organizationId, userId) => {
    const role = await requireOrgMember(organizationId, userId);

    if (['owner', 'admin'].includes(role)) {
        return repository.listAllInOrganization(organizationId);
    }

    return repository.listForMember(organizationId, userId);
};

const updateInvestigation = async (investigation, access, userId, data) => {
    if (!access.canEdit) {
        fail('Only the lead or an organization admin can edit this investigation', 403);
    }

    if (!data || typeof data !== 'object') fail('Nothing to update', 400);

    const title = data.title === undefined
        ? investigation.title
        : validateTitle(data.title);

    const description = data.description === undefined
        ? investigation.description
        : validateDescription(data.description);

    const status = data.status === undefined
        ? investigation.status
        : data.status;

    if (!['active', 'archived', 'closed'].includes(status)) {
        fail('Status must be active, archived or closed', 400);
    }

    return repository.updateInvestigation(
        investigation,
        userId,
        title,
        description,
        status
    );
};

module.exports = {
    createInvestigation,
    listInvestigations,
    updateInvestigation
};