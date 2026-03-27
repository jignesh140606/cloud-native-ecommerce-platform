const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
    maxlength: [100, 'Product name cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Product description is required'],
    trim: true,
    maxlength: [2000, 'Product description cannot exceed 2000 characters']
  },
  price: {
    type: Number,
    required: [true, 'Product price is required'],
    min: [0, 'Price cannot be negative']
  },
  category: {
    type: String,
    required: [true, 'Product category is required'],
    trim: true
  },
  brand: {
    type: String,
    trim: true,
    maxlength: [50, 'Brand name cannot exceed 50 characters']
  },
  stock: {
    type: Number,
    required: [true, 'Stock quantity is required'],
    min: [0, 'Stock cannot be negative'],
    default: 0
  },
  images: [{
    type: String,
    validate: {
      validator: function(url) {
        return /^(https?:\/\/)|(\/uploads\/)/.test(url);
      },
      message: 'Please provide a valid image URL or file path'
    }
  }],
  sku: {
    type: String,
    unique: true,
    sparse: true, // Allow multiple null values
    trim: true,
    uppercase: true
  },
  weight: {
    type: Number,
    min: [0, 'Weight cannot be negative']
  },
  dimensions: {
    length: { type: Number, min: 0 },
    width: { type: Number, min: 0 },
    height: { type: Number, min: 0 }
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  rating: {
    average: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
    },
    count: {
      type: Number,
      min: 0,
      default: 0
    }
  },
  featured: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: String, // User ID from User Service
    required: true
  }
}, {
  timestamps: true,
  versionKey: false
});

// Indexes for better query performance
productSchema.index({ name: 'text', description: 'text' });
productSchema.index({ category: 1 });
productSchema.index({ brand: 1 });
productSchema.index({ price: 1 });
productSchema.index({ stock: 1 });
productSchema.index({ isActive: 1 });
productSchema.index({ featured: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ 'rating.average': -1 });

// Compound indexes for common query patterns
productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ price: 1, isActive: 1 });
productSchema.index({ brand: 1, category: 1 });

// Pre-save middleware to generate SKU if not provided
productSchema.pre('save', function(next) {
  if (!this.sku && this.isNew) {
    // Generate SKU: BRAND-CATEGORY-RANDOM
    const brandCode = this.brand ? this.brand.substring(0, 3).toUpperCase() : 'GEN';
    const categoryCode = this.category.substring(0, 3).toUpperCase();
    const randomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.sku = `${brandCode}-${categoryCode}-${randomCode}`;
  }
  next();
});

// Virtual for stock status
productSchema.virtual('stockStatus').get(function() {
  if (this.stock === 0) return 'out-of-stock';
  if (this.stock <= 10) return 'low-stock';
  return 'in-stock';
});

// Virtual for formatted price
productSchema.virtual('formattedPrice').get(function() {
  return `$${this.price.toFixed(2)}`;
});

// Instance method to check if product is available
productSchema.methods.isAvailable = function(quantity = 1) {
  return this.isActive && this.stock >= quantity;
};

// Instance method to update stock
productSchema.methods.updateStock = function(quantity, operation = 'subtract') {
  if (operation === 'subtract') {
    this.stock = Math.max(0, this.stock - quantity);
  } else if (operation === 'add') {
    this.stock += quantity;
  } else if (operation === 'set') {
    this.stock = Math.max(0, quantity);
  }
  return this.save();
};

// Instance method to update rating
productSchema.methods.updateRating = function(newRating) {
  const totalRatings = this.rating.count * this.rating.average + newRating;
  this.rating.count += 1;
  this.rating.average = totalRatings / this.rating.count;
  return this.save();
};

// Static method to find products by category
productSchema.statics.findByCategory = function(category, options = {}) {
  const { limit = 20, skip = 0, sort = '-createdAt' } = options;
  return this.find({ category, isActive: true })
    .sort(sort)
    .limit(limit)
    .skip(skip);
};

// Static method to search products
productSchema.statics.searchProducts = function(query, options = {}) {
  const { limit = 20, skip = 0, sort = '-createdAt' } = options;
  return this.find({
    $text: { $search: query },
    isActive: true
  })
  .sort(sort)
  .limit(limit)
  .skip(skip);
};

// Static method to find featured products
productSchema.statics.findFeatured = function(options = {}) {
  const { limit = 10, skip = 0 } = options;
  return this.find({ featured: true, isActive: true })
    .sort('-rating.average')
    .limit(limit)
    .skip(skip);
};

// Static method to find products by price range
productSchema.statics.findByPriceRange = function(minPrice, maxPrice, options = {}) {
  const { limit = 20, skip = 0, sort = 'price' } = options;
  return this.find({
    price: { $gte: minPrice, $lte: maxPrice },
    isActive: true
  })
  .sort(sort)
  .limit(limit)
  .skip(skip);
};

// Ensure virtual fields are serialized
productSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Product', productSchema);