const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'FonixCRM API',
      version: '1.0.0',
      description: 'Production-grade Node.js backend for FonixCRM with PostgreSQL and Prisma ORM',
    },
    servers: [
      {
        url: 'http://localhost:5000/api/v1',
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        Task: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            project_id: { type: 'integer', example: 1, nullable: true },
            title: { type: 'string', example: 'Task Title', maxLength: 255 },
            description: { type: 'string', example: 'Task description', nullable: true },
            status: { type: 'string', enum: ['pending', 'in_progress', 'completed', 'cancelled'], example: 'pending' },
            priority: { type: 'string', enum: ['low', 'medium', 'high', 'critical'], example: 'medium' },
            due_date: { type: 'string', format: 'date-time', nullable: true },
            assigned_to: { type: 'integer', example: 1, nullable: true },
            created_by: { type: 'integer', example: 1 },
            completed_at: { type: 'string', format: 'date-time', nullable: true },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' },
            collaborators: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/User',
              },
            },
          },
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            first_name: { type: 'string', example: 'John' },
            last_name: { type: 'string', example: 'Doe' },
            email: { type: 'string', example: 'john@example.com' },
            user_type: { type: 'string', enum: ['staff', 'client', 'lead'], example: 'client' },
          },
        },
        CreateProjectTask: {
          type: 'object',
          required: ['title'],
          properties: {
            title: { type: 'string', maxLength: 255, example: 'New Task Title' },
            description: { type: 'string', maxLength: 1000, nullable: true, example: 'Task description here' },
            status: { type: 'string', enum: ['pending', 'in_progress', 'completed', 'cancelled'], default: 'pending' },
            priority: { type: 'string', enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
            due_date: { type: 'string', format: 'date-time', nullable: true, example: '2024-12-31T23:59:59.000Z' },
            assigned_to: { type: 'integer', nullable: true, example: 1 },
            collaborator_ids: {
              type: 'array',
              items: { type: 'integer' },
              minItems: 1,
              maxItems: 50,
              nullable: true,
              description: 'Array of user IDs that must be project members',
              example: [2, 3],
            },
          },
        },
        UpdateProjectTask: {
          type: 'object',
          properties: {
            title: { type: 'string', maxLength: 255, example: 'Updated Task Title' },
            description: { type: 'string', maxLength: 1000, nullable: true, example: 'Updated description' },
            status: { type: 'string', enum: ['pending', 'in_progress', 'completed', 'cancelled'], example: 'in_progress' },
            priority: { type: 'string', enum: ['low', 'medium', 'high', 'critical'], example: 'high' },
            due_date: { type: 'string', format: 'date-time', nullable: true, example: '2024-12-31T23:59:59.000Z' },
            assigned_to: { type: 'integer', nullable: true, example: 2 },
            collaborator_ids: {
              type: 'array',
              items: { type: 'integer' },
              nullable: true,
              description: 'When provided, replaces all existing collaborators; users must be project members',
              example: [3, 4],
            },
          },
        },
        TaskCollaborator: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            task_id: { type: 'integer', example: 1 },
            user_id: { type: 'integer', example: 2 },
            added_at: { type: 'string', format: 'date-time' },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Error occurred' },
            errors: { type: 'object', nullable: true },
          },
        },
        SuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'Task retrieved successfully' },
            data: { type: 'object' },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ['./src/routes/*.js', './src/controllers/*.js'],
};

const specs = swaggerJsdoc(options);

module.exports = specs;