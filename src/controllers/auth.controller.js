const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const { Response } = require('../utils/response');
const { signupSchema, loginSchema } = require('../validations/validationSchemas');

// @desc    Register a new user (Signup)
// @route   POST /api/v1/auth/signup
// @access  Public
const signup = async (req, res) => {
  try {
    // Validate request body
    const validatedData = signupSchema.parse(req.body);

    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        email: validatedData.email,
        deleted: 0
      }
    });

    if (existingUser) {
      return Response.error(res, 'Email already registered', 409);
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(validatedData.password, salt);

    // Create user (exclude confirm_password and password from data)
    const { confirm_password, password, ...userData } = validatedData;
    
    const user = await prisma.user.create({
      data: {
        ...userData,
        password: hashedPassword,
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
        address: true,
        created_at: true
      }
    });

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user.id, 
        email: user.email,
        user_type: user.user_type 
      },
      process.env.JWT_SECRET || 'fonixcrm_secret_key_123',
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    return Response.success(res, {
      user,
      token
    }, 'Account created successfully', 201);
  } catch (error) {
    console.error('Signup error:', error);
    
    // Handle Zod validation errors
    if (error.name === 'ZodError') {
      const errors = error.errors ? error.errors.map(err => ({
        field: err.path.join('.'),
        message: err.message
      })) : [{ field: 'unknown', message: error.message }];
      return Response.error(res, 'Validation failed', 400, errors);
    }
    
    return Response.error(res, 'Failed to create account', 500, error.message);
  }
};

// @desc    Login user
// @route   POST /api/v1/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    // Validate request body
    const validatedData = loginSchema.parse(req.body || {});

    // Find user by email
    const user = await prisma.user.findFirst({
      where: {
        email: validatedData.email,
        deleted: 0
      },
      select: {
        id: true,
        first_name: true,
        last_name: true,
        email: true,
        password: true,
        user_type: true,
        status: true,
        job_title: true,
        phone: true,
        created_at: true
      }
    });

    if (!user) {
      return Response.error(res, 'Invalid email or password', 401);
    }

    // Check if account is active
    if (user.status !== 'active') {
      return Response.error(res, 'Your account is inactive. Please contact support.', 403);
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(validatedData.password, user.password);

    if (!isPasswordValid) {
      return Response.error(res, 'Invalid email or password', 401);
    }

    // Remove password from response
    const { password, ...userWithoutPassword } = user;

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user.id, 
        email: user.email,
        user_type: user.user_type 
      },
      process.env.JWT_SECRET || 'fonixcrm_secret_key_123',
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    return Response.success(res, {
      user: userWithoutPassword,
      token
    }, 'Login successful');
  } catch (error) {
    console.error('Login error:', error);
    console.error('Request body was:', JSON.stringify(req.body));
    
    // Handle Zod validation errors
    if (error.name === 'ZodError') {
      const errors = error.errors ? error.errors.map(err => ({
        field: err.path.join('.') || 'body',
        message: err.message
      })) : [{ field: 'body', message: 'Invalid request body' }];
      return Response.error(res, 'Validation failed', 400, errors);
    }
    
    return Response.error(res, 'Failed to login', 500, error.message);
  }
};

module.exports = {
  signup,
  login
};