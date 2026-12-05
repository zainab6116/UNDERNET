const service = require('./forensics.service');

const wrap = (fn) => async (req, res, next) => {
    try {
        res.status(200).json({ status: 'success', ...(await fn(req)) });
    } catch (error) {
        next(error);
    }
};

const verify = wrap(async (req) => ({
    integrity: await service.verifyIntegrity(
        req.investigation,
        req.user,
        req.params.evidenceId,
        req.params.versionId
    )
}));

const replay = wrap(async (req) => ({
    events: await service.getReplay(req.investigation, req.query.limit)
}));

const citations = wrap(async (req) => ({
    citations: await service.resolveCitations(req.investigation, req.body)
}));

const duplicates = wrap(async (req) => ({
    duplicates: await service.findDuplicates(req.investigation)
}));

const casefile = wrap(async (req) => ({
    casefile: await service.getCaseFile(req.investigation, req.user)
}));

module.exports = { verify, replay, citations, duplicates, casefile };