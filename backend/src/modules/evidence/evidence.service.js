
const httpError = require('../../shared/errors/httpError');
const repository = require('./evidence.repository');
const sourcesRepository = require('../sources/sources.repository');
const { logEvent } = require('../audit/audit.repository');

const optionalText = (value, label, max) => {
    if (value === undefined || value === null) return null;

    if (typeof value !== 'string') {
        throw httpError(`${label} must be text`, 400);
    }

    const text = value.trim();

    if (text.length > max) {
        throw httpError(`${label} cannot exceed ${max} characters`, 400);
    }

    return text || null;
};

const createEvidence = async (investigation, access, user, data) => {
    if (!access.canContribute) {
        throw httpError('You do not have permission to add evidence', 403);
    }

    if (investigation.status !== 'active') {
        throw httpError('This investigation is not active', 400);
    }

    if (!data || typeof data.title !== 'string') {
        throw httpError('Title is required', 400);
    }

    const title = data.title.trim();

    if (title.length < 2 || title.length > 300) {
        throw httpError('Title must be between 2 and 300 characters', 400);
    }

    const description = optionalText(data.description, 'Description', 5000);
    const isValidUuid = (value) => {
    return /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
};

    let sourceId = null;

    if (data.sourceId !== undefined && data.sourceId !== null && data.sourceId !== '') {
        if (typeof data.sourceId !== 'string') {
            throw httpError('Source ID must be a valid UUID', 400);
        }
        if (!isValidUuid(data.sourceId)) {
    throw httpError('Source ID must be a valid UUID', 400);
}

        const source = await sourcesRepository.findSourceById(
            investigation.id,
            data.sourceId
        );

        if (!source) {
            throw httpError('Source not found in this investigation', 404);
        }

        sourceId = source.id;
    }

    const evidence = await repository.createEvidence(
        investigation.id,
        user.id,
        { title, description, sourceId }
    );

    await logEvent({
        actorId: user.id,
        actorLabel: user.email,
        organizationId: investigation.organization_id,
        investigationId: investigation.id,
        eventType: 'evidence.created',
        details: { evidenceId: evidence.id, title }
    });

    return evidence;
};

const listEvidence = async (investigation) => {
    return repository.listEvidence(investigation.id);
};

const getEvidence = async (investigation, evidenceId) => {
    const evidence = await repository.findEvidenceById(
        investigation.id,
        evidenceId
    );

    if (!evidence) {
        throw httpError('Evidence not found', 404);
    }

    return evidence;
};

const archiveEvidence = async (investigation, access, evidenceId, user) => {
    if (!access.canEdit) {
        throw httpError('You do not have permission to archive evidence', 403);
    }

    const evidence = await repository.archiveEvidence(
        investigation.id,
        evidenceId
    );

    if (!evidence) {
        throw httpError('Evidence not found', 404);
    }

    await logEvent({
        actorId: user.id,
        actorLabel: user.email,
        organizationId: investigation.organization_id,
        investigationId: investigation.id,
        eventType: 'evidence.archived',
        details: { evidenceId: evidence.id, title: evidence.title }
    });

    return evidence;
};

module.exports = {
    createEvidence,
    listEvidence,
    getEvidence,
    archiveEvidence
};
