require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const winston = require('winston');
const { createProxyMiddleware } = require('http-proxy-middleware');

// Import routes and middleware
const routes = require('./routes');
const { authenticateToken, optionalAuth } = require('./middleware/auth');
const errorHandler = require('./middleware/errorHandler');

// Create Express app
const app = express();

// Configure Winston logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'api-gateway' },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Trust proxy for rate limiting and IP detection
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"]
    }
  }
}));

app.use(compression()); // Gzip compression

// CORS configuration
app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : [
    'http://localhost:3004',
    'http://localhost:3000'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Morgan logging with Winston
app.use(morgan('combined', {
  stream: {
    write: (message) => {
      logger.info(message.trim());
    }
  }
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: (process.env.RATE_LIMIT_WINDOW || 15) * 60 * 1000, // 15 minutes
  max: process.env.RATE_LIMIT_MAX_REQUESTS || 1000, // Limit each IP to 1000 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn(`Rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json({
      success: false,
      message: 'Too many requests from this IP, please try again later.'
    });
  }
});

// Apply rate limiting
app.use('/api', limiter);

// Service URLs
const userServiceUrl = process.env.USER_SERVICE_URL || 'http://localhost:3001';
const productServiceUrl = process.env.PRODUCT_SERVICE_URL || 'http://localhost:3002';
const orderServiceUrl = process.env.ORDER_SERVICE_URL || 'http://localhost:3003';

// Health check endpoint
app.get('/health', async (req, res) => {
  const axios = require('axios');

  const healthCheck = {
    service: 'api-gateway',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    services: {}
  };

  // Check all microservices
  const serviceChecks = [
    { name: 'user-service', url: `${userServiceUrl}/health` },
    { name: 'product-service', url: `${productServiceUrl}/health` },
    { name: 'order-service', url: `${orderServiceUrl}/health` }
  ];

  const checkPromises = serviceChecks.map(async (service) => {
    try {
      const response = await axios.get(service.url, { timeout: 5000 });
      healthCheck.services[service.name] = {
        status: 'healthy',
        responseTime: response.headers['x-response-time'] || 'N/A'
      };
    } catch (error) {
      healthCheck.services[service.name] = {
        status: 'unhealthy',
        error: error.message
      };
    }
  });

  await Promise.allSettled(checkPromises);

  // Determine overall health
  const allHealthy = Object.values(healthCheck.services).every(
    service => service.status === 'healthy'
  );

  res.status(allHealthy ? 200 : 503).json(healthCheck);
});

// =========================================
// MICROSERVICE PROXY ROUTES
// =========================================

// User Service Proxy (Authentication routes)
app.use('/api/auth', createProxyMiddleware({
  target: userServiceUrl,
  changeOrigin: true,
  pathRewrite: {
    '^/api/auth': '/auth'
  },
  onError: (err, req, res) => {
    logger.error('User Service proxy error:', err.message);
    res.status(503).json({
      success: false,
      message: 'User service temporarily unavailable'
    });
  },
  timeout: 30000,
  proxyTimeout: 30000
}));

// Product Service Proxy
app.use('/api/products', createProxyMiddleware({
  target: productServiceUrl,
  changeOrigin: true,
  pathRewrite: {
    '^/api/products': '/products'
  },
  onError: (err, req, res) => {
    logger.error('Product Service proxy error:', err.message);
    res.status(503).json({
      success: false,
      message: 'Product service temporarily unavailable'
    });
  },
  timeout: 30000,
  proxyTimeout: 30000
}));

// Categories routes (part of Product Service)
app.use('/api/categories', createProxyMiddleware({
  target: productServiceUrl,
  changeOrigin: true,
  pathRewrite: {
    '^/api/categories': '/categories'
  },
  onError: (err, req, res) => {
    logger.error('Product Service (categories) proxy error:', err.message);
    res.status(503).json({
      success: false,
      message: 'Product service temporarily unavailable'
    });
  },
  timeout: 30000,
  proxyTimeout: 30000
}));

// Order Service Proxy (Protected routes)
app.use('/api/orders', createProxyMiddleware({
  target: orderServiceUrl,
  changeOrigin: true,
  pathRewrite: {
    '^/api/orders': '/orders'
  },
  onError: (err, req, res) => {
    logger.error('Order Service proxy error:', err.message);
    res.status(503).json({
      success: false,
      message: 'Order service temporarily unavailable'
    });
  },
  timeout: 30000,
  proxyTimeout: 30000
}));

// =========================================
// DIRECT API ROUTES (if needed)
// =========================================

// Use direct routes for any custom gateway logic
app.use('/api', routes);

// =========================================
// ERROR HANDLING
// =========================================

// 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found'
  });
});

// Global error handler
app.use(errorHandler);

// Static file serving for uploads (proxied to appropriate services)
app.use('/uploads', (req, res, next) => {
  // Determine which service should handle the upload based on the path
  const path = req.path;

  if (path.includes('/products/') || path.includes('/categories/')) {
    // Proxy to product service
    createProxyMiddleware({
      target: productServiceUrl,
      changeOrigin: true,
      onError: (err, req, res) => {
        logger.error('Upload proxy error (product service):', err.message);
        res.status(404).json({
          success: false,
          message: 'File not found'
        });
      }
    })(req, res, next);
  } else {
    res.status(404).json({
      success: false,
      message: 'File not found'
    });
  }
});

// Root route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'E-Commerce API Gateway',
    version: '1.0.0',
    services: {
      'user-service': `${userServiceUrl}`,
      'product-service': `${productServiceUrl}`,
      'order-service': `${orderServiceUrl}`
    },
    endpoints: {
      auth: '/api/auth',
      products: '/api/products',
      categories: '/api/categories',
      orders: '/api/orders',
      health: '/health'
    }
  });
});

// Start server
const PORT = process.env.API_GATEWAY_PORT || 3000;
const HOST = process.env.API_GATEWAY_HOST || 'localhost';

app.listen(PORT, HOST, () => {
  logger.info(`API Gateway running on ${HOST}:${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  logger.info('Service URLs:');
  logger.info(`  User Service: ${userServiceUrl}`);
  logger.info(`  Product Service: ${productServiceUrl}`);
  logger.info(`  Order Service: ${orderServiceUrl}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

module.exports = app;