const Joi = require('joi');

// Common validation patterns
const patterns = {
  email: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
  password: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
  phone: /^[\+]?[1-9][\d]{0,15}$/,
  name: /^[a-zA-Z\s'-]{1,50}$/
};

// Password validation schema
const passwordSchema = Joi.string()
  .min(8)
  .max(128)
  .pattern(patterns.password)
  .required()
  .messages({
    'string.min': 'Password must be at least 8 characters long',
    'string.max': 'Password cannot exceed 128 characters',
    'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
    'any.required': 'Password is required'
  });

// Email validation schema
const emailSchema = Joi.string()
  .pattern(patterns.email)
  .lowercase()
  .trim()
  .required()
  .messages({
    'string.pattern.base': 'Please provide a valid email address',
    'any.required': 'Email is required'
  });

// Name validation schema
const nameSchema = Joi.string()
  .pattern(patterns.name)
  .trim()
  .required()
  .messages({
    'string.pattern.base': 'Name can only contain letters, spaces, hyphens, and apostrophes',
    'any.required': 'Name is required'
  });

// Address validation schema
const addressSchema = Joi.object({
  street: Joi.string().trim().max(200).allow(''),
  city: Joi.string().trim().max(100).allow(''),
  state: Joi.string().trim().max(100).allow(''),
  zipCode: Joi.string().trim().max(20).allow(''),
  country: Joi.string().trim().max(100).allow('')
});

// Register validation
const validateRegisterData = (data) => {
  const schema = Joi.object({
    email: emailSchema,
    password: passwordSchema,
    firstName: nameSchema.messages({ 'any.required': 'First name is required' }),
    lastName: nameSchema.messages({ 'any.required': 'Last name is required' }),
    address: addressSchema.optional(),
    phoneNumber: Joi.string()
      .pattern(patterns.phone)
      .trim()
      .optional()
      .messages({
        'string.pattern.base': 'Please provide a valid phone number'
      })
  });

  return schema.validate(data, { abortEarly: false });
};

// Login validation
const validateLoginData = (data) => {
  const schema = Joi.object({
    email: emailSchema,
    password: Joi.string().required().messages({ 'any.required': 'Password is required' })
  });

  return schema.validate(data, { abortEarly: false });
};

// Update profile validation
const validateUpdateProfileData = (data) => {
  const schema = Joi.object({
    firstName: Joi.string()
      .pattern(patterns.name)
      .trim()
      .optional()
      .messages({
        'string.pattern.base': 'First name can only contain letters, spaces, hyphens, and apostrophes'
      }),
    lastName: Joi.string()
      .pattern(patterns.name)
      .trim()
      .optional()
      .messages({
        'string.pattern.base': 'Last name can only contain letters, spaces, hyphens, and apostrophes'
      }),
    address: addressSchema.optional(),
    phoneNumber: Joi.string()
      .pattern(patterns.phone)
      .trim()
      .optional()
      .allow('')
      .messages({
        'string.pattern.base': 'Please provide a valid phone number'
      })
  });

  return schema.validate(data, { abortEarly: false });
};

// Change password validation
const validateChangePasswordData = (data) => {
  const schema = Joi.object({
    currentPassword: Joi.string().required().messages({ 'any.required': 'Current password is required' }),
    newPassword: passwordSchema.messages({ 'any.required': 'New password is required' }),
    confirmPassword: Joi.string()
      .valid(Joi.ref('newPassword'))
      .required()
      .messages({
        'any.only': 'Confirm password does not match new password',
        'any.required': 'Confirm password is required'
      })
  });

  return schema.validate(data, { abortEarly: false });
};

// Password reset validation
const validateForgotPasswordData = (data) => {
  const schema = Joi.object({
    email: emailSchema
  });

  return schema.validate(data, { abortEarly: false });
};

// Reset password validation
const validateResetPasswordData = (data) => {
  const schema = Joi.object({
    token: Joi.string().required().messages({ 'any.required': 'Reset token is required' }),
    password: passwordSchema,
    confirmPassword: Joi.string()
      .valid(Joi.ref('password'))
      .required()
      .messages({
        'any.only': 'Confirm password does not match password',
        'any.required': 'Confirm password is required'
      })
  });

  return schema.validate(data, { abortEarly: false });
};

// Refresh token validation
const validateRefreshTokenData = (data) => {
  const schema = Joi.object({
    refreshToken: Joi.string().required().messages({ 'any.required': 'Refresh token is required' })
  });

  return schema.validate(data, { abortEarly: false });
};

module.exports = {
  validateRegisterData,
  validateLoginData,
  validateUpdateProfileData,
  validateChangePasswordData,
  validateForgotPasswordData,
  validateResetPasswordData,
  validateRefreshTokenData,
  patterns
};