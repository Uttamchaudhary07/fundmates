import Loan from '../models/Loan.js';
import LoanPayment from '../models/LoanPayment.js';
import LoanBill from '../models/LoanBill.js';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import { ApiError } from '../middleware/errorHandler.js';
import { notifyUser, scheduleRoleReminderCadence } from '../services/notificationService.js';
import ActivityLog from '../models/ActivityLog.js';
import { getUsersBySystemRoles } from '../services/rbacService.js';

const roundAmount = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const addMonthsKeepingDay = (inputDate, months) => {
  const base = new Date(inputDate);
  const day = base.getDate();
  const firstOfMonth = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + months, 1));
  const lastDay = new Date(Date.UTC(firstOfMonth.getUTCFullYear(), firstOfMonth.getUTCMonth() + 1, 0)).getUTCDate();
  const targetDay = Math.min(day, lastDay);
  return new Date(Date.UTC(firstOfMonth.getUTCFullYear(), firstOfMonth.getUTCMonth(), targetDay));
};

const monthLabel = (date) => new Date(date).toISOString().slice(0, 7);

const getCommunityBalance = async (communityId = null) => {
  const match = communityId ? { communityId } : { communityId: null };
  const [summary] = await Transaction.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        credits: { $sum: '$credit' },
        debits: { $sum: '$debit' }
      }
    }
  ]);

  return (summary?.credits || 0) - (summary?.debits || 0);
};

const ensureUserCanAccessLoan = (req, loan) => {
  const canViewAll = ['platform_admin', 'community_admin', 'treasurer'].some((role) =>
    req.user.roleNames.includes(role)
  );
  if (canViewAll) return true;

  const isBorrower = String(loan.borrowerId) === req.user.userId;
  const isGuarantor = (loan.guarantors || []).some((entry) => String(entry.userId) === req.user.userId);
  return isBorrower || isGuarantor;
};

const findOpenBill = async (loan) => {
  const existing = await LoanBill.findOne({
    loanId: loan._id,
    status: { $in: ['UNPAID', 'PARTIAL', 'OVERDUE'] }
  }).sort({ dueDate: 1 });

  if (existing) {
    if (new Date() > existing.dueDate && existing.status !== 'PAID') {
      existing.status = 'OVERDUE';
      if (existing.lateFeeDue <= 0 && loan.principalOutstanding > 0) {
        const lateFee = roundAmount((loan.principalOutstanding * loan.lateFeeRate) / 100);
        existing.lateFeeDue = lateFee;
      }
      existing.totalDue = roundAmount(existing.principalDue + existing.interestDue + existing.lateFeeDue);
      await existing.save();
    }
    return existing;
  }

  if (loan.status !== 'active' || loan.principalOutstanding <= 0 || !loan.nextDueDate) {
    return null;
  }

  const principalDue = roundAmount(Math.min(loan.principalInstallmentAmount || loan.principalOutstanding, loan.principalOutstanding));
  const interestDue = roundAmount((loan.principalOutstanding * loan.interestRate) / 100);
  const bill = await LoanBill.create({
    loanId: loan._id,
    borrowerId: loan.borrowerId,
    communityId: loan.communityId || null,
    cycleMonth: monthLabel(loan.nextDueDate),
    dueDate: loan.nextDueDate,
    principalDue,
    interestDue,
    lateFeeDue: 0,
    totalDue: roundAmount(principalDue + interestDue),
    totalPaid: 0,
    status: 'UNPAID'
  });

  await scheduleRoleReminderCadence({
    userId: loan.borrowerId,
    title: 'Loan Repayment Reminder',
    message: `Loan bill for ${bill.cycleMonth} is due.`,
    type: 'loan_repayment_reminder',
    relatedId: bill._id,
    relatedModel: 'Loan',
    dueDate: bill.dueDate
  });

  return bill;
};

