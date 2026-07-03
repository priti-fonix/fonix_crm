const { z } = require('zod');

// Project types and statuses
const projectTypeEnum = z.enum(['project', 'training']);
const projectStatusEnum = z.enum(['open', 'completed']);
const projectProgressEnum = z.enum(['zero', 'twenty_five', 'fifty', 'seventy_five', 'hundred']);

// Create project schema
const createProjectSchema = z.object({
  title: z.string()
    .min(1, 'Title is required')
    .max(255, 'Title must not exceed 255 characters'),
  
  type: projectTypeEnum.default('project'),
  
  client_name: z.string()
    .min(1, 'Client name is required')
    .max(255, 'Client name must not exceed 255 characters')
    .optional()
    .nullable(),
  
  start_date: z.string()
    .datetime('Invalid date format')
    .optional()
    .nullable(),
  
  deadline: z.string()
    .datetime('Invalid date format')
    .optional()
    .nullable(),
  
  progress: projectProgressEnum.default('zero'),
  
  status: projectStatusEnum.default('open'),
});

// Update project schema
const updateProjectSchema = z.object({
  title: z.string()
    .min(1, 'Title is required')
    .max(255, 'Title must not exceed 255 characters')
    .optional(),
  
  type: projectTypeEnum.optional(),
  
  client_name: z.string()
    .min(1, 'Client name is required')
    .max(255, 'Client name must not exceed 255 characters')
    .optional()
    .nullable(),
  
  start_date: z.string()
    .datetime('Invalid date format')
    .optional()
    .nullable(),
  
  deadline: z.string()
    .datetime('Invalid date format')
    .optional()
    .nullable(),
  
  progress: projectProgressEnum.optional(),
  
  status: projectStatusEnum.optional(),
});

module.exports = {
  createProjectSchema,
  updateProjectSchema,
  projectTypeEnum,
  projectStatusEnum,
  projectProgressEnum,
};