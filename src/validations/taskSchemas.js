const { z } = require('zod');

// Task statuses and priorities
const statusEnum = z.enum(['pending', 'in_progress', 'completed', 'cancelled']);
const priorityEnum = z.enum(['low', 'medium', 'high', 'critical']);

// Create task schema
const createTaskSchema = z.object({
  title: z.string()
    .min(1, 'Title is required')
    .max(255, 'Title must not exceed 255 characters'),
  
  project_id: z.number()
    .int()
    .positive('Project ID must be positive')
    .optional()
    .nullable(),
  
  description: z.string()
    .max(1000, 'Description must not exceed 1000 characters')
    .optional()
    .nullable(),
  
  status: statusEnum.default('pending'),
  
  priority: priorityEnum.default('medium'),
  
  due_date: z.string()
    .datetime('Invalid date format')
    .optional()
    .nullable(),
  
  assigned_to: z.number()
    .int()
    .positive('Assigned user ID must be positive')
    .optional()
    .nullable(),
});

// Update task schema
const updateTaskSchema = z.object({
  title: z.string()
    .min(1, 'Title is required')
    .max(255, 'Title must not exceed 255 characters')
    .optional(),
  
  project_id: z.number()
    .int()
    .positive('Project ID must be positive')
    .optional()
    .nullable(),
  
  description: z.string()
    .max(1000, 'Description must not exceed 1000 characters')
    .optional()
    .nullable(),
  
  status: statusEnum.optional(),
  
  priority: priorityEnum.optional(),
  
  due_date: z.string()
    .datetime('Invalid date format')
    .optional()
    .nullable(),
  
  assigned_to: z.number()
    .int()
    .positive('Assigned user ID must be positive')
    .optional()
    .nullable(),
});

// Task status update schema
const updateTaskStatusSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'completed', 'cancelled']),
});

module.exports = {
  createTaskSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
  statusEnum,
  priorityEnum,
};