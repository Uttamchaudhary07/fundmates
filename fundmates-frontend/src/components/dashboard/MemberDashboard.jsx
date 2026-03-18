import React from 'react';

export default function MemberDashboard({ stats, recentLoans = [], recentContributions = [] }) {
  return (
    <div className="role-dashboard-grid">
      <section className="role-panel">
        <h3>Apply Loan</h3>
        <p>Submit and track loan requests from one place.</p>
        <div className="role-metrics">
          <span>Pending Requests</span>
          <strong>{stats?.pendingLoans ?? 0}</strong>
        </div>
      </section>

      <section className="role-panel">
        <h3>Contribution History</h3>
        <p>See your recent contribution activity and approval updates.</p>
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
        <h3>Group Activity</h3>
        <p>Latest loan and contribution updates from the group.</p>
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
