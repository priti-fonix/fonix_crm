const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');
const { Response } = require('../utils/response');
const { createUserSchema, updateUserSchema } = require('../validations/validationSchemas');

// @desc    Get all users
// @route   GET /api/v1/users
// @access  Private
const getAll = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        first_name: true,
        last_name: true,
        email: true,
        user_type: true,
        status: true,
        job_title: true,
        created_at: true
      }
    });

    return Response.success(res, users, 'Users retrieved successfully');
  } catch (error) {
    console.error('Get all users error:', error);
    return Response.error(res, 'Failed to retrieve users', 500, error.message);
  }
};

// @desc    Get user by ID
// @route   GET /api/v1/users/:id
// @access  Private
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUnique({
      where: { id: parseInt(id) },
      select: {
        id: true,
        first_name: true,
        last_name: true,
        email: true,
        user_type: true,
        status: true,
        job_title: true,
        phone: true,
        address: true,
        created_at: true,
        last_online: true
      }
    });

    if (!user) {
      return Response.error(res, 'User not found', 404);
    }

    return Response.success(res, user, 'User retrieved successfully');
  } catch (error) {
    console.error('Get user by ID error:', error);
    return Response.error(res, 'Failed to retrieve user', 500, error.message);
  }
};

// @desc    Create user
// @route   POST /api/v1/users
// @access  Private
const create = async (req, res) => {
  try {
    // Validate request body
    const validatedData = createUserSchema.parse(req.body);
    
    const { first_name, last_name, email, password, user_type, phone, job_title } = validatedData;

    // Hash the password before storing (security fix)
    let hashedPassword;
    if (password) {
      const salt = await bcrypt.genSalt(10);
      hashedPassword = await bcrypt.hash(password, salt);
    }

    const user = await prisma.user.create({
      data: {
        first_name,
        last_name,
        email,
        ...(hashedPassword && { password: hashedPassword }),
        user_type: user_type || 'client',
        phone,
        job_title: job_title || 'Untitled'
      },
      select: {
        id: true,
        first_name: true,
        last_name: true,
        email: true,
        user_type: true,
        status: true,
        job_title: true,
        created_at: true
      }
    });

    return Response.success(res, user, 'User created successfully', 201);
  } catch (error) {
    console.error('Create user error:', error);
    if (error.code === 'P2002') {
      return Response.error(res, 'Email already exists', 409);
    }
    return Response.error(res, 'Failed to create user', 500, error.message);
  }
};

// @desc    Update user
// @route   PUT /api/v1/users/:id
// @access  Private
const update = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Validate request body (only update provided fields)
    const validatedData = updateUserSchema.parse(req.body);
    
    const { first_name, last_name, email, phone, job_title, address } = validatedData;

    const user = await prisma.user.update({
      where: { id: parseInt(id) },
      data: {
        first_name,
        last_name,
        email,
        phone,
        job_title,
        address
      },
      select: {
        id: true,
        first_name: true,
        last_name: true,
        email: true,
        user_type: true,
        status: true,
        job_title: true,
        phone: true,
        address: true
      }
    });

    return Response.success(res, user, 'User updated successfully');
  } catch (error) {
    console.error('Update user error:', error);
    if (error.code === 'P2025') {
      return Response.error(res, 'User not found', 404);
    }
    return Response.error(res, 'Failed to update user', 500, error.message);
  }
};

// @desc    Delete user
// @route   DELETE /api/v1/users/:id
// @access  Private
const remove = async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.user.update({
      where: { id: parseInt(id) },
      data: { deleted: 1 }
    });

    return Response.success(res, null, 'User deleted successfully');
  } catch (error) {
    console.error('Delete user error:', error);
    if (error.code === 'P2025') {
      return Response.error(res, 'User not found', 404);
    }
    return Response.error(res, 'Failed to delete user', 500, error.message);
  }
};

module.exports = {
  getAll,
  getById,
  create,
  update,
  delete: remove
};