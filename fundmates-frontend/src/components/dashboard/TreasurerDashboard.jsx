import React from 'react';

export default function TreasurerDashboard({ stats, recentContributions = [], recentLoans = [] }) {
  const fundBalance = stats?.fundBalance ?? 0;

  return (
    <div className="role-dashboard-grid">
      <section className="role-panel">
        <h3>Treasurer Verification Queue</h3>
        <p>Only treasurer verification posts contribution and repayment accounting.</p>
        <div className="role-metrics">
          <span>Pending Contributions</span>
          <strong>{stats?.pendingContributions ?? 0}</strong>
        </div>
      </section>

      <section className="role-panel">
        <h3>Group Balance</h3>
        <p>Monitor live fund health before disbursing loans.</p>
        <div className="role-metrics">
          <span>Available Balance</span>
          <strong>₹{Number(fundBalance).toLocaleString()}</strong>
        </div>
      </section>

      <section className="role-panel full-width">
        <h3>Loan Review & Disbursement Queue</h3>
        <p>Review guarantor-cleared loans and disburse from community pool.</p>
        <div className="role-list">
          {(recentLoans || [])
            .filter((loan) => ['approved', 'pending_review', 'pending_guarantor'].includes(loan.status))
            .slice(0, 6)
            .map((loan) => (
              <div className="role-list-item" key={loan._id}>
                <span>{loan.borrowerId?.name || 'Member'} • {loan.status}</span>
                <strong>₹{loan.amount}</strong>
              </div>
            ))}
        </div>
      </section>
    </div>
  );
}
