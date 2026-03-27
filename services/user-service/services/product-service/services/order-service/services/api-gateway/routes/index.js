const express = require('express');
const router = express.Router();
const axios = require('axios');
const { authenticateToken, optionalAuth } = require('./middleware/auth');
const { catchAsync } = require('./middleware/errorHandler');

// Service URLs
const userServiceUrl = process.env.USER_SERVICE_URL || 'http://localhost:3001';
const productServiceUrl = process.env.PRODUCT_SERVICE_URL || 'http://localhost:3002';
const orderServiceUrl = process.env.ORDER_SERVICE_URL || 'http://localhost:3003';

// =========================================
// API INFORMATION ROUTES
// =========================================

// @desc    Get API information and available endpoints
// @route   GET /api/info
// @access  Public
const getAPIInfo = (req, res) => {
  res.json({
    success: true,
    message: 'E-Commerce Microservices API',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
    services: {
      'user-service': {
        url: userServiceUrl,
        endpoints: [
          'POST /api/auth/register',
          'POST /api/auth/login',
          'POST /api/auth/logout',
          'POST /api/auth/refresh',
          'GET /api/auth/profile',
          'PUT /api/auth/profile'
        ]
      },
      'product-service': {
        url: productServiceUrl,
        endpoints: [
          'GET /api/products',
          'GET /api/products/:id',
          'POST /api/products',
          'PUT /api/products/:id',
          'DELETE /api/products/:id',
          'GET /api/products/featured',
          'GET /api/products/search',
          'GET /api/categories',
          'GET /api/categories/:id',
          'POST /api/categories'
        ]
      },
      'order-service': {
        url: orderServiceUrl,
        endpoints: [
          'POST /api/orders',
          'GET /api/orders/my',
          'GET /api/orders/:id',
          'PATCH /api/orders/:id/cancel',
          'GET /api/orders/stats'
        ]
      }
    },
    rateLimits: {
      window: `${process.env.RATE_LIMIT_WINDOW || 15} minutes`,
      maxRequests: process.env.RATE_LIMIT_MAX_REQUESTS || 1000
    }
  });
};

// =========================================
// AGGREGATION ROUTES
// =========================================

// @desc    Get dashboard data (aggregated from multiple services)
// @route   GET /api/dashboard
// @access  Private
const getDashboardData = async (req, res) => {
  try {
    const userId = req.user.userId;
    const token = req.headers.authorization;

    // Parallel requests to multiple services
    const requests = [
      // User profile
      axios.get(`${userServiceUrl}/auth/profile`, {
        headers: { Authorization: token },
        timeout: 5000
      }).catch(err => ({ error: err.message })),

      // User orders
      axios.get(`${orderServiceUrl}/orders/my?limit=5`, {
        headers: { Authorization: token },
        timeout: 5000
      }).catch(err => ({ error: err.message })),

      // Order stats
      axios.get(`${orderServiceUrl}/orders/stats`, {
        headers: { Authorization: token },
        timeout: 5000
      }).catch(err => ({ error: err.message })),

      // Featured products
      axios.get(`${productServiceUrl}/products/featured?limit=8`, {
        timeout: 5000
      }).catch(err => ({ error: err.message }))
    ];

    const [userResponse, ordersResponse, statsResponse, productsResponse] = await Promise.all(requests);

    const dashboardData = {
      user: userResponse.data?.success ? userResponse.data.data.user : null,
      recentOrders: ordersResponse.data?.success ? ordersResponse.data.data.orders : [],
      orderStats: statsResponse.data?.success ? statsResponse.data.data.stats : null,
      featuredProducts: productsResponse.data?.success ? productsResponse.data.data.products : [],
      errors: []
    };

    // Collect any errors
    if (userResponse.error) dashboardData.errors.push({ service: 'user', error: userResponse.error });
    if (ordersResponse.error) dashboardData.errors.push({ service: 'orders', error: ordersResponse.error });
    if (statsResponse.error) dashboardData.errors.push({ service: 'stats', error: statsResponse.error });
    if (productsResponse.error) dashboardData.errors.push({ service: 'products', error: productsResponse.error });

    res.json({
      success: true,
      message: 'Dashboard data retrieved successfully',
      data: dashboardData
    });
  } catch (error) {
    console.error('Dashboard aggregation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving dashboard data',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Search across products (with optional filters)
// @route   GET /api/search
// @access  Public
const globalSearch = async (req, res) => {
  try {
    const { q, category, minPrice, maxPrice, limit = 20 } = req.query;

    if (!q) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }

    // Build search URL with filters
    let searchUrl = `${productServiceUrl}/products/search?q=${encodeURIComponent(q)}&limit=${limit}`;
    if (category) searchUrl += `&category=${encodeURIComponent(category)}`;
    if (minPrice) searchUrl += `&minPrice=${minPrice}`;
    if (maxPrice) searchUrl += `&maxPrice=${maxPrice}`;

    const response = await axios.get(searchUrl, { timeout: 10000 });

    res.json({
      success: true,
      message: 'Search completed successfully',
      data: response.data.data,
      query: { q, category, minPrice, maxPrice, limit }
    });
  } catch (error) {
    console.error('Global search error:', error);
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else {
      res.status(500).json({
        success: false,
        message: 'Search service temporarily unavailable'
      });
    }
  }
};

// @desc    Get service health status
// @route   GET /api/services/health
// @access  Public
const getServicesHealth = async (req, res) => {
  try {
    const services = [
      { name: 'user-service', url: `${userServiceUrl}/health` },
      { name: 'product-service', url: `${productServiceUrl}/health` },
      { name: 'order-service', url: `${orderServiceUrl}/health` }
    ];

    const healthChecks = await Promise.allSettled(
      services.map(service =>
        axios.get(service.url, { timeout: 5000 })
          .then(response => ({
            name: service.name,
            status: 'healthy',
            responseTime: response.headers['x-response-time'] || 'N/A',
            data: response.data
          }))
          .catch(error => ({
            name: service.name,
            status: 'unhealthy',
            error: error.message
          }))
      )
    );

    const results = healthChecks.map(result => result.value);
    const allHealthy = results.every(service => service.status === 'healthy');

    res.status(allHealthy ? 200 : 503).json({
      success: true,
      message: 'Service health check completed',
      overallStatus: allHealthy ? 'healthy' : 'degraded',
      services: results,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Health check failed',
      error: error.message
    });
  }
};

// =========================================
// ROUTE DEFINITIONS
// =========================================

router.get('/info', getAPIInfo);
router.get('/dashboard', authenticateToken, catchAsync(getDashboardData));
router.get('/search', catchAsync(globalSearch));
router.get('/services/health', catchAsync(getServicesHealth));

module.exports = router;