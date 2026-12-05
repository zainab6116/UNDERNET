const express = require('express');
const controller = require('./reviews.controller');
const requireAuth = require('../../middleware/requireAuth');
const requireInvestigationAccess = require('../../middleware/requireInvestigationAccess');
const validateUuidParam = require('../../middleware/validateUuid');

const router = express.Router();

router.use(requireAuth);
router.param('investigationId', validateUuidParam);
router.param('reviewId', validateUuidParam);

const base = '/investigations/:investigationId/reviews';

router.post(base, requireInvestigationAccess, controller.requestReview);
router.get(base, requireInvestigationAccess, controller.listReviews);
router.get(`${base}/:reviewId`, requireInvestigationAccess, controller.getReview);
router.post(`${base}/:reviewId/decision`, requireInvestigationAccess, controller.decideReview);

module.exports = router;