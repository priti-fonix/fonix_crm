const { z } = require('zod');

// Assign user to project schema
const assignUserToProjectSchema = z.object({
  user_id: z.number()
    .int()
    .positive('User ID must be positive')
    .optional(),
  
  user_ids: z.array(z.number().int().positive('User ID must be positive'))
    .optional(),
});

// Remove user from project schema
const removeUserFromProjectSchema = z.object({
  user_id: z.number()
    .int()
    .positive('User ID must be positive')
    .optional(),
  
  user_ids: z.array(z.number().int().positive('User ID must be positive'))
    .optional(),
});

module.exports = {
  assignUserToProjectSchema,
  removeUserFromProjectSchema,
};