import User from '../models/User.js';
import Loan from '../models/Loan.js';
import Contribution from '../models/Contribution.js';
import { ApiError } from '../middleware/errorHandler.js';

export const getDashboardStats = async (req, res, next) => {
  try {
    const isPrivileged = ['platform_admin', 'community_admin', 'treasurer'].some((role) =>
      req.user.roleNames.includes(role)
    );
    const isPlatformAdmin = req.user.roleNames.includes('platform_admin');
    const memberScope = isPrivileged ? {} : { memberId: req.user.userId };
    const loanScope = isPrivileged ? {} : { borrowerId: req.user.userId };

    // Get total members
    const totalMembers = await User.countDocuments({ status: 'active' });

    // Get total contributions
    const contributionStats = await Contribution.aggregate([
      { $match: { ...memberScope, status: 'VERIFIED' } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
    ]);

    // Get current month contributions
    const currentMonth = new Date().toISOString().slice(0, 7);
    const currentMonthContributions = await Contribution.countDocuments({
      ...memberScope,
      month: currentMonth,
      status: { $in: ['SUBMITTED', 'VERIFIED'] }
    });

    // Get loan statistics
    const activeLoans = await Loan.countDocuments({ ...loanScope, status: 'active' });
    const pendingLoans = await Loan.countDocuments({ ...loanScope, status: { $in: ['pending_review', 'pending_guarantor'] } });

    const loanStats = await Loan.aggregate([
      { $match: { ...loanScope, status: 'active' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    // Get pending contributions
    const pendingContributions = await Contribution.countDocuments({ 
      ...memberScope,
      status: 'SUBMITTED'
    });

    // Calculate fund balance (total contributions - total active loans)
    const totalContributions = contributionStats[0]?.total || 0;
    const totalLoanAmount = loanStats[0]?.total || 0;
    const fundBalance = totalContributions - totalLoanAmount;

    // Get recent loans
    const recentLoans = await Loan.find(loanScope)
      .populate('borrowerId', 'name email')
      .sort({ createdAt: -1 })
      .limit(5);

    // Get recent contributions
    const recentContributions = await Contribution.find(memberScope)
      .populate('memberId', 'name email')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      success: true,
      data: {
        stats: {
          totalMembers,
          fundBalance: isPlatformAdmin ? fundBalance : fundBalance,
          activeLoans,
          pendingLoans,
          pendingContributions,
          totalContributions,
          totalLoanAmount,
          currentMonthContributions
        },
        recent: {
          loans: recentLoans,
          contributions: recentContributions
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getLoanStats = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const query = {};

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    // Loan status breakdown
    const statusBreakdown = await Loan.aggregate([
      { $match: query },
      { $group: { _id: '$status', count: { $sum: 1 }, total: { $sum: '$amount' } } }
    ]);

    // Monthly loan trends
    const monthlyTrends = await Loan.aggregate([
      { $match: query },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          count: { $sum: 1 },
          total: { $sum: '$amount' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      success: true,
      data: {
        statusBreakdown,
        monthlyTrends
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getContributionStats = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const query = {};

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    // Contribution status breakdown
    const statusBreakdown = await Contribution.aggregate([
      { $match: query },
      { $group: { _id: '$status', count: { $sum: 1 }, total: { $sum: '$amount' } } }
    ]);

    // Monthly contribution trends
    const monthlyTrends = await Contribution.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$month',
          count: { $sum: 1 },
          total: { $sum: '$amount' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Top contributors
    const topContributors = await Contribution.aggregate([
      { $match: { status: 'approved' } },
      {
        $group: {
          _id: '$memberId',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { totalAmount: -1 } },
      { $limit: 10 }
    ]);

    // Populate member details
    await User.populate(topContributors, { path: '_id', select: 'name email' });

    res.json({
      success: true,
      data: {
        statusBreakdown,
        monthlyTrends,
        topContributors
      }
    });
  } catch (error) {
    next(error);
  }
};
