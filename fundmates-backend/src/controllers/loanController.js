import Loan from '../models/Loan.js';
import { ApiError } from '../middleware/errorHandler.js';
import { notifyUser } from '../services/notificationService.js';
import ActivityLog from '../models/ActivityLog.js';
import { getUsersBySystemRoles } from '../services/rbacService.js';

export const createLoan = async (req, res, next) => {
  try {
    const { amount, reason, duration, guarantors } = req.validatedData;

    const loan = new Loan({
      borrowerId: req.user.userId,
      amount,
      reason,
      duration,
      guarantors: guarantors || [],
      status: 'pending_review',
      expectedCompletionDate: new Date(Date.now() + duration * 30 * 24 * 60 * 60 * 1000)
    });

    await loan.save();

    const reviewers = await getUsersBySystemRoles(['admin', 'treasurer']);
    await Promise.all(
      reviewers
        .filter((user) => String(user._id) !== req.user.userId)
        .map((reviewer) =>
          notifyUser(
            reviewer._id,
            `Loan requested: ₹${amount} for ${reason}`,
            {
              title: 'New Loan Request',
              type: 'loan_requested',
              relatedId: loan._id,
              relatedModel: 'Loan',
              icon: 'money',
              color: 'orange'
            }
          )
        )
    );

    // Log activity
    new ActivityLog({
      userId: req.user.userId,
      action: 'create_loan',
      entityType: 'Loan',
      entityId: loan._id,
      status: 'success'
    }).save().catch(err => console.error('Activity log error:', err));

    res.status(201).json({
      success: true,
      message: 'Loan request submitted successfully',
      data: { loan }
    });
  } catch (error) {
    next(error);
  }
};

export const getLoans = async (req, res, next) => {
  try {
    const { status, borrowerId } = req.query;
    const query = {};

    if (status) query.status = status;
    if (borrowerId) query.borrowerId = borrowerId;

    const canViewAll = ['admin', 'treasurer', 'record_keeper'].some((role) =>
      req.user.roleNames.includes(role)
    );

    if (!canViewAll) {
      query.borrowerId = req.user.userId;
    }

    const loans = await Loan.find(query)
      .populate('borrowerId', 'name email phone')
      .populate('guarantors.userId', 'name email')
      .populate('approvalHistory.approvedBy', 'name')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: { loans, count: loans.length }
    });
  } catch (error) {
    next(error);
  }
};

export const getLoan = async (req, res, next) => {
  try {
    const { id } = req.params;

    const loan = await Loan.findById(id)
      .populate('borrowerId')
      .populate('guarantors.userId', 'name email phone')
      .populate('approvalHistory.approvedBy', 'name email');

    if (!loan) {
      throw new ApiError(404, 'Loan not found');
    }

    res.json({
      success: true,
      data: { loan }
    });
  } catch (error) {
    next(error);
  }
};

export const approveLoan = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    const loan = await Loan.findById(id);
    if (!loan) {
      throw new ApiError(404, 'Loan not found');
    }

    if (loan.status !== 'pending_review') {
      throw new ApiError(400, 'Only loans with pending review status can be approved');
    }

    loan.status = 'approved';
    loan.approvalHistory.push({
      approvedBy: req.user.userId,
      approvalDate: new Date(),
      stage: `${req.user.role}_approval`
    });
    if (notes) loan.notes = notes;

    await loan.save();

    // Notify borrower
    await notifyUser(
      loan.borrowerId,
      `Your loan request for ₹${loan.amount} has been approved!`,
      {
        title: 'Loan Approved',
        type: 'loan_approved',
        relatedId: loan._id,
        relatedModel: 'Loan',
        icon: 'check',
        color: 'green'
      }
    );

    // Log activity
    new ActivityLog({
      userId: req.user.userId,
      action: 'approve_loan',
      entityType: 'Loan',
      entityId: id,
      status: 'success'
    }).save().catch(err => console.error('Activity log error:', err));

    res.json({
      success: true,
      message: 'Loan approved successfully',
      data: { loan }
    });
  } catch (error) {
    next(error);
  }
};

export const rejectLoan = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rejectionReason } = req.body;

    if (!rejectionReason) {
      throw new ApiError(400, 'Rejection reason is required');
    }

    const loan = await Loan.findById(id);
    if (!loan) {
      throw new ApiError(404, 'Loan not found');
    }

    loan.status = 'rejected';
    loan.rejectionReason = rejectionReason;

    await loan.save();

    // Notify borrower
    await notifyUser(
      loan.borrowerId,
      `Your loan request for ₹${loan.amount} has been rejected. Reason: ${rejectionReason}`,
      {
        title: 'Loan Rejected',
        type: 'loan_rejected',
        relatedId: loan._id,
        relatedModel: 'Loan',
        icon: 'cross',
        color: 'red'
      }
    );

    // Log activity
    new ActivityLog({
      userId: req.user.userId,
      action: 'reject_loan',
      entityType: 'Loan',
      entityId: id,
      status: 'success'
    }).save().catch(err => console.error('Activity log error:', err));

    res.json({
      success: true,
      message: 'Loan rejected successfully',
      data: { loan }
    });
  } catch (error) {
    next(error);
  }
};

export const disburseLoan = async (req, res, next) => {
  try {
    const { id } = req.params;

    const loan = await Loan.findById(id);
    if (!loan) {
      throw new ApiError(404, 'Loan not found');
    }

    if (loan.status !== 'approved') {
      throw new ApiError(400, 'Only approved loans can be disbursed');
    }

    loan.status = 'active';
    loan.disbursalDate = new Date();

    await loan.save();

    // Notify borrower
    await notifyUser(
      loan.borrowerId,
      `Your loan of ₹${loan.amount} has been disbursed!`,
      {
        title: 'Loan Disbursed',
        type: 'loan_disbursed',
        relatedId: loan._id,
        relatedModel: 'Loan',
        icon: 'money',
        color: 'blue'
      }
    );

    // Log activity
    new ActivityLog({
      userId: req.user.userId,
      action: 'disburse_loan',
      entityType: 'Loan',
      entityId: id,
      status: 'success'
    }).save().catch(err => console.error('Activity log error:', err));

    res.json({
      success: true,
      message: 'Loan disbursed successfully',
      data: { loan }
    });
  } catch (error) {
    next(error);
  }
};

export const checkOverdueLoans = async (req, res, next) => {
  try {
    const now = new Date();

    const overdueLoans = await Loan.find({
      status: 'active',
      expectedCompletionDate: { $lt: now },
      overdueNotifiedAt: null
    }).limit(100);

    let notifiedCount = 0;

    for (const loan of overdueLoans) {
      await notifyUser(
        loan.borrowerId,
        `Your loan payment for ₹${loan.amount} is overdue. Please make a repayment as soon as possible.`,
        {
          title: 'Payment Overdue',
          type: 'payment_overdue',
          relatedId: loan._id,
          relatedModel: 'Loan',
          icon: 'alert',
          color: 'red'
        }
      );

      loan.overdueNotifiedAt = now;
      await loan.save();
      notifiedCount += 1;
    }

    res.json({
      success: true,
      message: 'Overdue check completed',
      data: {
        overdueCount: overdueLoans.length,
        notifiedCount
      }
    });
  } catch (error) {
    next(error);
  }
};
