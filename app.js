const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const routes = require('./src/routes');
const errorHandler = require('./src/middlewares/error.middleware');
const { Response } = require('./src/utils/response');

// Swagger documentation setup (optional - only if swagger-jsdoc is installed)
let swaggerUi, swaggerSpecs;
try {
  swaggerUi = require('swagger-ui-express');
  swaggerSpecs = require('./src/config/swagger');
} catch (e) {
  // swagger-ui-express not installed, skip swagger setup
}

const app = express();

// Request logger
app.use(morgan('dev'));

// CORS configuration
app.use(cors({
  origin: ['https://lzc707w4-5173.inc1.devtunnels.ms','http://localhost:5173'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'x-tunnel-skip-anti-phishing-threshold'],
  exposedHeaders: ['Set-Cookie']
}));

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check
app.get('/health', (req, res) => {
  return Response.success(res, { uptime: process.uptime() }, 'Server is healthy');
});

// Swagger UI (only if swagger-ui-express is available)
if (swaggerUi && swaggerSpecs) {
  app.use('/api-docs', swaggerUi.serve);
  app.get('/api-docs', swaggerUi.setup(swaggerSpecs, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  }));
}

// API Routes mounting
app.use('/api/v1', routes);

// 404 Route handler
app.use((req, res, next) => {
  return Response.error(res, `Route ${req.originalUrl} not found`, 404);
});

// Centralized error handler middleware
app.use(errorHandler);

module.exports = app;
