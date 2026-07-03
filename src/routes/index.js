const express = require('express');
const router = express.Router();

// Route imports
const usersRoutes = require('./users.routes');
const verificationRoutes = require('./verification.routes');
const authRoutes = require('./auth.routes');
const tasksRoutes = require('./tasks.routes');
const projectsRoutes = require('./projects.routes');
const projectAssignmentsRoutes = require('./projectAssignments.routes');
const taskCollaboratorsRoutes = require('./taskCollaborators.routes');
const projectTasksRoutes = require('./projectTasks.routes');

// Mount routes
router.use('/users', usersRoutes);
router.use('/verification', verificationRoutes);
router.use('/auth', authRoutes);
router.use('/tasks', tasksRoutes);
router.use('/tasks', taskCollaboratorsRoutes);
router.use('/projects', projectsRoutes);
router.use('/projects', projectAssignmentsRoutes);
router.use('/projects', projectTasksRoutes);

module.exports = router;
