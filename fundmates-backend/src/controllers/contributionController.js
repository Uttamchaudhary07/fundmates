import Contribution from '../models/Contribution.js';
import Transaction from '../models/Transaction.js';
import { ApiError } from '../middleware/errorHandler.js';
import { notifyUser, scheduleRoleReminderCadence } from '../services/notificationService.js';
import ActivityLog from '../models/ActivityLog.js';
import { getUsersBySystemRoles } from '../services/rbacService.js';
import User from '../models/User.js';

const toObjectIdOrNull = (user) => user?.communityId || null;

const getCurrentMonth = () => new Date().toISOString().slice(0, 7);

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

export const createContribution = async (req, res, next) => {
  try {
    const { amount, month, method, transactionId, notes, proofUrl } = req.validatedData;
    const member = await User.findById(req.user.userId).select('communityId');

    const contribution = new Contribution({
      memberId: req.user.userId,
      communityId: toObjectIdOrNull(member),
      amount,
      month: month || getCurrentMonth(),
      method: method || 'cash',
      transactionId,
      notes,
      proofUrl: proofUrl || null,
      status: 'SUBMITTED'
    });

    await contribution.save();

    const treasurers = await getUsersBySystemRoles(['treasurer']);
    await Promise.all(
      treasurers
        .filter((user) => String(user._id) !== req.user.userId)
        .map((treasurer) =>
          notifyUser(
            treasurer._id,
            `New contribution submitted: ₹${amount} for ${contribution.month}`,
            {
              title: 'Contribution Submitted',
              type: 'contribution_submitted',
              relatedId: contribution._id,
              relatedModel: 'Contribution',
              icon: 'money',
              color: 'blue'
            }
          )
        )
    );

    await scheduleRoleReminderCadence({
      userId: req.user.userId,
      title: 'Monthly Contribution Reminder',
      message: 'Monthly contribution target is ₹1000.',
      type: 'contribution_reminder',
      relatedId: contribution._id,
      relatedModel: 'Contribution',
      dueDate: new Date(`${contribution.month}-28T10:00:00.000Z`)
    });

    new ActivityLog({
      userId: req.user.userId,
      action: 'create_contribution',
      entityType: 'Contribution',
      entityId: contribution._id,
      status: 'success'
    }).save().catch(() => null);

    res.status(201).json({
      success: true,
      message: 'Contribution submitted. Financial posting will happen only after treasurer verification.',
      data: { contribution }
    });
  } catch (error) {
    next(error);
  }
};

export const getContributions = async (req, res, next) => {
  try {
    const { status, month, memberId } = req.query;
    const query = {};

    if (status) query.status = status;
    if (month) query.month = month;
    if (memberId) query.memberId = memberId;

    const canViewAll = ['platform_admin', 'community_admin', 'treasurer'].some((role) =>
      req.user.roleNames.includes(role)
    );

    if (!canViewAll) {
      query.memberId = req.user.userId;
    }

    const contributions = await Contribution.find(query)
      .populate('memberId', 'name email phone')
      .populate('verifiedBy', 'name')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: { contributions, count: contributions.length }
    });
  } catch (error) {
    next(error);
  }
};

export const getContribution = async (req, res, next) => {
  try {
    const { id } = req.params;
    const contribution = await Contribution.findById(id)
      .populate('memberId')
      .populate('verifiedBy');

    if (!contribution) {
      throw new ApiError(404, 'Contribution not found');
    }

    res.json({
      success: true,
      data: { contribution }
    });
  } catch (error) {
    next(error);
  }
};

export const verifyContribution = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { action = 'verified', rejectionReason = null, notes = null } = req.body;

    const contribution = await Contribution.findById(id);
    if (!contribution) {
      throw new ApiError(404, 'Contribution not found');
    }

    if (contribution.status !== 'SUBMITTED') {
      throw new ApiError(400, 'Only submitted contributions can be processed');
    }

    if (action === 'rejected') {
      if (!rejectionReason) {
        throw new ApiError(400, 'Rejection reason is required');
      }

      contribution.status = 'REJECTED';
      contribution.rejectionReason = rejectionReason;
      contribution.verifiedBy = req.user.userId;
      if (notes) contribution.notes = notes;
      await contribution.save();

      await notifyUser(
        contribution.memberId,
        `Your contribution of ₹${contribution.amount} for ${contribution.month} was rejected. Reason: ${rejectionReason}`,
        {
          title: 'Contribution Rejected',
          type: 'contribution_rejected',
          relatedId: contribution._id,
          relatedModel: 'Contribution',
          icon: 'cross',
          color: 'red'
        }
      );
    } else {
      contribution.status = 'VERIFIED';
      contribution.verifiedBy = req.user.userId;
      contribution.accountingPostedAt = new Date();
      if (notes) contribution.notes = notes;
      await contribution.save();

      const balanceBefore = await getCommunityBalance(contribution.communityId);
      await Transaction.create({
        communityId: contribution.communityId || null,
        transactionType: 'contribution',
        relatedId: contribution._id,
        relatedModel: 'Contribution',
        amount: contribution.amount,
        credit: contribution.amount,
        debit: 0,
        description: `Contribution verified for ${contribution.month}`,
        transactionDate: new Date(),
        balance: balanceBefore + contribution.amount,
        recordedBy: req.user.userId
      });

      await notifyUser(
        contribution.memberId,
        `Your contribution of ₹${contribution.amount} for ${contribution.month} has been verified by treasurer.`,
        {
          title: 'Contribution Verified',
          type: 'contribution_approved',
          relatedId: contribution._id,
          relatedModel: 'Contribution',
          icon: 'check',
          color: 'green'
        }
      );
    }

    new ActivityLog({
      userId: req.user.userId,
      action: action === 'rejected' ? 'reject_contribution' : 'verify_contribution',
      entityType: 'Contribution',
      entityId: id,
      status: 'success'
    }).save().catch(() => null);

    res.json({
      success: true,
      message: action === 'rejected' ? 'Contribution rejected' : 'Contribution verified and posted',
      data: { contribution }
    });
  } catch (error) {
    next(error);
  }
};
