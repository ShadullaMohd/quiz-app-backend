const express = require('express');
const router = express.Router();
const { login, register, verifyOTP, loginEmail, getProfile } = require('../controllers/authController');

// Custom Auth
router.post('/register', register);
router.post('/verify-otp', verifyOTP);
router.post('/login-email', loginEmail);

// Routes
router.post('/login', login); // Legacy
// router.get('/profile', protect, getProfile); // Todo: Update middleware for custom token

module.exports = router;
