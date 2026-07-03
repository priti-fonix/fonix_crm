const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const prisma = require('../config/prisma');
const { Response } = require('../utils/response');
const { signupSchema, loginSchema, refreshTokenSchema } = require('../validations/validationSchemas');

// ─── Token Configuration ────────────────────────────────────────────────────
const ACCESS_TOKEN_SECRET  = process.env.JWT_SECRET        || 'fonixcrm_secret_key_123';
const REFRESH_TOKEN_SECRET = process.env.JWT_REFRESH_SECRET || 'fonixcrm_refresh_secret_key_456';
const ACCESS_TOKEN_EXPIRY  = process.env.JWT_EXPIRES_IN    || '15m';
const REFRESH_TOKEN_EXPIRY = process.env.JWT_REFRESH_EXPIRES_IN || '7d';
const REFRESH_TOKEN_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days in ms

// ─── Helpers ─────────────────────────────────────────────────────────────────


function generateRefreshToken() {
  const raw  = crypto.randomBytes(64).toString('hex');
  const hash = crypto.createHash('sha256').update(raw).digest('hex');
  return { raw, hash };
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}


function issueAccessToken(user) {
  return jwt.sign(
    { userId: user.id, email: user.email, user_type: user.user_type },
    ACCESS_TOKEN_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  );
}


async function storeRefreshToken(userId, tokenHash) {
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_EXPIRY_MS);

  // Clean up old revoked tokens for this user
  await prisma.refreshToken.deleteMany({
    where: { user_id: userId, revoked: true }
  });

  await prisma.refreshToken.create({
    data: { token_hash: tokenHash, user_id: userId, expires_at: expiresAt }
  });
}

// ─── Controllers ─────────────────────────────────────────────────────────────

// @desc    Register a new user
// @route   POST /api/v1/auth/signup
// @access  Public
const signup = async (req, res) => {
  try {
    const validatedData = signupSchema.parse(req.body);

    // Check duplicate email
    const existingUser = await prisma.user.findFirst({
      where: { email: validatedData.email, deleted: 0 }
    });
    if (existingUser) {
      return Response.error(res, 'Email already registered', 409);
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(validatedData.password, salt);

    // Create user
    const { confirm_password, password, ...userData } = validatedData;
    const user = await prisma.user.create({
      data: { ...userData, password: hashedPassword },
      select: {
        id: true, first_name: true, last_name: true, email: true,
        user_type: true, status: true, job_title: true, phone: true,
        address: true, created_at: true
      }
    });

    // Issue tokens
    const access_token = issueAccessToken(user);
    const { raw: refresh_token, hash: tokenHash } = generateRefreshToken();
    await storeRefreshToken(user.id, tokenHash);

    res.cookie('refresh_token', refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: REFRESH_TOKEN_EXPIRY_MS
    });

    return Response.success(res, { user, access_token },
      'Account created successfully', 201);
  } catch (error) {
    console.error('Signup error:', error);
    if (error.name === 'ZodError') {
      const errors = error.errors.map(err => ({ field:err.message }));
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
    const validatedData = loginSchema.parse(req.body || {});

    const user = await prisma.user.findFirst({
      where: { email: validatedData.email, deleted: 0 },
      select: {
        id: true, first_name: true, last_name: true, email: true,
        password: true, user_type: true, status: true, job_title: true,
        phone: true, created_at: true
      }
    });

    if (!user) {
      return Response.error(res, 'Invalid email or password', 401);
    }
    if (user.status !== 'active') {
      return Response.error(res, 'Your account is inactive. Please contact support.', 403);
    }

    const isPasswordValid = await bcrypt.compare(validatedData.password, user.password);
    if (!isPasswordValid) {
      return Response.error(res, 'Invalid email or password', 401);
    }

    const { password, ...userWithoutPassword } = user;

    // Issue tokens
    const access_token = issueAccessToken(user);
    const { raw: refresh_token, hash: tokenHash } = generateRefreshToken();
    await storeRefreshToken(user.id, tokenHash);

    res.cookie('refresh_token', refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: REFRESH_TOKEN_EXPIRY_MS
    });

    return Response.success(res, { user: userWithoutPassword, access_token },
      'Login successful');
  } catch (error) {
    console.error('Login error:', error);
    if (error.name === 'ZodError') {
      const errors = error.errors.map(err => ({
        field: err.path.join('.') || 'body',
        message: err.message
      }));
      return Response.error(res, 'Validation failed', 400, errors);
    }
    return Response.error(res, 'Failed to login', 500, error.message);
  }
};

