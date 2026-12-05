const httpError = require('../../shared/errors/httpError');
const repository = require('./members.repository');
const { logEvent } = require('../audit/audit.repository');

const ASSIGNABLE_ROLES = ['investigator', 'reviewer', 'viewer'];

const requireEdit = (access) => {
    if (!access.canEdit) {
        throw httpError('Only the lead or an organization admin can manage members', 403);
    }
};

const cleanRole = (role) => {
    if (!ASSIGNABLE_ROLES.includes(role)) {
        throw httpError(`Role must be one of: ${ASSIGNABLE_ROLES.join(', ')}`, 400);
    }

    return role;
};

const audit = (investigation, user, eventType, details) =>
    logEvent({
        actorId: user.id,
        actorLabel: user.email,
        organizationId: investigation.organization_id,
        investigationId: investigation.id,
        eventType,
        details
    });

const getActiveMember = async (investigation, userId) => {
    const member = await repository.findMember(investigation.id, userId);

    if (!member || member.status !== 'active') {
        throw httpError('Member not found', 404);
    }

    if (member.role === 'lead') {
        throw httpError('The lead cannot be changed or removed', 409);
    }

    return member;
};

const listMembers = (investigation) => repository.listMembers(investigation.id);

const addMember = async (investigation, access, user, data) => {
    requireEdit(access);

    if (!data || typeof data.email !== 'string' || !data.email.trim()) {
        throw httpError('Email is required', 400);
    }

    const role = cleanRole(data.role);

    const target = await repository.findOrgUserByEmail(
        investigation.organization_id,
        data.email.trim()
    );

    if (!target) {
        throw httpError('No active organization member with that email', 404);
    }

    const existing = await repository.findMember(investigation.id, target.id);

    if (existing && existing.status === 'active') {
        throw httpError('This person is already a member', 409);
    }

    const member = existing
        ? await repository.reactivateMember(existing.id, role)
        : await repository.insertMember(investigation.id, target.id, role);

    await audit(investigation, user, 'investigation.member_added', {
        userId: target.id,
        email: target.email,
        role
    });

    return { ...member, email: target.email };
};

const changeRole = async (investigation, access, user, userId, data) => {
    requireEdit(access);

    const role = cleanRole(data && data.role);

    await getActiveMember(investigation, userId);

    const member = await repository.updateRole(investigation.id, userId, role);

    await audit(investigation, user, 'investigation.member_role_changed', { userId, role });

    return member;
};

const removeMember = async (investigation, access, user, userId) => {
    requireEdit(access);

    await getActiveMember(investigation, userId);

    await repository.deleteMember(investigation.id, userId);

    await audit(investigation, user, 'investigation.member_removed', { userId });
};

module.exports = { listMembers, addMember, changeRole, removeMember };