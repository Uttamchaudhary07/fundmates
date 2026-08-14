import React, { useState, useEffect } from 'react';
import { memberApi, roleApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './ListPage.css';

export default function Members() {
  const { hasRole, getRoleLabel } = useAuth();
  const isAdmin = hasRole('platform_admin') || hasRole('community_admin');
  const [members, setMembers] = useState([]);
  const [roleSaving, setRoleSaving] = useState({});
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '' });

  const assignableRoles = ['platform_admin', 'community_admin', 'treasurer'];

  useEffect(() => {
    fetchMembers();
  }, []);

  const fetchMembers = async () => {
    try {
      setLoading(true);
      const response = await memberApi.getAll();
      if (response.data.success) {
        setMembers(response.data.data.members);
      }
    } catch (error) {
      console.error('Failed to fetch members:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    try {
      await memberApi.create(formData);
      setFormData({ name: '', email: '', phone: '' });
      setShowForm(false);
      fetchMembers();
    } catch (error) {
      alert('Failed to add member');
    }
  };

  const handleRoleToggle = async (member, roleName) => {
    if (!isAdmin) return;

    const currentRoles = Array.isArray(member.roles) ? member.roles : [];
    const nextRoles = currentRoles.includes(roleName)
      ? currentRoles.filter((role) => role !== roleName)
      : [...currentRoles, roleName];

    setRoleSaving((prev) => ({ ...prev, [member.userId || member._id]: true }));

    try {
      await roleApi.updateUserRoles(member.userId || member._id, nextRoles);
      await fetchMembers();
    } catch (error) {
      alert(error?.response?.data?.message || 'Failed to update user roles');
    } finally {
      setRoleSaving((prev) => ({ ...prev, [member.userId || member._id]: false }));
    }
  };

  if (loading) return <div className="loading">Loading members...</div>;

  return (
    <div className="list-page">
      <div className="list-header">
        <h1>Members</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? '✕ Cancel' : '+ Add Member'}
        </button>
      </div>

      {showForm && (
        <div className="card">
          <form onSubmit={handleAddMember} className="form">
            <div className="form-row">
              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Phone</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary">Add Member</button>
          </form>
        </div>
      )}

      {members.length === 0 ? (
        <p className="text-muted">No members found</p>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Roles</th>
                <th>Status</th>
                {isAdmin && <th>Role Assignment</th>}
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member._id}>
                  <td>{member.name}</td>
                  <td>{member.email}</td>
                  <td>{member.phone}</td>
                  <td>
                    <div className="role-chip-wrap">
                      {(member.allRoles || ['member']).map((roleName) => (
                        <span key={roleName} className="badge">{getRoleLabel(roleName)}</span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <span className="badge" style={{
                      background: member.status === 'active' ? '#c6f6d5' : '#fed7d7',
                      color: member.status === 'active' ? '#22543d' : '#c53030'
                    }}>
                      {member.status}
                    </span>
                  </td>
                  {isAdmin && (
                    <td>
                      <div className="role-toggle-list">
                        {assignableRoles.map((roleName) => {
                          const checked = (member.roles || []).includes(roleName);
                          const isSaving = roleSaving[member.userId || member._id];
                          return (
                            <label key={roleName} className="role-toggle-item">
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={isSaving}
                                onChange={() => handleRoleToggle(member, roleName)}
                              />
                              {getRoleLabel(roleName)}
                            </label>
                          );
                        })}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
