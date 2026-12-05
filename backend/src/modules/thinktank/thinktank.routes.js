const express = require('express');
const controller = require('./thinktank.controller');
const requireAuth = require('../../middleware/requireAuth');
const requireInvestigationAccess = require('../../middleware/requireInvestigationAccess');
const validateUuidParam = require('../../middleware/validateUuid');

const router = express.Router();

router.use(requireAuth);
router.param('investigationId', validateUuidParam);
router.param('discussionId', validateUuidParam);

const base = '/investigations/:investigationId/discussions';

router.post(base, requireInvestigationAccess, controller.createDiscussion);
router.get(base, requireInvestigationAccess, controller.listDiscussions);
router.get(`${base}/:discussionId`, requireInvestigationAccess, controller.getDiscussion);
router.post(`${base}/:discussionId/posts`, requireInvestigationAccess, controller.createPost);

module.exports = router;