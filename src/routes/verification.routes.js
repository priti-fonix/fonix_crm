const express = require('express');
const router = express.Router();
const controller = require('../controllers/verification.controller');

router.post('/verify-email', controller.verifyEmail);
router.post('/resend', controller.resendVerification);

module.exports = router;
