const express = require('express');
const router = express.Router();
const controller = require('../controllers/tasks.controller');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth.middleware');

router.use(authenticateToken);

router.get('/', controller.getAllTasks);

router.get('/:id', controller.getTaskById);


router.post('/', controller.createTask);


router.put('/:id', controller.updateTask);


router.patch('/:id/status', controller.updateTaskStatus);


router.delete('/:id', controller.deleteTask);

module.exports = router;