const jwt = require('jsonwebtoken');
const axios = require('axios');

// Middleware to verify JWT token
const authenticateToken = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token is required'
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secure-jwt-secret-key-change-this-in-production');

    // Verify user exists by calling User Service
    try {
      const userServiceUrl = process.env.USER_SERVICE_URL || 'http://localhost:3001';
      const response = await axios.get(`${userServiceUrl}/auth/profile`, {
        headers: {
          'Authorization': `Bearer ${token}`
        },
        timeout: 5000
      });

      if (response.data.success) {
        const user = response.data.data.user;

        // Attach user info to request
        req.user = {
          userId: user._id,
          email: user.email,
          role: user.role || 'user',
          firstName: user.firstName,
          lastName: user.lastName
        };

        next();
      } else {
        return res.status(401).json({
          success: false,
          message: 'Invalid token'
        });
      }
    } catch (serviceError) {
      console.error('User service verification error:', serviceError.message);

      // If user service is down, fallback to local token verification
      // This is not ideal for production but allows development to continue
      if (process.env.NODE_ENV === 'development') {
        req.user = {
          userId: decoded.userId,
          email: decoded.email || 'user@example.com',
          role: decoded.role || 'user',
          firstName: decoded.firstName || 'User',
          lastName: decoded.lastName || 'Name'
        };
        next();
      } else {
        return res.status(503).json({
          success: false,
          message: 'Authentication service unavailable'
        });
      }
    }
  } catch (error) {
    console.error('Authentication error:', error);

    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
    }

    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Middleware to check if user is admin
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Admin access required'
    });
  }
  next();
};

// Middleware to check if user can access their own resources
const requireOwnership = (paramName = 'userId') => {
  return (req, res, next) => {
    const resourceUserId = req.params[paramName];

    // Admin can access all resources
    if (req.user.role === 'admin') {
      return next();
    }

    // User can only access their own resources
    if (req.user.userId.toString() !== resourceUserId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    next();
  };
};

// Optional authentication (for routes that work with or without auth)
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      req.user = null;
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secure-jwt-secret-key-change-this-in-production');

    // Try to verify with user service
    try {
      const userServiceUrl = process.env.USER_SERVICE_URL || 'http://localhost:3001';
      const response = await axios.get(`${userServiceUrl}/auth/profile`, {
        headers: {
          'Authorization': `Bearer ${token}`
        },
        timeout: 5000
      });

      if (response.data.success) {
        const user = response.data.data.user;
        req.user = {
          userId: user._id,
          email: user.email,
          role: user.role || 'user',
          firstName: user.firstName,
          lastName: user.lastName
        };
      } else {
        req.user = null;
      }
    } catch (serviceError) {
      // If service is down, fallback to local verification in development
      if (process.env.NODE_ENV === 'development') {
        req.user = {
          userId: decoded.userId,
          email: decoded.email || 'user@example.com',
          role: decoded.role || 'user',
          firstName: decoded.firstName || 'User',
          lastName: decoded.lastName || 'Name'
        };
      } else {
        req.user = null;
      }
    }

    next();
  } catch (error) {
    // If token is invalid, continue without authentication
    req.user = null;
    next();
  }
};

module.exports = {
  authenticateToken,
  requireAdmin,
  requireOwnership,
  optionalAuth
};