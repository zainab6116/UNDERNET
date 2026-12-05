const service = require('./sources.service');

const createSource = async (req, res, next) => {
    try {
        const source = await service.createSource(
            req.investigation,
            req.investigationAccess,
            req.user,
            req.body
        );

        res.status(201).json({
            status: 'success',
            message: 'Source created successfully',
            source
        });
    } catch (error) {
        next(error);
    }
};

const listSources = async (req, res, next) => {
    try {
        const sources = await service.listSources(req.investigation);

        res.status(200).json({
            status: 'success',
            sources
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { createSource, listSources };