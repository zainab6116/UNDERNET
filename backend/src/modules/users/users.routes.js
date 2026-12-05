
const express = require('express');
const usersController = require('./users.controller');
const requireAuth = require('../../middleware/requireAuth');

const router = express.Router();

router.use(requireAuth);

router.get('/profile', usersController.getProfile);
router.patch('/profile', usersController.updateProfile);

module.exports = router;
