const express = require('express');
const controller = require('./members.controller');
const requireAuth = require('../../middleware/requireAuth');
const requireInvestigationAccess = require('../../middleware/requireInvestigationAccess');
const validateUuidParam = require('../../middleware/validateUuid');

const router = express.Router();

router.use(requireAuth);
router.param('investigationId', validateUuidParam);
router.param('userId', validateUuidParam);

const base = '/investigations/:investigationId/members';

router.get(base, requireInvestigationAccess, controller.listMembers);
router.post(base, requireInvestigationAccess, controller.addMember);
router.patch(`${base}/:userId`, requireInvestigationAccess, controller.changeRole);
router.delete(`${base}/:userId`, requireInvestigationAccess, controller.removeMember);

module.exports = router;