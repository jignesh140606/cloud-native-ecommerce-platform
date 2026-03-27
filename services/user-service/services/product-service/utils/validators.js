const Joi = require('joi');

// Common validation patterns
const patterns = {
  objectId: /^[0-9a-fA-F]{24}$/,
  url: /^(https?:\/\/)|(\/uploads\/)/,
  slug: /^[a-z0-9]+(?:-[a-z0-9]+)*$/
};

// Product validation schema
const validateProductData = (data) => {
  const schema = Joi.object({
    name: Joi.string()
      .trim()
      .min(2)
      .max(100)
      .required()
      .messages({
        'string.min': 'Product name must be at least 2 characters long',
        'string.max': 'Product name cannot exceed 100 characters',
        'any.required': 'Product name is required'
      }),
    description: Joi.string()
      .trim()
      .min(10)
      .max(2000)
      .required()
      .messages({
        'string.min': 'Product description must be at least 10 characters long',
        'string.max': 'Product description cannot exceed 2000 characters',
        'any.required': 'Product description is required'
      }),
    price: Joi.number()
      .min(0)
      .precision(2)
      .required()
      .messages({
        'number.min': 'Price cannot be negative',
        'any.required': 'Price is required'
      }),
    category: Joi.string()
      .trim()
      .min(2)
      .max(50)
      .required()
      .messages({
        'string.min': 'Category must be at least 2 characters long',
        'string.max': 'Category cannot exceed 50 characters',
        'any.required': 'Category is required'
      }),
    brand: Joi.string()
      .trim()
      .max(50)
      .allow('')
      .messages({
        'string.max': 'Brand name cannot exceed 50 characters'
      }),
    stock: Joi.number()
      .integer()
      .min(0)
      .required()
      .messages({
        'number.min': 'Stock cannot be negative',
        'number.integer': 'Stock must be a whole number',
        'any.required': 'Stock quantity is required'
      }),
    images: Joi.array()
      .items(
        Joi.string()
          .pattern(patterns.url)
          .messages({
            'string.pattern.base': 'Please provide a valid image URL or file path'
          })
      )
      .max(10)
      .messages({
        'array.max': 'Maximum 10 images allowed'
      }),
    sku: Joi.string()
      .trim()
      .uppercase()
      .max(50)
      .allow('')
      .messages({
        'string.max': 'SKU cannot exceed 50 characters'
      }),
    weight: Joi.number()
      .min(0)
      .precision(2)
      .messages({
        'number.min': 'Weight cannot be negative'
      }),
    dimensions: Joi.object({
      length: Joi.number().min(0).precision(2),
      width: Joi.number().min(0).precision(2),
      height: Joi.number().min(0).precision(2)
    }),
    tags: Joi.array()
      .items(
        Joi.string()
          .trim()
          .lowercase()
          .max(30)
      )
      .max(20)
      .messages({
        'array.max': 'Maximum 20 tags allowed'
      }),
    featured: Joi.boolean(),
    isActive: Joi.boolean()
  });

  return schema.validate(data, { abortEarly: false });
};

// Product update validation schema
const validateProductUpdateData = (data) => {
  const schema = Joi.object({
    name: Joi.string()
      .trim()
      .min(2)
      .max(100)
      .messages({
        'string.min': 'Product name must be at least 2 characters long',
        'string.max': 'Product name cannot exceed 100 characters'
      }),
    description: Joi.string()
      .trim()
      .min(10)
      .max(2000)
      .messages({
        'string.min': 'Product description must be at least 10 characters long',
        'string.max': 'Product description cannot exceed 2000 characters'
      }),
    price: Joi.number()
      .min(0)
      .precision(2)
      .messages({
        'number.min': 'Price cannot be negative'
      }),
    category: Joi.string()
      .trim()
      .min(2)
      .max(50)
      .messages({
        'string.min': 'Category must be at least 2 characters long',
        'string.max': 'Category cannot exceed 50 characters'
      }),
    brand: Joi.string()
      .trim()
      .max(50)
      .allow('')
      .messages({
        'string.max': 'Brand name cannot exceed 50 characters'
      }),
    stock: Joi.number()
      .integer()
      .min(0)
      .messages({
        'number.min': 'Stock cannot be negative',
        'number.integer': 'Stock must be a whole number'
      }),
    images: Joi.array()
      .items(
        Joi.string()
          .pattern(patterns.url)
          .messages({
            'string.pattern.base': 'Please provide a valid image URL or file path'
          })
      )
      .max(10)
      .messages({
        'array.max': 'Maximum 10 images allowed'
      }),
    sku: Joi.string()
      .trim()
      .uppercase()
      .max(50)
      .allow('')
      .messages({
        'string.max': 'SKU cannot exceed 50 characters'
      }),
    weight: Joi.number()
      .min(0)
      .precision(2)
      .messages({
        'number.min': 'Weight cannot be negative'
      }),
    dimensions: Joi.object({
      length: Joi.number().min(0).precision(2),
      width: Joi.number().min(0).precision(2),
      height: Joi.number().min(0).precision(2)
    }),
    tags: Joi.array()
      .items(
        Joi.string()
          .trim()
          .lowercase()
          .max(30)
      )
      .max(20)
      .messages({
        'array.max': 'Maximum 20 tags allowed'
      }),
    featured: Joi.boolean(),
    isActive: Joi.boolean()
  });

  return schema.validate(data, { abortEarly: false });
};

