import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Sidebar.css';

export default function Sidebar({ open, onToggle, onLogout }) {
  const location = useLocation();
  const { user, activeRole, hasRole, getRoleLabel } = useAuth();

  const menuItems = [
    { label: 'Dashboard', path: '/', icon: '📊', roles: ['member', 'platform_admin', 'community_admin', 'treasurer'] },
    { label: 'Contributions', path: '/contributions', icon: '📝', roles: ['member', 'community_admin', 'treasurer'] },
    { label: 'Loans', path: '/loans', icon: '💰', roles: ['member', 'community_admin', 'treasurer'] },
    { label: 'Members', path: '/members', icon: '👥', roles: ['platform_admin', 'community_admin'] },
    { label: 'Reports', path: '/reports', icon: '📈', roles: ['platform_admin', 'community_admin', 'treasurer'] },
    { label: 'Settings', path: '/settings', icon: '⚙️', roles: ['member', 'platform_admin', 'community_admin', 'treasurer'] }
  ];

  const filteredMenuItems = menuItems.filter(item => {
    return item.roles.includes(activeRole);
  });

  return (
    <aside className={`sidebar ${open ? 'open' : 'closed'}`}>
      <div className="sidebar-header">
        <h1 className="sidebar-logo">FundMates</h1>
      </div>

      <nav className="sidebar-nav">
        {filteredMenuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-info">
          <div className="user-avatar">{user?.name?.charAt(0).toUpperCase()}</div>
          <div className="user-details">
            <div className="user-name">{user?.name}</div>
            <div className="user-role">{getRoleLabel(activeRole)}</div>
          </div>
        </div>
        <button onClick={onLogout} className="btn-logout">
          🚪 Logout
        </button>
      </div>
    </aside>
  );
}
