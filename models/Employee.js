const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  age: {
    type: Number,
    required: true,
    min: 1
  },
  mobile_number: {
    type: String,
    required: true,
    trim: true
  },
  aadhaar_number: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  uan_number: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  bank_account_number: {
    type: String,
    trim: true
  },
  bank_ifsc: {
    type: String,
    trim: true
  },
  bank_name: {
    type: String,
    trim: true
  },
  salary_amount: {
    type: Number,
    default: 0,
    min: 0
  },
  advance_amount: {
    type: Number,
    default: 0,
    min: 0
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  created_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approved_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Indexes for faster searches
employeeSchema.index({ uan_number: 1 });
employeeSchema.index({ aadhaar_number: 1 });
employeeSchema.index({ status: 1 });

module.exports = mongoose.model('Employee', employeeSchema);

