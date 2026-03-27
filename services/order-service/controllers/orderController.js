const axios = require('axios');
const Order = require('../models/Order');
const {
  validateOrderData,
  validateOrderUpdateData,
  validateOrderStatusUpdate,
  validateQueryParams
} = require('../utils/validators');

// Helper function to verify user exists
const verifyUser = async (userId, token) => {
  try {
    const userServiceUrl = process.env.USER_SERVICE_URL || 'http://localhost:3001';
    const response = await axios.get(`${userServiceUrl}/auth/profile`, {
      headers: {
        'Authorization': `Bearer ${token}`
      },
      timeout: 5000
    });
    return response.data.success ? response.data.data.user : null;
  } catch (error) {
    console.error('Error verifying user:', error.message);
    return null;
  }
};

// Helper function to verify and get product details
const verifyProducts = async (items) => {
  try {
    const productServiceUrl = process.env.PRODUCT_SERVICE_URL || 'http://localhost:3002';
    const verifiedItems = [];

    for (const item of items) {
      const response = await axios.get(`${productServiceUrl}/products/${item.productId}`, {
        timeout: 5000
      });

      if (response.data.success) {
        const product = response.data.data.product;

        // Check if product is available and has enough stock
        if (!product.isActive) {
          throw new Error(`Product "${product.name}" is not available`);
        }

        if (product.stock < item.quantity) {
          throw new Error(`Insufficient stock for "${product.name}". Available: ${product.stock}, Requested: ${item.quantity}`);
        }

        verifiedItems.push({
          productId: product._id,
          productName: product.name,
          productSku: product.sku,
          quantity: item.quantity,
          unitPrice: product.price,
          totalPrice: item.quantity * product.price,
          productImage: product.images && product.images[0] ? product.images[0] : null
        });
      } else {
        throw new Error(`Product with ID ${item.productId} not found`);
      }
    }

    return verifiedItems;
  } catch (error) {
    console.error('Error verifying products:', error.message);
    throw error;
  }
};

// Helper function to update product stock
const updateProductStock = async (productId, quantity, operation = 'subtract') => {
  try {
    const productServiceUrl = process.env.PRODUCT_SERVICE_URL || 'http://localhost:3002';
    await axios.patch(`${productServiceUrl}/products/${productId}/stock`, {
      quantity,
      operation
    }, {
      timeout: 5000
    });
  } catch (error) {
    console.error(`Error updating stock for product ${productId}:`, error.message);
  }
};

// @desc    Create new order
// @route   POST /orders
// @access  Private
const createOrder = async (req, res) => {
  try {
    // Validate input data
    const { error, value } = validateOrderData(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }

    const {
      items,
      shippingAddress,
      billingAddress,
      paymentMethod,
      shipping,
      notes
    } = value;

    // Get user ID from authentication middleware
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User authentication required'
      });
    }

    // Verify products and calculate totals
    const verifiedItems = await verifyProducts(items);

    // Calculate totals
    const subtotal = verifiedItems.reduce((sum, item) => sum + item.totalPrice, 0);
    const tax = subtotal * 0.08; // 8% tax rate (should be configurable)
    const shippingCost = shipping?.cost || 0;
    const totalAmount = subtotal + tax + shippingCost;

    // Create order data
    const orderData = {
      userId,
      items: verifiedItems,
      subtotal,
      tax,
      shipping: {
        cost: shippingCost,
        method: shipping?.method || 'standard'
      },
      totalAmount,
      paymentMethod,
      shippingAddress,
      billingAddress: billingAddress || { ...shippingAddress, sameAsShipping: true },
      notes,
      status: 'pending',
      paymentStatus: 'pending',
      timeline: [{
        status: 'pending',
        timestamp: new Date(),
        note: 'Order created',
        updatedBy: userId
      }]
    };

    // Create order
    const order = new Order(orderData);
    await order.save();

    // Update product stocks
    for (const item of verifiedItems) {
      await updateProductStock(item.productId, item.quantity, 'subtract');
    }

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: { order }
    });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get all orders for authenticated user
