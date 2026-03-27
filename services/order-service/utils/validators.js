const Joi = require('joi');

// Common validation patterns
const patterns = {
  objectId: /^[0-9a-fA-F]{24}$/,
  phone: /^[\+]?[1-9][\d]{0,15}$/,
  zipCode: /^[A-Za-z0-9\s-]{3,10}$/
};

// Address validation schema
const addressSchema = Joi.object({
  firstName: Joi.string()
    .trim()
    .min(2)
    .max(50)
    .required()
    .messages({
      'string.min': 'First name must be at least 2 characters long',
      'string.max': 'First name cannot exceed 50 characters',
      'any.required': 'First name is required'
    }),
  lastName: Joi.string()
    .trim()
    .min(2)
    .max(50)
    .required()
    .messages({
      'string.min': 'Last name must be at least 2 characters long',
      'string.max': 'Last name cannot exceed 50 characters',
      'any.required': 'Last name is required'
    }),
  street: Joi.string()
    .trim()
    .min(5)
    .max(200)
    .required()
    .messages({
      'string.min': 'Street address must be at least 5 characters long',
      'string.max': 'Street address cannot exceed 200 characters',
      'any.required': 'Street address is required'
    }),
  city: Joi.string()
    .trim()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'City must be at least 2 characters long',
      'string.max': 'City cannot exceed 100 characters',
      'any.required': 'City is required'
    }),
  state: Joi.string()
    .trim()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'State must be at least 2 characters long',
      'string.max': 'State cannot exceed 100 characters',
      'any.required': 'State is required'
    }),
  zipCode: Joi.string()
    .trim()
    .pattern(patterns.zipCode)
    .required()
    .messages({
      'string.pattern.base': 'Please provide a valid ZIP code',
      'any.required': 'ZIP code is required'
    }),
  country: Joi.string()
    .trim()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Country must be at least 2 characters long',
      'string.max': 'Country cannot exceed 100 characters',
      'any.required': 'Country is required'
    }),
  phoneNumber: Joi.string()
    .pattern(patterns.phone)
    .optional()
    .messages({
      'string.pattern.base': 'Please provide a valid phone number'
    })
});

// Order item validation schema
const orderItemSchema = Joi.object({
  productId: Joi.string()
    .pattern(patterns.objectId)
    .required()
    .messages({
      'string.pattern.base': 'Invalid product ID',
      'any.required': 'Product ID is required'
    }),
  quantity: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .required()
    .messages({
      'number.min': 'Quantity must be at least 1',
      'number.max': 'Quantity cannot exceed 100',
      'number.integer': 'Quantity must be a whole number',
      'any.required': 'Quantity is required'
    })
});

// Shipping validation schema
const shippingSchema = Joi.object({
  cost: Joi.number()
    .min(0)
    .precision(2)
    .default(0)
    .messages({
      'number.min': 'Shipping cost cannot be negative'
    }),
  method: Joi.string()
    .valid('standard', 'express', 'overnight')
    .default('standard')
    .messages({
      'any.only': 'Shipping method must be standard, express, or overnight'
    })
});

// Order validation schema
const validateOrderData = (data) => {
  const schema = Joi.object({
    items: Joi.array()
      .items(orderItemSchema)
      .min(1)
      .max(50)
      .required()
      .messages({
        'array.min': 'At least one item is required',
        'array.max': 'Maximum 50 items allowed per order',
        'any.required': 'Order items are required'
      }),
    shippingAddress: addressSchema.required(),
    billingAddress: addressSchema.optional(),
    paymentMethod: Joi.string()
      .valid('credit_card', 'debit_card', 'paypal', 'stripe', 'cash_on_delivery')
      .default('credit_card')
      .messages({
        'any.only': 'Invalid payment method'
      }),
    shipping: shippingSchema.optional(),
    notes: Joi.object({
      customer: Joi.string()
        .trim()
        .max(500)
        .allow('')
        .messages({
          'string.max': 'Customer notes cannot exceed 500 characters'
        })
    }).optional()
  });

  return schema.validate(data, { abortEarly: false });
};

// Order update validation schema
const validateOrderUpdateData = (data) => {
  const schema = Joi.object({
    shippingAddress: addressSchema.optional(),
    billingAddress: addressSchema.optional(),
    notes: Joi.object({
      customer: Joi.string()
        .trim()
        .max(500)
        .allow('')
        .messages({
          'string.max': 'Customer notes cannot exceed 500 characters'
        }),
      internal: Joi.string()
        .trim()
        .max(1000)
        .allow('')
        .messages({
          'string.max': 'Internal notes cannot exceed 1000 characters'
        })
    }).optional()
  });

  return schema.validate(data, { abortEarly: false });
};

