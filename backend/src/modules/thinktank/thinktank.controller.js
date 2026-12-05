const service = require('./thinktank.service');

const createDiscussion = async (req, res, next) => {
    try {
        const discussion = await service.createDiscussion(req.investigation, req.user, req.body);
        res.status(201).json({
            status: 'success',
            message: 'Discussion created successfully',
            discussion
        });
    } catch (error) {
        next(error);
    }
};

const listDiscussions = async (req, res, next) => {
    try {
        const discussions = await service.listDiscussions(req.investigation);
        res.status(200).json({ status: 'success', discussions });
    } catch (error) {
        next(error);
    }
};

const getDiscussion = async (req, res, next) => {
    try {
        const result = await service.getDiscussion(req.investigation, req.params.discussionId);
        res.status(200).json({ status: 'success', ...result });
    } catch (error) {
        next(error);
    }
};

const createPost = async (req, res, next) => {
    try {
        const post = await service.createPost(
            req.investigation,
            req.user,
            req.params.discussionId,
            req.body
        );
        res.status(201).json({ status: 'success', message: 'Post added successfully', post });
    } catch (error) {
        next(error);
    }
};

module.exports = { createDiscussion, listDiscussions, getDiscussion, createPost };