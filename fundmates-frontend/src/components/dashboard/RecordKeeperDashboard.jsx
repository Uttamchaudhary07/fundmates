import React from 'react';

export default function RecordKeeperDashboard({ recentContributions = [], recentLoans = [] }) {
  return (
    <div className="role-dashboard-grid">
      <section className="role-panel">
        <h3>Transaction Records</h3>
        <p>Maintain accurate contribution and loan entries.</p>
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
        <h3>Repayment Records</h3>
        <p>Track active loans and update repayment entries.</p>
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
        <h3>Contribution Tracking</h3>
        <p>Monitor and verify contribution history for consistency.</p>
        <div className="role-metrics">
          <span>Recent Entries Reviewed</span>
          <strong>{(recentContributions || []).length}</strong>
        </div>
      </section>
    </div>
  );
}
