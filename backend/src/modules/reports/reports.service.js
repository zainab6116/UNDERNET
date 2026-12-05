const httpError = require('../../shared/errors/httpError');
const repository = require('./reports.repository');
const { logEvent } = require('../audit/audit.repository');

const requireContribute = (investigation, access) => {
    if (!access.canContribute) {
        throw httpError('You do not have permission to change reports', 403);
    }

    if (investigation.status !== 'active') {
        throw httpError('This investigation is not active', 400);
    }
};

const cleanTitle = (value) => {
    if (typeof value !== 'string') throw httpError('Title is required', 400);

    const title = value.trim();

    if (title.length < 2 || title.length > 200) {
        throw httpError('Title must be between 2 and 200 characters', 400);
    }

    return title;
};

const cleanContent = (value) => {
    if (value === undefined || value === null) return null;

    if (typeof value !== 'string') throw httpError('Content must be text', 400);

    if (value.length > 50000) {
        throw httpError('Content cannot exceed 50000 characters', 400);
    }

    return value.trim() || null;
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

const createReport = async (investigation, access, user, data) => {
    requireContribute(investigation, access);

    if (!data || typeof data !== 'object') throw httpError('Nothing to save', 400);

    const report = await repository.createReport(
        investigation.id,
        user.id,
        cleanTitle(data.title),
        cleanContent(data.content)
    );

    await audit(investigation, user, 'report.created', {
        reportId: report.id,
        title: report.title
    });

    return report;
};

const listReports = (investigation) => repository.listReports(investigation.id);

const getReport = async (investigation, reportId) => {
    const report = await repository.findReport(investigation.id, reportId);

    if (!report) throw httpError('Report not found', 404);

    return report;
};

const updateReport = async (investigation, access, user, reportId, data) => {
    requireContribute(investigation, access);

    if (!data || typeof data !== 'object') throw httpError('Nothing to update', 400);

    const existing = await getReport(investigation, reportId);

    if (existing.status !== 'draft') {
        throw httpError('A finalized report cannot be edited', 409);
    }

    const title = data.title === undefined ? existing.title : cleanTitle(data.title);
    const content = data.content === undefined ? existing.content : cleanContent(data.content);

    const report = await repository.updateReport(reportId, title, content);

    if (!report) throw httpError('A finalized report cannot be edited', 409);

    await audit(investigation, user, 'report.updated', { reportId });

    return report;
};

const finalizeReport = async (investigation, access, user, reportId) => {
    requireContribute(investigation, access);

    const existing = await getReport(investigation, reportId);

    if (existing.status !== 'draft') {
        throw httpError('This report is already finalized', 409);
    }

    if (!existing.content) {
        throw httpError('A report needs content before it can be finalized', 400);
    }

    const report = await repository.finalizeReport(reportId);

    if (!report) throw httpError('This report is already finalized', 409);

    await audit(investigation, user, 'report.finalized', {
        reportId,
        title: report.title
    });

    return report;
};

module.exports = {
    createReport,
    listReports,
    getReport,
    updateReport,
    finalizeReport
};