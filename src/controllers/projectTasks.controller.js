const prisma = require('../config/prisma');
const { Response } = require('../utils/response');
const { createProjectTaskSchema, updateProjectTaskSchema, updateProjectTaskStatusSchema } = require('../validations/projectTaskSchemas');

// Helper function to check if user is assigned to a project
const checkProjectAssignment = async (userId, projectId, isAdmin) => {
  if (isAdmin) return true;
  
  const assignment = await prisma.projectAssignment.findFirst({
    where: {
      project_id: projectId,
      user_id: userId,
      deleted: 0
    }
  });
  
  return !!assignment;
};

// Helper function to verify collaborators are project members
const verifyProjectMembers = async (projectId, userIds) => {
  if (!userIds || userIds.length === 0) return { valid: true, invalidUsers: [] };
  
  const assignments = await prisma.projectAssignment.findMany({
    where: {
      project_id: projectId,
      user_id: { in: userIds },
      deleted: 0
    },
    select: { user_id: true }
  });
  
  const assignedUserIds = assignments.map(a => a.user_id);
  const invalidUsers = userIds.filter(id => !assignedUserIds.includes(id));
  
  return { valid: invalidUsers.length === 0, invalidUsers };
};

// Helper function to check if user can access task in project context
const checkProjectTaskAccess = async (userId, taskId, isAdmin) => {
  const task = await prisma.task.findFirst({
    where: { id: taskId, deleted: 0 },
    select: { 
      id: true, 
      created_by: true, 
      assigned_to: true, 
      project_id: true 
    }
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

// Helper function to add collaborators to task
const addCollaboratorsToTask = async (taskId, collaboratorIds) => {
  const collaborators = [];
  
  for (const userId of collaboratorIds) {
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
        }
      });
      collaborators.push(collaborator);
    }
  }
  
  return collaborators;
};

// @desc    Get all tasks for a specific project
// @route   GET /api/v1/projects/:projectId/tasks
// @access  Private (Project members only)
const getProjectTasks = async (req, res) => {
  try {
    const { projectId } = req.params;
    const parsedProjectId = parseInt(projectId);
    const { status, priority, assigned_to } = req.query;

    // Verify project exists
    const project = await prisma.project.findUnique({
      where: { id: parsedProjectId }
    });

    if (!project || project.deleted === 1) {
      return Response.error(res, 'Project not found', 404);
    }

    // Check if user is assigned to this project or is admin
    const isProjectMember = await checkProjectAssignment(req.user.id, parsedProjectId, req.user.is_admin);
    
    if (!isProjectMember) {
      return Response.error(res, 'Not authorized to view tasks in this project', 403);
    }

    const where = {
      project_id: parsedProjectId,
      deleted: 0,
      ...(status && { status }),
      ...(priority && { priority }),
      ...(assigned_to && { assigned_to: parseInt(assigned_to) }),
    };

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

    // Fetch collaborators for each task
    const tasksWithCollaborators = await Promise.all(
      tasks.map(async (task) => {
        const collaborators = await prisma.taskCollaborator.findMany({
          where: {
            task_id: task.id,
            deleted: 0
          },
          select: {
            user_id: true,
            user: {
              select: {
                id: true,
                first_name: true,
                last_name: true,
                email: true
              }
            }
          }
        });
        
        return {
          ...task,
          collaborators: collaborators.map(c => c.user)
        };
      })
    );

    return Response.success(res, tasksWithCollaborators, 'Project tasks retrieved successfully');
  } catch (error) {
    console.error('Get project tasks error:', error);
    return Response.error(res, 'Failed to retrieve project tasks', 500, error.message);
  }
};

