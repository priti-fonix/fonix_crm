const express = require('express');
const router = express.Router();
const controller = require('../controllers/tasks.controller');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth.middleware');

// All routes require authentication
router.use(authenticateToken);

// Get all tasks - Admin and Staff only
router.get('/', authorizeRoles('staff', 'lead'), controller.getAllTasks);

// Get task by ID - all authenticated users
router.get('/:id', controller.getTaskById);

// Create task - Admin and Staff only
router.post('/', authorizeRoles('admin', 'staff'), controller.createTask);

// Update task - all authenticated users (creator or admin)
router.put('/:id', controller.updateTask);

// Update task status - all authenticated users
router.patch('/:id/status', controller.updateTaskStatus);

// Delete task - Admin and Creator only
router.delete('/:id', controller.delete);

module.exports = router;