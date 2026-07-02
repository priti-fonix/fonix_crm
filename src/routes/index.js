const express = require('express');
const router = express.Router();

// Route imports
const usersRoutes = require('./users.routes');
const verificationRoutes = require('./verification.routes');

// Mount routes
router.use('/users', usersRoutes);
router.use('/verification', verificationRoutes);

module.exports = router;