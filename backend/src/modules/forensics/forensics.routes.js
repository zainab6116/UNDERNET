const express = require('express');
const controller = require('./forensics.controller');
const requireAuth = require('../../middleware/requireAuth');
const requireInvestigationAccess = require('../../middleware/requireInvestigationAccess');
const validateUuidParam = require('../../middleware/validateUuid');

const router = express.Router();

router.use(requireAuth);
router.param('investigationId', validateUuidParam);
router.param('evidenceId', validateUuidParam);
router.param('versionId', validateUuidParam);

const inv = '/investigations/:investigationId';

router.get(
    `${inv}/evidence/:evidenceId/versions/:versionId/verify`,
    requireInvestigationAccess,
    controller.verify
);
router.get(`${inv}/replay`, requireInvestigationAccess, controller.replay);
router.post(`${inv}/citations/resolve`, requireInvestigationAccess, controller.citations);
router.get(`${inv}/duplicates`, requireInvestigationAccess, controller.duplicates);
router.get(`${inv}/casefile`, requireInvestigationAccess, controller.casefile);

module.exports = router;