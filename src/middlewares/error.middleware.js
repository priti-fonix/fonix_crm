const { Response } = require('../utils/response');
const { Prisma } = require('@prisma/client');

const errorHandler = (err, req, res, next) => {
  console.error('Error Handler:', err);
  
  // Handle Prisma Unique Constraint Violation (P2002)
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const targets = err.meta?.target || [];
      const messages = targets.map(t => `${t} must be unique`);
      return Response.error(res, 'Unique Constraint Violation', 400, messages);
    }
    // General Prisma known request errors
    return Response.error(res, `Database Error: ${err.message}`, 400);
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    return Response.error(res, 'Validation Error', 400, [err.message]);
  }

  // Fallback compatibility for any remaining Sequelize error names
  if (err.name === 'SequelizeValidationError') {
    const messages = err.errors ? err.errors.map(e => e.message) : [err.message];
    return Response.error(res, 'Validation Error', 400, messages);
  }

  if (err.name === 'SequelizeUniqueConstraintError') {
    const messages = err.errors ? err.errors.map(e => `${e.path} must be unique`) : [err.message];
    return Response.error(res, 'Unique Constraint Violation', 400, messages);
  }

  return Response.error(res, err.message || 'Internal Server Error', err.statusCode || 500);
};

module.exports = errorHandler;
