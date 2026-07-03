const prisma = require('../config/prisma');
const { Response } = require('../utils/response');
const { createTaskSchema, updateTaskSchema, updateTaskStatusSchema } = require('../validations/taskSchemas');

// @desc    Get all tasks
// @route   GET /api/v1/tasks
// @access  Private (Admin, Staff)
const getAllTasks = async (req, res) => {
  try {
    const { status, priority, assigned_to } = req.query;
    
    const where = {
      deleted: 0,
      ...(status && { status }),
      ...(priority && { priority }),
      ...(assigned_to && { assigned_to: parseInt(assigned_to) }),
    };

    if (!req.user.is_admin) {
      where.OR = [
        { created_by: req.user.id },
        { assigned_to: req.user.id }
      ];
    }

    const tasks = await prisma.task.findMany({
      where,
      select: {
        id: true,
        title: true,
        description: true,
        status: true,
        priority: true,
        due_date: true,
        assigned_to: true,
        created_by: true,
        completed_at: true,
        created_at: true,
        updated_at: true,
      },
      orderBy: {
        created_at: 'desc'
      }
    });

    return Response.success(res, tasks, 'Tasks retrieved successfully');
  } catch (error) {
    console.error('Get tasks error:', error);
    return Response.error(res, 'Failed to retrieve tasks', 500, error.message);
  }
};

// @desc    Get task by ID
// @route   GET /api/v1/tasks/:id
// @access  Private
const getTaskById = async (req, res) => {
  try {
    const { id } = req.params;

    const task = await prisma.task.findFirst({
      where: {
        id: parseInt(id),
        deleted: 0
      },
      select: {
        id: true,
        title: true,
        description: true,
        status: true,
        priority: true,
        due_date: true,
        assigned_to: true,
        created_by: true,
        completed_at: true,
        created_at: true,
        updated_at: true,
      }
    });

    if (!task) {
      return Response.error(res, 'Task not found', 404);
    }

    return Response.success(res, task, 'Task retrieved successfully');
  } catch (error) {
    console.error('Get task error:', error);
    return Response.error(res, 'Failed to retrieve task', 500, error.message);
  }
};

// @desc    Create task
// @route   POST /api/v1/tasks
// @access  Private (Admin, Staff)
const createTask = async (req, res) => {
  try {
    // Validate request body
    const validatedData = createTaskSchema.parse(req.body);

    const task = await prisma.task.create({
      data: {
        ...validatedData,
        created_by: req.user.id,
        due_date: validatedData.due_date ? new Date(validatedData.due_date) : null,
      },
      select: {
        id: true,
        title: true,
        description: true,
        status: true,
        priority: true,
        due_date: true,
        assigned_to: true,
        created_by: true,
        completed_at: true,
        created_at: true,
        updated_at: true,
      }
    });

    return Response.success(res, task, 'Task created successfully', 201);
  } catch (error) {
    console.error('Create task error:', error);
    
    // Handle Zod validation errors
    if (error.name === 'ZodError') {
      const errors = error.errors ? error.errors.map(err => ({
        field: err.path.join('.'),
        message: err.message
      })) : [{ field: 'unknown', message: error.message }];
      return Response.error(res, 'Validation failed', 400, errors);
    }
    
    return Response.error(res, 'Failed to create task', 500, error.message);
  }
};

