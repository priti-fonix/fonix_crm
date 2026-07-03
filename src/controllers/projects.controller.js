const prisma = require('../config/prisma');
const { Response } = require('../utils/response');
const { createProjectSchema, updateProjectSchema } = require('../validations/projectSchemas');

// @desc    Get all projects
// @route   GET /api/v1/projects
// @access  Private (Admin only)
const getAllProjects = async (req, res) => {
  try {
    const { type, status, client_id } = req.query;
    
    const where = {
      deleted: 0,
      ...(type && { type }),
      ...(status && { status }),
      ...(client_id && { client_id: parseInt(client_id) }),
    };

    const projects = await prisma.project.findMany({
      where,
      select: {
        id: true,
        title: true,
        type: true,
        client_name: true,
        start_date: true,
        deadline: true,
        progress: true,
        status: true,
        created_by: true,
        created_at: true,
        updated_at: true,
      },
      orderBy: {
        created_at: 'desc'
      }
    });

    return Response.success(res, projects, 'Projects retrieved successfully');
  } catch (error) {
    console.error('Get projects error:', error);
    return Response.error(res, 'Failed to retrieve projects', 500, error.message);
  }
};

// @desc    Get project by ID
// @route   GET /api/v1/projects/:id
// @access  Private (Admin only)
const getProjectById = async (req, res) => {
  try {
    const { id } = req.params;

    const project = await prisma.project.findFirst({
      where: {
        id: parseInt(id),
        deleted: 0
      },
      select: {
        id: true,
        title: true,
        type: true,
        client_name: true,
        start_date: true,
        deadline: true,
        progress: true,
        status: true,
        created_by: true,
        created_at: true,
        updated_at: true,
      }
    });

    if (!project) {
      return Response.error(res, 'Project not found', 404);
    }

    return Response.success(res, project, 'Project retrieved successfully');
  } catch (error) {
    console.error('Get project error:', error);
    return Response.error(res, 'Failed to retrieve project', 500, error.message);
  }
};

// @desc    Create project
// @route   POST /api/v1/projects
// @access  Private (Admin only)
const createProject = async (req, res) => {
  try {
    // Validate request body
    const validatedData = createProjectSchema.parse(req.body);

    const project = await prisma.project.create({
      data: {
        title: validatedData.title,
        type: validatedData.type,
        client_name: validatedData.client_name || null,
        start_date: validatedData.start_date ? new Date(validatedData.start_date) : null,
        deadline: validatedData.deadline ? new Date(validatedData.deadline) : null,
        progress: validatedData.progress,
        status: validatedData.status,
        created_by: req.user.id,
      },
      select: {
        id: true,
        title: true,
        type: true,
        client_name: true,
        start_date: true,
        deadline: true,
        progress: true,
        status: true,
        created_by: true,
        created_at: true,
        updated_at: true,
      }
    });

    return Response.success(res, project, 'Project created successfully', 201);
  } catch (error) {
    console.error('Create project error:', error);
    
    // Handle Zod validation errors
    if (error.name === 'ZodError') {
      const errors = error.errors ? error.errors.map(err => ({
        field: err.path.join('.'),
        message: err.message
      })) : [{ field: 'unknown', message: error.message }];
      return Response.error(res, 'Validation failed', 400, errors);
    }
    
    return Response.error(res, 'Failed to create project', 500, error.message);
  }
};

// @desc    Update project
// @route   PUT /api/v1/projects/:id
// @access  Private (Admin only)
const updateProject = async (req, res) => {
  try {
    const { id } = req.params;
    
    const existingProject = await prisma.project.findFirst({
      where: {
        id: parseInt(id),
        deleted: 0
      }
    });

    if (!existingProject) {
      return Response.error(res, 'Project not found', 404);
    }

    // Validate request body
    const validatedData = updateProjectSchema.parse(req.body);

    const updateData = {};
    if (validatedData.title) updateData.title = validatedData.title;
    if (validatedData.type) updateData.type = validatedData.type;
    if (validatedData.client_name !== undefined) updateData.client_name = validatedData.client_name || null;
    if (validatedData.start_date) {
      updateData.start_date = new Date(validatedData.start_date);
    }
    if (validatedData.deadline) {
      updateData.deadline = new Date(validatedData.deadline);
    }
    if (validatedData.progress) updateData.progress = validatedData.progress;
    if (validatedData.status) updateData.status = validatedData.status;

    // Auto-set status to completed if progress is 100%
    if (validatedData.progress === 'hundred') {
      updateData.status = 'completed';
    }

    const project = await prisma.project.update({
      where: { id: parseInt(id) },
      data: updateData,
      select: {
        id: true,
        title: true,
        type: true,
        client_name: true,
        start_date: true,
        deadline: true,
        progress: true,
        status: true,
        created_by: true,
        created_at: true,
        updated_at: true,
      }
    });

    return Response.success(res, project, 'Project updated successfully');
  } catch (error) {
    console.error('Update project error:', error);
    
    if (error.code === 'P2025') {
      return Response.error(res, 'Project not found', 404);
    }
    
    if (error.name === 'ZodError') {
      const errors = error.errors ? error.errors.map(err => ({
        field: err.path.join('.'),
        message: err.message
      })) : [{ field: 'unknown', message: error.message }];
      return Response.error(res, 'Validation failed', 400, errors);
    }
    
    return Response.error(res, 'Failed to update project', 500, error.message);
  }
};

// @desc    Delete project (soft delete)
// @route   DELETE /api/v1/projects/:id
// @access  Private (Admin only)
const deleteProject = async (req, res) => {
  try {
    const { id } = req.params;

    const project = await prisma.project.findFirst({
      where: {
        id: parseInt(id),
        deleted: 0
      }
    });

    if (!project) {
      return Response.error(res, 'Project not found', 404);
    }

    await prisma.project.update({
      where: { id: parseInt(id) },
      data: { deleted: 1 }
    });

    return Response.success(res, null, 'Project deleted successfully');
  } catch (error) {
    console.error('Delete project error:', error);
    
    if (error.code === 'P2025') {
      return Response.error(res, 'Project not found', 404);
    }
    
    return Response.error(res, 'Failed to delete project', 500, error.message);
  }
};

module.exports = {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject
};