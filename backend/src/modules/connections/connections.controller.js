const service = require('./connections.service');

const ctx = (req) => [req.investigation, req.investigationAccess, req.user];

const createEntity = async (req, res, next) => {
    try {
        const entity = await service.createEntity(...ctx(req), req.body);
        res.status(201).json({ status: 'success', message: 'Entity created successfully', entity });
    } catch (error) {
        next(error);
    }
};

const listEntities = async (req, res, next) => {
    try {
        const entities = await service.listEntities(req.investigation);
        res.status(200).json({ status: 'success', entities });
    } catch (error) {
        next(error);
    }
};

const deleteEntity = async (req, res, next) => {
    try {
        await service.deleteEntity(...ctx(req), req.params.entityId);
        res.status(200).json({ status: 'success', message: 'Entity deleted successfully' });
    } catch (error) {
        next(error);
    }
};

const createRelationship = async (req, res, next) => {
    try {
        const relationship = await service.createRelationship(...ctx(req), req.body);
        res.status(201).json({
            status: 'success',
            message: 'Relationship created successfully',
            relationship
        });
    } catch (error) {
        next(error);
    }
};

const deleteRelationship = async (req, res, next) => {
    try {
        await service.deleteRelationship(...ctx(req), req.params.relationshipId);
        res.status(200).json({ status: 'success', message: 'Relationship deleted successfully' });
    } catch (error) {
        next(error);
    }
};

const getGraph = async (req, res, next) => {
    try {
        const graph = await service.getGraph(req.investigation);
        res.status(200).json({ status: 'success', graph });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createEntity,
    listEntities,
    deleteEntity,
    createRelationship,
    deleteRelationship,
    getGraph
};