const postLoanRepayment = async ({ loan, bill, payment, verifiedBy }) => {
  let remaining = roundAmount(payment.amount);

  const lateFeeApplied = roundAmount(Math.min(remaining, bill.lateFeeDue || 0));
  remaining = roundAmount(remaining - lateFeeApplied);
  bill.lateFeeDue = roundAmount((bill.lateFeeDue || 0) - lateFeeApplied);

  const interestApplied = roundAmount(Math.min(remaining, bill.interestDue || 0));
  remaining = roundAmount(remaining - interestApplied);
  bill.interestDue = roundAmount((bill.interestDue || 0) - interestApplied);

  const principalApplied = roundAmount(Math.min(remaining, bill.principalDue || 0));
  remaining = roundAmount(remaining - principalApplied);
  bill.principalDue = roundAmount((bill.principalDue || 0) - principalApplied);

  const excessToPrincipalAmount = roundAmount(Math.min(remaining, loan.principalOutstanding));
  remaining = roundAmount(remaining - excessToPrincipalAmount);

  const principalReduction = roundAmount(principalApplied + excessToPrincipalAmount);
  loan.principalOutstanding = roundAmount(Math.max(0, loan.principalOutstanding - principalReduction));

  bill.totalPaid = roundAmount(bill.totalPaid + payment.amount);
  bill.totalDue = roundAmount(bill.principalDue + bill.interestDue + bill.lateFeeDue);
  bill.status = bill.totalDue <= 0 ? 'PAID' : (new Date() > bill.dueDate ? 'OVERDUE' : 'PARTIAL');
  await bill.save();

  payment.lateFeeAmount = lateFeeApplied;
  payment.interestAmount = interestApplied;
  payment.principalAmount = principalApplied;
  payment.excessToPrincipalAmount = excessToPrincipalAmount;
  payment.status = 'VERIFIED';
  payment.verifiedBy = verifiedBy;
  payment.verifiedAt = new Date();
  payment.accountingPostedAt = new Date();
  await payment.save();

  await Transaction.create({
    communityId: loan.communityId || null,
    transactionType: 'loan_repayment',
    relatedId: payment._id,
    relatedModel: 'LoanPayment',
    amount: payment.amount,
    credit: payment.amount,
    debit: 0,
    description: `Loan repayment verified for loan ${loan._id}`,
    transactionDate: payment.paymentDate,
    balance: roundAmount((await getCommunityBalance(loan.communityId)) + payment.amount),
    recordedBy: verifiedBy
  });

  if (loan.principalOutstanding <= 0) {
    loan.status = 'closed';
    loan.nextDueDate = null;
    loan.currentInterestDue = 0;
    loan.currentLateFeeDue = 0;
  } else if (bill.status === 'PAID') {
    loan.nextDueDate = addMonthsKeepingDay(bill.dueDate, 1);
  }

  await loan.save();

  await notifyUser(
    loan.borrowerId,
    `Loan payment verified. Allocated: late fee ₹${lateFeeApplied}, interest ₹${interestApplied}, principal ₹${principalReduction}.`,
    {
      title: 'Loan Payment Verified',
      type: 'loan_payment_verified',
      relatedId: payment._id,
      relatedModel: 'Loan',
      icon: 'check',
      color: 'green'
    }
  );
};

