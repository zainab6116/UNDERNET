const httpError = require('../../shared/errors/httpError');
const repository = require('./timeline.repository');
const { logEvent } = require('../audit/audit.repository');

const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const requireContribute = (investigation, access) => {
    if (!access.canContribute) {
        throw httpError('You do not have permission to change the timeline', 403);
    }

    if (investigation.status !== 'active') {
        throw httpError('This investigation is not active', 400);
    }
};

const createEvent = async (investigation, access, user, data) => {
    requireContribute(investigation, access);

    if (!data || typeof data.title !== 'string') {
        throw httpError('Title is required', 400);
    }

    const title = data.title.trim();

    if (title.length < 2 || title.length > 300) {
        throw httpError('Title must be between 2 and 300 characters', 400);
    }

    let description = null;

    if (data.description !== undefined && data.description !== null) {
        if (typeof data.description !== 'string') {
            throw httpError('Description must be text', 400);
        }

        description = data.description.trim() || null;

        if (description && description.length > 3000) {
            throw httpError('Description cannot exceed 3000 characters', 400);
        }
    }

    if (!data.occurredAt) {
        throw httpError('Date is required', 400);
    }

    const date = new Date(data.occurredAt);

    if (Number.isNaN(date.getTime())) {
        throw httpError('Date is invalid', 400);
    }

    if (
        data.dateIsApproximate !== undefined &&
        typeof data.dateIsApproximate !== 'boolean'
    ) {
        throw httpError('dateIsApproximate must be true or false', 400);
    }

    const rawIds = data.evidenceIds === undefined ? [] : data.evidenceIds;

    if (!Array.isArray(rawIds) || rawIds.length > 20) {
        throw httpError('evidenceIds must be a list of up to 20 IDs', 400);
    }

    if (!rawIds.every((id) => typeof id === 'string' && UUID_REGEX.test(id))) {
        throw httpError('evidenceIds contains an invalid ID', 400);
    }

    const evidenceIds = [...new Set(rawIds)];

    const found = await repository.countEvidenceInInvestigation(
        investigation.id,
        evidenceIds
    );

    if (found !== evidenceIds.length) {
        throw httpError('Some evidence was not found in this investigation', 404);
    }

    const event = await repository.createEvent(investigation.id, user.id, {
        title,
        description,
        occurredAt: date.toISOString(),
        dateIsApproximate: data.dateIsApproximate === true,
        evidenceIds
    });

    await logEvent({
        actorId: user.id,
        actorLabel: user.email,
        organizationId: investigation.organization_id,
        investigationId: investigation.id,
        eventType: 'timeline.event_created',
        details: { eventId: event.id, title, evidenceCount: evidenceIds.length }
    });

    return event;
};

const listEvents = async (investigation) => {
    return repository.listEvents(investigation.id);
};

const deleteEvent = async (investigation, access, user, eventId) => {
    requireContribute(investigation, access);

    const event = await repository.findEvent(investigation.id, eventId);

    if (!event) throw httpError('Timeline event not found', 404);

    await repository.deleteEvent(eventId);

    await logEvent({
        actorId: user.id,
        actorLabel: user.email,
        organizationId: investigation.organization_id,
        investigationId: investigation.id,
        eventType: 'timeline.event_deleted',
        details: { eventId, title: event.title }
    });
};

module.exports = { createEvent, listEvents, deleteEvent };