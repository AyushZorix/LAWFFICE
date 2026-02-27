const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Case = require('../models/Case');
const CaseNote = require('../models/CaseNote');
const TimeLog = require('../models/TimeLog');
const authMiddleware = require('../middleware/auth');
const {
  generateCaseId,
  checkConflictOfInterest,
  getDefaultChecklist,
  calculatePreparationScore,
  calculateHealthStatus,
  getDeadlineRisk
} = require('../utils/caseHelpers');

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
    
    // Add deadline risk to each case
    const casesWithRisk = cases.map(c => ({
      ...c.toObject(),
      deadlineRisk: getDeadlineRisk(c.nextHearingDate)
    }));
    
    res.json({ cases: casesWithRisk, count: casesWithRisk.length });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/cases/:id
// @desc    Get a single case by ID with notes and time logs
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
    
    // Get notes for this case
    const notes = await CaseNote.find({ case: req.params.id })
      .sort({ createdAt: -1 })
      .limit(50);
    
    // Get time logs for this case
    const timeLogs = await TimeLog.find({ case: req.params.id })
      .sort({ createdAt: -1 })
      .limit(50);
    
    // Check if there's an active timer
    const activeTimer = await TimeLog.findOne({
      case: req.params.id,
      attorney: req.attorney._id,
      isActive: true
    });
    
    res.json({
      case: {
        ...caseItem.toObject(),
        deadlineRisk: getDeadlineRisk(caseItem.nextHearingDate)
      },
      notes,
      timeLogs,
      activeTimer
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/cases/generate-id
// @desc    Generate case ID
// @access  Private
router.post('/generate-id', async (req, res) => {
  try {
    const { court, caseType } = req.body;
    
    if (!court || !caseType) {
      return res.status(400).json({ message: 'Court and case type are required' });
    }
    
    const caseId = await generateCaseId(court, caseType, req.attorney._id);
    res.json({ caseNumber: caseId });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/cases/check-conflict
// @desc    Check for conflict of interest
// @access  Private
router.post('/check-conflict', async (req, res) => {
  try {
    const { clientName, opposingParty, opposingCounsel, currentCaseId } = req.body;
    
    const conflictCheck = await checkConflictOfInterest(
      clientName,
      opposingParty,
      opposingCounsel,
      req.attorney._id,
      currentCaseId
    );
    
    res.json(conflictCheck);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/cases
// @desc    Create a new case
// @access  Private
router.post('/', [
  body('clientName').trim().notEmpty().withMessage('Client name is required'),
  body('caseTitle').trim().notEmpty().withMessage('Case title is required'),
  body('caseType').notEmpty().withMessage('Case type is required'),
  body('court').trim().notEmpty().withMessage('Court is required'),
  body('filingDate').isISO8601().withMessage('Valid filing date is required')
], async (req, res) => {
  try {
    console.log('📝 Creating new case with data:', JSON.stringify(req.body, null, 2));
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ Validation errors:', errors.array());
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      caseNumber,
      clientName,
      clientEmail,
      clientPhone,
      opposingParty,
      caseTitle,
      caseType,
      status,
      court,
      judge,
      opposingCounsel,
      filingDate,
      nextHearingDate,
      description,
      notes,
      autoGenerateId
    } = req.body;

    // Generate case number if requested
    let finalCaseNumber = caseNumber;
    if (autoGenerateId || !caseNumber) {
      finalCaseNumber = await generateCaseId(court, caseType, req.attorney._id);
    } else {
      // Check if case number already exists
      const existingCase = await Case.findOne({
        caseNumber: finalCaseNumber,
        attorney: req.attorney._id
      });

      if (existingCase) {
        return res.status(400).json({ message: 'Case with this case number already exists' });
      }
    }
    
    // Check for conflicts
    const conflictCheck = await checkConflictOfInterest(
      clientName,
      opposingParty,
      opposingCounsel,
      req.attorney._id
    );
    
    // Get default checklist
    const checklist = getDefaultChecklist(caseType);
    
    // Calculate initial scores
    const prepScore = calculatePreparationScore(checklist, nextHearingDate);
    const healthStatus = calculateHealthStatus(prepScore, nextHearingDate);

    // Create new case
    const newCase = new Case({
      caseNumber: finalCaseNumber,
      clientName,
      clientEmail,
      clientPhone,
      opposingParty,
      caseTitle,
      caseType,
      status: status || 'Open',
      court,
      judge,
      opposingCounsel,
      filingDate,
      nextHearingDate: nextHearingDate || null,
      description,
      notes,
      checklist,
      preparationScore: prepScore,
      healthStatus,
      hasConflict: conflictCheck.hasConflict,
      conflictDetails: conflictCheck.hasConflict ? JSON.stringify(conflictCheck.conflicts) : '',
      attorney: req.attorney._id
    });

    await newCase.save();

    res.status(201).json({
      message: 'Case created successfully',
      case: newCase,
      conflictWarning: conflictCheck.hasConflict ? conflictCheck.conflicts : null
    });
  } catch (error) {
    console.error('❌ Error creating case:', error);
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Stack trace:', error.stack);
    
    // Handle specific MongoDB errors
    if (error.name === 'ValidationError') {
      return res.status(400).json({ 
        message: 'Validation error', 
        error: error.message,
        details: error.errors
      });
    }
    
    if (error.code === 11000) {
      return res.status(400).json({ 
        message: 'Case number already exists', 
        error: 'Duplicate case number'
      });
    }
    
    res.status(500).json({ 
      message: 'Server error', 
      error: error.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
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
      clientEmail,
      clientPhone,
      opposingParty,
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
    if (clientEmail !== undefined) caseItem.clientEmail = clientEmail;
    if (clientPhone !== undefined) caseItem.clientPhone = clientPhone;
    if (opposingParty !== undefined) caseItem.opposingParty = opposingParty;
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
    
    // Recalculate scores
    caseItem.preparationScore = calculatePreparationScore(caseItem.checklist, caseItem.nextHearingDate);
    caseItem.healthStatus = calculateHealthStatus(caseItem.preparationScore, caseItem.nextHearingDate);

    await caseItem.save();

    res.json({
      message: 'Case updated successfully',
      case: caseItem
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/cases/:id/checklist
// @desc    Update case checklist
// @access  Private
router.put('/:id/checklist', async (req, res) => {
  try {
    const { checklist } = req.body;
    
    const caseItem = await Case.findOne({
      _id: req.params.id,
      attorney: req.attorney._id
    });
    
    if (!caseItem) {
      return res.status(404).json({ message: 'Case not found' });
    }
    
    caseItem.checklist = checklist.map(item => ({
      ...item,
      completedAt: item.completed ? (item.completedAt || new Date()) : null
    }));
    
    // Recalculate scores
    caseItem.preparationScore = calculatePreparationScore(caseItem.checklist, caseItem.nextHearingDate);
    caseItem.healthStatus = calculateHealthStatus(caseItem.preparationScore, caseItem.nextHearingDate);
    
    await caseItem.save();
    
    res.json({
      message: 'Checklist updated successfully',
      case: caseItem
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/cases/:id/notes
// @desc    Add a note to a case
// @access  Private
router.post('/:id/notes', [
  body('note').trim().notEmpty().withMessage('Note content is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    const { note } = req.body;
    
    // Verify case exists
    const caseItem = await Case.findOne({
      _id: req.params.id,
      attorney: req.attorney._id
    });
    
    if (!caseItem) {
      return res.status(404).json({ message: 'Case not found' });
    }
    
    const newNote = new CaseNote({
      case: req.params.id,
      attorney: req.attorney._id,
      note
    });
    
    await newNote.save();
    
    res.status(201).json({
      message: 'Note added successfully',
      note: newNote
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/cases/:caseId/notes/:noteId
// @desc    Delete a note
// @access  Private
router.delete('/:caseId/notes/:noteId', async (req, res) => {
  try {
    const note = await CaseNote.findOneAndDelete({
      _id: req.params.noteId,
      case: req.params.caseId,
      attorney: req.attorney._id
    });
    
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }
    
    res.json({ message: 'Note deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/cases/:id/time/start
// @desc    Start timer for a case
// @access  Private
router.post('/:id/time/start', async (req, res) => {
  try {
    const { description } = req.body;
    
    // Check if there's already an active timer for this case
    const activeTimer = await TimeLog.findOne({
      case: req.params.id,
      attorney: req.attorney._id,
      isActive: true
    });
    
    if (activeTimer) {
      return res.status(400).json({ message: 'Timer already running for this case' });
    }
    
    const timeLog = new TimeLog({
      case: req.params.id,
      attorney: req.attorney._id,
      startTime: new Date(),
      description: description || '',
      isActive: true
    });
    
    await timeLog.save();
    
    res.status(201).json({
      message: 'Timer started',
      timeLog
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/cases/:id/time/stop
// @desc    Stop timer for a case
// @access  Private
router.post('/:id/time/stop', async (req, res) => {
  try {
    const activeTimer = await TimeLog.findOne({
      case: req.params.id,
      attorney: req.attorney._id,
      isActive: true
    });
    
    if (!activeTimer) {
      return res.status(404).json({ message: 'No active timer found' });
    }
    
    const endTime = new Date();
    const duration = Math.floor((endTime - activeTimer.startTime) / (1000 * 60)); // in minutes
    
    activeTimer.endTime = endTime;
    activeTimer.duration = duration;
    activeTimer.isActive = false;
    
    await activeTimer.save();
    
    // Update total time on case
    const caseItem = await Case.findById(req.params.id);
    if (caseItem) {
      caseItem.totalTimeSpent += duration;
      await caseItem.save();
    }
    
    res.json({
      message: 'Timer stopped',
      timeLog: activeTimer,
      totalTime: caseItem.totalTimeSpent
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
    
    // Delete associated notes and time logs
    await CaseNote.deleteMany({ case: req.params.id });
    await TimeLog.deleteMany({ case: req.params.id });

    res.json({ message: 'Case deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
