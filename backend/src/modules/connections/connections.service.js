const httpError = require('../../shared/errors/httpError');
const repository = require('./connections.repository');
const { logEvent } = require('../audit/audit.repository');

const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ENTITY_TYPES = ['person', 'organization', 'event', 'location', 'other'];

const requireContribute = (investigation, access) => {
    if (!access.canContribute) {
        throw httpError('You do not have permission to change connections', 403);
    }

    if (investigation.status !== 'active') {
        throw httpError('This investigation is not active', 400);
    }
};

const cleanText = (value, label, min, max, required) => {
    if (value === undefined || value === null) {
        if (required) throw httpError(`${label} is required`, 400);
        return null;
    }

    if (typeof value !== 'string') {
        throw httpError(`${label} must be text`, 400);
    }

    const text = value.trim();

    if (!text && !required) return null;

    if (text.length < min || text.length > max) {
        throw httpError(`${label} must be between ${min} and ${max} characters`, 400);
    }

    return text;
};

const cleanIds = (value, label) => {
    const ids = value === undefined ? [] : value;

    if (!Array.isArray(ids) || ids.length > 20) {
        throw httpError(`${label} must be a list of up to 20 IDs`, 400);
    }

    if (!ids.every((id) => typeof id === 'string' && UUID_REGEX.test(id))) {
        throw httpError(`${label} contains an invalid ID`, 400);
    }

    return [...new Set(ids)];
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

const createEntity = async (investigation, access, user, data) => {
    requireContribute(investigation, access);

    if (!data || typeof data !== 'object') throw httpError('Nothing to save', 400);

    const name = cleanText(data.name, 'Name', 2, 200, true);
    const description = cleanText(data.description, 'Description', 0, 2000, false);

    if (!ENTITY_TYPES.includes(data.entityType)) {
        throw httpError(`Entity type must be one of: ${ENTITY_TYPES.join(', ')}`, 400);
    }

    const entity = await repository.createEntity(investigation.id, user.id, {
        name,
        entityType: data.entityType,
        description
    });

    await audit(investigation, user, 'entity.created', { entityId: entity.id, name });

    return entity;
};

const deleteEntity = async (investigation, access, user, entityId) => {
    requireContribute(investigation, access);

    const entity = await repository.findEntity(investigation.id, entityId);

    if (!entity) throw httpError('Entity not found', 404);

    if ((await repository.countRelationshipsForEntity(entityId)) > 0) {
        throw httpError('Delete this entity\u2019s relationships first', 409);
    }

    await repository.deleteEntity(entityId);

    await audit(investigation, user, 'entity.deleted', {
        entityId,
        name: entity.name
    });
};

const createRelationship = async (investigation, access, user, data) => {
    requireContribute(investigation, access);

    if (!data || typeof data !== 'object') throw httpError('Nothing to save', 400);

    const [fromId, toId] = [data.fromEntityId, data.toEntityId];

    if (![fromId, toId].every((id) => typeof id === 'string' && UUID_REGEX.test(id))) {
        throw httpError('fromEntityId and toEntityId must be valid IDs', 400);
    }

    if (fromId === toId) {
        throw httpError('An entity cannot be linked to itself', 400);
    }

    const relationshipType = cleanText(data.relationshipType, 'Relationship type', 2, 100, true);
    const description = cleanText(data.description, 'Description', 0, 2000, false);
    const evidenceIds = cleanIds(data.evidenceIds, 'evidenceIds');

    if ((await repository.countEntities(investigation.id, [fromId, toId])) !== 2) {
        throw httpError('Both entities must exist in this investigation', 404);
    }

    if ((await repository.countEvidence(investigation.id, evidenceIds)) !== evidenceIds.length) {
        throw httpError('Some evidence was not found in this investigation', 404);
    }

    const relationship = await repository.createRelationship(investigation.id, user.id, {
        fromEntityId: fromId,
        toEntityId: toId,
        relationshipType,
        description,
        evidenceIds
    });

    await audit(investigation, user, 'relationship.created', {
        relationshipId: relationship.id,
        relationshipType,
        evidenceCount: evidenceIds.length
    });

    return relationship;
};

const deleteRelationship = async (investigation, access, user, relationshipId) => {
    requireContribute(investigation, access);

    const relationship = await repository.findRelationship(investigation.id, relationshipId);

    if (!relationship) throw httpError('Relationship not found', 404);

    await repository.deleteRelationship(relationshipId);

    await audit(investigation, user, 'relationship.deleted', {
        relationshipId,
        relationshipType: relationship.relationship_type
    });
};

const listEntities = (investigation) => repository.listEntities(investigation.id);

const getGraph = async (investigation) => {
    const [entities, relationships] = await Promise.all([
        repository.listEntities(investigation.id),
        repository.listRelationships(investigation.id)
    ]);

    return {
        nodes: entities,
        edges: relationships.map((r) => ({
            ...r,
            status: r.evidence.length > 0 ? 'evidence_linked' : 'unverified'
        }))
    };
};

module.exports = {
    createEntity,
    listEntities,
    deleteEntity,
    createRelationship,
    deleteRelationship,
    getGraph
};