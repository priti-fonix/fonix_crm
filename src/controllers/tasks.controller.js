const prisma = require('../config/prisma');
const { Response } = require('../utils/response');
const { createTaskSchema, updateTaskSchema, updateTaskStatusSchema } = require('../validations/taskSchemas');

// Helper function to check if user can access task
const checkTaskAccess = async (userId, taskId, isAdmin) => {
  const task = await prisma.task.findFirst({
    where: { id: taskId, deleted: 0 },
    select: { id: true, created_by: true, assigned_to: true, project_id: true }
  });

  if (!task) return { authorized: false, task: null };

  // Admin has full access
  if (isAdmin) return { authorized: true, task };

  // Check if user is task creator or assignee
  if (task.created_by === userId || task.assigned_to === userId) {
    return { authorized: true, task };
  }

  // Check if user is project member
  if (task.project_id) {
    const assignment = await prisma.projectAssignment.findFirst({
      where: {
        project_id: task.project_id,
        user_id: userId,
        deleted: 0
      }
    });

    if (assignment) {
      return { authorized: true, task };
    }
  }

  return { authorized: false, task };
};

// @desc    Get all tasks
// @route   GET /api/v1/tasks
// @access  Private (Admin, Staff, Project members)
const getAllTasks = async (req, res) => {
  try {
    const { status, priority, assigned_to, project_id } = req.query;
    
    const where = {
      deleted: 0,
      ...(status && { status }),
      ...(priority && { priority }),
      ...(assigned_to && { assigned_to: parseInt(assigned_to) }),
      ...(project_id && { project_id: parseInt(project_id) }),
    };

    // If not admin, filter by accessible tasks
    if (!req.user.is_admin) {
      // Get projects user is assigned to
      const projectAssignments = await prisma.projectAssignment.findMany({
        where: {
          user_id: req.user.id,
          deleted: 0
        },
        select: { project_id: true }
      });

      const projectIds = projectAssignments.map(pa => pa.project_id);

      where.OR = [
        { created_by: req.user.id },
        { assigned_to: req.user.id },
        { project_id: { in: projectIds } }
      ];
    }

    const tasks = await prisma.task.findMany({
      where,
      select: {
        id: true,
        project_id: true,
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
    const taskId = parseInt(id);

    const { authorized, task } = await checkTaskAccess(req.user.id, taskId, req.user.is_admin);

    if (!authorized || !task) {
      return Response.error(res, 'Not authorized to view this task or task not found', 403);
    }

    const fullTask = await prisma.task.findFirst({
      where: { id: taskId, deleted: 0 },
      select: {
        id: true,
        project_id: true,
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

    return Response.success(res, fullTask, 'Task retrieved successfully');
  } catch (error) {
    console.error('Get task error:', error);
    return Response.error(res, 'Failed to retrieve task', 500, error.message);
  }
};

// @desc    Create task
// @route   POST /api/v1/tasks
// @access  Private (Admin, Project members)
const createTask = async (req, res) => {
  try {
    // Validate request body
    const validatedData = createTaskSchema.parse(req.body);

    // If project_id is provided, verify user is assigned to that project
    if (validatedData.project_id) {
      const project = await prisma.project.findUnique({
        where: { id: validatedData.project_id }
      });

      if (!project || project.deleted === 1) {
        return Response.error(res, 'Project not found', 404);
      }

      // Check if user is admin or project member
      const isAdmin = req.user.is_admin;
      const isProjectMember = await prisma.projectAssignment.findFirst({
        where: {
          project: {
  connect: {
    id: validatedData.project_id
  }
},
          user_id: req.user.id,
          deleted: 0
        }
      });

      if (!isAdmin && !isProjectMember) {
        return Response.error(res, 'Not authorized to create tasks in this project', 403);
      }
    }

    const task = await prisma.task.create({
      data: {
        title: validatedData.title,
        description: validatedData.description || null,
        status: validatedData.status || 'pending',
        priority: validatedData.priority || 'medium',
        due_date: validatedData.due_date ? new Date(validatedData.due_date) : null,
        project: {
  connect: {
    id: validatedData.project_id
  }
} ? validatedData.project_id :null ,
        assigned_to: validatedData.assigned_to || null,
        created_by: req.user.id,
      },
      select: {
        id: true,
        project_id: true,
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
// @access  Private (Admin, Creator, Assignee, Project members)
const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const taskId = parseInt(id);

    const { authorized, task } = await checkTaskAccess(req.user.id, taskId, req.user.is_admin);

    if (!authorized || !task) {
      return Response.error(res, 'Not authorized to update this task or task not found', 403);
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
    if (validatedData.project_id !== undefined) {
      // Verify project exists if project_id is being updated
      if (validatedData.project_id) {
        const project = await prisma.project.findUnique({
          where: { id: validatedData.project_id }
        });
        if (!project || project.deleted === 1) {
          return Response.error(res, 'Project not found', 404);
        }
      }
      updateData.project_id = validatedData.project_id || null;
    }

    // Auto-set completed_at when status changes to completed
    if (validatedData.status === 'completed') {
      updateData.completed_at = new Date();
    }

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: updateData,
      select: {
        id: true,
        project_id: true,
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

    return Response.success(res, updatedTask, 'Task updated successfully');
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
// @access  Private (Admin, Creator, Assignee, Project members)
const updateTaskStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const taskId = parseInt(id);

    const { authorized, task } = await checkTaskAccess(req.user.id, taskId, req.user.is_admin);

    if (!authorized || !task) {
      return Response.error(res, 'Not authorized to update task status or task not found', 403);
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

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: updateData,
      select: {
        id: true,
        project_id: true,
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

    return Response.success(res, updatedTask, 'Task status updated successfully');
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
// @access  Private (Admin, Creator, Assignee, Project members)
const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    const taskId = parseInt(id);

    const { authorized } = await checkTaskAccess(req.user.id, taskId, req.user.is_admin);

    if (!authorized) {
      return Response.error(res, 'Not authorized to delete this task or task not found', 403);
    }

    await prisma.task.update({
      where: { id: taskId },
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