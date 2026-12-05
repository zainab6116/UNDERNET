const express = require('express');
const controller = require('./insights.controller');
const requireAuth = require('../../middleware/requireAuth');
const requireInvestigationAccess = require('../../middleware/requireInvestigationAccess');
const validateUuidParam = require('../../middleware/validateUuid');

const router = express.Router();

router.use(requireAuth);
router.param('orgId', validateUuidParam);
router.param('investigationId', validateUuidParam);

const inv = '/investigations/:investigationId';

router.get('/organizations/:orgId/stats', controller.stats);
router.get('/reviews/mine', controller.myReviews);
router.get(`${inv}/activity`, requireInvestigationAccess, controller.activity);
router.get(`${inv}/search`, requireInvestigationAccess, controller.search);
router.get(`${inv}/gaps`, requireInvestigationAccess, controller.gaps);

module.exports = router;