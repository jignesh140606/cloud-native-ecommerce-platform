const express = require('express');
const router = express.Router();

// Import controllers
const {
  createOrder,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
  addTracking,
  getOrderStats,
  getAllOrders
} = require('../controllers/orderController');

// Import middleware
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { catchAsync } = require('../middleware/errorHandler');

// =========================================
// PUBLIC ROUTES (NO AUTHENTICATION)
// =========================================
// None - all order operations require authentication

// =========================================
// PROTECTED ROUTES (REQUIRE AUTHENTICATION)
// =========================================

// Apply authentication middleware to all routes
router.use(authenticateToken);

// User order routes
router.post('/', catchAsync(createOrder));                    // Create new order
router.get('/my', catchAsync(getMyOrders));                   // Get user's orders
router.get('/stats', catchAsync(getOrderStats));              // Get user's order statistics
router.get('/:id', catchAsync(getOrderById));                 // Get specific order (user's own)
router.patch('/:id/cancel', catchAsync(cancelOrder));         // Cancel order (user's own)

// =========================================
// ADMIN ROUTES (REQUIRE ADMIN ROLE)
// =========================================

// Admin order management routes
router.get('/admin/all', requireAdmin, catchAsync(getAllOrders));           // Get all orders (admin)
router.patch('/:id/status', requireAdmin, catchAsync(updateOrderStatus));   // Update order status (admin)
router.patch('/:id/tracking', requireAdmin, catchAsync(addTracking));       // Add tracking info (admin)

module.exports = router;