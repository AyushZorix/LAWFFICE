const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Case = require('../models/Case');
const authMiddleware = require('../middleware/auth');

// Apply auth middleware to all routes
router.use(authMiddleware);

// @route   GET /api/cases
// @desc    Get all cases for the logged-in attorney
// @access  Private
router.get('/', async (req, res) => {
  try {
    const { search, status, caseType, sortBy = 'createdAt', order = 'desc' } = req.query;
    
    // Build query
    let query = { attorney: req.attorney._id };
    
    // Add search filter
    if (search) {
      query.$or = [
        { caseNumber: { $regex: search, $options: 'i' } },
        { clientName: { $regex: search, $options: 'i' } },
        { caseTitle: { $regex: search, $options: 'i' } },
        { court: { $regex: search, $options: 'i' } }
      ];
    }
    
    // Add status filter
    if (status) {
      query.status = status;
    }
    
    // Add case type filter
    if (caseType) {
      query.caseType = caseType;
    }
    
    // Execute query with sorting
    const cases = await Case.find(query)
      .sort({ [sortBy]: order === 'desc' ? -1 : 1 })
      .exec();
    
    res.json({ cases, count: cases.length });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/cases/:id
// @desc    Get a single case by ID
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    const caseItem = await Case.findOne({
      _id: req.params.id,
      attorney: req.attorney._id
    });
    
    if (!caseItem) {
      return res.status(404).json({ message: 'Case not found' });
    }
    
    res.json({ case: caseItem });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/cases
// @desc    Create a new case
// @access  Private
router.post('/', [
  body('caseNumber').trim().notEmpty().withMessage('Case number is required'),
  body('clientName').trim().notEmpty().withMessage('Client name is required'),
  body('caseTitle').trim().notEmpty().withMessage('Case title is required'),
  body('caseType').notEmpty().withMessage('Case type is required'),
  body('court').trim().notEmpty().withMessage('Court is required'),
  body('filingDate').isISO8601().withMessage('Valid filing date is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      caseNumber,
      clientName,
      caseTitle,
      caseType,
      status,
      court,
      judge,
      opposingCounsel,
      filingDate,
      nextHearingDate,
      description,
      notes
    } = req.body;

    // Check if case number already exists for this attorney
    const existingCase = await Case.findOne({
      caseNumber,
      attorney: req.attorney._id
    });

    if (existingCase) {
      return res.status(400).json({ message: 'Case with this case number already exists' });
    }

    // Create new case
    const newCase = new Case({
      caseNumber,
      clientName,
      caseTitle,
      caseType,
      status: status || 'Active',
      court,
      judge,
      opposingCounsel,
      filingDate,
      nextHearingDate: nextHearingDate || null,
      description,
      notes,
      attorney: req.attorney._id
    });

    await newCase.save();

    res.status(201).json({
      message: 'Case created successfully',
      case: newCase
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/cases/:id
// @desc    Update a case
// @access  Private
router.put('/:id', async (req, res) => {
  try {
    const {
      caseNumber,
      clientName,
      caseTitle,
      caseType,
      status,
      court,
      judge,
      opposingCounsel,
      filingDate,
      nextHearingDate,
      description,
      notes
    } = req.body;

    // Find case
    let caseItem = await Case.findOne({
      _id: req.params.id,
      attorney: req.attorney._id
    });

    if (!caseItem) {
      return res.status(404).json({ message: 'Case not found' });
    }

    // Update fields
    if (caseNumber) caseItem.caseNumber = caseNumber;
    if (clientName) caseItem.clientName = clientName;
    if (caseTitle) caseItem.caseTitle = caseTitle;
    if (caseType) caseItem.caseType = caseType;
    if (status) caseItem.status = status;
    if (court) caseItem.court = court;
    if (judge !== undefined) caseItem.judge = judge;
    if (opposingCounsel !== undefined) caseItem.opposingCounsel = opposingCounsel;
    if (filingDate) caseItem.filingDate = filingDate;
    if (nextHearingDate !== undefined) caseItem.nextHearingDate = nextHearingDate;
    if (description !== undefined) caseItem.description = description;
    if (notes !== undefined) caseItem.notes = notes;

    await caseItem.save();

    res.json({
      message: 'Case updated successfully',
      case: caseItem
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/cases/:id
// @desc    Delete a case
// @access  Private
router.delete('/:id', async (req, res) => {
  try {
    const caseItem = await Case.findOneAndDelete({
      _id: req.params.id,
      attorney: req.attorney._id
    });

    if (!caseItem) {
      return res.status(404).json({ message: 'Case not found' });
    }

    res.json({ message: 'Case deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
