const { z } = require('zod');

// Task statuses and priorities
const statusEnum = z.enum(['pending', 'in_progress', 'completed', 'cancelled']);
const priorityEnum = z.enum(['low', 'medium', 'high', 'critical']);

// Create task within project schema
const createProjectTaskSchema = z.object({
  title: z.string()
    .min(1, 'Title is required')
    .max(255, 'Title must not exceed 255 characters'),
  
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
  
  // Optional collaborators - must be project members
  collaborator_ids: z.array(z.number().int().positive('User ID must be positive'))
    .min(1, 'Please provide at least one collaborator_id')
    .max(50, 'Cannot add more than 50 collaborators at once')
    .optional()
    .nullable(),
});

// Update task within project schema
const updateProjectTaskSchema = z.object({
  title: z.string()
    .min(1, 'Title is required')
    .max(255, 'Title must not exceed 255 characters')
    .optional(),
  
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
  
  // Optional collaborators - must be project members
  collaborator_ids: z.array(z.number().int().positive('User ID must be positive'))
    .min(1, 'Please provide at least one collaborator_id')
    .max(50, 'Cannot add more than 50 collaborators at once')
    .optional()
    .nullable(),
});

// Task status update schema
const updateProjectTaskStatusSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'completed', 'cancelled']),
});

module.exports = {
  createProjectTaskSchema,
  updateProjectTaskSchema,
  updateProjectTaskStatusSchema,
  statusEnum,
  priorityEnum,
};