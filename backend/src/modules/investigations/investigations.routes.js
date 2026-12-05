const express = require('express');
const controller = require('./investigations.controller');
const requireAuth = require('../../middleware/requireAuth');
const requireInvestigationAccess = require('../../middleware/requireInvestigationAccess');
const validateUuidParam = require('../../middleware/validateUuid');

const router = express.Router();

router.use(requireAuth);
router.param('orgId', validateUuidParam);
router.param('investigationId', validateUuidParam);

router.post('/organizations/:orgId/investigations', controller.createInvestigation);
router.get('/organizations/:orgId/investigations', controller.listInvestigations);

router.get(
    '/investigations/:investigationId',
    requireInvestigationAccess,
    controller.getInvestigation
);

router.patch(
    '/investigations/:investigationId',
    requireInvestigationAccess,
    controller.updateInvestigation
);

module.exports = router;