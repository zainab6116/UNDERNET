const httpError = require('../../shared/errors/httpError');
const repository = require('./thinktank.repository');
const { logEvent } = require('../audit/audit.repository');

const requireActive = (investigation) => {
    if (investigation.status !== 'active') {
        throw httpError('This investigation is not active', 400);
    }
};

const cleanBody = (value) => {
    if (typeof value !== 'string') throw httpError('Message is required', 400);

    const body = value.trim();

    if (body.length < 1 || body.length > 5000) {
        throw httpError('Message must be between 1 and 5000 characters', 400);
    }

    return body;
};

const cleanTitle = (value) => {
    if (typeof value !== 'string') throw httpError('Title is required', 400);

    const title = value.trim();

    if (title.length < 2 || title.length > 200) {
        throw httpError('Title must be between 2 and 200 characters', 400);
    }

    return title;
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

const createDiscussion = async (investigation, user, data) => {
    requireActive(investigation);

    if (!data || typeof data !== 'object') throw httpError('Nothing to save', 400);

    const title = cleanTitle(data.title);
    const body = cleanBody(data.body);

    const discussion = await repository.createDiscussion(
        investigation.id,
        user.id,
        title,
        body
    );

    await audit(investigation, user, 'thinktank.discussion_created', {
        discussionId: discussion.id,
        title
    });

    return discussion;
};

const listDiscussions = (investigation) =>
    repository.listDiscussions(investigation.id);

const getDiscussion = async (investigation, discussionId) => {
    const discussion = await repository.findDiscussion(investigation.id, discussionId);

    if (!discussion) throw httpError('Discussion not found', 404);

    const posts = await repository.listPosts(discussionId);

    return { discussion, posts };
};

const createPost = async (investigation, user, discussionId, data) => {
    requireActive(investigation);

    if (!data || typeof data !== 'object') throw httpError('Nothing to save', 400);

    const body = cleanBody(data.body);

    const discussion = await repository.findDiscussion(investigation.id, discussionId);

    if (!discussion) throw httpError('Discussion not found', 404);

    const post = await repository.createPost(discussionId, user.id, body);

    await audit(investigation, user, 'thinktank.post_created', {
        discussionId,
        postId: post.id
    });

    return post;
};

module.exports = {
    createDiscussion,
    listDiscussions,
    getDiscussion,
    createPost
};