const express = require('express');
const router = express.Router();

// Route imports
const usersRoutes = require('./users.routes');
const verificationRoutes = require('./verification.routes');
const authRoutes = require('./auth.routes');
const tasksRoutes = require('./tasks.routes');

// Mount routes
router.use('/users', usersRoutes);
router.use('/verification', verificationRoutes);
router.use('/auth', authRoutes);
router.use('/tasks', tasksRoutes);

module.exports = router;