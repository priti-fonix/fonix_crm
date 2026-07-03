git push -u origin mainconst { Response } = require('../utils/response');
const { Prisma } = require('@prisma/client');

const errorHandler = (err, req, res, next) => {
  console.error('Error Handler:', err);

  // Handle Prisma known request errors (e.g. unique constraint, record not found)
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const targets = err.meta?.target || [];
      const messages = targets.map(t => `${t} must be unique`);
      return Response.error(res, 'Unique Constraint Violation', 409, messages);
    }
    if (err.code === 'P2025') {
      return Response.error(res, 'Record not found', 404);
    }
    return Response.error(res, `Database Error: ${err.message}`, 400);
  }

  // Handle Prisma validation errors (e.g. wrong field types passed to Prisma client)
  if (err instanceof Prisma.PrismaClientValidationError) {
    return Response.error(res, 'Database Validation Error', 400, [err.message]);
  }

  // Fallback: generic error with optional statusCode
  return Response.error(res, err.message || 'Internal Server Error', err.statusCode || 500);
};

module.exports = errorHandler;