export const createLoan = async (req, res, next) => {
  try {
    const { amount, reason, duration, guarantors } = req.validatedData;
    const borrower = await User.findById(req.user.userId).select('_id communityId status');

    if (!borrower) {
      throw new ApiError(404, 'Borrower not found');
    }

    const uniqueGuarantors = [...new Set(guarantors)];
    if (uniqueGuarantors.length !== 2) {
      throw new ApiError(400, 'Exactly two unique guarantors are required');
    }

    if (uniqueGuarantors.includes(req.user.userId)) {
      throw new ApiError(400, 'Applicant cannot be a guarantor on own loan');
    }

    const guarantorDocs = await User.find({
      _id: { $in: uniqueGuarantors },
      status: 'active'
    }).select('_id communityId');

    if (guarantorDocs.length !== 2) {
      throw new ApiError(400, 'Both guarantors must be active members');
    }

    const borrowerCommunityId = borrower.communityId ? String(borrower.communityId) : null;
    const invalidCommunity = guarantorDocs.some((doc) => {
      const guarantorCommunityId = doc.communityId ? String(doc.communityId) : null;
      return guarantorCommunityId !== borrowerCommunityId;
    });

    if (invalidCommunity) {
      throw new ApiError(400, 'Both guarantors must belong to the same community as borrower');
    }

    const availablePool = await getCommunityBalance(borrower.communityId || null);
    const initialStatus = amount > availablePool ? 'pool_rejected' : 'pending_guarantor';

    const loan = new Loan({
      borrowerId: req.user.userId,
      communityId: borrower.communityId || null,
      amount,
      reason,
      duration,
      guarantors: uniqueGuarantors.map((id) => ({ userId: id, status: 'pending' })),
      status: initialStatus,
      principalOutstanding: 0,
      principalInstallmentAmount: roundAmount(amount / duration),
      expectedCompletionDate: addMonthsKeepingDay(new Date(), duration),
      poolCheckReason: amount > availablePool
        ? `Requested amount exceeds available community pool (₹${availablePool}).`
        : null,
      rejectionReason: amount > availablePool
        ? 'Requested amount exceeds available community pool.'
        : null
    });

    await loan.save();

    if (initialStatus === 'pool_rejected') {
      await notifyUser(
        loan.borrowerId,
        `Loan request auto-rejected. Requested amount exceeds available community pool (₹${availablePool}).`,
        {
          title: 'Loan Rejected',
          type: 'loan_rejected',
          relatedId: loan._id,
          relatedModel: 'Loan',
          icon: 'cross',
          color: 'red'
        }
      );
    } else {
      await Promise.all(
        uniqueGuarantors.map((guarantorId) =>
          notifyUser(
            guarantorId,
            `Guarantor approval required for loan request ₹${amount}.`,
            {
              title: 'Guarantor Approval Required',
              type: 'guarantor_approval_required',
              relatedId: loan._id,
              relatedModel: 'Loan',
              icon: 'alert',
              color: 'orange'
            }
          )
        )
      );
    }

    new ActivityLog({
      userId: req.user.userId,
      action: 'create_loan',
      entityType: 'Loan',
      entityId: loan._id,
      status: 'success'
    }).save().catch(() => null);

    res.status(201).json({
      success: true,
      message: initialStatus === 'pool_rejected'
        ? 'Loan request auto-rejected due to insufficient pool.'
        : 'Loan request submitted and sent to guarantors.',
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

    const canViewAll = ['platform_admin', 'community_admin', 'treasurer'].some((role) =>
      req.user.roleNames.includes(role)
    );

    if (!canViewAll) {
      query.$or = [
        { borrowerId: req.user.userId },
        { 'guarantors.userId': req.user.userId }
      ];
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

    if (!ensureUserCanAccessLoan(req, loan)) {
      throw new ApiError(403, 'Not authorized to view this loan');
    }

    const bills = await LoanBill.find({ loanId: loan._id }).sort({ dueDate: -1 }).limit(12);
    const payments = await LoanPayment.find({ loanId: loan._id }).sort({ createdAt: -1 }).limit(20);

    res.json({
      success: true,
      data: { loan, bills, payments }
    });
  } catch (error) {
    next(error);
  }
};

export const approveGuarantor = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;
    const loan = await Loan.findById(id);
    if (!loan) throw new ApiError(404, 'Loan not found');

    if (loan.status !== 'pending_guarantor') {
      throw new ApiError(400, 'Loan is not awaiting guarantor approvals');
    }

    const guarantor = loan.guarantors.find((entry) => String(entry.userId) === req.user.userId);
    if (!guarantor) throw new ApiError(403, 'You are not assigned as guarantor for this loan');
    if (guarantor.status !== 'pending') throw new ApiError(400, 'Guarantor decision already recorded');

    guarantor.status = 'approved';
    guarantor.remark = notes || null;
    guarantor.actedAt = new Date();

    if (loan.guarantors.every((entry) => entry.status === 'approved')) {
      loan.status = 'pending_review';

      const reviewers = await getUsersBySystemRoles(['community_admin', 'treasurer']);
      await Promise.all(
        reviewers
          .filter((reviewer) => String(reviewer._id) !== req.user.userId)
          .map((reviewer) =>
            notifyUser(
              reviewer._id,
              `Loan request ₹${loan.amount} is ready for review after guarantor approvals.`,
              {
                title: 'Loan Under Review',
                type: 'loan_under_review',
                relatedId: loan._id,
                relatedModel: 'Loan',
                icon: 'alert',
                color: 'blue'
              }
            )
          )
      );
    }

    await loan.save();

    await notifyUser(
      loan.borrowerId,
      `A guarantor approved your loan request.`,
      {
        title: 'Guarantor Approved',
        type: 'guarantor_approved',
        relatedId: loan._id,
        relatedModel: 'Loan',
        icon: 'check',
        color: 'green'
      }
    );

    res.json({ success: true, message: 'Guarantor approval recorded', data: { loan } });
  } catch (error) {
    next(error);
  }
};

export const rejectGuarantor = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rejectionReason } = req.body;
    if (!rejectionReason) throw new ApiError(400, 'Rejection reason is required');

    const loan = await Loan.findById(id);
    if (!loan) throw new ApiError(404, 'Loan not found');
    if (loan.status !== 'pending_guarantor') {
      throw new ApiError(400, 'Loan is not awaiting guarantor approvals');
    }

    const guarantor = loan.guarantors.find((entry) => String(entry.userId) === req.user.userId);
    if (!guarantor) throw new ApiError(403, 'You are not assigned as guarantor for this loan');
    if (guarantor.status !== 'pending') throw new ApiError(400, 'Guarantor decision already recorded');

    guarantor.status = 'rejected';
    guarantor.remark = rejectionReason;
    guarantor.actedAt = new Date();
    loan.status = 'guarantor_rejected';
    loan.guarantorDecisionReason = rejectionReason;
    loan.rejectionReason = `Guarantor rejected: ${rejectionReason}`;

    await loan.save();

    await notifyUser(
      loan.borrowerId,
      `Loan request rejected by guarantor. Reason: ${rejectionReason}`,
      {
        title: 'Guarantor Rejected',
        type: 'guarantor_rejected',
        relatedId: loan._id,
        relatedModel: 'Loan',
        icon: 'cross',
        color: 'red'
      }
    );

    res.json({ success: true, message: 'Guarantor rejection recorded', data: { loan } });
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

    await notifyUser(
      loan.borrowerId,
      `Your loan request for ₹${loan.amount} has been approved.`,
      {
        title: 'Loan Approved',
        type: 'loan_approved',
        relatedId: loan._id,
        relatedModel: 'Loan',
        icon: 'check',
        color: 'green'
      }
    );

    new ActivityLog({
      userId: req.user.userId,
      action: 'approve_loan',
      entityType: 'Loan',
      entityId: id,
      status: 'success'
    }).save().catch(() => null);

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

    new ActivityLog({
      userId: req.user.userId,
      action: 'reject_loan',
      entityType: 'Loan',
      entityId: id,
      status: 'success'
    }).save().catch(() => null);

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

    const availablePool = await getCommunityBalance(loan.communityId || null);
    if (loan.amount > availablePool) {
      throw new ApiError(400, `Insufficient pool for disbursement. Available: ₹${availablePool}`);
    }

    const disbursalDate = new Date();
    const firstDueDate = addMonthsKeepingDay(disbursalDate, 1);

    loan.status = 'active';
    loan.disbursalDate = disbursalDate;
    loan.firstDueDate = firstDueDate;
    loan.nextDueDate = firstDueDate;
    loan.principalOutstanding = loan.amount;
    loan.currentInterestDue = roundAmount((loan.amount * loan.interestRate) / 100);
    loan.currentLateFeeDue = 0;
    loan.expectedCompletionDate = addMonthsKeepingDay(disbursalDate, loan.duration);

    await loan.save();

    await Transaction.create({
      communityId: loan.communityId || null,
      transactionType: 'loan_disbursement',
      relatedId: loan._id,
      relatedModel: 'Loan',
      amount: loan.amount,
      credit: 0,
      debit: loan.amount,
      description: `Loan disbursed to borrower ${loan.borrowerId}`,
      transactionDate: disbursalDate,
      balance: roundAmount(availablePool - loan.amount),
      recordedBy: req.user.userId
    });

    await findOpenBill(loan);

    await notifyUser(
      loan.borrowerId,
      `Your loan of ₹${loan.amount} has been disbursed. First due date is ${firstDueDate.toISOString().slice(0, 10)}.`,
      {
        title: 'Loan Disbursed',
        type: 'loan_disbursed',
        relatedId: loan._id,
        relatedModel: 'Loan',
        icon: 'money',
        color: 'blue'
      }
    );

    new ActivityLog({
      userId: req.user.userId,
      action: 'disburse_loan',
      entityType: 'Loan',
      entityId: id,
      status: 'success'
    }).save().catch(() => null);

    res.json({
      success: true,
      message: 'Loan disbursed successfully',
      data: { loan }
    });
  } catch (error) {
    next(error);
  }
};

