const express = require('express');
const router = express.Router();
const controller = require('../controllers/auth.controller');

// Public auth routes
router.post('/signup', controller.signup);
router.post('/login', controller.login);

// Token management (public — token is passed in body)
router.post('/refresh', controller.refresh);
router.post('/logout', controller.logout);

module.exports = router;