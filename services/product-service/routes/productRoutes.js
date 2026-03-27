const express = require('express');
const router = express.Router();

// Import controllers
const {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  updateProductStock,
  getFeaturedProducts,
  searchProducts
} = require('../controllers/productController');

const {
  getAllCategories,
  getCategoryById,
  getCategoryBySlug,
  getRootCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoryProducts
} = require('../controllers/categoryController');

// Import middleware
const { catchAsync } = require('../middleware/errorHandler');

// =========================================
// PRODUCT ROUTES
// =========================================

// Special routes (must be before :id routes)
router.get('/featured', catchAsync(getFeaturedProducts));
router.get('/search', catchAsync(searchProducts));

// CRUD routes
router.route('/')
  .get(catchAsync(getAllProducts))
  .post(catchAsync(createProduct)); // Admin only in production

router.route('/:id')
  .get(catchAsync(getProductById))
  .put(catchAsync(updateProduct))    // Admin only in production
  .delete(catchAsync(deleteProduct)); // Admin only in production

// Stock management
router.patch('/:id/stock', catchAsync(updateProductStock)); // Admin only in production

// =========================================
// CATEGORY ROUTES
// =========================================

// Special category routes (must be before :id routes)
router.get('/categories/root', catchAsync(getRootCategories));
router.get('/categories/slug/:slug', catchAsync(getCategoryBySlug));

// Category CRUD routes
router.route('/categories')
  .get(catchAsync(getAllCategories))
  .post(catchAsync(createCategory)); // Admin only in production

router.route('/categories/:id')
  .get(catchAsync(getCategoryById))
  .put(catchAsync(updateCategory))    // Admin only in production
  .delete(catchAsync(deleteCategory)); // Admin only in production

// Get products in category
router.get('/categories/:id/products', catchAsync(getCategoryProducts));

module.exports = router;