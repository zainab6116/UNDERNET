const httpError = require('../../shared/errors/httpError');
const repository = require('./sources.repository');
const { logEvent } = require('../audit/audit.repository');

const SOURCE_TYPES = ['website', 'document', 'interview', 'dataset', 'other'];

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

const createSource = async (investigation, access, user, data) => {
    if (!access.canContribute) {
        throw httpError('You do not have permission to add sources', 403);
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

    if (!SOURCE_TYPES.includes(data.sourceType)) {
        throw httpError(
            `Source type must be one of: ${SOURCE_TYPES.join(', ')}`,
            400
        );
    }

    const url = optionalText(data.url, 'URL', 2000);

    if (url && !/^https?:\/\//i.test(url)) {
        throw httpError('URL must start with http:// or https://', 400);
    }

    let publishedAt = null;

    if (data.publishedAt) {
        const date = new Date(data.publishedAt);

        if (Number.isNaN(date.getTime())) {
            throw httpError('Published date is invalid', 400);
        }

        publishedAt = date.toISOString();
    }

    const source = await repository.createSource(investigation.id, user.id, {
        title,
        sourceType: data.sourceType,
        url,
        publisher: optionalText(data.publisher, 'Publisher', 200),
        publishedAt,
        notes: optionalText(data.notes, 'Notes', 2000)
    });

    await logEvent({
        actorId: user.id,
        actorLabel: user.email,
        organizationId: investigation.organization_id,
        investigationId: investigation.id,
        eventType: 'source.created',
        details: { sourceId: source.id, title }
    });

    return source;
};

const listSources = async (investigation) => {
    return repository.listSources(investigation.id);
};

module.exports = { createSource, listSources };