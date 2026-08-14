import React, { useState, useEffect } from 'react';
import { notificationApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './Topbar.css';

export default function Topbar({ onToggleSidebar }) {
  const { activeRole, getRoleLabel } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const response = await notificationApi.getAll({ limit: 10 });
      if (response.data.success) {
        setNotifications(response.data.data.notifications);
        setUnreadCount(response.data.data.unreadCount);
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await notificationApi.markAsRead(id);
      fetchNotifications();
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const getNotificationIcon = (type) => {
    const icons = {
      'contribution_submitted': '📝',
      'contribution_approved': '✓',
      'contribution_rejected': '✗',
      'loan_requested': '🧾',
      'guarantor_approval_required': '🛡️',
      'guarantor_approved': '✅',
      'guarantor_rejected': '❌',
      'loan_under_review': '🧾',
      'loan_approved': '✓',
      'loan_rejected': '✗',
      'loan_disbursed': '💰',
      'loan_payment_submitted': '🧾',
      'loan_payment_verified': '✅',
      'loan_payment_rejected': '❌',
      'contribution_reminder': '⏰',
      'loan_repayment_reminder': '⏰',
      'loan_overdue_alert': '⚠',
      'payment_overdue': '⚠',
      'role_assigned': '🔐',
      'role_removed': '🔓',
      'system_announcement': 'ℹ'
    };
    return icons[type] || 'ℹ';
  };

  const getNotificationColor = (type) => {
    const colors = {
      'contribution_submitted': '#3182ce',
      'contribution_approved': '#48bb78',
      'contribution_rejected': '#f56565',
      'loan_requested': '#805ad5',
      'guarantor_approval_required': '#dd6b20',
      'guarantor_approved': '#38a169',
      'guarantor_rejected': '#e53e3e',
      'loan_under_review': '#2b6cb0',
      'loan_approved': '#48bb78',
      'loan_rejected': '#f56565',
      'loan_disbursed': '#4299e1',
      'loan_payment_submitted': '#2b6cb0',
      'loan_payment_verified': '#48bb78',
      'loan_payment_rejected': '#f56565',
      'contribution_reminder': '#d69e2e',
      'loan_repayment_reminder': '#d69e2e',
      'loan_overdue_alert': '#c53030',
      'payment_overdue': '#dd6b20',
      'role_assigned': '#2b6cb0',
      'role_removed': '#c53030',
      'system_announcement': '#ed8936'
    };
    return colors[type] || '#718096';
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="btn-toggle-sidebar" onClick={onToggleSidebar}>
          ☰
        </button>
        <h2 className="topbar-title">FundMates Dashboard</h2>
        <span className="active-role-chip">{getRoleLabel(activeRole)} Mode</span>
      </div>

      <div className="topbar-right">
        <div className="notification-bell">
          <button 
            onClick={() => setShowNotifications(!showNotifications)}
            className={`bell-button ${unreadCount > 0 ? 'has-unread' : ''}`}
          >
            🔔
            {unreadCount > 0 && <span className="badge-count">{unreadCount}</span>}
          </button>

          {showNotifications && (
            <div className="notification-dropdown">
              <div className="notification-header">
                <h3>Notifications</h3>
                <button onClick={() => setShowNotifications(false)}>✕</button>
              </div>
              <div className="notification-list">
                {notifications.length === 0 ? (
                  <p className="empty-message">No notifications</p>
                ) : (
                  notifications.map((notif) => (
                    <div 
                      key={notif._id} 
                      className={`notification-item ${!notif.isRead ? 'unread' : ''}`}
                      onClick={() => !notif.isRead && handleMarkAsRead(notif._id)}
                    >
                      <div 
                        className="notification-icon"
                        style={{ color: getNotificationColor(notif.type) }}
                      >
                        {getNotificationIcon(notif.type)}
                      </div>
                      <div className="notification-content">
                        <div className="notification-title">{notif.title}</div>
                        <div className="notification-message">{notif.message}</div>
                        <div className="notification-time">
                          {new Date(notif.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
