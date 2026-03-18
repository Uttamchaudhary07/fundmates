import Contribution from '../models/Contribution.js';
import { ApiError } from '../middleware/errorHandler.js';
import { notifyUser } from '../services/notificationService.js';
import ActivityLog from '../models/ActivityLog.js';
import { getUsersBySystemRoles } from '../services/rbacService.js';

export const createContribution = async (req, res, next) => {
  try {
    const { amount, month, method, transactionId, notes } = req.validatedData;

    const contribution = new Contribution({
      memberId: req.user.userId,
      amount,
      month,
      method: method || 'cash',
      transactionId,
      notes,
      status: 'pending'
    });

    await contribution.save();

    const treasurers = await getUsersBySystemRoles(['treasurer']);
    await Promise.all(
      treasurers
        .filter((user) => String(user._id) !== req.user.userId)
        .map((treasurer) =>
          notifyUser(
            treasurer._id,
            `New contribution submitted: ₹${amount} for ${month}`,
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

    // Log activity
    new ActivityLog({
      userId: req.user.userId,
      action: 'create_contribution',
      entityType: 'Contribution',
      entityId: contribution._id,
      status: 'success'
    }).save().catch(err => console.error('Activity log error:', err));

    res.status(201).json({
      success: true,
      message: 'Contribution submitted successfully',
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

    const reviewerRoles = ['admin', 'record_keeper', 'treasurer'];
    const canViewAll = reviewerRoles.some((role) => req.user.roleNames.includes(role));

    if (!canViewAll) {
      query.memberId = req.user.userId;
    }

    const contributions = await Contribution.find(query)
      .populate('memberId', 'name email phone')
      .populate('verifiedBy', 'name')
      .populate('approvedBy', 'name')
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
      .populate('verifiedBy')
      .populate('approvedBy');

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
    const { notes } = req.body;

    const contribution = await Contribution.findById(id);
    if (!contribution) {
      throw new ApiError(404, 'Contribution not found');
    }

    if (contribution.status !== 'pending') {
      throw new ApiError(400, 'Only pending contributions can be verified');
    }

    contribution.status = 'verified';
    contribution.verifiedBy = req.user.userId;
    if (notes) contribution.notes = notes;

    await contribution.save();

    // Notify member
    await notifyUser(
      contribution.memberId,
      `Your contribution of ₹${contribution.amount} for ${contribution.month} has been verified.`,
      {
        title: 'Contribution Verified',
        type: 'system_announcement',
        relatedId: contribution._id,
        relatedModel: 'Contribution',
        icon: 'check',
        color: 'blue'
      }
    );

    // Log activity
    new ActivityLog({
      userId: req.user.userId,
      action: 'verify_contribution',
      entityType: 'Contribution',
      entityId: id,
      status: 'success'
    }).save().catch(err => console.error('Activity log error:', err));

    res.json({
      success: true,
      message: 'Contribution verified successfully',
      data: { contribution }
    });
  } catch (error) {
    next(error);
  }
};

export const approveContribution = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    const contribution = await Contribution.findById(id);
    if (!contribution) {
      throw new ApiError(404, 'Contribution not found');
    }

    if (!['pending', 'verified'].includes(contribution.status)) {
      throw new ApiError(400, 'Contribution cannot be approved in current status');
    }

    contribution.status = 'approved';
    contribution.approvedBy = req.user.userId;
    if (notes) contribution.notes = notes;

    await contribution.save();

    // Notify member
    await notifyUser(
      contribution.memberId,
      `Your contribution of ₹${contribution.amount} for ${contribution.month} has been approved!`,
      {
        title: 'Contribution Approved',
        type: 'contribution_approved',
        relatedId: contribution._id,
        relatedModel: 'Contribution',
        icon: 'check',
        color: 'green'
      }
    );

    // Log activity
    new ActivityLog({
      userId: req.user.userId,
      action: 'approve_contribution',
      entityType: 'Contribution',
      entityId: id,
      status: 'success'
    }).save().catch(err => console.error('Activity log error:', err));

    res.json({
      success: true,
      message: 'Contribution approved successfully',
      data: { contribution }
    });
  } catch (error) {
    next(error);
  }
};

export const rejectContribution = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rejectionReason } = req.body;

    if (!rejectionReason) {
      throw new ApiError(400, 'Rejection reason is required');
    }

    const contribution = await Contribution.findById(id);
    if (!contribution) {
      throw new ApiError(404, 'Contribution not found');
    }

    contribution.status = 'rejected';
    contribution.rejectionReason = rejectionReason;

    await contribution.save();

    // Notify member
    await notifyUser(
      contribution.memberId,
      `Your contribution of ₹${contribution.amount} for ${contribution.month} has been rejected. Reason: ${rejectionReason}`,
      {
        title: 'Contribution Rejected',
        type: 'contribution_rejected',
        relatedId: contribution._id,
        relatedModel: 'Contribution',
        icon: 'cross',
        color: 'red'
      }
    );

    // Log activity
    new ActivityLog({
      userId: req.user.userId,
      action: 'reject_contribution',
      entityType: 'Contribution',
      entityId: id,
      status: 'success'
    }).save().catch(err => console.error('Activity log error:', err));

    res.json({
      success: true,
      message: 'Contribution rejected successfully',
      data: { contribution }
    });
  } catch (error) {
    next(error);
  }
};
