const express = require('express');
const router = express.Router();
const Case = require('../models/Case');
const authMiddleware = require('../middleware/auth');

// Apply auth middleware to all routes
router.use(authMiddleware);

// @route   GET /api/dashboard/stats
// @desc    Get dashboard statistics
// @access  Private
router.get('/stats', async (req, res) => {
  try {
    const attorneyId = req.attorney._id;
    const { getDeadlineRisk } = require('../utils/caseHelpers');
    
    // Total cases
    const totalCases = await Case.countDocuments({ attorney: attorneyId });
    
    // Active cases (Open, In Progress, Pending Review)
    const activeCases = await Case.countDocuments({ 
      attorney: attorneyId, 
      status: { $ne: 'Closed' }
    });
    
    // Closed cases
    const closedCases = await Case.countDocuments({ 
      attorney: attorneyId, 
      status: 'Closed' 
    });
    
    // Cases with conflicts
    const conflictCases = await Case.countDocuments({
      attorney: attorneyId,
      hasConflict: true
    });
    
    // Cases by health status
    const casesByHealth = await Case.aggregate([
      { $match: { attorney: attorneyId, status: { $ne: 'Closed' } } },
      { $group: { _id: '$healthStatus', count: { $sum: 1 } } }
    ]);
    
    // Average preparation score
    const avgPrepResult = await Case.aggregate([
      { $match: { attorney: attorneyId, status: { $ne: 'Closed' } } },
      { $group: { _id: null, avgPrep: { $avg: '$preparationScore' } } }
    ]);
    const avgPreparationScore = avgPrepResult.length > 0 ? Math.round(avgPrepResult[0].avgPrep) : 0;
    
    // Total time tracked
    const timeResult = await Case.aggregate([
      { $match: { attorney: attorneyId } },
      { $group: { _id: null, totalTime: { $sum: '$totalTimeSpent' } } }
    ]);
    const totalTimeTracked = timeResult.length > 0 ? timeResult[0].totalTime : 0;
    
    // Upcoming hearings (next 7 days) with deadline risk
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);
    
    const upcomingHearings = await Case.find({
      attorney: attorneyId,
      status: { $ne: 'Closed' },
      nextHearingDate: { $gte: today, $lte: nextWeek }
    })
    .sort({ nextHearingDate: 1 })
    .select('caseNumber clientName caseTitle nextHearingDate court healthStatus preparationScore')
    .exec();
    
    // Add deadline risk to hearings
    const hearingsWithRisk = upcomingHearings.map(hearing => ({
      ...hearing.toObject(),
      deadlineRisk: getDeadlineRisk(hearing.nextHearingDate)
    }));

    // All future hearings for calendar
    const allFutureHearings = await Case.find({
      attorney: attorneyId,
      status: { $ne: 'Closed' },
      nextHearingDate: { $gte: today }
    })
    .sort({ nextHearingDate: 1 })
    .select('caseNumber clientName caseTitle nextHearingDate court healthStatus preparationScore')
    .exec();
    
    // Urgent cases (deadline within 24 hours or health status urgent)
    const urgentCases = await Case.find({
      attorney: attorneyId,
      status: { $ne: 'Closed' },
      $or: [
        { healthStatus: 'Urgent Action Required' },
        { nextHearingDate: { $gte: today, $lte: new Date(Date.now() + 24 * 60 * 60 * 1000) } }
      ]
    })
    .sort({ nextHearingDate: 1 })
    .limit(5)
    .select('caseNumber clientName caseTitle nextHearingDate healthStatus preparationScore')
    .exec();
    
    // Cases by type
    const casesByType = await Case.aggregate([
      { $match: { attorney: attorneyId } },
      { $group: { _id: '$caseType', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    
    // Recent cases (last 5)
    const recentCases = await Case.find({ attorney: attorneyId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('caseNumber clientName caseTitle status createdAt healthStatus preparationScore hasConflict')
      .exec();
    
    // Deadline risk distribution (all active cases with hearings)
    const allActiveCases = await Case.find({
      attorney: attorneyId,
      status: { $ne: 'Closed' },
      nextHearingDate: { $exists: true, $ne: null }
    }).select('nextHearingDate');
    
    const deadlineDistribution = {
      urgent: 0,
      thisWeek: 0,
      safe: 0
    };
    
    allActiveCases.forEach(c => {
      const risk = getDeadlineRisk(c.nextHearingDate);
      if (risk === 'urgent') deadlineDistribution.urgent++;
      else if (risk === 'this-week') deadlineDistribution.thisWeek++;
      else if (risk === 'safe') deadlineDistribution.safe++;
    });
    
    res.json({
      stats: {
        totalCases,
        activeCases,
        closedCases,
        upcomingHearingsCount: upcomingHearings.length,
        conflictCases,
        avgPreparationScore,
        totalTimeTracked
      },
      casesByHealth,
      deadlineDistribution,
      upcomingHearings: hearingsWithRisk,
      allFutureHearings,
      urgentCases,
      casesByType,
      recentCases
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/dashboard/reminders
// @desc    Get hearing reminders
// @access  Private
router.get('/reminders', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Get all upcoming hearings
    const hearings = await Case.find({
      attorney: req.attorney._id,
      status: { $ne: 'Closed' },
      nextHearingDate: { $gte: today }
    })
    .sort({ nextHearingDate: 1 })
    .select('caseNumber clientName caseTitle nextHearingDate court judge')
    .limit(20)
    .exec();
    
    // Categorize hearings
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);
    
    const todayHearings = hearings.filter(h => 
      h.nextHearingDate >= today && h.nextHearingDate < tomorrow
    );
    
    const tomorrowHearings = hearings.filter(h => 
      h.nextHearingDate >= tomorrow && h.nextHearingDate < new Date(tomorrow.getTime() + 86400000)
    );
    
    const thisWeekHearings = hearings.filter(h => 
      h.nextHearingDate >= today && h.nextHearingDate <= nextWeek
    );
    
    res.json({
      todayHearings,
      tomorrowHearings,
      thisWeekHearings,
      allUpcomingHearings: hearings
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
