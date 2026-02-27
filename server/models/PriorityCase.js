const mongoose = require('mongoose');

const priorityCaseSchema = new mongoose.Schema({
  case: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Case',
    required: true
  },
  attorney: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Attorney',
    required: true
  },
  priorityLevel: {
    type: String,
    enum: ['High', 'Medium', 'Low'],
    default: 'High'
  },
  taskDescription: {
    type: String,
    default: ''
  },
  completed: {
    type: Boolean,
    default: false
  },
  date: {
    type: Date,
    default: Date.now
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Ensure a case can only be added once per day per attorney
priorityCaseSchema.index({ case: 1, attorney: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('PriorityCase', priorityCaseSchema);
