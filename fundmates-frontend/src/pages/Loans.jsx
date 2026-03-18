import React, { useState, useEffect } from 'react';
import { loanApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './ListPage.css';

export default function Loans() {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const { user } = useAuth();

  useEffect(() => {
    fetchLoans();
  }, [filter]);

  const fetchLoans = async () => {
    try {
      setLoading(true);
      const response = await loanApi.getAll(filter !== 'all' ? { status: filter } : {});
      if (response.data.success) {
        setLoans(response.data.data.loans);
      }
    } catch (error) {
      console.error('Failed to fetch loans:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    try {
      await loanApi.approve(id, {});
      fetchLoans();
    } catch (error) {
      alert('Failed to approve loan');
    }
  };

  const handleReject = async (id) => {
    const reason = prompt('Enter rejection reason:');
    if (reason) {
      try {
        await loanApi.reject(id, { rejectionReason: reason });
        fetchLoans();
      } catch (error) {
        alert('Failed to reject loan');
      }
    }
  };

  const handleDisburse = async (id) => {
    try {
      await loanApi.disburse(id);
      fetchLoans();
    } catch (error) {
      alert('Failed to disburse loan');
    }
  };

  if (loading) return <div className="loading">Loading loans...</div>;

  return (
    <div className="list-page">
      <h1>Loans</h1>
      
      <div className="filter-bar">
        <button 
          className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All
        </button>
        <button 
          className={`filter-btn ${filter === 'pending_review' ? 'active' : ''}`}
          onClick={() => setFilter('pending_review')}
        >
          Pending Review
        </button>
        <button 
          className={`filter-btn ${filter === 'approved' ? 'active' : ''}`}
          onClick={() => setFilter('approved')}
        >
          Approved
        </button>
        <button 
          className={`filter-btn ${filter === 'active' ? 'active' : ''}`}
          onClick={() => setFilter('active')}
        >
          Active
        </button>
      </div>

      {loans.length === 0 ? (
        <p className="text-muted">No loans found</p>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Borrower</th>
                <th>Amount</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loans.map((loan) => (
                <tr key={loan._id}>
                  <td>{loan.borrowerId?.name}</td>
                  <td>₹{loan.amount.toLocaleString()}</td>
                  <td>{loan.reason}</td>
                  <td>
                    <span className="badge" style={{
                      background: loan.status === 'active' || loan.status === 'approved' ? '#c6f6d5' : '#fed7d7',
                      color: loan.status === 'active' || loan.status === 'approved' ? '#22543d' : '#c53030'
                    }}>
                      {loan.status}
                    </span>
                  </td>
                  <td>
                    {['admin', 'record_manager', 'treasurer'].includes(user?.role) && (
                      <>
                        {loan.status === 'pending_review' && <>
                          <button className="btn btn-sm btn-success" onClick={() => handleApprove(loan._id)}>Approve</button>
                          <button className="btn btn-sm btn-danger" onClick={() => handleReject(loan._id)}>Reject</button>
                        </>}
                        {loan.status === 'approved' && ['admin', 'treasurer'].includes(user?.role) && (
                          <button className="btn btn-sm btn-primary" onClick={() => handleDisburse(loan._id)}>Disburse</button>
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
