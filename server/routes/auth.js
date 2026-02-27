const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const Attorney = require('../models/Attorney');

// @route   POST /api/auth/register
// @desc    Register an attorney
// @access  Public
router.post('/register', [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, email, password, barNumber, firm } = req.body;

    // Check if attorney already exists
    let attorney = await Attorney.findOne({ email });
    if (attorney) {
      return res.status(400).json({ message: 'Attorney already exists with this email' });
    }

    // Create new attorney
    attorney = new Attorney({
      name,
      email,
      password,
      barNumber,
      firm
    });

    await attorney.save();

    // Create JWT token
    const token = jwt.sign(
      { id: attorney._id },
      process.env.JWT_SECRET || 'your_jwt_secret_key_change_this_in_production',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'Attorney registered successfully',
      token,
      attorney: {
        id: attorney._id,
        name: attorney.name,
        email: attorney.email,
        barNumber: attorney.barNumber,
        firm: attorney.firm
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/auth/login
// @desc    Login attorney
// @access  Public
router.post('/login', [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    // Check if attorney exists
    const attorney = await Attorney.findOne({ email });
    if (!attorney) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Verify password
    const isMatch = await attorney.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Create JWT token
    const token = jwt.sign(
      { id: attorney._id },
      process.env.JWT_SECRET || 'your_jwt_secret_key_change_this_in_production',
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      attorney: {
        id: attorney._id,
        name: attorney.name,
        email: attorney.email,
        barNumber: attorney.barNumber,
        firm: attorney.firm
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/auth/me
// @desc    Get current attorney
// @access  Private
router.get('/me', require('../middleware/auth'), async (req, res) => {
  try {
    res.json({
      attorney: {
        id: req.attorney._id,
        name: req.attorney.name,
        email: req.attorney.email,
        barNumber: req.attorney.barNumber,
        firm: req.attorney.firm
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
