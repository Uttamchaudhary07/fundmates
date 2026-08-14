import React from 'react';

export default function MemberDashboard({ stats, recentLoans = [], recentContributions = [] }) {
  return (
    <div className="role-dashboard-grid">
      <section className="role-panel">
        <h3>Apply Loan</h3>
        <p>Apply with exactly two guarantors from your community.</p>
        <div className="role-metrics">
          <span>Pending Requests</span>
          <strong>{stats?.pendingLoans ?? 0}</strong>
        </div>
      </section>

      <section className="role-panel">
        <h3>Contribution History</h3>
        <p>Submit monthly ₹1000 proof and track treasurer verification updates.</p>
        <div className="role-list">
          {(recentContributions || []).slice(0, 4).map((item) => (
            <div className="role-list-item" key={item._id}>
              <span>{item.month}</span>
              <strong>₹{item.amount}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="role-panel full-width">
        <h3>Loan & Guarantor Activity</h3>
        <p>Track your loans, guarantor approvals, and repayment bill status.</p>
        <div className="role-list">
          {(recentLoans || []).slice(0, 5).map((loan) => (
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
