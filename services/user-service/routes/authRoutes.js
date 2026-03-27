const express = require('express');
const router = express.Router();

// Import controllers
const {
  register,
  login,
  logout,
  refreshToken,
  getProfile,
  updateProfile
} = require('../controllers/authController');

// Import middleware
const { authenticateToken } = require('../middleware/auth');
const { catchAsync } = require('../middleware/errorHandler');

// Public routes
router.post('/register', catchAsync(register));
router.post('/login', catchAsync(login));
router.post('/refresh', catchAsync(refreshToken));

// Protected routes
router.use(authenticateToken); // All routes after this middleware require authentication

router.post('/logout', catchAsync(logout));
router.get('/profile', catchAsync(getProfile));
router.put('/profile', catchAsync(updateProfile));

module.exports = router;