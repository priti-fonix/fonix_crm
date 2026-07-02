const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const { Response } = require('../utils/response');

// Middleware to authenticate JWT token
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return Response.error(res, 'Access Token Required', 401);
    }

    // Verify JWT token (synchronous version)
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fonixcrm_secret_key_123');
    
    // Fetch user from database to ensure user still exists and is active
    const user = await prisma.user.findFirst({
      where: {
        id: decoded.userId,
        deleted: 0
      },
      select: {
        id: true,
        first_name: true,
        last_name: true,
        email: true,
        user_type: true,
        is_admin: true,
        status: true,
        job_title: true
      }
    });

    if (!user) {
      return Response.error(res, 'User not found', 404);
    }

    if (user.status !== 'active') {
      return Response.error(res, 'Your account is inactive. Please contact support.', 403);
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return Response.error(res, 'Invalid or Expired Token', 403);
  }
};

// Middleware to authorize user roles
// Usage: authorizeRoles('admin') - user must have admin role
//        authorizeRoles() - admin only (no roles specified)
//        authorizeRoles('staff', 'client') - user must have one of these roles
const authorizeRoles = (...allowedRoles) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return Response.error(res, 'Authentication required', 401);
      }

      // Admin has access to everything
      if (req.user.is_admin) {
        return next();
      }

      // If no roles specified, only admin can access
      if (allowedRoles.length === 0) {
        return Response.error(res, 'Admin access required', 403);
      }

      const userRole = req.user.user_type;

      // Check if user role is in allowed roles
      if (!allowedRoles.includes(userRole)) {
        return Response.error(res, 
          `Access denied. Required role: ${allowedRoles.join(' or ')}`, 
          403
        );
      }

      next();
    } catch (error) {
      console.error('Authorization error:', error);
      return Response.error(res, 'Authorization failed', 403);
    }
  };
};

module.exports = { authenticateToken, authorizeRoles };
