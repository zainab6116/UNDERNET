const service = require('./reports.service');

const ctx = (req) => [req.investigation, req.investigationAccess, req.user];

const createReport = async (req, res, next) => {
    try {
        const report = await service.createReport(...ctx(req), req.body);
        res.status(201).json({ status: 'success', message: 'Report created successfully', report });
    } catch (error) {
        next(error);
    }
};

const listReports = async (req, res, next) => {
    try {
        const reports = await service.listReports(req.investigation);
        res.status(200).json({ status: 'success', reports });
    } catch (error) {
        next(error);
    }
};

const getReport = async (req, res, next) => {
    try {
        const report = await service.getReport(req.investigation, req.params.reportId);
        res.status(200).json({ status: 'success', report });
    } catch (error) {
        next(error);
    }
};

const updateReport = async (req, res, next) => {
    try {
        const report = await service.updateReport(...ctx(req), req.params.reportId, req.body);
        res.status(200).json({ status: 'success', message: 'Report updated successfully', report });
    } catch (error) {
        next(error);
    }
};

const finalizeReport = async (req, res, next) => {
    try {
        const report = await service.finalizeReport(...ctx(req), req.params.reportId);
        res.status(200).json({ status: 'success', message: 'Report finalized successfully', report });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createReport,
    listReports,
    getReport,
    updateReport,
    finalizeReport
};