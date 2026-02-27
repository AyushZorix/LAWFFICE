const express = require('express');
const router = express.Router();
const PriorityCase = require('../models/PriorityCase');
const Case = require('../models/Case');
const authMiddleware = require('../middleware/auth');

// Apply auth middleware to all routes
router.use(authMiddleware);

// @route   GET /api/priority
// @desc    Get today's priority list
// @access  Private
router.get('/', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const priorityCases = await PriorityCase.find({
      attorney: req.attorney._id,
      date: { $gte: today, $lt: tomorrow }
    })
    .populate('case')
    .sort({ priorityLevel: 1, createdAt: 1 })
    .exec();
    
    res.json({ priorityCases, count: priorityCases.length });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/priority
// @desc    Add a case to today's priority list
// @access  Private
router.post('/', async (req, res) => {
  try {
    const { caseId, priorityLevel, taskDescription } = req.body;
    
    if (!caseId) {
      return res.status(400).json({ message: 'Case ID is required' });
    }
    
    // Verify the case exists and belongs to the attorney
    const caseItem = await Case.findOne({
      _id: caseId,
      attorney: req.attorney._id
    });
    
    if (!caseItem) {
      return res.status(404).json({ message: 'Case not found' });
    }
    
    // Set date to today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Check if case is already in today's priority list
    const existing = await PriorityCase.findOne({
      case: caseId,
      attorney: req.attorney._id,
      date: today
    });
    
    if (existing) {
      return res.status(400).json({ message: 'Case is already in today\'s priority list' });
    }
    
    // Create priority case
    const priorityCase = new PriorityCase({
      case: caseId,
      attorney: req.attorney._id,
      priorityLevel: priorityLevel || 'High',
      taskDescription: taskDescription || '',
      date: today
    });
    
    await priorityCase.save();
    await priorityCase.populate('case');
    
    res.status(201).json({
      message: 'Case added to priority list',
      priorityCase
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/priority/:id
// @desc    Update priority case (mark complete/incomplete, change priority, etc.)
// @access  Private
router.put('/:id', async (req, res) => {
  try {
    const { completed, priorityLevel, taskDescription } = req.body;
    
    const priorityCase = await PriorityCase.findOne({
      _id: req.params.id,
      attorney: req.attorney._id
    });
    
    if (!priorityCase) {
      return res.status(404).json({ message: 'Priority case not found' });
    }
    
    if (completed !== undefined) priorityCase.completed = completed;
    if (priorityLevel) priorityCase.priorityLevel = priorityLevel;
    if (taskDescription !== undefined) priorityCase.taskDescription = taskDescription;
    
    await priorityCase.save();
    await priorityCase.populate('case');
    
    res.json({
      message: 'Priority case updated successfully',
      priorityCase
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/priority/:id
// @desc    Remove a case from priority list
// @access  Private
router.delete('/:id', async (req, res) => {
  try {
    const priorityCase = await PriorityCase.findOneAndDelete({
      _id: req.params.id,
      attorney: req.attorney._id
    });
    
    if (!priorityCase) {
      return res.status(404).json({ message: 'Priority case not found' });
    }
    
    res.json({ message: 'Case removed from priority list' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
