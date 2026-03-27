require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const winston = require('winston');
const axios = require('axios');

// Import routes
const orderRoutes = require('./routes/orderRoutes');

// Import middleware
const { errorHandler } = require('./middleware/errorHandler');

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
  defaultMeta: { service: 'order-service' },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Global middleware
app.use(helmet()); // Security headers
app.use(compression()); // Gzip compression
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3004',
  credentials: true
}));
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

// MongoDB connection
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    logger.info(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    logger.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

// Connect to database
connectDB();

// External service configuration
const userServiceUrl = process.env.USER_SERVICE_URL || 'http://localhost:3001';
const productServiceUrl = process.env.PRODUCT_SERVICE_URL || 'http://localhost:3002';

// Configure axios defaults for external service calls
axios.defaults.timeout = 10000; // 10 seconds timeout

// Make service URLs available globally
app.locals.userServiceUrl = userServiceUrl;
app.locals.productServiceUrl = productServiceUrl;

// Health check endpoint
app.get('/health', async (req, res) => {
  const healthcheck = {
    service: 'order-service',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    externalServices: {}
  };

  // Check external services
  try {
    const userServiceCheck = await axios.get(`${userServiceUrl}/health`, { timeout: 5000 });
    healthcheck.externalServices.userService = 'healthy';
  } catch (error) {
    healthcheck.externalServices.userService = 'unhealthy';
  }

  try {
    const productServiceCheck = await axios.get(`${productServiceUrl}/health`, { timeout: 5000 });
    healthcheck.externalServices.productService = 'healthy';
  } catch (error) {
    healthcheck.externalServices.productService = 'unhealthy';
  }

  res.status(200).json(healthcheck);
});

// API routes
app.use('/orders', orderRoutes);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Global error handler
app.use(errorHandler);

// Start server
const PORT = process.env.ORDER_SERVICE_PORT || 3003;
const HOST = process.env.ORDER_SERVICE_HOST || 'localhost';

app.listen(PORT, HOST, () => {
  logger.info(`Order Service running on ${HOST}:${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV}`);
  logger.info(`User Service URL: ${userServiceUrl}`);
  logger.info(`Product Service URL: ${productServiceUrl}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  mongoose.connection.close(() => {
    logger.info('MongoDB connection closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  mongoose.connection.close(() => {
    logger.info('MongoDB connection closed');
    process.exit(0);
  });
});

module.exports = app;