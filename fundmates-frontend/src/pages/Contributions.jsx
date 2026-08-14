import React, { useState, useEffect } from 'react';
import { contributionApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './ListPage.css';

export default function Contributions() {
  const [contributions, setContributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const { activeRole } = useAuth();

  useEffect(() => {
    fetchContributions();
  }, [filter]);

  const fetchContributions = async () => {
    try {
      setLoading(true);
      const response = await contributionApi.getAll(filter !== 'all' ? { status: filter } : {});
      if (response.data.success) {
        setContributions(response.data.data.contributions);
      }
    } catch (error) {
      console.error('Failed to fetch contributions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async (id) => {
    const reason = prompt('Enter rejection reason:');
    if (reason) {
      try {
        await contributionApi.reject(id, { action: 'rejected', rejectionReason: reason });
        fetchContributions();
      } catch (error) {
        alert('Failed to reject contribution');
      }
    }
  };

  const handleVerify = async (id) => {
    try {
      await contributionApi.verify(id, { action: 'verified' });
      fetchContributions();
    } catch (error) {
      alert('Failed to verify contribution');
    }
  };

  if (loading) return <div className="loading">Loading contributions...</div>;

  return (
    <div className="list-page">
      <h1>Contributions</h1>
      
      <div className="filter-bar">
        <button 
          className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All
        </button>
        <button 
          className={`filter-btn ${filter === 'SUBMITTED' ? 'active' : ''}`}
          onClick={() => setFilter('SUBMITTED')}
        >
          Submitted
        </button>
        <button 
          className={`filter-btn ${filter === 'VERIFIED' ? 'active' : ''}`}
          onClick={() => setFilter('VERIFIED')}
        >
          Verified
        </button>
        <button 
          className={`filter-btn ${filter === 'REJECTED' ? 'active' : ''}`}
          onClick={() => setFilter('REJECTED')}
        >
          Rejected
        </button>
      </div>

      {contributions.length === 0 ? (
        <p className="text-muted">No contributions found</p>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Amount</th>
                <th>Month</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {contributions.map((contrib) => (
                <tr key={contrib._id}>
                  <td>{contrib.memberId?.name}</td>
                  <td>₹{contrib.amount.toLocaleString()}</td>
                  <td>{contrib.month}</td>
                  <td>
                    <span className="badge" style={{
                      background: contrib.status === 'VERIFIED' ? '#c6f6d5' : '#fed7d7',
                      color: contrib.status === 'VERIFIED' ? '#22543d' : '#c53030'
                    }}>
                      {contrib.status}
                    </span>
                  </td>
                  <td>
                    {activeRole === 'treasurer' && (
                      <>
                        {contrib.status === 'SUBMITTED' && (
                          <>
                            <button className="btn btn-sm btn-success" onClick={() => handleVerify(contrib._id)}>Verify</button>
                            <button className="btn btn-sm btn-danger" onClick={() => handleReject(contrib._id)}>Reject</button>
                          </>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
