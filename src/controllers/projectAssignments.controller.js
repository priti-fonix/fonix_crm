const prisma = require('../config/prisma');
const { Response } = require('../utils/response');
const { assignUserToProjectSchema, removeUserFromProjectSchema } = require('../validations/projectAssignmentSchemas');

// @desc    Assign user(s) to project
// @route   POST /api/v1/projects/:id/assign
// @access  Private (Admin only)
const assignUserToProject = async (req, res) => {
  try {
    const { id } = req.params;
    const projectId = parseInt(id);
    
    // Validate request body
    const validatedData = assignUserToProjectSchema.parse(req.body);

    // Verify project exists
    const project = await prisma.project.findUnique({
      where: {
        id: projectId
      }
    });

    if (!project) {
      console.log('Project lookup failed. Looking for ID:', projectId, 'Found:', project);
      return Response.error(res, 'Project not found', 404);
    }
    
    if (project.deleted === 1) {
      return Response.error(res, 'Project has been deleted. Please restore the project first.', 400);
    }

    // Determine user IDs to assign
    let userIds = [];
    if (validatedData.user_ids && validatedData.user_ids.length > 0) {
      userIds = validatedData.user_ids;
    } else if (validatedData.user_id) {
      userIds = [validatedData.user_id];
    } else {
      return Response.error(res, 'Please provide user_id or user_ids', 400);
    }

    // Verify all users exist
    const users = await prisma.user.findMany({
      where: {
        id: { in: userIds },
        deleted: 0
      }
    });

    if (users.length !== userIds.length) {
      return Response.error(res, 'One or more users not found', 404);
    }

    // Create assignments (skip if already exists)
    const assignments = [];
    for (const userId of userIds) {
      const existingAssignment = await prisma.projectAssignment.findFirst({
        where: {
          project_id: projectId,
          user_id: userId,
          deleted: 0
        }
      });

      if (!existingAssignment) {
        const assignment = await prisma.projectAssignment.create({
          data: {
            project_id: projectId,
            user_id: userId
          },
          select: {
            id: true,
            project_id: true,
            user_id: true,
            assigned_at: true,
            created_at: true
          }
        });
        assignments.push(assignment);
      }
    }

    return Response.success(res, assignments, `Successfully assigned ${assignments.length} user(s) to project`, 201);
  } catch (error) {
    console.error('Assign user to project error:', error);
    
    if (error.name === 'ZodError') {
      const errors = error.errors ? error.errors.map(err => ({
        field: err.path.join('.'),
        message: err.message
      })) : [{ field: 'unknown', message: error.message }];
      return Response.error(res, 'Validation failed', 400, errors);
    }
    
    return Response.error(res, 'Failed to assign user to project', 500, error.message);
  }
};

// @desc    Remove user(s) from project (soft delete assignment)
// @route   DELETE /api/v1/projects/:id/assign
// @access  Private (Admin only)
const removeUserFromProject = async (req, res) => {
  try {
    const { id } = req.params;
    const projectId = parseInt(id);
    
    // Validate request body
    const validatedData = removeUserFromProjectSchema.parse(req.body);

    // Verify project exists
    const project = await prisma.project.findUnique({
      where: {
        id: projectId
      }
    });

    if (!project || project.deleted === 1) {
      console.log('Project lookup failed. Looking for ID:', projectId, 'Found:', project);
      return Response.error(res, 'Project not found', 404);
    }

    // Determine user IDs to remove
    let userIds = [];
    if (validatedData.user_ids && validatedData.user_ids.length > 0) {
      userIds = validatedData.user_ids;
    } else if (validatedData.user_id) {
      userIds = [validatedData.user_id];
    } else {
      return Response.error(res, 'Please provide user_id or user_ids', 400);
    }

    // Soft delete assignments
    const deletePromises = userIds.map(userId => 
      prisma.projectAssignment.updateMany({
        where: {
          project_id: projectId,
          user_id: userId,
          deleted: 0
        },
        data: { deleted: 1 }
      })
    );

    await Promise.all(deletePromises);

    return Response.success(res, null, `Successfully removed ${userIds.length} user(s) from project`);
  } catch (error) {
    console.error('Remove user from project error:', error);
    
    if (error.name === 'ZodError') {
      const errors = error.errors ? error.errors.map(err => ({
        field: err.path.join('.'),
        message: err.message
      })) : [{ field: 'unknown', message: error.message }];
      return Response.error(res, 'Validation failed', 400, errors);
    }
    
    return Response.error(res, 'Failed to remove user from project', 500, error.message);
  }
};

// @desc    Get all users assigned to a project
// @route   GET /api/v1/projects/:id/assignments
// @access  Private (Admin only)
const getProjectAssignments = async (req, res) => {
  try {
    const { id } = req.params;
    const projectId = parseInt(id);

    // Verify project exists
    const project = await prisma.project.findUnique({
      where: {
        id: projectId
      }
    });

    if (!project || project.deleted === 1) {
      console.log('Project lookup failed. Looking for ID:', projectId, 'Found:', project);
      return Response.error(res, 'Project not found', 404);
    }

    const assignments = await prisma.projectAssignment.findMany({
      where: {
        project_id: projectId,
        deleted: 0
      },
      select: {
        id: true,
        project_id: true,
        user_id: true,
        assigned_at: true,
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

    return Response.success(res, assignments, 'Project assignments retrieved successfully');
  } catch (error) {
    console.error('Get project assignments error:', error);
    return Response.error(res, 'Failed to retrieve project assignments', 500, error.message);
  }
};

module.exports = {
  assignUserToProject,
  removeUserFromProject,
  getProjectAssignments
};