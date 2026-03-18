import React, { useState, useEffect } from 'react';
import { contributionApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './ListPage.css';

export default function Contributions() {
  const [contributions, setContributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const { user } = useAuth();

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

  const handleApprove = async (id) => {
    try {
      await contributionApi.approve(id, {});
      fetchContributions();
    } catch (error) {
      alert('Failed to approve contribution');
    }
  };

  const handleReject = async (id) => {
    const reason = prompt('Enter rejection reason:');
    if (reason) {
      try {
        await contributionApi.reject(id, { rejectionReason: reason });
        fetchContributions();
      } catch (error) {
        alert('Failed to reject contribution');
      }
    }
  };

  const handleVerify = async (id) => {
    try {
      await contributionApi.verify(id, {});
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
          className={`filter-btn ${filter === 'pending' ? 'active' : ''}`}
          onClick={() => setFilter('pending')}
        >
          Pending
        </button>
        <button 
          className={`filter-btn ${filter === 'verified' ? 'active' : ''}`}
          onClick={() => setFilter('verified')}
        >
          Verified
        </button>
        <button 
          className={`filter-btn ${filter === 'approved' ? 'active' : ''}`}
          onClick={() => setFilter('approved')}
        >
          Approved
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
                      background: contrib.status === 'approved' ? '#c6f6d5' : '#fed7d7',
                      color: contrib.status === 'approved' ? '#22543d' : '#c53030'
                    }}>
                      {contrib.status}
                    </span>
                  </td>
                  <td>
                    {['admin', 'record_keeper', 'record_manager', 'treasurer'].includes(user?.role) && (
                      <>
                        {contrib.status === 'pending' && (
                          <>
                            {['record_keeper', 'admin'].includes(user?.role) && (
                              <button className="btn btn-sm btn-success" onClick={() => handleVerify(contrib._id)}>Verify</button>
                            )}
                            <button className="btn btn-sm btn-danger" onClick={() => handleReject(contrib._id)}>Reject</button>
                          </>
                        )}
                        {['pending', 'verified'].includes(contrib.status) && (
                          <>
                            <button className="btn btn-sm btn-success" onClick={() => handleApprove(contrib._id)}>Approve</button>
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
