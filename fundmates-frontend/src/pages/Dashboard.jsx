import React, { useState, useEffect } from 'react';
import { dashboardApi } from '../services/api';
import DashboardCards from '../components/DashboardCards';
import { useAuth } from '../context/AuthContext';
import MemberDashboard from '../components/dashboard/MemberDashboard';
import AdminDashboard from '../components/dashboard/AdminDashboard';
import TreasurerDashboard from '../components/dashboard/TreasurerDashboard';
import CommunityAdminDashboard from '../components/dashboard/RecordKeeperDashboard';
import './Dashboard.css';

export default function Dashboard() {
  const { activeRole, getRoleLabel } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const response = await dashboardApi.getStats();
      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (err) {
      setError('Failed to fetch dashboard data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;

  const renderRoleDashboard = () => {
    const roleProps = {
      stats: stats?.stats,
      recentLoans: stats?.recent?.loans || [],
      recentContributions: stats?.recent?.contributions || []
    };

    if (activeRole === 'platform_admin') {
      return <AdminDashboard {...roleProps} />;
    }

    if (activeRole === 'treasurer') {
      return <TreasurerDashboard {...roleProps} />;
    }

    if (activeRole === 'community_admin') {
      return <CommunityAdminDashboard {...roleProps} />;
    }

    return <MemberDashboard {...roleProps} />;
  };

  return (
    <div className="dashboard">
      <div className="dashboard-heading">
        <div>
          <h1>Dashboard</h1>
          <p className="dashboard-subtitle">Community fund overview and recent activity</p>
        </div>
        <span className="dashboard-role-badge">{getRoleLabel(activeRole)}</span>
      </div>
      
      {stats && <DashboardCards stats={stats.stats} />}

      {renderRoleDashboard()}
    </div>
  );
}