export const submitLoanPayment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { amount, paymentDate, method, proofUrl, notes } = req.validatedData;

    const loan = await Loan.findById(id);
    if (!loan) throw new ApiError(404, 'Loan not found');
    if (loan.status !== 'active') throw new ApiError(400, 'Payments are allowed only for active loans');
    if (String(loan.borrowerId) !== req.user.userId) throw new ApiError(403, 'Only borrower can submit payment');

    const bill = await findOpenBill(loan);
    if (!bill) throw new ApiError(400, 'No active loan bill found');

    const payment = await LoanPayment.create({
      loanId: loan._id,
      billId: bill._id,
      borrowerId: loan.borrowerId,
      communityId: loan.communityId || null,
      amount,
      paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
      method: method || 'cash',
      proofUrl: proofUrl || null,
      notes: notes || null,
      status: 'SUBMITTED'
    });

    const treasurers = await getUsersBySystemRoles(['treasurer']);
    await Promise.all(
      treasurers
        .filter((user) => String(user._id) !== req.user.userId)
        .map((treasurer) =>
          notifyUser(
            treasurer._id,
            `Loan repayment submitted for verification (₹${amount}).`,
            {
              title: 'Loan Payment Submitted',
              type: 'loan_payment_submitted',
              relatedId: payment._id,
              relatedModel: 'Loan',
              icon: 'money',
              color: 'blue'
            }
          )
        )
    );

    res.status(201).json({
      success: true,
      message: 'Loan payment submitted. Accounting will be updated only after treasurer verification.',
      data: { payment }
    });
  } catch (error) {
    next(error);
  }
};

