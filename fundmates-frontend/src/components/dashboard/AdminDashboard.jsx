import React from 'react';

export default function AdminDashboard({ stats }) {
  return (
    <div className="role-dashboard-grid">
      <section className="role-panel">
        <h3>Platform User Management</h3>
        <p>Create, edit, and disable users across communities.</p>
        <div className="role-metrics">
          <span>Active Members</span>
          <strong>{stats?.totalMembers ?? 0}</strong>
        </div>
      </section>

      <section className="role-panel">
        <h3>Community Management</h3>
        <p>Manage community records and role assignments.</p>
        <div className="role-metrics">
          <span>Pending Role Reviews</span>
          <strong>{stats?.pendingContributions ?? 0}</strong>
        </div>
      </section>

      <section className="role-panel full-width">
        <h3>Read-only Financial Summary</h3>
        <p>View metrics only. Financial approvals are restricted to community roles.</p>
        <div className="role-metrics">
          <span>Pending Loans</span>
          <strong>{stats?.pendingLoans ?? 0}</strong>
        </div>
      </section>
    </div>
  );
}
