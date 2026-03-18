import React from 'react';

export default function AdminDashboard({ stats }) {
  return (
    <div className="role-dashboard-grid">
      <section className="role-panel">
        <h3>Member Management</h3>
        <p>Add or remove members and keep the group roster clean.</p>
        <div className="role-metrics">
          <span>Active Members</span>
          <strong>{stats?.totalMembers ?? 0}</strong>
        </div>
      </section>

      <section className="role-panel">
        <h3>Role Assignment</h3>
        <p>Assign Admin, Treasurer, and Record Keeper responsibilities.</p>
        <div className="role-metrics">
          <span>Pending Role Reviews</span>
          <strong>{stats?.pendingContributions ?? 0}</strong>
        </div>
      </section>

      <section className="role-panel full-width">
        <h3>System Settings</h3>
        <p>Control critical workflows and full group-level activity visibility.</p>
        <div className="role-metrics">
          <span>Pending Loans</span>
          <strong>{stats?.pendingLoans ?? 0}</strong>
        </div>
      </section>
    </div>
  );
}
