const mongoose = require('mongoose');

const caseNoteSchema = new mongoose.Schema({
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
  note: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for faster queries
caseNoteSchema.index({ case: 1, createdAt: -1 });

module.exports = mongoose.model('CaseNote', caseNoteSchema);
