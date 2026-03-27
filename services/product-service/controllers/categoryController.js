const Category = require('../models/Category');
const Product = require('../models/Product');
const { validateCategoryData, validateCategoryUpdateData } = require('../utils/validators');

// @desc    Get all categories
// @route   GET /categories
// @access  Public
const getAllCategories = async (req, res) => {
  try {
    const { tree = false, active = true } = req.query;

    let categories;

    if (tree === 'true') {
      // Return nested tree structure
      categories = await Category.getNestedTree();
    } else {
      // Return flat list
      const query = active === 'true' ? { isActive: true } : {};
      categories = await Category.find(query)
        .populate('parentCategory', 'name slug')
        .sort({ level: 1, sortOrder: 1 });
    }

    res.status(200).json({
      success: true,
      message: 'Categories retrieved successfully',
      data: { categories }
    });
  } catch (error) {
    console.error('Get all categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get single category
// @route   GET /categories/:id
// @access  Public
const getCategoryById = async (req, res) => {
  try {
    const category = await Category.findOne({
      _id: req.params.id,
      isActive: true
    }).populate('parentCategory', 'name slug');

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    // Get subcategories
    const subcategories = await category.getSubcategories();

    // Get category path/breadcrumb
    const path = await category.getPath();

    res.status(200).json({
      success: true,
      message: 'Category retrieved successfully',
      data: {
        category,
        subcategories,
        path
      }
    });
  } catch (error) {
    console.error('Get category by ID error:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get category by slug
// @route   GET /categories/slug/:slug
// @access  Public
const getCategoryBySlug = async (req, res) => {
  try {
    const category = await Category.findOne({
      slug: req.params.slug,
      isActive: true
    }).populate('parentCategory', 'name slug');

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    // Get subcategories
    const subcategories = await category.getSubcategories();

    // Get category path/breadcrumb
    const path = await category.getPath();

    res.status(200).json({
      success: true,
      message: 'Category retrieved successfully',
      data: {
        category,
        subcategories,
        path
      }
    });
  } catch (error) {
    console.error('Get category by slug error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get root categories
// @route   GET /categories/root
// @access  Public
const getRootCategories = async (req, res) => {
  try {
    const categories = await Category.getRootCategories();

    res.status(200).json({
      success: true,
      message: 'Root categories retrieved successfully',
      data: { categories }
    });
  } catch (error) {
    console.error('Get root categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Create new category
// @route   POST /categories
// @access  Private (Admin)
const createCategory = async (req, res) => {
  try {
    // Validate input data
    const { error, value } = validateCategoryData(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }

    const { parentCategory, ...categoryData } = value;

    // If parent category is specified, validate it exists and set level
    if (parentCategory) {
      const parent = await Category.findById(parentCategory);
      if (!parent || !parent.isActive) {
        return res.status(400).json({
          success: false,
          message: 'Parent category not found'
        });
      }
      categoryData.level = parent.level + 1;
      categoryData.parentCategory = parentCategory;
    } else {
      categoryData.level = 0;
    }

    // Create category
    const category = new Category(categoryData);
    await category.save();

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: { category }
    });
  } catch (error) {
    console.error('Create category error:', error);
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Category with this name already exists'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update category
// @route   PUT /categories/:id
// @access  Private (Admin)
const updateCategory = async (req, res) => {
  try {
    // Validate input data
    const { error, value } = validateCategoryUpdateData(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }

    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    // If parent category is being changed, validate it
    if (value.parentCategory !== undefined) {
      if (value.parentCategory && value.parentCategory.toString() === req.params.id) {
        return res.status(400).json({
          success: false,
          message: 'Category cannot be its own parent'
        });
      }

      if (value.parentCategory) {
        const parent = await Category.findById(value.parentCategory);
        if (!parent || !parent.isActive) {
          return res.status(400).json({
            success: false,
            message: 'Parent category not found'
          });
        }
        value.level = parent.level + 1;
      } else {
        value.level = 0;
      }
    }

    // Update category
    Object.keys(value).forEach(key => {
      category[key] = value[key];
    });

    await category.save();

    res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: { category }
    });
  } catch (error) {
    console.error('Update category error:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID'
      });
    }
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Category with this name already exists'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Delete category (soft delete)
// @route   DELETE /categories/:id
// @access  Private (Admin)
const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    // Check if category has products
    const productCount = await Product.countDocuments({
      category: category.name,
      isActive: true
    });

    if (productCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category. It has ${productCount} products. Please move or delete products first.`
      });
    }

    // Check if category has subcategories
    const subcategoryCount = await Category.countDocuments({
      parentCategory: category._id,
      isActive: true
    });

    if (subcategoryCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category. It has ${subcategoryCount} subcategories. Please delete subcategories first.`
      });
    }

    // Soft delete by setting isActive to false
    category.isActive = false;
    await category.save();

    res.status(200).json({
      success: true,
      message: 'Category deleted successfully'
    });
  } catch (error) {
    console.error('Delete category error:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get products in category
// @route   GET /categories/:id/products
// @access  Public
const getCategoryProducts = async (req, res) => {
  try {
    const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

    const category = await Category.findOne({
      _id: req.params.id,
      isActive: true
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Get products in category
    const [products, total] = await Promise.all([
      Product.find({
        category: category.name,
        isActive: true
      })
        .sort(sort)
        .limit(Number(limit))
        .skip(skip)
        .lean(),
      Product.countDocuments({
        category: category.name,
        isActive: true
      })
    ]);

    // Calculate pagination info
    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      success: true,
      message: 'Category products retrieved successfully',
      data: {
        category: {
          id: category._id,
          name: category.name,
          slug: category.slug
        },
        products,
        pagination: {
          currentPage: Number(page),
          totalPages,
          totalProducts: total,
          limit: Number(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get category products error:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  getAllCategories,
  getCategoryById,
  getCategoryBySlug,
  getRootCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoryProducts
};