// @desc    Refresh access token using a valid refresh token
// @route   POST /api/v1/auth/refresh
// @access  Public
const refresh = async (req, res) => {
  try {
    const cookies = req.headers.cookie ? Object.fromEntries(req.headers.cookie.split('; ').map(c => c.split('='))) : {};
    const token_to_validate = cookies.refresh_token || req.body.refresh_token;
    const { refresh_token } = refreshTokenSchema.parse({ refresh_token: token_to_validate });

    const tokenHash = hashToken(refresh_token);

    // Find the stored token
    const stored = await prisma.refreshToken.findFirst({
      where: { token_hash: tokenHash, revoked: false },
      include: {
        user: {
          select: {
            id: true, first_name: true, last_name: true, email: true,
            user_type: true, status: true, deleted: true
          }
        }
      }
    });

    if (!stored) {
      return Response.error(res, 'Invalid or revoked refresh token', 401);
    }
    if (new Date() > stored.expires_at) {
      // Expired — revoke it
      await prisma.refreshToken.update({ where: { id: stored.id }, data: { revoked: true } });
      return Response.error(res, 'Refresh token expired. Please log in again.', 401);
    }
    if (stored.user.deleted !== 0 || stored.user.status !== 'active') {
      return Response.error(res, 'User account is no longer active.', 403);
    }

    // Rotate: revoke the old token and issue a fresh pair
    await prisma.refreshToken.update({ where: { id: stored.id }, data: { revoked: true } });

    const access_token = issueAccessToken(stored.user);
    const { raw: new_refresh_token, hash: newHash } = generateRefreshToken();
    await storeRefreshToken(stored.user.id, newHash);

    res.cookie('refresh_token', new_refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: REFRESH_TOKEN_EXPIRY_MS
    });

    return Response.success(res, { access_token },
      'Token refreshed successfully');
  } catch (error) {
    console.error('Refresh error:', error);
    if (error.name === 'ZodError') {
      const errors = error.errors.map(err => ({ field: err.path.join('.'), message: err.message }));
      return Response.error(res, 'Validation failed', 400, errors);
    }
    return Response.error(res, 'Failed to refresh token', 500, error.message);
  }
};

// @desc    Logout — revoke a refresh token
// @route   POST /api/v1/auth/logout
// @access  Public
const logout = async (req, res) => {
  try {
    const cookies = req.headers.cookie ? Object.fromEntries(req.headers.cookie.split('; ').map(c => c.split('='))) : {};
    const token_to_validate = cookies.refresh_token || req.body.refresh_token;
    const { refresh_token } = refreshTokenSchema.parse({ refresh_token: token_to_validate });

    const tokenHash = hashToken(refresh_token);

    const stored = await prisma.refreshToken.findFirst({
      where: { token_hash: tokenHash, revoked: false }
    });

    if (!stored) {
      // Already revoked or never existed — treat as success (idempotent)
      return Response.success(res, null, 'Logged out successfully');
    }

    await prisma.refreshToken.update({ where: { id: stored.id }, data: { revoked: true } });

    res.clearCookie('refresh_token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict'
    });

    return Response.success(res, null, 'Logged out successfully');
  } catch (error) {
    console.error('Logout error:', error);
    if (error.name === 'ZodError') {
      const errors = error.errors.map(err => ({ field: err.path.join('.'), message: err.message }));
      return Response.error(res, 'Validation failed', 400, errors);
    }
    return Response.error(res, 'Failed to logout', 500, error.message);
  }
};

module.exports = { signup, login, refresh, logout };