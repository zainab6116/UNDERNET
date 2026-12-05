const httpError = require('../../shared/errors/httpError');
const repository = require('./insights.repository');

const getOrgStats = async (organizationId, userId) => {
    const role = await repository.findOrgRole(organizationId, userId);

    if (!role) throw httpError('Organization not found', 404);

    return repository.orgStats(organizationId, userId, ['owner', 'admin'].includes(role));
};

const getActivity = (investigation, rawLimit) => {
    let limit = 30;

    if (rawLimit !== undefined) {
        limit = Number(rawLimit);

        if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
            throw httpError('limit must be a whole number from 1 to 100', 400);
        }
    }

    return repository.activity(investigation.id, limit);
};

const searchInvestigation = (investigation, rawQuery) => {
    const q = typeof rawQuery === 'string' ? rawQuery.trim() : '';

    if (q.length < 2 || q.length > 100) {
        throw httpError('Search text must be between 2 and 100 characters', 400);
    }

    const escaped = q.replace(/[\\%_]/g, '\\$&');

    return repository.search(investigation.id, `%${escaped}%`);
};

const getGaps = async (investigation) => {
    const found = await repository.gaps(investigation.id);

    const total = Object.values(found).reduce((sum, list) => sum + list.length, 0);

    return { total, ...found };
};

const getMyReviews = (userId) => repository.myPendingReviews(userId);

module.exports = { getOrgStats, getActivity, searchInvestigation, getGaps, getMyReviews };