// Order status update validation schema
const validateOrderStatusUpdate = (data) => {
  const schema = Joi.object({
    status: Joi.string()
      .valid('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded')
      .required()
      .messages({
        'any.only': 'Invalid order status',
        'any.required': 'Status is required'
      }),
    note: Joi.string()
      .trim()
      .max(500)
      .allow('')
      .messages({
        'string.max': 'Note cannot exceed 500 characters'
      })
  });

  return schema.validate(data, { abortEarly: false });
};

// Query parameters validation
const validateQueryParams = (data) => {
  const schema = Joi.object({
    page: Joi.number()
      .integer()
      .min(1)
      .default(1)
      .messages({
        'number.min': 'Page must be at least 1'
      }),
    limit: Joi.number()
      .integer()
      .min(1)
      .max(100)
      .default(10)
      .messages({
        'number.min': 'Limit must be at least 1',
        'number.max': 'Limit cannot exceed 100'
      }),
    sortBy: Joi.string()
      .valid('createdAt', 'totalAmount', 'status', 'orderNumber')
      .default('createdAt'),
    sortOrder: Joi.string()
      .valid('asc', 'desc')
      .default('desc'),
    status: Joi.string()
      .valid('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded')
      .optional()
      .messages({
        'any.only': 'Invalid status filter'
      }),
    dateFrom: Joi.date()
      .iso()
      .optional()
      .messages({
        'date.format': 'Date must be in ISO format (YYYY-MM-DD)'
      }),
    dateTo: Joi.date()
      .iso()
      .greater(Joi.ref('dateFrom'))
      .optional()
      .messages({
        'date.format': 'Date must be in ISO format (YYYY-MM-DD)',
        'date.greater': 'End date must be after start date'
      }),
    minAmount: Joi.number()
      .min(0)
      .precision(2)
      .optional()
      .messages({
        'number.min': 'Minimum amount cannot be negative'
      }),
    maxAmount: Joi.number()
      .min(0)
      .precision(2)
      .greater(Joi.ref('minAmount'))
      .optional()
      .messages({
        'number.min': 'Maximum amount cannot be negative',
        'number.greater': 'Maximum amount must be greater than minimum amount'
      })
  });

  return schema.validate(data, { abortEarly: false });
};

// Payment validation schema
const validatePaymentData = (data) => {
  const schema = Joi.object({
    transactionId: Joi.string()
      .trim()
      .required()
      .messages({
        'any.required': 'Transaction ID is required'
      }),
    paymentStatus: Joi.string()
      .valid('pending', 'completed', 'failed', 'refunded')
      .required()
      .messages({
        'any.only': 'Invalid payment status',
        'any.required': 'Payment status is required'
      }),
    paymentDate: Joi.date()
      .iso()
      .required()
      .messages({
        'date.format': 'Payment date must be in ISO format',
        'any.required': 'Payment date is required'
      }),
    amount: Joi.number()
      .min(0)
      .precision(2)
      .required()
      .messages({
        'number.min': 'Amount cannot be negative',
        'any.required': 'Amount is required'
      })
  });

  return schema.validate(data, { abortEarly: false });
};

// Tracking validation schema
const validateTrackingData = (data) => {
  const schema = Joi.object({
    trackingNumber: Joi.string()
      .trim()
      .alphanum()
      .required()
      .messages({
        'string.alphanum': 'Tracking number must be alphanumeric',
        'any.required': 'Tracking number is required'
      }),
    carrier: Joi.string()
      .trim()
      .min(2)
      .max(50)
      .required()
      .messages({
        'string.min': 'Carrier name must be at least 2 characters long',
        'string.max': 'Carrier name cannot exceed 50 characters',
        'any.required': 'Carrier is required'
      }),
    estimatedDelivery: Joi.date()
      .iso()
      .greater('now')
      .optional()
      .messages({
        'date.format': 'Estimated delivery date must be in ISO format',
        'date.greater': 'Estimated delivery date must be in the future'
      })
  });

  return schema.validate(data, { abortEarly: false });
};

module.exports = {
  validateOrderData,
  validateOrderUpdateData,
  validateOrderStatusUpdate,
  validateQueryParams,
  validatePaymentData,
  validateTrackingData,
  addressSchema,
  orderItemSchema,
  patterns
};