// @desc    Get a specific task by ID within a project
// @route   GET /api/v1/projects/:projectId/tasks/:taskId
// @access  Private (Project members only)
const getProjectTaskById = async (req, res) => {
  try {
    const { projectId, taskId } = req.params;
    const parsedProjectId = parseInt(projectId);
    const parsedTaskId = parseInt(taskId);

    // Verify project exists
    const project = await prisma.project.findUnique({
      where: { id: parsedProjectId }
    });

    if (!project || project.deleted === 1) {
      return Response.error(res, 'Project not found', 404);
    }

    // Check if user is assigned to this project or is admin
    const isProjectMember = await checkProjectAssignment(req.user.id, parsedProjectId, req.user.is_admin);
    
    if (!isProjectMember) {
      return Response.error(res, 'Not authorized to view tasks in this project', 403);
    }

    // Get the task
    const task = await prisma.task.findFirst({
      where: { 
        id: parsedTaskId, 
        project_id: parsedProjectId,
        deleted: 0 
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

    if (!task) {
      return Response.error(res, 'Task not found in this project', 404);
    }

    // Get collaborators
    const collaborators = await prisma.taskCollaborator.findMany({
      where: {
        task_id: parsedTaskId,
        deleted: 0
      },
      select: {
        id: true,
        user_id: true,
        user: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true,
            user_type: true
          }
        }
      }
    });

    return Response.success(res, { ...task, collaborators }, 'Project task retrieved successfully');
  } catch (error) {
    console.error('Get project task by ID error:', error);
    return Response.error(res, 'Failed to retrieve project task', 500, error.message);
  }
};

// @desc    Create task within a project
// @route   POST /api/v1/projects/:projectId/tasks
// @access  Private (Project members only)
const createProjectTask = async (req, res) => {
  try {
    const { projectId } = req.params;
    const parsedProjectId = parseInt(projectId);

    // Verify project exists
    const project = await prisma.project.findUnique({
      where: { id: parsedProjectId }
    });

    if (!project || project.deleted === 1) {
      return Response.error(res, 'Project not found', 404);
    }

    // Check if user is assigned to this project or is admin
    const isProjectMember = await checkProjectAssignment(req.user.id, parsedProjectId, req.user.is_admin);
    
    if (!isProjectMember) {
      return Response.error(res, 'Not authorized to create tasks in this project', 403);
    }

    // Validate request body
    const validatedData = createProjectTaskSchema.parse(req.body);

    // Create task
    const task = await prisma.task.create({
      data: {
        project_id: parsedProjectId,
        title: validatedData.title,
        description: validatedData.description || null,
        status: validatedData.status,
        priority: validatedData.priority,
        due_date: validatedData.due_date ? new Date(validatedData.due_date) : null,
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

    // Add collaborators if provided
    let addedCollaborators = [];
    if (validatedData.collaborator_ids && validatedData.collaborator_ids.length > 0) {
      const { valid, invalidUsers } = await verifyProjectMembers(parsedProjectId, validatedData.collaborator_ids);
      
      if (!valid) {
        return Response.error(res, `The following users are not project members: ${invalidUsers.join(', ')}`, 403);
      }
      
      addedCollaborators = await addCollaboratorsToTask(task.id, validatedData.collaborator_ids);
    }

    return Response.success(res, { ...task, collaborators: addedCollaborators.map(c => c.user) }, 'Task created successfully', 201);
  } catch (error) {
    console.error('Create project task error:', error);
    
    if (error.name === 'ZodError') {
      const errors = error.errors ? error.errors.map(err => ({
        field: err.path.join('.'),
        message: err.message
      })) : [{ field: 'unknown', message: error.message }];
      return Response.error(res, 'Validation failed', 400, errors);
    }
    
    if (error.code === 'P2003') {
      return Response.error(res, 'Invalid foreign key reference', 400);
    }
    
    return Response.error(res, 'Failed to create task', 500, error.message);
  }
};

// @desc    Update task within a project
// @route   PUT /api/v1/projects/:projectId/tasks/:taskId
// @access  Private (Project members only)
const updateProjectTask = async (req, res) => {
  try {
    const { projectId, taskId } = req.params;
    const parsedProjectId = parseInt(projectId);
    const parsedTaskId = parseInt(taskId);

    // Verify project exists
    const project = await prisma.project.findUnique({
      where: { id: parsedProjectId }
    });

    if (!project || project.deleted === 1) {
      return Response.error(res, 'Project not found', 404);
    }

    // Check if user is assigned to this project or is admin
    const isProjectMember = await checkProjectAssignment(req.user.id, parsedProjectId, req.user.is_admin);
    
    if (!isProjectMember) {
      return Response.error(res, 'Not authorized to update tasks in this project', 403);
    }

    // Check if user can access the task
    const { authorized, task } = await checkProjectTaskAccess(req.user.id, parsedTaskId, req.user.is_admin);

    if (!authorized || !task) {
      return Response.error(res, 'Not authorized to update this task or task not found', 403);
    }

    // Validate request body
    const validatedData = updateProjectTaskSchema.parse(req.body);

    const updateData = {};
    if (validatedData.title) updateData.title = validatedData.title;
    if (validatedData.description !== undefined) updateData.description = validatedData.description;
    if (validatedData.status) {
      updateData.status = validatedData.status;
      if (validatedData.status === 'completed') {
        updateData.completed_at = new Date();
      }
    }
    if (validatedData.priority) updateData.priority = validatedData.priority;
    if (validatedData.due_date) {
      updateData.due_date = new Date(validatedData.due_date);
    }
    if (validatedData.assigned_to !== undefined) {
      updateData.assigned_to = validatedData.assigned_to;
    }

    const updatedTask = await prisma.task.update({
      where: { id: parsedTaskId },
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

    // Update collaborators if provided
    let updatedCollaborators = null;
    if (validatedData.collaborator_ids !== undefined) {
      // First, remove all existing collaborators
      await prisma.taskCollaborator.updateMany({
        where: {
          task_id: parsedTaskId,
          deleted: 0
        },
        data: { deleted: 1 }
      });

      // Then add new collaborators only if array is not empty
      if (validatedData.collaborator_ids && validatedData.collaborator_ids.length > 0) {
        const { valid, invalidUsers } = await verifyProjectMembers(parsedProjectId, validatedData.collaborator_ids);
        
        if (!valid) {
          return Response.error(res, `The following users are not project members: ${invalidUsers.join(', ')}`, 403);
        }
        
        updatedCollaborators = await addCollaboratorsToTask(parsedTaskId, validatedData.collaborator_ids);
      }
    }

    return Response.success(res, { ...updatedTask, collaborators: updatedCollaborators?.map(c => c.user) || [] }, 'Task updated successfully');
  } catch (error) {
    console.error('Update project task error:', error);
    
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

// @desc    Update task status within a project
// @route   PATCH /api/v1/projects/:projectId/tasks/:taskId/status
// @access  Private (Project members only)
const updateProjectTaskStatus = async (req, res) => {
  try {
    const { projectId, taskId } = req.params;
    const parsedProjectId = parseInt(projectId);
    const parsedTaskId = parseInt(taskId);

    // Verify project exists
    const project = await prisma.project.findUnique({
      where: { id: parsedProjectId }
    });

    if (!project || project.deleted === 1) {
      return Response.error(res, 'Project not found', 404);
    }

    // Check if user is assigned to this project or is admin
    const isProjectMember = await checkProjectAssignment(req.user.id, parsedProjectId, req.user.is_admin);
    
    if (!isProjectMember) {
      return Response.error(res, 'Not authorized to update tasks in this project', 403);
    }

    // Check if user can access the task
    const { authorized, task } = await checkProjectTaskAccess(req.user.id, parsedTaskId, req.user.is_admin);

    if (!authorized || !task) {
      return Response.error(res, 'Not authorized to update task status or task not found', 403);
    }

    // Validate request body
    const validatedData = updateProjectTaskStatusSchema.parse(req.body);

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
      where: { id: parsedTaskId },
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
    console.error('Update project task status error:', error);
    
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

// @desc    Delete task within a project (soft delete)
// @route   DELETE /api/v1/projects/:projectId/tasks/:taskId
// @access  Private (Project members only)
const deleteProjectTask = async (req, res) => {
  try {
    const { projectId, taskId } = req.params;
    const parsedProjectId = parseInt(projectId);
    const parsedTaskId = parseInt(taskId);

    // Verify project exists
    const project = await prisma.project.findUnique({
      where: { id: parsedProjectId }
    });

    if (!project || project.deleted === 1) {
      return Response.error(res, 'Project not found', 404);
    }

    // Check if user is assigned to this project or is admin
    const isProjectMember = await checkProjectAssignment(req.user.id, parsedProjectId, req.user.is_admin);
    
    if (!isProjectMember) {
      return Response.error(res, 'Not authorized to delete tasks in this project', 403);
    }

    // Check if user can access the task
    const { authorized } = await checkProjectTaskAccess(req.user.id, parsedTaskId, req.user.is_admin);

    if (!authorized) {
      return Response.error(res, 'Not authorized to delete this task or task not found', 403);
    }

    await prisma.task.update({
      where: { id: parsedTaskId },
      data: { deleted: 1 }
    });

    return Response.success(res, null, 'Task deleted successfully');
  } catch (error) {
    console.error('Delete project task error:', error);
    
    if (error.code === 'P2025') {
      return Response.error(res, 'Task not found', 404);
    }
    
    return Response.error(res, 'Failed to delete task', 500, error.message);
  }
};

// @desc    Add collaborators to task within a project
// @route   POST /api/v1/projects/:projectId/tasks/:taskId/collaborators
// @access  Private (Project members only)
const addProjectTaskCollaborators = async (req, res) => {
  try {
    const { projectId, taskId } = req.params;
    const parsedProjectId = parseInt(projectId);
    const parsedTaskId = parseInt(taskId);

    // Verify project exists
    const project = await prisma.project.findUnique({
      where: { id: parsedProjectId }
    });

    if (!project || project.deleted === 1) {
      return Response.error(res, 'Project not found', 404);
    }

    // Check if user is assigned to this project or is admin
    const isProjectMember = await checkProjectAssignment(req.user.id, parsedProjectId, req.user.is_admin);
    
    if (!isProjectMember) {
      return Response.error(res, 'Not authorized to add collaborators in this project', 403);
    }

    // Check if task exists and belongs to project
    const task = await prisma.task.findFirst({
      where: { 
        id: parsedTaskId, 
        project_id: parsedProjectId,
        deleted: 0 
      },
      select: { id: true }
    });

    if (!task) {
      return Response.error(res, 'Task not found in this project', 404);
    }

    // Validate request body
    const { user_ids } = req.body;
    
    if (!user_ids || user_ids.length === 0) {
      return Response.error(res, 'Please provide at least one user_id', 400);
    }

    // Verify all collaborators are project members
    const { valid, invalidUsers } = await verifyProjectMembers(parsedProjectId, user_ids);
    
    if (!valid) {
      return Response.error(res, `The following users are not project members: ${invalidUsers.join(', ')}`, 403);
    }

    // Verify all users exist
    const users = await prisma.user.findMany({
      where: {
        id: { in: user_ids },
        deleted: 0
      }
    });

    if (users.length !== user_ids.length) {
      return Response.error(res, 'One or more users not found', 404);
    }

    const addedCollaborators = await addCollaboratorsToTask(parsedTaskId, user_ids);

    return Response.success(res, addedCollaborators, `Successfully added ${addedCollaborators.length} collaborator(s) to task`, 201);
  } catch (error) {
    console.error('Add project task collaborators error:', error);
    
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

// @desc    Remove collaborators from task within a project
// @route   DELETE /api/v1/projects/:projectId/tasks/:taskId/collaborators
// @access  Private (Project members only)
const removeProjectTaskCollaborators = async (req, res) => {
  try {
    const { projectId, taskId } = req.params;
    const parsedProjectId = parseInt(projectId);
    const parsedTaskId = parseInt(taskId);

    // Verify project exists
    const project = await prisma.project.findUnique({
      where: { id: parsedProjectId }
    });

    if (!project || project.deleted === 1) {
      return Response.error(res, 'Project not found', 404);
    }

    // Check if user is assigned to this project or is admin
    const isProjectMember = await checkProjectAssignment(req.user.id, parsedProjectId, req.user.is_admin);
    
    if (!isProjectMember) {
      return Response.error(res, 'Not authorized to remove collaborators from this project', 403);
    }

    // Check if task exists and belongs to project
    const task = await prisma.task.findFirst({
      where: { 
        id: parsedTaskId, 
        project_id: parsedProjectId,
        deleted: 0 
      },
      select: { id: true }
    });

    if (!task) {
      return Response.error(res, 'Task not found in this project', 404);
    }

    // Validate request body
    const { user_ids } = req.body;
    
    if (!user_ids || user_ids.length === 0) {
      return Response.error(res, 'Please provide at least one user_id', 400);
    }

    // Soft delete collaborators
    await prisma.taskCollaborator.updateMany({
      where: {
        task_id: parsedTaskId,
        user_id: { in: user_ids },
        deleted: 0
      },
      data: { deleted: 1 }
    });

    return Response.success(res, null, `Successfully removed collaborators from task`);
  } catch (error) {
    console.error('Remove project task collaborators error:', error);
    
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

// @desc    Get all collaborators of a task within a project
// @route   GET /api/v1/projects/:projectId/tasks/:taskId/collaborators
// @access  Private (Project members only)
const getProjectTaskCollaborators = async (req, res) => {
  try {
    const { projectId, taskId } = req.params;
    const parsedProjectId = parseInt(projectId);
    const parsedTaskId = parseInt(taskId);

    // Verify project exists
    const project = await prisma.project.findUnique({
      where: { id: parsedProjectId }
    });

    if (!project || project.deleted === 1) {
      return Response.error(res, 'Project not found', 404);
    }

    // Check if user is assigned to this project or is admin
    const isProjectMember = await checkProjectAssignment(req.user.id, parsedProjectId, req.user.is_admin);
    
    if (!isProjectMember) {
      return Response.error(res, 'Not authorized to view collaborators in this project', 403);
    }

    // Check if task exists and belongs to project
    const task = await prisma.task.findFirst({
      where: { 
        id: parsedTaskId, 
        project_id: parsedProjectId,
        deleted: 0 
      },
      select: { id: true }
    });

    if (!task) {
      return Response.error(res, 'Task not found in this project', 404);
    }

    const collaborators = await prisma.taskCollaborator.findMany({
      where: {
        task_id: parsedTaskId,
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
    console.error('Get project task collaborators error:', error);
    return Response.error(res, 'Failed to retrieve task collaborators', 500, error.message);
  }
};

module.exports = {
  getProjectTasks,
  getProjectTaskById,
  createProjectTask,
  updateProjectTask,
  updateProjectTaskStatus,
  deleteProjectTask,
  addProjectTaskCollaborators,
  removeProjectTaskCollaborators,
  getProjectTaskCollaborators,
};