// Category validation schema
const validateCategoryData = (data) => {
  const schema = Joi.object({
    name: Joi.string()
      .trim()
      .min(2)
      .max(50)
      .required()
      .messages({
        'string.min': 'Category name must be at least 2 characters long',
        'string.max': 'Category name cannot exceed 50 characters',
        'any.required': 'Category name is required'
      }),
    description: Joi.string()
      .trim()
      .max(500)
      .allow('')
      .messages({
        'string.max': 'Category description cannot exceed 500 characters'
      }),
    image: Joi.string()
      .pattern(patterns.url)
      .allow('')
      .messages({
        'string.pattern.base': 'Please provide a valid image URL or file path'
      }),
    parentCategory: Joi.string()
      .pattern(patterns.objectId)
      .allow(null)
      .messages({
        'string.pattern.base': 'Invalid parent category ID'
      }),
    sortOrder: Joi.number()
      .integer()
      .min(0)
      .default(0),
    isActive: Joi.boolean().default(true),
    'metadata.featured': Joi.boolean().default(false)
  });

  return schema.validate(data, { abortEarly: false });
};

// Category update validation schema
const validateCategoryUpdateData = (data) => {
  const schema = Joi.object({
    name: Joi.string()
      .trim()
      .min(2)
      .max(50)
      .messages({
        'string.min': 'Category name must be at least 2 characters long',
        'string.max': 'Category name cannot exceed 50 characters'
      }),
    description: Joi.string()
      .trim()
      .max(500)
      .allow('')
      .messages({
        'string.max': 'Category description cannot exceed 500 characters'
      }),
    image: Joi.string()
      .pattern(patterns.url)
      .allow('')
      .messages({
        'string.pattern.base': 'Please provide a valid image URL or file path'
      }),
    parentCategory: Joi.string()
      .pattern(patterns.objectId)
      .allow(null)
      .messages({
        'string.pattern.base': 'Invalid parent category ID'
      }),
    sortOrder: Joi.number()
      .integer()
      .min(0),
    isActive: Joi.boolean(),
    'metadata.featured': Joi.boolean()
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
      .default(20)
      .messages({
        'number.min': 'Limit must be at least 1',
        'number.max': 'Limit cannot exceed 100'
      }),
    sortBy: Joi.string()
      .valid('name', 'price', 'createdAt', 'stock', 'rating.average')
      .default('createdAt'),
    sortOrder: Joi.string()
      .valid('asc', 'desc')
      .default('desc'),
    category: Joi.string()
      .trim()
      .max(50),
    brand: Joi.string()
      .trim()
      .max(50),
    minPrice: Joi.number()
      .min(0)
      .precision(2)
      .messages({
        'number.min': 'Minimum price cannot be negative'
      }),
    maxPrice: Joi.number()
      .min(0)
      .precision(2)
      .greater(Joi.ref('minPrice'))
      .messages({
        'number.min': 'Maximum price cannot be negative',
        'number.greater': 'Maximum price must be greater than minimum price'
      }),
    search: Joi.string()
      .trim()
      .max(100),
    featured: Joi.boolean(),
    inStock: Joi.boolean()
  });

  return schema.validate(data, { abortEarly: false });
};

// Stock update validation
const validateStockUpdate = (data) => {
  const schema = Joi.object({
    quantity: Joi.number()
      .integer()
      .min(0)
      .required()
      .messages({
        'number.min': 'Quantity cannot be negative',
        'number.integer': 'Quantity must be a whole number',
        'any.required': 'Quantity is required'
      }),
    operation: Joi.string()
      .valid('set', 'add', 'subtract')
      .default('set')
      .messages({
        'any.only': 'Operation must be set, add, or subtract'
      })
  });

  return schema.validate(data, { abortEarly: false });
};

module.exports = {
  validateProductData,
  validateProductUpdateData,
  validateCategoryData,
  validateCategoryUpdateData,
  validateQueryParams,
  validateStockUpdate,
  patterns
};