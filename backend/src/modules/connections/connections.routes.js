const express = require('express');
const controller = require('./connections.controller');
const requireAuth = require('../../middleware/requireAuth');
const requireInvestigationAccess = require('../../middleware/requireInvestigationAccess');
const validateUuidParam = require('../../middleware/validateUuid');

const router = express.Router();

router.use(requireAuth);
router.param('investigationId', validateUuidParam);
router.param('entityId', validateUuidParam);
router.param('relationshipId', validateUuidParam);

const base = '/investigations/:investigationId';

router.post(`${base}/entities`, requireInvestigationAccess, controller.createEntity);
router.get(`${base}/entities`, requireInvestigationAccess, controller.listEntities);
router.delete(`${base}/entities/:entityId`, requireInvestigationAccess, controller.deleteEntity);

router.post(`${base}/relationships`, requireInvestigationAccess, controller.createRelationship);
router.delete(
    `${base}/relationships/:relationshipId`,
    requireInvestigationAccess,
    controller.deleteRelationship
);

router.get(`${base}/graph`, requireInvestigationAccess, controller.getGraph);

module.exports = router;