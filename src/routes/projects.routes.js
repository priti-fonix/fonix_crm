const express = require('express');
const router = express.Router();
const controller = require('../controllers/projects.controller');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth.middleware');

router.use(authenticateToken);

// All project routes require admin access
router.use(authorizeRoles());

router.get('/', controller.getAllProjects);

router.get('/:id', controller.getProjectById);

router.post('/', controller.createProject);

router.put('/:id', controller.updateProject);

router.delete('/:id', controller.deleteProject);

module.exports = router;