
const express = require('express');
const authController = require('./auth.controller');
const requireAuth = require('../../middleware/requireAuth');
const authLimiter = require('../../middleware/rateLimiter');

const {
    validateSignup,
    validateLogin
} = require('../../middleware/validate');

const router = express.Router();

router.post('/signup', authLimiter, validateSignup, authController.signup);
router.post('/login', authLimiter, validateLogin, authController.login);

router.post('/logout', requireAuth, authController.logout);
router.get('/me', requireAuth, authController.getMe);

module.exports = router;
