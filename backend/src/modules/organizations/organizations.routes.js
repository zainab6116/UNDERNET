const validateUuidParam = require('../../middleware/validateUuid');
const express = require('express');
const organizationsController = require('./organizations.controller');
const requireAuth = require('../../middleware/requireAuth');
const { validateOrganization } = require('../../middleware/validate');

const router = express.Router();

router.use(requireAuth);
router.param('id', validateUuidParam);
router.param('userId', validateUuidParam);
router.post('/', validateOrganization, organizationsController.createOrganization);
router.get('/', organizationsController.getOrganizations);
router.post('/:id/members', organizationsController.addMember);
router.get('/:id', organizationsController.getOrganization);
router.get('/:id/members', organizationsController.getOrganizationMembers);
router.patch('/:id/members/:userId/role', organizationsController.changeMemberRole);
router.delete('/:id/members/:userId', organizationsController.removeMember);

module.exports = router;