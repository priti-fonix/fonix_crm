const prisma = require('../config/prisma');
const { Response } = require('../utils/response');
const { addCollaboratorsSchema, removeCollaboratorsSchema } = require('../validations/taskCollaboratorSchemas');

// @desc    Add collaborator(s) to task
// @route   POST /api/v1/tasks/:id/collaborators
// @access  Private (Project members only)
const addCollaborators = async (req, res) => {
  try {
    const { id } = req.params;
    const taskId = parseInt(id);
    
    // Validate request body
    const validatedData = addCollaboratorsSchema.parse(req.body);

    // Verify task exists and get project info
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        deleted: 0
      },
      select: {
        id: true,
        project_id: true,
        created_by: true
      }
    });

    if (!task) {
      return Response.error(res, 'Task not found', 404);
    }

    // Check if user is admin, task creator, or project member
    const isAdmin = req.user.is_admin;
    const isTaskCreator = task.created_by === req.user.id;
    
    let isProjectMember = false;
    if (task.project_id) {
      const assignment = await prisma.projectAssignment.findFirst({
        where: {
          project_id: task.project_id,
          user_id: req.user.id,
          deleted: 0
        }
      });
      isProjectMember = !!assignment;
    }

    if (!isAdmin && !isTaskCreator && !isProjectMember) {
      return Response.error(res, 'Not authorized to add collaborators to this task', 403);
    }

    // Verify all users exist
    const users = await prisma.user.findMany({
      where: {
        id: { in: validatedData.user_ids },
        deleted: 0
      }
    });

    if (users.length !== validatedData.user_ids.length) {
      return Response.error(res, 'One or more users not found', 404);
    }

    // Add collaborators (skip if already exists)
    const collaborators = [];
    for (const userId of validatedData.user_ids) {
      const existing = await prisma.taskCollaborator.findFirst({
        where: {
          task_id: taskId,
          user_id: userId,
          deleted: 0
        }
      });

      if (!existing) {
        const collaborator = await prisma.taskCollaborator.create({
          data: {
            task_id: taskId,
            user_id: userId
          },
          select: {
            id: true,
            task_id: true,
            user_id: true,
            added_at: true,
            created_at: true
          }
        });
        collaborators.push(collaborator);
      }
    }

    return Response.success(res, collaborators, `Successfully added ${collaborators.length} collaborator(s) to task`, 201);
  } catch (error) {
    console.error('Add collaborators error:', error);
    
    if (error.name === 'ZodError') {
      const errors = error.errors ? error.errors.map(err => ({
        field: err.path.join('.'),
        message: err.message
      })) : [{ field: 'unknown', message: error.message }];
      return Response.error(res, 'Validation failed', 400, errors);
    }
    
    return Response.error(res, 'Failed to add collaborators', 500, error.message);
  }
};

// @desc    Remove collaborator(s) from task
// @route   DELETE /api/v1/tasks/:id/collaborators
// @access  Private (Project members only)
const removeCollaborators = async (req, res) => {
  try {
    const { id } = req.params;
    const taskId = parseInt(id);
    
    // Validate request body
    const validatedData = removeCollaboratorsSchema.parse(req.body);

    // Verify task exists and get project info
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        deleted: 0
      },
      select: {
        id: true,
        project_id: true,
        created_by: true
      }
    });

    if (!task) {
      return Response.error(res, 'Task not found', 404);
    }

    // Check if user is admin, task creator, or project member
    const isAdmin = req.user.is_admin;
    const isTaskCreator = task.created_by === req.user.id;
    
    let isProjectMember = false;
    if (task.project_id) {
      const assignment = await prisma.projectAssignment.findFirst({
        where: {
          project_id: task.project_id,
          user_id: req.user.id,
          deleted: 0
        }
      });
      isProjectMember = !!assignment;
    }

    if (!isAdmin && !isTaskCreator && !isProjectMember) {
      return Response.error(res, 'Not authorized to remove collaborators from this task', 403);
    }

    // Soft delete collaborators
    const deletePromises = validatedData.user_ids.map(userId => 
      prisma.taskCollaborator.updateMany({
        where: {
          task_id: taskId,
          user_id: userId,
          deleted: 0
        },
        data: { deleted: 1 }
      })
    );

    await Promise.all(deletePromises);

    return Response.success(res, null, `Successfully removed ${validatedData.user_ids.length} collaborator(s) from task`);
  } catch (error) {
    console.error('Remove collaborators error:', error);
    
    if (error.name === 'ZodError') {
      const errors = error.errors ? error.errors.map(err => ({
        field: err.path.join('.'),
        message: err.message
      })) : [{ field: 'unknown', message: error.message }];
      return Response.error(res, 'Validation failed', 400, errors);
    }
    
    return Response.error(res, 'Failed to remove collaborators', 500, error.message);
  }
};

// @desc    Get all collaborators of a task
// @route   GET /api/v1/tasks/:id/collaborators
// @access  Private (Project members only)
const getTaskCollaborators = async (req, res) => {
  try {
    const { id } = req.params;
    const taskId = parseInt(id);

    // Verify task exists and get project info
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        deleted: 0
      },
      select: {
        id: true,
        project_id: true,
        created_by: true
      }
    });

    if (!task) {
      return Response.error(res, 'Task not found', 404);
    }

    // Check if user is admin, task creator, or project member
    const isAdmin = req.user.is_admin;
    const isTaskCreator = task.created_by === req.user.id;
    
    let isProjectMember = false;
    if (task.project_id) {
      const assignment = await prisma.projectAssignment.findFirst({
        where: {
          project_id: task.project_id,
          user_id: req.user.id,
          deleted: 0
        }
      });
      isProjectMember = !!assignment;
    }

    if (!isAdmin && !isTaskCreator && !isProjectMember) {
      return Response.error(res, 'Not authorized to view collaborators of this task', 403);
    }

    const collaborators = await prisma.taskCollaborator.findMany({
      where: {
        task_id: taskId,
        deleted: 0
      },
      select: {
        id: true,
        task_id: true,
        user_id: true,
        added_at: true,
        created_at: true,
        user: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true,
            user_type: true
          }
        }
      },
      orderBy: {
        created_at: 'desc'
      }
    });

    return Response.success(res, collaborators, 'Task collaborators retrieved successfully');
  } catch (error) {
    console.error('Get task collaborators error:', error);
    return Response.error(res, 'Failed to retrieve task collaborators', 500, error.message);
  }
};

module.exports = {
  addCollaborators,
  removeCollaborators,
  getTaskCollaborators
};