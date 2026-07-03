const { z } = require('zod');

// Add collaborator(s) to task schema
const addCollaboratorsSchema = z.object({
  user_ids: z.array(z.number().int().positive('User ID must be positive'))
    .min(1, 'Please provide at least one user_id')
    .max(50, 'Cannot add more than 50 collaborators at once'),
});

// Remove collaborator(s) from task schema
const removeCollaboratorsSchema = z.object({
  user_ids: z.array(z.number().int().positive('User ID must be positive'))
    .min(1, 'Please provide at least one user_id')
    .max(50, 'Cannot remove more than 50 collaborators at once'),
});

module.exports = {
  addCollaboratorsSchema,
  removeCollaboratorsSchema,
};