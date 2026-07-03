const express = require('express');
const router = express.Router();
const controller = require('../controllers/projectAssignments.controller');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth.middleware');

router.use(authenticateToken);
router.use(authorizeRoles());

// Assign user(s) to project
router.post('/:id/assign', controller.assignUserToProject);

// Remove user(s) from project
router.delete('/:id/assign', controller.removeUserFromProject);

// Get all assignments for a project
router.get('/:id/assignments', controller.getProjectAssignments);

module.exports = router;