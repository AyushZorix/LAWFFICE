const Case = require('../models/Case');

// Generate Auto Case ID
const generateCaseId = async (court, caseType, attorney) => {
  const year = new Date().getFullYear();
  const courtPrefix = court.substring(0, 3).toUpperCase().replace(/\s/g, '');
  const typePrefix = caseType.substring(0, 3).toUpperCase();
  
  // Find the last case number for this attorney in current year
  const lastCase = await Case.findOne({
    attorney: attorney,
    caseNumber: { $regex: `^${courtPrefix}-${typePrefix}-${year}` }
  }).sort({ caseNumber: -1 });
  
  let serialNumber = 1;
  if (lastCase) {
    const parts = lastCase.caseNumber.split('-');
    serialNumber = parseInt(parts[parts.length - 1]) + 1;
  }
  
  const paddedSerial = serialNumber.toString().padStart(4, '0');
  return `${courtPrefix}-${typePrefix}-${year}-${paddedSerial}`;
};

// Check for Conflict of Interest
const checkConflictOfInterest = async (clientName, opposingParty, opposingCounsel, attorney, currentCaseId = null) => {
  const conflicts = [];
  
  // Check if client was previously an opposing party
  if (clientName) {
    const query = {
      attorney: attorney,
      $or: [
        { opposingParty: { $regex: new RegExp(clientName, 'i') } },
        { opposingCounsel: { $regex: new RegExp(clientName, 'i') } }
      ]
    };
    
    if (currentCaseId) {
      query._id = { $ne: currentCaseId };
    }
    
    const conflictingCases = await Case.find(query).select('caseNumber caseTitle clientName');
    
    if (conflictingCases.length > 0) {
      conflicts.push({
        type: 'CLIENT_WAS_OPPONENT',
        message: `⚠️ Warning: ${clientName} was previously an opposing party in ${conflictingCases.length} case(s)`,
        cases: conflictingCases
      });
    }
  }
  
  // Check if opposing party was previously a client
  if (opposingParty) {
    const query = {
      attorney: attorney,
      clientName: { $regex: new RegExp(opposingParty, 'i') }
    };
    
    if (currentCaseId) {
      query._id = { $ne: currentCaseId };
    }
    
    const conflictingCases = await Case.find(query).select('caseNumber caseTitle clientName');
    
    if (conflictingCases.length > 0) {
      conflicts.push({
        type: 'OPPONENT_WAS_CLIENT',
        message: `⚠️ Warning: ${opposingParty} was previously your client in ${conflictingCases.length} case(s)`,
        cases: conflictingCases
      });
    }
  }
  
  // Check if same client exists with opposing counsel as current case's opposing party
  if (clientName && opposingCounsel) {
    const query = {
      attorney: attorney,
      clientName: { $regex: new RegExp(clientName, 'i') },
      opposingCounsel: { $regex: new RegExp(opposingCounsel, 'i') }
    };
    
    if (currentCaseId) {
      query._id = { $ne: currentCaseId };
    }
    
    const duplicateCases = await Case.find(query).select('caseNumber caseTitle status');
    
    if (duplicateCases.length > 0) {
      conflicts.push({
        type: 'DUPLICATE_CASE',
        message: `ℹ️ Note: Similar case already exists with same client and opposing counsel`,
        cases: duplicateCases
      });
    }
  }
  
  return {
    hasConflict: conflicts.length > 0,
    conflicts: conflicts
  };
};

