
const organizationsRepository = require('./organizations.repository');

const createOrganization = async (name, userId) => {
    const normalizedName = name.trim();

    if (normalizedName.length < 2 || normalizedName.length > 100) {
        const error = new Error('Organization name must be between 2 and 100 characters');
        error.statusCode = 400;
        throw error;
    }

    return organizationsRepository.createOrganization(
        normalizedName,
        userId
    );
};

const getOrganizations = async (userId) => {
    return organizationsRepository.findOrganizationsByUserId(userId);
};

const getOrganization = async (organizationId, userId) => {
    const organization = await organizationsRepository.findOrganizationById(
        organizationId,
        userId
    );

    if (!organization) {
        const error = new Error('Organization not found');
        error.statusCode = 404;
        throw error;
    }

    return organization;
};

const getOrganizationMembers = async (organizationId, userId) => {
    const organization = await organizationsRepository.findOrganizationById(
        organizationId,
        userId
    );

    if (!organization) {
        const error = new Error('Organization not found');
        error.statusCode = 404;
        throw error;
    }

    if (!['owner', 'admin'].includes(organization.role)) {
        const error = new Error('You do not have permission to view organization members');
        error.statusCode = 403;
        throw error;
    }

    return organizationsRepository.findOrganizationMembers(organizationId);
};

const addMember = async (organizationId, requesterId, email, role) => {
    const organization = await organizationsRepository.findOrganizationById(
        organizationId,
        requesterId
    );

    if (!organization) {
        const error = new Error('Organization not found');
        error.statusCode = 404;
        throw error;
    }

    if (!['owner', 'admin'].includes(organization.role)) {
        const error = new Error('You do not have permission to add members');
        error.statusCode = 403;
        throw error;
    }

    if (!['admin', 'member'].includes(role)) {
        const error = new Error('Invalid member role');
        error.statusCode = 400;
        throw error;
    }

    const user = await organizationsRepository.findUserByEmail(email);

    if (!user || user.status !== 'active') {
        const error = new Error('Active user not found');
        error.statusCode = 404;
        throw error;
    }

    try {
        return await organizationsRepository.addOrganizationMember(
            organizationId,
            user.id,
            role,
            requesterId
        );
    } catch (error) {
        if (error.code === '23505') {
            const duplicateError = new Error('User is already an organization member');
            duplicateError.statusCode = 409;
            throw duplicateError;
        }

        throw error;
    }
};

const changeMemberRole = async (organizationId, requesterId, targetUserId, newRole) => {
    const organization = await organizationsRepository.findOrganizationById(
        organizationId,
        requesterId
    );

    if (!organization) {
        const error = new Error('Organization not found');
        error.statusCode = 404;
        throw error;
    }

    if (organization.role !== 'owner') {
        const error = new Error('Only the owner can change member roles');
        error.statusCode = 403;
        throw error;
    }

    if (!['admin', 'member'].includes(newRole)) {
        const error = new Error('Invalid member role');
        error.statusCode = 400;
        throw error;
    }

    const targetMember = await organizationsRepository.findOrganizationMember(
        organizationId,
        targetUserId
    );

    if (!targetMember || targetMember.status !== 'active') {
        const error = new Error('Active organization member not found');
        error.statusCode = 404;
        throw error;
    }

    if (targetMember.role === 'owner') {
        const error = new Error('The owner role cannot be changed');
        error.statusCode = 400;
        throw error;
    }

    const member = await organizationsRepository.updateMemberRole(
        organizationId,
        targetUserId,
        newRole,
        requesterId
    );

    if (!member) {
        const error = new Error('Active organization member not found');
        error.statusCode = 404;
        throw error;
    }

    return member;
};

const removeMember = async (organizationId, requesterId, targetUserId) => {
    const organization = await organizationsRepository.findOrganizationById(
        organizationId,
        requesterId
    );

    if (!organization) {
        const error = new Error('Organization not found');
        error.statusCode = 404;
        throw error;
    }

    if (!['owner', 'admin'].includes(organization.role)) {
        const error = new Error('You do not have permission to remove members');
        error.statusCode = 403;
        throw error;
    }

    const targetMember = await organizationsRepository.findOrganizationMember(
        organizationId,
        targetUserId

    );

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

    if (organization.role === 'admin' && targetMember.role !== 'member') {
        const error = new Error('Admins can only remove regular members');
        error.statusCode = 403;
        throw error;
    }

    return organizationsRepository.removeOrganizationMember(
        organizationId,
        targetUserId,
        requesterId
    );
};

module.exports = {
    createOrganization,
    getOrganizations,
    getOrganization,
    getOrganizationMembers,
    addMember,
    changeMemberRole,
    removeMember
};
