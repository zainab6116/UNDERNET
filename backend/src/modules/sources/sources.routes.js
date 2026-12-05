const express = require('express');
const controller = require('./sources.controller');
const requireAuth = require('../../middleware/requireAuth');
const requireInvestigationAccess = require('../../middleware/requireInvestigationAccess');
const validateUuidParam = require('../../middleware/validateUuid');

const router = express.Router();

router.use(requireAuth);
router.param('investigationId', validateUuidParam);

router.post(
    '/investigations/:investigationId/sources',
    requireInvestigationAccess,
    controller.createSource
);

router.get(
    '/investigations/:investigationId/sources',
    requireInvestigationAccess,
    controller.listSources
);

module.exports = router;