// @desc    Update task
// @route   PUT /api/v1/tasks/:id
// @access  Private (Admin, Assigner, Assignee)
const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    
    const existingTask = await prisma.task.findFirst({
      where: { id: parseInt(id), deleted: 0 },
      select: { created_by: true, assigned_to: true }
    });

    if (!existingTask) {
      return Response.error(res, 'Task not found', 404);
    }

    const userId = Number(req.user.id);
    const creatorId = Number(existingTask.created_by);
    const assigneeId = existingTask.assigned_to ? Number(existingTask.assigned_to) : null;
    const isAdmin = req.user.is_admin === true;

    if (userId !== creatorId && userId !== assigneeId && !isAdmin) {
      return Response.error(res, 'Not authorized to update this task', 403);
    }

    // Validate request body
    const validatedData = updateTaskSchema.parse(req.body);

    const updateData = {};
    if (validatedData.title) updateData.title = validatedData.title;
    if (validatedData.description !== undefined) updateData.description = validatedData.description;
    if (validatedData.status) updateData.status = validatedData.status;
    if (validatedData.priority) updateData.priority = validatedData.priority;
    if (validatedData.due_date) {
      updateData.due_date = new Date(validatedData.due_date);
    }
    if (validatedData.assigned_to !== undefined) {
      updateData.assigned_to = validatedData.assigned_to;
    }

    // Auto-set completed_at when status changes to completed
    if (validatedData.status === 'completed') {
      updateData.completed_at = new Date();
    }

    const task = await prisma.task.update({
      where: { id: parseInt(id) },
      data: updateData,
      select: {
        id: true,
        title: true,
        description: true,
        status: true,
        priority: true,
        due_date: true,
        assigned_to: true,
        created_by: true,
        completed_at: true,
        created_at: true,
        updated_at: true,
      }
    });

    return Response.success(res, task, 'Task updated successfully');
  } catch (error) {
    console.error('Update task error:', error);
    
    if (error.code === 'P2025') {
      return Response.error(res, 'Task not found', 404);
    }
    
    if (error.name === 'ZodError') {
      const errors = error.errors ? error.errors.map(err => ({
        field: err.path.join('.'),
        message: err.message
      })) : [{ field: 'unknown', message: error.message }];
      return Response.error(res, 'Validation failed', 400, errors);
    }
    
    return Response.error(res, 'Failed to update task', 500, error.message);
  }
};

// @desc    Update task status
// @route   PATCH /api/v1/tasks/:id/status
// @access  Private (Admin, Assigner, Assignee)
const updateTaskStatus = async (req, res) => {
  try {
    const { id } = req.params;
    
    const existingTask = await prisma.task.findFirst({
      where: { id: parseInt(id), deleted: 0 },
      select: { created_by: true, assigned_to: true }
    });

    if (!existingTask) {
      return Response.error(res, 'Task not found', 404);
    }

    const userId = Number(req.user.id);
    const creatorId = Number(existingTask.created_by);
    const assigneeId = existingTask.assigned_to ? Number(existingTask.assigned_to) : null;
    const isAdmin = req.user.is_admin === true;

    if (userId !== creatorId && userId !== assigneeId && !isAdmin) {
      return Response.error(res, 'Not authorized to update task status', 403);
    }

    // Validate request body
    const validatedData = updateTaskStatusSchema.parse(req.body);

    const updateData = {
      status: validatedData.status,
    };

    // Auto-set completed_at when status changes to completed
    if (validatedData.status === 'completed') {
      updateData.completed_at = new Date();
    } else {
      updateData.completed_at = null;
    }

    const task = await prisma.task.update({
      where: { id: parseInt(id) },
      data: updateData,
      select: {
        id: true,
        title: true,
        description: true,
        status: true,
        priority: true,
        due_date: true,
        assigned_to: true,
        created_by: true,
        completed_at: true,
        created_at: true,
        updated_at: true,
      }
    });

    return Response.success(res, task, 'Task status updated successfully');
  } catch (error) {
    console.error('Update task status error:', error);
    
    if (error.code === 'P2025') {
      return Response.error(res, 'Task not found', 404);
    }
    
    if (error.name === 'ZodError') {
      const errors = error.errors ? error.errors.map(err => ({
        field: err.path.join('.'),
        message: err.message
      })) : [{ field: 'unknown', message: error.message }];
      return Response.error(res, 'Validation failed', 400, errors);
    }
    
    return Response.error(res, 'Failed to update task status', 500, error.message);
  }
};

// @desc    Delete task (soft delete)
// @route   DELETE /api/v1/tasks/:id
// @access  Private (Admin, Creator)
const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if user is admin, task creator, or assignee
    const task = await prisma.task.findFirst({
      where: {
        id: parseInt(id),
        deleted: 0
      },
      select: {
        id: true,
        created_by: true,
        assigned_to: true,
      }
    });

    if (!task) {
      return Response.error(res, 'Task not found', 404);
    }

    if (req.user.id !== task.created_by && req.user.id !== task.assigned_to && !req.user.is_admin) {
      return Response.error(res, 'Not authorized to delete this task', 403);
    }

    await prisma.task.update({
      where: { id: parseInt(id) },
      data: { deleted: 1 }
    });

    return Response.success(res, null, 'Task deleted successfully');
  } catch (error) {
    console.error('Delete task error:', error);
    
    if (error.code === 'P2025') {
      return Response.error(res, 'Task not found', 404);
    }
    
    return Response.error(res, 'Failed to delete task', 500, error.message);
  }
};

module.exports = {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask
};