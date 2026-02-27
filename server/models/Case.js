const mongoose = require('mongoose');

const checklistItemSchema = new mongoose.Schema({
  task: String,
  completed: { type: Boolean, default: false },
  completedAt: Date
}, { _id: true });

const caseSchema = new mongoose.Schema({
  caseNumber: {
    type: String,
    required: true,
    unique: true
  },
  clientName: {
    type: String,
    required: true,
    trim: true
  },
  clientEmail: {
    type: String,
    default: ''
  },
  clientPhone: {
    type: String,
    default: ''
  },
  opposingParty: {
    type: String,
    default: ''
  },
  caseTitle: {
    type: String,
    required: true,
    trim: true
  },
  caseType: {
    type: String,
    required: true,
    enum: ['Criminal', 'Civil', 'Family', 'Corporate', 'Property', 'Tax', 'Labor', 'Constitutional', 'Other']
  },
  status: {
    type: String,
    required: true,
    enum: ['Open', 'In Progress', 'Pending Review', 'Closed'],
    default: 'Open'
  },
  court: {
    type: String,
    required: true
  },
  judge: {
    type: String,
    default: ''
  },
  opposingCounsel: {
    type: String,
    default: ''
  },
  filingDate: {
    type: Date,
    required: true
  },
  nextHearingDate: {
    type: Date,
    default: null
  },
  description: {
    type: String,
    default: ''
  },
  notes: {
    type: String,
    default: ''
  },
  // Preparation Checklist
  checklist: [checklistItemSchema],
  
  // Time Tracking
  totalTimeSpent: {
    type: Number,
    default: 0 // in minutes
  },
  
  // Health Status
  healthStatus: {
    type: String,
    enum: ['Ready', 'Needs Attention', 'Urgent Action Required'],
    default: 'Needs Attention'
  },
  
  // Preparation Score
  preparationScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  
  // Conflict flags
  hasConflict: {
    type: Boolean,
    default: false
  },
  conflictDetails: {
    type: String,
    default: ''
  },
  
  attorney: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Attorney',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field before saving
caseSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Case', caseSchema);
