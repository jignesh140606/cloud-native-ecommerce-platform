const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Category name is required'],
    unique: true,
    trim: true,
    maxlength: [50, 'Category name cannot exceed 50 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Category description cannot exceed 500 characters']
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true,
    trim: true
  },
  image: {
    type: String,
    validate: {
      validator: function(url) {
        return !url || /^(https?:\/\/)|(\/uploads\/)/.test(url);
      },
      message: 'Please provide a valid image URL or file path'
    }
  },
  parentCategory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    default: null
  },
  level: {
    type: Number,
    default: 0
  },
  sortOrder: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  metadata: {
    productCount: {
      type: Number,
      default: 0
    },
    featured: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true,
  versionKey: false
});

// Indexes
categorySchema.index({ name: 1 });
categorySchema.index({ slug: 1 });
categorySchema.index({ parentCategory: 1 });
categorySchema.index({ isActive: 1 });
categorySchema.index({ level: 1 });
categorySchema.index({ sortOrder: 1 });

// Pre-save middleware to generate slug
categorySchema.pre('save', function(next) {
  if (this.isModified('name')) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '') // Remove special characters
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .trim();
  }
  next();
});

// Instance method to get all subcategories
categorySchema.methods.getSubcategories = function() {
  return this.constructor.find({ parentCategory: this._id, isActive: true });
};

// Instance method to get category path (breadcrumb)
categorySchema.methods.getPath = async function() {
  const path = [this];
  let current = this;

  while (current.parentCategory) {
    current = await this.constructor.findById(current.parentCategory);
    if (current) {
      path.unshift(current);
    } else {
      break;
    }
  }

  return path;
};

// Static method to get category tree
categorySchema.statics.getCategoryTree = function() {
  return this.find({ isActive: true })
    .sort({ level: 1, sortOrder: 1 })
    .populate('parentCategory', 'name slug');
};

// Static method to get root categories
categorySchema.statics.getRootCategories = function() {
  return this.find({
    parentCategory: null,
    isActive: true
  }).sort({ sortOrder: 1 });
};

// Static method to build nested category tree
categorySchema.statics.getNestedTree = async function() {
  const categories = await this.find({ isActive: true })
    .sort({ level: 1, sortOrder: 1 })
    .lean();

  const categoryMap = {};
  const rootCategories = [];

  // Create a map of all categories
  categories.forEach(category => {
    categoryMap[category._id] = { ...category, children: [] };
  });

  // Build the tree structure
  categories.forEach(category => {
    if (category.parentCategory) {
      const parent = categoryMap[category.parentCategory];
      if (parent) {
        parent.children.push(categoryMap[category._id]);
      }
    } else {
      rootCategories.push(categoryMap[category._id]);
    }
  });

  return rootCategories;
};

module.exports = mongoose.model('Category', categorySchema);