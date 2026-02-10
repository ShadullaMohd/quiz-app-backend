const express = require('express');
const router = express.Router();
const { getProfile } = require('../controllers/authController');

// Reuse getProfile or add more
// Reuse getProfile or add more
router.get('/profile/:id', getProfile);

module.exports = router;