// @route   GET /orders/my
// @access  Private
const getMyOrders = async (req, res) => {
  try {
    // Validate query parameters
    const { error, value } = validateQueryParams(req.query);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Invalid query parameters',
        errors: error.details.map(detail => detail.message)
      });
    }

    const {
      page = 1,
      limit = 10,
      status,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = value;

    const userId = req.user?.userId;
    const skip = (page - 1) * limit;

    // Build query
    const query = { userId };
    if (status) query.status = status;

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Execute query
    const [orders, total] = await Promise.all([
      Order.find(query)
        .sort(sort)
        .limit(Number(limit))
        .skip(skip)
        .lean(),
      Order.countDocuments(query)
    ]);

    // Calculate pagination info
    const totalPages = Math.ceil(total / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    res.status(200).json({
      success: true,
      message: 'Orders retrieved successfully',
      data: {
        orders,
        pagination: {
          currentPage: Number(page),
          totalPages,
          totalOrders: total,
          hasNextPage,
          hasPrevPage,
          limit: Number(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get my orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get single order by ID
// @route   GET /orders/:id
// @access  Private
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    const order = await Order.findOne({
      _id: id,
      userId // Ensure user can only access their own orders
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Order retrieved successfully',
      data: { order }
    });
  } catch (error) {
    console.error('Get order by ID error:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update order status
// @route   PATCH /orders/:id/status
// @access  Private (Admin)
const updateOrderStatus = async (req, res) => {
  try {
    // Validate input data
    const { error, value } = validateOrderStatusUpdate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }

    const { id } = req.params;
    const { status, note } = value;
    const updatedBy = req.user?.userId || 'admin';

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Update order status with timeline
    await order.updateStatus(status, note, updatedBy);

    res.status(200).json({
      success: true,
      message: 'Order status updated successfully',
      data: { order }
    });
  } catch (error) {
    console.error('Update order status error:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Cancel order
// @route   PATCH /orders/:id/cancel
// @access  Private
const cancelOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    const order = await Order.findOne({
      _id: id,
      userId // Ensure user can only cancel their own orders
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (!order.canBeCancelled()) {
      return res.status(400).json({
        success: false,
        message: `Order cannot be cancelled. Current status: ${order.status}`
      });
    }

    // Restore product stocks
    for (const item of order.items) {
      await updateProductStock(item.productId, item.quantity, 'add');
    }

    // Update order status
    await order.updateStatus('cancelled', 'Order cancelled by customer', userId);

    res.status(200).json({
      success: true,
      message: 'Order cancelled successfully',
      data: { order }
    });
  } catch (error) {
    console.error('Cancel order error:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Add tracking information
// @route   PATCH /orders/:id/tracking
// @access  Private (Admin)
const addTracking = async (req, res) => {
  try {
    const { id } = req.params;
    const { trackingNumber, carrier, estimatedDelivery } = req.body;

    if (!trackingNumber || !carrier) {
      return res.status(400).json({
        success: false,
        message: 'Tracking number and carrier are required'
      });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    await order.addTracking(trackingNumber, carrier, estimatedDelivery);

    res.status(200).json({
      success: true,
      message: 'Tracking information added successfully',
      data: { order }
    });
  } catch (error) {
    console.error('Add tracking error:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get order statistics for user
// @route   GET /orders/stats
// @access  Private
const getOrderStats = async (req, res) => {
  try {
    const userId = req.user?.userId;

    const stats = await Order.getStats(userId);

    res.status(200).json({
      success: true,
      message: 'Order statistics retrieved successfully',
      data: { stats }
    });
  } catch (error) {
    console.error('Get order stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get all orders (Admin only)
// @route   GET /orders/all
// @access  Private (Admin)
const getAllOrders = async (req, res) => {
  try {
    // Validate query parameters
    const { error, value } = validateQueryParams(req.query);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Invalid query parameters',
        errors: error.details.map(detail => detail.message)
      });
    }

    const {
      page = 1,
      limit = 20,
      status,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = value;

    const skip = (page - 1) * limit;

    // Build query
    const query = {};
    if (status) query.status = status;

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Execute query
    const [orders, total] = await Promise.all([
      Order.find(query)
        .sort(sort)
        .limit(Number(limit))
        .skip(skip)
        .lean(),
      Order.countDocuments(query)
    ]);

    // Calculate pagination info
    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      success: true,
      message: 'Orders retrieved successfully',
      data: {
        orders,
        pagination: {
          currentPage: Number(page),
          totalPages,
          totalOrders: total,
          limit: Number(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get all orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
  addTracking,
  getOrderStats,
  getAllOrders
};