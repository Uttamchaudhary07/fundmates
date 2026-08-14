import React from 'react';

export default function RecordKeeperDashboard({ recentContributions = [], recentLoans = [] }) {
  return (
    <div className="role-dashboard-grid">
      <section className="role-panel">
        <h3>Community Management</h3>
        <p>Manage member participation and compliance for your community.</p>
        <div className="role-list">
          {(recentContributions || []).slice(0, 4).map((item) => (
            <div className="role-list-item" key={item._id}>
              <span>{item.memberId?.name || 'Member'} • {item.month}</span>
              <strong>₹{item.amount}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="role-panel">
        <h3>Loan Review Queue</h3>
        <p>Review guarantor-approved loan requests with treasurer.</p>
        <div className="role-list">
          {(recentLoans || []).slice(0, 4).map((loan) => (
            <div className="role-list-item" key={loan._id}>
              <span>{loan.borrowerId?.name || 'Member'} • {loan.status}</span>
              <strong>₹{loan.amount}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="role-panel full-width">
        <h3>My ₹1000 Contribution Obligation</h3>
        <p>Community admins also contribute monthly and can track status here.</p>
        <div className="role-metrics">
          <span>Recent Entries Reviewed</span>
          <strong>{(recentContributions || []).length}</strong>
        </div>
      </section>
    </div>
  );
}
