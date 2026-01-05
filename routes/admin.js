const express = require('express');
const { body, validationResult } = require('express-validator');
const Employee = require('../models/Employee');
const SalaryTransaction = require('../models/SalaryTransaction');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

/* ==============================
   ADMIN MIDDLEWARE
================================ */
router.use(authenticateToken);
router.use(requireAdmin);

/* ==============================
   GET ALL EMPLOYEES (ADMIN)
================================ */
router.get('/employees', async (req, res) => {
  try {
    const { status } = req.query;
    const query = status ? { status } : {};

    const employees = await Employee.find(query)
      .sort({ createdAt: -1 })
      .populate('created_by', 'username')
      .populate('approved_by', 'username');

    res.json({ employees });
  } catch (error) {
    res.status(500).json({ error: 'Database error' });
  }
});

/* ==============================
   APPROVE EMPLOYEE
================================ */
router.put('/employees/:id/approve', async (req, res) => {
  try {
    const employee = await Employee.findByIdAndUpdate(
      req.params.id,
      {
        status: 'approved',
        approved_by: req.user.id
      },
      { new: true }
    );

    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    res.json({
      message: 'Employee approved successfully',
      employee
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to approve employee' });
  }
});

/* ==============================
   REJECT EMPLOYEE
================================ */
router.put('/employees/:id/reject', async (req, res) => {
  try {
    const employee = await Employee.findByIdAndUpdate(
      req.params.id,
      {
        status: 'rejected',
        approved_by: req.user.id
      },
      { new: true }
    );

    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    res.json({
      message: 'Employee rejected successfully',
      employee
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to reject employee' });
  }
});

/* ==============================
   ADMIN DASHBOARD STATS
================================ */
router.get('/dashboard', async (req, res) => {
  try {
    const [totalEmployees, pendingApprovals, approvedEmployees] =
      await Promise.all([
        Employee.countDocuments(),
        Employee.countDocuments({ status: 'pending' }),
        Employee.find({ status: 'approved' })
      ]);

    const stats = {
      totalEmployees,
      pendingApprovals,
      totalSalary: approvedEmployees.reduce(
        (sum, emp) => sum + (emp.salary_amount || 0),
        0
      ),
      totalAdvances: approvedEmployees.reduce(
        (sum, emp) => sum + (emp.advance_amount || 0),
        0
      )
    };

    res.json({ stats });
  } catch (error) {
    res.status(500).json({ error: 'Database error' });
  }
});

/* ==============================
   EXPORT EMPLOYEES
================================ */
router.get('/export', async (req, res) => {
  try {
    const employees = await Employee.find()
      .sort({ createdAt: -1 })
      .select(
        'name age mobile_number aadhaar_number uan_number bank_account_number bank_ifsc bank_name salary_amount advance_amount status createdAt'
      )
      .lean();

    res.json({ employees });
  } catch (error) {
    res.status(500).json({ error: 'Database error' });
  }
});

/* ==============================
   ADD SALARY ADVANCE
================================ */
router.post(
  '/employees/:id/advance',
  [
    body('amount')
      .isFloat({ min: 0.01 })
      .withMessage('Valid amount required'),
    body('description').optional()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { amount, description } = req.body;

      const employee = await Employee.findById(req.params.id);
      if (!employee) {
        return res.status(404).json({ error: 'Employee not found' });
      }

      employee.advance_amount =
        (employee.advance_amount || 0) + parseFloat(amount);
      await employee.save();

      const transaction = await SalaryTransaction.create({
        employee_id: employee._id,
        transaction_type: 'advance',
        amount,
        description: description || 'Salary advance',
        created_by: req.user.id
      });

      res.json({
        message: 'Advance added successfully',
        transactionId: transaction._id
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to add advance' });
    }
  }
);

/* ==============================
   GET EMPLOYEE TRANSACTIONS
================================ */
router.get('/employees/:id/transactions', async (req, res) => {
  try {
    const transactions = await SalaryTransaction.find({
      employee_id: req.params.id
    })
      .sort({ createdAt: -1 })
      .populate('created_by', 'username');

    res.json({ transactions });
  } catch (error) {
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;
