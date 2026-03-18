import React from 'react';
import './DashboardCards.css';

export default function DashboardCards({ stats }) {
  const cards = [
    {
      title: 'Total Members',
      value: stats.totalMembers,
      icon: '👥',
      color: '#667eea',
      trend: '+5% this month'
    },
    {
      title: 'Fund Balance',
      value: `₹${stats.fundBalance.toLocaleString()}`,
      icon: '💰',
      color: '#48bb78',
      trend: stats.fundBalance > 0 ? 'Positive' : 'Negative'
    },
    {
      title: 'Active Loans',
      value: stats.activeLoans,
      icon: '💸',
      color: '#ed8936',
      trend: `₹${stats.totalLoanAmount.toLocaleString()} outstanding`
    },
    {
      title: 'Pending Approvals',
      value: stats.pendingLoans + stats.pendingContributions,
      icon: '⏳',
      color: '#4299e1',
      trend: `${stats.pendingLoans} loans, ${stats.pendingContributions} contributions`
    },
    {
      title: 'Total Contributions',
      value: `₹${stats.totalContributions.toLocaleString()}`,
      icon: '📝',
      color: '#9f7aea',
      trend: `${stats.currentMonthContributions} this month`
    }
  ];

  return (
    <div className="dashboard-cards">
      {cards.map((card, index) => (
        <div key={index} className="card-item">
          <div className="card-header">
            <div className="card-icon" style={{ color: card.color }}>
              {card.icon}
            </div>
            <h3>{card.title}</h3>
          </div>
          <div className="card-value">{card.value}</div>
          <div className="card-trend">{card.trend}</div>
        </div>
      ))}
    </div>
  );
}
