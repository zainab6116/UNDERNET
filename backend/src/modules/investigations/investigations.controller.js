const service = require('./investigations.service');

const createInvestigation = async (req, res, next) => {
    try {
        const investigation = await service.createInvestigation(
            req.params.orgId,
            req.user.id,
            req.body
        );

        res.status(201).json({
            status: 'success',
            message: 'Investigation created successfully',
            investigation
        });
    } catch (error) {
        next(error);
    }
};

const listInvestigations = async (req, res, next) => {
    try {
        const investigations = await service.listInvestigations(
            req.params.orgId,
            req.user.id
        );

        res.status(200).json({
            status: 'success',
            investigations
        });
    } catch (error) {
        next(error);
    }
};

const getInvestigation = (req, res) => {
    res.status(200).json({
        status: 'success',
        investigation: req.investigation,
        access: req.investigationAccess
    });
};

const updateInvestigation = async (req, res, next) => {
    try {
        const investigation = await service.updateInvestigation(
            req.investigation,
            req.investigationAccess,
            req.user.id,
            req.body
        );

        res.status(200).json({
            status: 'success',
            message: 'Investigation updated successfully',
            investigation
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createInvestigation,
    listInvestigations,
    getInvestigation,
    updateInvestigation
};