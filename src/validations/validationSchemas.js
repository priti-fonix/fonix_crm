const { z } = require('zod');

// Signup validation schema - matches User model fields
const signupSchema = z.object({
  first_name: z.string()
    .min(2, 'First name must be at least 2 characters')
    .max(50, 'First name must not exceed 50 characters'),
  
  last_name: z.string()
    .min(2, 'Last name must be at least 2 characters')
    .max(50, 'Last name must not exceed 50 characters'),
  
  email: z.string()
    .email('Please enter a valid email address')
    .max(255, 'Email must not exceed 255 characters'),
  
  password: z.string()
    .min(6, 'Password must be at least 6 characters')
    .max(255, 'Password must not exceed 255 characters')
    .regex(/[A-Z]/, 'Password must contain at least 1 uppercase letter')
    .regex(/[^A-Za-z0-9]/, 'Password must contain at least 1 special character'),
  
  confirm_password: z.string()
    .min(1, 'Please confirm your password'),
  
  // Optional fields from User model
  phone: z.string()
    .max(20, 'Phone must not exceed 20 characters')
    .optional()
    .nullable(),
  
  job_title: z.string()
    .max(100, 'Job title must not exceed 100 characters')
    .default('Untitled'),
  
  address: z.string()
    .max(500, 'Address must not exceed 500 characters')
    .optional()
    .nullable(),
  
  user_type: z.enum(['staff', 'client', 'lead'])
    .default('client'),
  
  is_admin: z.boolean()
    .default(false),
  
  role_id: z.number()
    .int()
    .default(0),
}).refine((data) => data.password === data.confirm_password, {
  message: 'Passwords do not match',
  path: ['confirm_password'],
});

// User create validation schema
const createUserSchema = z.object({
  first_name: z.string()
    .min(2, 'First name must be at least 2 characters')
    .max(50, 'First name must not exceed 50 characters'),
  
  last_name: z.string()
    .min(2, 'Last name must be at least 2 characters')
    .max(50, 'Last name must not exceed 50 characters'),
  
  email: z.string()
    .email('Please enter a valid email address')
    .max(255, 'Email must not exceed 255 characters'),
  
  password: z.string()
    .min(6, 'Password must be at least 6 characters')
    .max(255, 'Password must not exceed 255 characters')
    .regex(/[A-Z]/, 'Password must contain at least 1 uppercase letter')
    .regex(/[^A-Za-z0-9]/, 'Password must contain at least 1 special character'),
  
  phone: z.string()
    .max(20, 'Phone must not exceed 20 characters')
    .optional()
    .nullable(),
  
  job_title: z.string()
    .max(100, 'Job title must not exceed 100 characters')
    .default('Untitled'),
  
  address: z.string()
    .max(500, 'Address must not exceed 500 characters')
    .optional()
    .nullable(),
  
  user_type: z.enum(['staff', 'client', 'lead'])
    .default('client'),
  
  is_admin: z.boolean()
    .default(false),
  
  role_id: z.number()
    .int()
    .default(0),
});

// User update validation schema
const updateUserSchema = z.object({
  first_name: z.string()
    .min(2, 'First name must be at least 2 characters')
    .max(50, 'First name must not exceed 50 characters')
    .optional(),
  
  last_name: z.string()
    .min(2, 'Last name must be at least 2 characters')
    .max(50, 'Last name must not exceed 50 characters')
    .optional(),
  
  email: z.string()
    .email('Please enter a valid email address')
    .max(255, 'Email must not exceed 255 characters')
    .optional(),
  
  phone: z.string()
    .max(20, 'Phone must not exceed 20 characters')
    .optional()
    .nullable(),
  
  job_title: z.string()
    .max(100, 'Job title must not exceed 100 characters')
    .optional(),
  
  address: z.string()
    .max(500, 'Address must not exceed 500 characters')
    .optional()
    .nullable(),
  
  user_type: z.enum(['staff', 'client', 'lead'])
    .optional(),
  
  status: z.enum(['active', 'inactive'])
    .optional(),
});

// Login validation schema
const loginSchema = z.object({
  email: z.string()
    .email('Please enter a valid email address'),
  
  password: z.string()
    .min(1, 'Password is required'),
});

// Refresh token schema
const refreshTokenSchema = z.object({
  refresh_token: z.string().min(1, 'Refresh token is required'),
});

module.exports = {
  signupSchema,
  loginSchema,
  createUserSchema,
  updateUserSchema,
  refreshTokenSchema,
};
