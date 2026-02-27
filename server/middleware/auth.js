const jwt = require('jsonwebtoken');
const Attorney = require('../models/Attorney');

const authMiddleware = async (req, res, next) => {
  try {
    // Get token from header
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({ message: 'No token, authorization denied' });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret_key_change_this_in_production');
    
    // Get attorney from token
    const attorney = await Attorney.findById(decoded.id).select('-password');
    
    if (!attorney) {
      return res.status(401).json({ message: 'Token is not valid' });
    }

    req.attorney = attorney;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token is not valid', error: error.message });
  }
};

module.exports = authMiddleware;
