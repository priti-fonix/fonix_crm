const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const routes = require('./src/routes');
const errorHandler = require('./src/middlewares/error.middleware');
const { Response } = require('./src/utils/response');

const app = express();

// Request logger
app.use(morgan('dev'));

// CORS configuration
app.use(cors({
  origin: '*', // Allow all origins for local testing, restrict in prod
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check
app.get('/health', (req, res) => {
  return Response.success(res, { uptime: process.uptime() }, 'Server is healthy');
});

// API Routes mounting
app.use('/api/v1', routes);

// 404 Route handler
app.use((req, res, next) => {
  return Response.error(res, `Route ${req.originalUrl} not found`, 404);
});

// Centralized error handler middleware
app.use(errorHandler);

module.exports = app;