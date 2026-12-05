const service = require('./reviews.service');

const requestReview = async (req, res, next) => {
    try {
        const review = await service.requestReview(
            req.investigation,
            req.investigationAccess,
            req.user,
            req.body
        );
        res.status(201).json({ status: 'success', message: 'Review requested successfully', review });
    } catch (error) {
        next(error);
    }
};

const listReviews = async (req, res, next) => {
    try {
        const reviews = await service.listReviews(req.investigation, req.query.status);
        res.status(200).json({ status: 'success', reviews });
    } catch (error) {
        next(error);
    }
};

const getReview = async (req, res, next) => {
    try {
        const review = await service.getReview(req.investigation, req.params.reviewId);
        res.status(200).json({ status: 'success', review });
    } catch (error) {
        next(error);
    }
};

const decideReview = async (req, res, next) => {
    try {
        const review = await service.decideReview(
            req.investigation,
            req.user,
            req.params.reviewId,
            req.body
        );
        res.status(200).json({ status: 'success', message: 'Review decision saved', review });
    } catch (error) {
        next(error);
    }
};

module.exports = { requestReview, listReviews, getReview, decideReview };