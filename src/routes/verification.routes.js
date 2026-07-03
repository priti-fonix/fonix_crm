const express = require('express');
const router = express.Router();
const controller = require('../controllers/verification.controller');

// Verification routes (public)
router.post('/verify-email', controller.verifyEmail);
router.post('/resend', controller.resendVerification);

// GET routes for testing
router.get('/verify-email', (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Verification endpoint is working',
    method: 'POST',
    body: { email: 'string' }
  });
});

router.get('/resend', (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Resend verification endpoint is working',
    method: 'POST',
    body: { email: 'string' }
  });
});

module.exports = router;
