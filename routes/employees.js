const express = require('express');
const { body, validationResult } = require('express-validator');
const Employee = require('../models/Employee');
const SalaryTransaction = require('../models/SalaryTransaction');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all employees with optional UAN filter
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { uan, search } = req.query;
    const query = {};

    if (uan) {
      query.uan_number = { $regex: uan, $options: 'i' };
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { uan_number: { $regex: search, $options: 'i' } },
        { mobile_number: { $regex: search, $options: 'i' } },
        { aadhaar_number: { $regex: search, $options: 'i' } }
      ];
    }

    const employees = await Employee.find(query)
      .sort({ createdAt: -1 })
      .populate('created_by', 'username')
      .populate('approved_by', 'username');

    res.json({ employees });
  } catch (error) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Get single employee by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id)
      .populate('created_by', 'username')
      .populate('approved_by', 'username');

    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    res.json({ employee });
  } catch (error) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Create new employee
router.post('/', authenticateToken, [
  body('name').notEmpty().withMessage('Name is required'),
  body('age').isInt({ min: 1 }).withMessage('Valid age is required'),
  body('mobile_number').notEmpty().withMessage('Mobile number is required'),
  body('aadhaar_number').notEmpty().withMessage('Aadhaar number is required'),
  body('uan_number').notEmpty().withMessage('UAN number is required'),
  body('salary_amount').optional().isFloat({ min: 0 }).withMessage('Salary must be a positive number'),
  body('advance_amount').optional().isFloat({ min: 0 }).withMessage('Advance amount must be a positive number')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      name, age, mobile_number, aadhaar_number, uan_number,
      bank_account_number, bank_ifsc, bank_name,
      salary_amount = 0, advance_amount = 0
    } = req.body;

    // Check if UAN or Aadhaar already exists
    const existing = await Employee.findOne({
      $or: [{ uan_number }, { aadhaar_number }]
    });

    if (existing) {
      return res.status(400).json({ error: 'Employee with this UAN or Aadhaar number already exists' });
    }

    // Create employee
    const employee = await Employee.create({
      name,
      age,
      mobile_number,
      aadhaar_number,
      uan_number,
      bank_account_number: bank_account_number || undefined,
      bank_ifsc: bank_ifsc || undefined,
      bank_name: bank_name || undefined,
      salary_amount,
      advance_amount,
      created_by: req.user.id,
      status: 'pending'
    });

    // Create transaction record for advance if any
    if (advance_amount > 0) {
      await SalaryTransaction.create({
        employee_id: employee._id,
        transaction_type: 'advance',
        amount: advance_amount,
        description: 'Initial advance',
        created_by: req.user.id
      });
    }

    res.status(201).json({
      message: 'Employee created successfully',
      employee
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Employee with this UAN or Aadhaar number already exists' });
    }
    res.status(500).json({ error: 'Failed to create employee' });
  }
});

// Update employee
router.put('/:id', authenticateToken, [
  body('name').optional().notEmpty().withMessage('Name cannot be empty'),
  body('age').optional().isInt({ min: 1 }).withMessage('Valid age is required'),
  body('salary_amount').optional().isFloat({ min: 0 }).withMessage('Salary must be a positive number'),
  body('advance_amount').optional().isFloat({ min: 0 }).withMessage('Advance amount must be a positive number')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const employeeId = req.params.id;
    const updates = req.body;

    // Build update object with only allowed fields
    const allowedFields = [
      'name', 'age', 'mobile_number', 'bank_account_number', 'bank_ifsc',
      'bank_name', 'salary_amount', 'advance_amount'
    ];

    const updateData = {};
    allowedFields.forEach(field => {
      if (updates[field] !== undefined) {
        updateData[field] = updates[field];
      }
    });

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    const employee = await Employee.findByIdAndUpdate(
      employeeId,
      updateData,
      { new: true, runValidators: true }
    );

    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    res.json({ message: 'Employee updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update employee' });
  }
});

// Delete employee
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const employee = await Employee.findByIdAndDelete(req.params.id);
    
    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    // Also delete related transactions
    await SalaryTransaction.deleteMany({ employee_id: req.params.id });

    res.json({ message: 'Employee deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete employee' });
  }
});

module.exports = router;
