const express = require('express');
const router = express.Router();
const controller = require('../controllers/users.controller');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth.middleware');

// All routes require authentication
router.use(authenticateToken);

// Get all users - admin only
router.get('/', authorizeRoles(), controller.getAll);

// Get user by ID - all authenticated users
router.get('/:id', controller.getById);

// Create user - staff and admin only
router.post('/', authorizeRoles('admin', 'lead'), controller.create);

// Update user - all authenticated users (can update themselves) or admin
router.put('/:id', controller.update);

// Delete user - admin only
router.delete('/:id', authorizeRoles('admin', 'lead'), controller.delete);

module.exports = router;
