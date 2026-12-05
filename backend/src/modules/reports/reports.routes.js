const express = require('express');
const controller = require('./reports.controller');
const requireAuth = require('../../middleware/requireAuth');
const requireInvestigationAccess = require('../../middleware/requireInvestigationAccess');
const validateUuidParam = require('../../middleware/validateUuid');

const router = express.Router();

router.use(requireAuth);
router.param('investigationId', validateUuidParam);
router.param('reportId', validateUuidParam);

const base = '/investigations/:investigationId/reports';

router.post(base, requireInvestigationAccess, controller.createReport);
router.get(base, requireInvestigationAccess, controller.listReports);
router.get(`${base}/:reportId`, requireInvestigationAccess, controller.getReport);
router.patch(`${base}/:reportId`, requireInvestigationAccess, controller.updateReport);
router.post(`${base}/:reportId/finalize`, requireInvestigationAccess, controller.finalizeReport);

module.exports = router;