export const verifyLoanPayment = async (req, res, next) => {
  try {
    const { paymentId } = req.params;
    const { action = 'verified', rejectionReason } = req.body;

    const payment = await LoanPayment.findById(paymentId);
    if (!payment) throw new ApiError(404, 'Loan payment not found');
    if (payment.status !== 'SUBMITTED') throw new ApiError(400, 'Only submitted payments can be processed');

    const loan = await Loan.findById(payment.loanId);
    if (!loan) throw new ApiError(404, 'Linked loan not found');
    const bill = await LoanBill.findById(payment.billId);
    if (!bill) throw new ApiError(404, 'Linked loan bill not found');

    if (action === 'rejected') {
      if (!rejectionReason) throw new ApiError(400, 'Rejection reason is required');
      payment.status = 'REJECTED';
      payment.rejectionReason = rejectionReason;
      payment.verifiedBy = req.user.userId;
      payment.verifiedAt = new Date();
      await payment.save();

      await notifyUser(
        payment.borrowerId,
        `Loan payment was rejected. Reason: ${rejectionReason}`,
        {
          title: 'Loan Payment Rejected',
          type: 'loan_payment_rejected',
          relatedId: payment._id,
          relatedModel: 'Loan',
          icon: 'cross',
          color: 'red'
        }
      );
    } else {
      await postLoanRepayment({
        loan,
        bill,
        payment,
        verifiedBy: req.user.userId
      });
    }

    res.json({
      success: true,
      message: action === 'rejected' ? 'Loan payment rejected' : 'Loan payment verified and posted',
      data: { payment }
    });
  } catch (error) {
    next(error);
  }
};

export const checkOverdueLoans = async (req, res, next) => {
  try {
    const now = new Date();
    const overdueBills = await LoanBill.find({
      status: { $in: ['UNPAID', 'PARTIAL'] },
      dueDate: { $lt: now }
    }).limit(200);

    let notifiedCount = 0;

    for (const bill of overdueBills) {
      bill.status = 'OVERDUE';
      await bill.save();

      await notifyUser(
        bill.borrowerId,
        `Your loan bill for ${bill.cycleMonth} is overdue.`,
        {
          title: 'Loan Bill Overdue',
          type: 'loan_overdue_alert',
          relatedId: bill._id,
          relatedModel: 'Loan',
          icon: 'alert',
          color: 'red'
        }
      );
      notifiedCount += 1;
    }

    res.json({
      success: true,
      message: 'Overdue check completed',
      data: {
        overdueCount: overdueBills.length,
        notifiedCount
      }
    });
  } catch (error) {
    next(error);
  }
};