// Get default checklist based on case type
const getDefaultChecklist = (caseType) => {
  const checklists = {
    Criminal: [
      { task: 'Police Report Review', completed: false },
      { task: 'Evidence Collection', completed: false },
      { task: 'Witness Statements', completed: false },
      { task: 'Bail Application', completed: false },
      { task: 'Defense Strategy', completed: false },
      { task: 'Court Brief Preparation', completed: false }
    ],
    Civil: [
      { task: 'Complaint/Petition Draft', completed: false },
      { task: 'Evidence Documents', completed: false },
      { task: 'Witness List', completed: false },
      { task: 'Legal Research', completed: false },
      { task: 'Settlement Discussion', completed: false },
      { task: 'Court Papers Filed', completed: false }
    ],
    Family: [
      { task: 'Marriage Certificate', completed: false },
      { task: 'Financial Documents', completed: false },
      { task: 'Child Custody Plan', completed: false },
      { task: 'Mediation Attempt', completed: false },
      { task: 'Settlement Agreement', completed: false },
      { task: 'Court Filing', completed: false }
    ],
    Corporate: [
      { task: 'Corporate Documents', completed: false },
      { task: 'Contract Review', completed: false },
      { task: 'Due Diligence', completed: false },
      { task: 'Board Resolution', completed: false },
      { task: 'Legal Opinion', completed: false },
      { task: 'Filing with Authorities', completed: false }
    ],
    Property: [
      { task: 'Title Deed Verification', completed: false },
      { task: 'Property Survey', completed: false },
      { task: 'Sale Agreement Draft', completed: false },
      { task: 'Encumbrance Certificate', completed: false },
      { task: 'Tax Clearance', completed: false },
      { task: 'Registration Process', completed: false }
    ],
    Tax: [
      { task: 'Tax Returns Review', completed: false },
      { task: 'Financial Statements', completed: false },
      { task: 'Assessment Orders', completed: false },
      { task: 'Appeal Preparation', completed: false },
      { task: 'Documentation', completed: false },
      { task: 'Filing with Authority', completed: false }
    ],
    Labor: [
      { task: 'Employment Contract', completed: false },
      { task: 'Termination Letter', completed: false },
      { task: 'Salary Statements', completed: false },
      { task: 'Witness Statements', completed: false },
      { task: 'Labor Law Research', completed: false },
      { task: 'Conciliation Attempt', completed: false }
    ],
    Constitutional: [
      { task: 'Legal Research', completed: false },
      { task: 'Precedent Cases', completed: false },
      { task: 'Petition Draft', completed: false },
      { task: 'Evidence Collection', completed: false },
      { task: 'Expert Opinions', completed: false },
      { task: 'Court Filing', completed: false }
    ],
    Other: [
      { task: 'Initial Documentation', completed: false },
      { task: 'Evidence Collection', completed: false },
      { task: 'Legal Research', completed: false },
      { task: 'Case Preparation', completed: false },
      { task: 'Court Filing', completed: false }
    ]
  };
  
  return checklists[caseType] || checklists['Other'];
};

// Calculate preparation score
const calculatePreparationScore = (checklist, nextHearingDate) => {
  if (!checklist || checklist.length === 0) return 0;
  
  const completedTasks = checklist.filter(item => item.completed).length;
  const totalTasks = checklist.length;
  const completionPercentage = (completedTasks / totalTasks) * 100;
  
  // Adjust score based on hearing proximity
  if (!nextHearingDate) return completionPercentage;
  
  const daysUntilHearing = Math.floor((new Date(nextHearingDate) - new Date()) / (1000 * 60 * 60 * 24));
  
  // If hearing is close but preparation is low, reduce score
  if (daysUntilHearing <= 7 && completionPercentage < 80) {
    return completionPercentage * 0.7; // Reduce by 30%
  }
  
  return completionPercentage;
};

// Calculate health status
const calculateHealthStatus = (preparationScore, nextHearingDate) => {
  if (!nextHearingDate) {
    return preparationScore >= 70 ? 'Ready' : 'Needs Attention';
  }
  
  const daysUntilHearing = Math.floor((new Date(nextHearingDate) - new Date()) / (1000 * 60 * 60 * 24));
  
  // Urgent if hearing is within 3 days and prep < 70%
  if (daysUntilHearing <= 3 && preparationScore < 70) {
    return 'Urgent Action Required';
  }
  
  // Urgent if hearing is within 1 day regardless of prep
  if (daysUntilHearing <= 1) {
    return 'Urgent Action Required';
  }
  
  // Needs attention if prep < 50%
  if (preparationScore < 50) {
    return 'Needs Attention';
  }
  
  // Needs attention if hearing within 7 days and prep < 80%
  if (daysUntilHearing <= 7 && preparationScore < 80) {
    return 'Needs Attention';
  }
  
  return 'Ready';
};

// Get deadline risk level
const getDeadlineRisk = (nextHearingDate) => {
  if (!nextHearingDate) return 'none';
  
  const now = new Date();
  const hearing = new Date(nextHearingDate);
  const hoursUntil = (hearing - now) / (1000 * 60 * 60);
  
  if (hoursUntil <= 24) return 'urgent'; // Red
  if (hoursUntil <= 168) return 'this-week'; // Orange (7 days)
  return 'safe'; // Green
};

module.exports = {
  generateCaseId,
  checkConflictOfInterest,
  getDefaultChecklist,
  calculatePreparationScore,
  calculateHealthStatus,
  getDeadlineRisk
};
