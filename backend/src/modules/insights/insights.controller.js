const service = require('./insights.service');

const wrap = (fn) => async (req, res, next) => {
    try {
        res.status(200).json({ status: 'success', ...(await fn(req)) });
    } catch (error) {
        next(error);
    }
};

const stats = wrap(async (req) => ({
    stats: await service.getOrgStats(req.params.orgId, req.user.id)
}));

const activity = wrap(async (req) => ({
    activity: await service.getActivity(req.investigation, req.query.limit)
}));

const search = wrap(async (req) => ({
    results: await service.searchInvestigation(req.investigation, req.query.q)
}));

const gaps = wrap(async (req) => ({
    gaps: await service.getGaps(req.investigation)
}));

const myReviews = wrap(async (req) => ({
    reviews: await service.getMyReviews(req.user.id)
}));

module.exports = { stats, activity, search, gaps, myReviews };