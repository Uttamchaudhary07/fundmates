import User from '../models/User.js';
import Loan from '../models/Loan.js';
import Contribution from '../models/Contribution.js';

export const generateLoanReport = async (req, res, next) => {
  try {
    const { status, startDate, endDate, borrowerId } = req.query;
    const query = {};

    if (status) query.status = status;
    if (borrowerId) query.borrowerId = borrowerId;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const loans = await Loan.find(query)
      .populate('borrowerId', 'name email phone')
      .populate('approvalHistory.approvedBy', 'name')
      .sort({ createdAt: -1 });

    // Calculate summary statistics
    const totalAmount = loans.reduce((sum, loan) => sum + loan.amount, 0);
    const statusCounts = loans.reduce((acc, loan) => {
      acc[loan.status] = (acc[loan.status] || 0) + 1;
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        report: 'Loan Report',
        generatedAt: new Date(),
        filters: { status, startDate, endDate, borrowerId },
        summary: {
          totalLoans: loans.length,
          totalAmount,
          statusBreakdown: statusCounts
        },
        loans
      }
    });
  } catch (error) {
    next(error);
  }
};

export const generateContributionReport = async (req, res, next) => {
  try {
    const { status, month, memberId, startDate, endDate } = req.query;
    const query = {};

    if (status) query.status = status;
    if (month) query.month = month;
    if (memberId) query.memberId = memberId;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const contributions = await Contribution.find(query)
      .populate('memberId', 'name email phone')
      .populate('verifiedBy', 'name')
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 });

    // Calculate summary statistics
    const totalAmount = contributions.reduce((sum, contrib) => sum + contrib.amount, 0);
    const statusCounts = contributions.reduce((acc, contrib) => {
      acc[contrib.status] = (acc[contrib.status] || 0) + 1;
      return acc;
    }, {});

    // Group by month
    const monthlyBreakdown = contributions.reduce((acc, contrib) => {
      const month = contrib.month;
      if (!acc[month]) {
        acc[month] = { count: 0, total: 0 };
      }
      acc[month].count++;
      acc[month].total += contrib.amount;
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        report: 'Contribution Report',
        generatedAt: new Date(),
        filters: { status, month, memberId, startDate, endDate },
        summary: {
          totalContributions: contributions.length,
          totalAmount,
          statusBreakdown: statusCounts,
          monthlyBreakdown
        },
        contributions
      }
    });
  } catch (error) {
    next(error);
  }
};

export const generateMemberReport = async (req, res, next) => {
  try {
    const { status, role } = req.query;
    const query = {};

    if (status) query.status = status;
    if (role) query.role = role;

    const members = await User.find(query)
      .select('-password -twoFactorSecret')
      .sort({ createdAt: -1 });

    // Get contribution stats for each member
    const memberStats = await Promise.all(
      members.map(async (member) => {
        const contributionCount = await Contribution.countDocuments({
          memberId: member._id,
          status: 'approved'
        });

        const contributionTotal = await Contribution.aggregate([
          { $match: { memberId: member._id, status: 'approved' } },
          { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);

        const loanCount = await Loan.countDocuments({
          borrowerId: member._id
        });

        const activeLoanCount = await Loan.countDocuments({
          borrowerId: member._id,
          status: 'active'
        });

        return {
          member,
          stats: {
            contributionCount,
            contributionTotal: contributionTotal[0]?.total || 0,
            loanCount,
            activeLoanCount
          }
        };
      })
    );

    // Overall summary
    const roleBreakdown = members.reduce((acc, member) => {
      acc[member.role] = (acc[member.role] || 0) + 1;
      return acc;
    }, {});

    const statusBreakdown = members.reduce((acc, member) => {
      acc[member.status] = (acc[member.status] || 0) + 1;
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        report: 'Member Report',
        generatedAt: new Date(),
        filters: { status, role },
        summary: {
          totalMembers: members.length,
          roleBreakdown,
          statusBreakdown
        },
        members,
        memberStats
      }
    });
  } catch (error) {
    next(error);
  }
};
