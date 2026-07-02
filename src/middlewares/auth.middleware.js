const jwt = require('jsonwebtoken');
const { Response } = require('../utils/response');

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return Response.error(res, 'Access Token Required', 401);
  }

  jwt.verify(token, process.env.JWT_SECRET || 'fonixcrm_secret_key_123', (err, user) => {
    if (err) {
      return Response.error(res, 'Invalid or Expired Token', 403);
    }
    req.user = user;
    next();
  });
};

module.exports = { authenticateToken };
