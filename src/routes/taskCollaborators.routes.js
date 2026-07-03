const express = require('express');
const router = express.Router();
const controller = require('../controllers/taskCollaborators.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');

router.use(authenticateToken);

// Add collaborators to task
router.post('/:id/collaborators', controller.addCollaborators);

// Remove collaborators from task
router.delete('/:id/collaborators', controller.removeCollaborators);

// Get all collaborators of a task
router.get('/:id/collaborators', controller.getTaskCollaborators);

module.exports = router;