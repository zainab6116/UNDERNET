const express = require('express');
const controller = require('./timeline.controller');
const requireAuth = require('../../middleware/requireAuth');
const requireInvestigationAccess = require('../../middleware/requireInvestigationAccess');
const validateUuidParam = require('../../middleware/validateUuid');

const router = express.Router();

router.use(requireAuth);
router.param('investigationId', validateUuidParam);
router.param('eventId', validateUuidParam);

router.post(
    '/investigations/:investigationId/timeline',
    requireInvestigationAccess,
    controller.createEvent
);

router.get(
    '/investigations/:investigationId/timeline',
    requireInvestigationAccess,
    controller.listEvents
);

router.delete(
    '/investigations/:investigationId/timeline/:eventId',
    requireInvestigationAccess,
    controller.deleteEvent
);

module.exports = router;