const httpError = require('../../shared/errors/httpError');
const repository = require('./reviews.repository');
const { logEvent } = require('../audit/audit.repository');

const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STATUSES = ['pending', 'approved', 'rejected'];

const requireActive = (investigation) => {
    if (investigation.status !== 'active') {
        throw httpError('This investigation is not active', 400);
    }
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

const requestReview = async (investigation, access, user, data) => {
    if (!access.canContribute) {
        throw httpError('You do not have permission to request reviews', 403);
    }

    requireActive(investigation);

    if (!data || typeof data !== 'object') throw httpError('Nothing to save', 400);

    const { targetType, targetId, reviewerId } = data;

    if (!Object.keys(repository.TARGET_TABLES).includes(targetType)) {
        throw httpError(
            `Target type must be one of: ${Object.keys(repository.TARGET_TABLES).join(', ')}`,
            400
        );
    }

    if (typeof targetId !== 'string' || !UUID_REGEX.test(targetId)) {
        throw httpError('targetId must be a valid ID', 400);
    }

    if (typeof reviewerId !== 'string' || !UUID_REGEX.test(reviewerId)) {
        throw httpError('reviewerId must be a valid ID', 400);
    }

    if (reviewerId === user.id) {
        throw httpError('You cannot assign a review to yourself', 400);
    }

    const member = await repository.findReviewerMember(investigation.id, reviewerId);

    if (!member || member.status !== 'active' || !['reviewer', 'lead'].includes(member.role)) {
        throw httpError('Reviewer must be an active reviewer or lead of this investigation', 400);
    }

    if (!(await repository.targetExists(investigation.id, targetType, targetId))) {
        throw httpError('Target not found in this investigation', 404);
    }

    if (await repository.findPending(investigation.id, targetType, targetId, reviewerId)) {
        throw httpError('This reviewer already has a pending review for this item', 409);
    }

    const review = await repository.createReview(
        investigation.id,
        targetType,
        targetId,
        reviewerId
    );

    await audit(investigation, user, 'review.requested', {
        reviewId: review.id,
        targetType,
        targetId,
        reviewerId
    });

    return review;
};

const listReviews = async (investigation, status) => {
    if (status !== undefined && !STATUSES.includes(status)) {
        throw httpError(`Status must be one of: ${STATUSES.join(', ')}`, 400);
    }

    return repository.listReviews(investigation.id, status || null);
};

const getReview = async (investigation, reviewId) => {
    const review = await repository.findReview(investigation.id, reviewId);

    if (!review) throw httpError('Review not found', 404);

    return review;
};

const decideReview = async (investigation, user, reviewId, data) => {
    requireActive(investigation);

    const review = await getReview(investigation, reviewId);

    if (review.reviewer_id !== user.id) {
        throw httpError('Only the assigned reviewer can decide this review', 403);
    }

    if (review.status !== 'pending') {
        throw httpError('This review has already been decided', 409);
    }

    if (!data || !['approved', 'rejected'].includes(data.status)) {
        throw httpError('Status must be approved or rejected', 400);
    }

    let comments = null;

    if (data.comments !== undefined && data.comments !== null) {
        if (typeof data.comments !== 'string') {
            throw httpError('Comments must be text', 400);
        }

        comments = data.comments.trim() || null;

        if (comments && comments.length > 2000) {
            throw httpError('Comments cannot exceed 2000 characters', 400);
        }
    }

    if (data.status === 'rejected' && !comments) {
        throw httpError('A rejection needs comments', 400);
    }

    const decided = await repository.decideReview(reviewId, data.status, comments);

    if (!decided) throw httpError('This review has already been decided', 409);

    await audit(investigation, user, `review.${data.status}`, {
        reviewId,
        targetType: review.target_type,
        targetId: review.target_id
    });

    return decided;
};

module.exports = { requestReview, listReviews, getReview, decideReview };