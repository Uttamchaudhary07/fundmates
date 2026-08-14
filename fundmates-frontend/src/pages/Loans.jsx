import React, { useState, useEffect } from 'react';
import { loanApi, memberApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './ListPage.css';

const EMPTY_LOAN_FORM = {
  amount: '',
  reason: '',
  duration: 6,
  guarantorOne: '',
  guarantorTwo: ''
};

export default function Loans() {
  const [loans, setLoans] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [loanForm, setLoanForm] = useState(EMPTY_LOAN_FORM);
  const [repaymentAmount, setRepaymentAmount] = useState({});
  const { user, activeRole } = useAuth();

  useEffect(() => {
    fetchLoans();
    fetchMembers();
  }, [filter]);

  const fetchMembers = async () => {
    try {
      const response = await memberApi.getAll({ status: 'active' });
      if (response.data.success) {
        setMembers(response.data.data.members || []);
      }
    } catch (error) {
      console.error('Failed to fetch members:', error);
    }
  };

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

  const handleLoanApply = async (event) => {
    event.preventDefault();
    if (!loanForm.guarantorOne || !loanForm.guarantorTwo) {
      alert('Please select exactly two guarantors.');
      return;
    }
    try {
      await loanApi.create({
        amount: Number(loanForm.amount),
        reason: loanForm.reason,
        duration: Number(loanForm.duration),
        guarantors: [loanForm.guarantorOne, loanForm.guarantorTwo]
      });
      setLoanForm(EMPTY_LOAN_FORM);
      fetchLoans();
    } catch (error) {
      alert(error?.response?.data?.message || 'Failed to apply for loan');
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
      alert(error?.response?.data?.message || 'Failed to disburse loan');
    }
  };

  const handleGuarantorAction = async (loanId, approve) => {
    try {
      if (approve) {
        await loanApi.approveGuarantor(loanId, {});
      } else {
        const rejectionReason = prompt('Enter guarantor rejection reason:');
        if (!rejectionReason) return;
        await loanApi.rejectGuarantor(loanId, { rejectionReason });
      }
      fetchLoans();
    } catch (error) {
      alert(error?.response?.data?.message || 'Failed to submit guarantor decision');
    }
  };

  const handleSubmitRepayment = async (loanId) => {
    const amount = Number(repaymentAmount[loanId]);
    if (!amount || amount <= 0) return;
    try {
      await loanApi.submitPayment(loanId, { amount });
      setRepaymentAmount((prev) => ({ ...prev, [loanId]: '' }));
      fetchLoans();
    } catch (error) {
      alert(error?.response?.data?.message || 'Failed to submit repayment');
    }
  };

  const canReviewLoans = ['community_admin', 'treasurer'].includes(activeRole);
  const isTreasurer = activeRole === 'treasurer';

  if (loading) return <div className="loading">Loading loans...</div>;

  const guarantorPendingLoans = loans.filter((loan) =>
    loan.status === 'pending_guarantor' &&
    (loan.guarantors || []).some((entry) => entry.userId?._id === user?._id && entry.status === 'pending')
  );

  return (
    <div className="list-page">
      <h1>Loans</h1>

      {activeRole === 'member' && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h3>Apply for Loan</h3>
          <p>First repayment date is auto-generated for the same day next month after disbursement.</p>
          <form className="form" onSubmit={handleLoanApply}>
            <div className="form-row">
              <div className="form-group">
                <label>Amount</label>
                <input type="number" value={loanForm.amount} onChange={(e) => setLoanForm({ ...loanForm, amount: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Duration (months)</label>
                <input type="number" min={1} value={loanForm.duration} onChange={(e) => setLoanForm({ ...loanForm, duration: e.target.value })} required />
              </div>
            </div>
            <div className="form-group">
              <label>Reason</label>
              <input type="text" value={loanForm.reason} onChange={(e) => setLoanForm({ ...loanForm, reason: e.target.value })} required />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Guarantor 1</label>
                <select value={loanForm.guarantorOne} onChange={(e) => setLoanForm({ ...loanForm, guarantorOne: e.target.value })} required>
                  <option value="">Select member</option>
                  {members.filter((member) => member._id !== user?._id).map((member) => (
                    <option key={member._id} value={member._id}>{member.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Guarantor 2</label>
                <select value={loanForm.guarantorTwo} onChange={(e) => setLoanForm({ ...loanForm, guarantorTwo: e.target.value })} required>
                  <option value="">Select member</option>
                  {members.filter((member) => member._id !== user?._id).map((member) => (
                    <option key={member._id} value={member._id}>{member.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary">Submit Loan Request</button>
          </form>
        </div>
      )}

      {guarantorPendingLoans.length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h3>Guarantor Inbox</h3>
          {guarantorPendingLoans.map((loan) => (
            <div key={loan._id} className="role-list-item" style={{ marginBottom: 8 }}>
              <span>Loan ₹{loan.amount} • {loan.reason}</span>
              <div>
                <button className="btn btn-sm btn-success" onClick={() => handleGuarantorAction(loan._id, true)}>Approve</button>
                <button className="btn btn-sm btn-danger" onClick={() => handleGuarantorAction(loan._id, false)} style={{ marginLeft: 8 }}>Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="filter-bar">
        {['all', 'pending_guarantor', 'pending_review', 'approved', 'active', 'closed', 'rejected', 'pool_rejected'].map((status) => (
          <button
            key={status}
            className={`filter-btn ${filter === status ? 'active' : ''}`}
            onClick={() => setFilter(status)}
          >
            {status === 'all' ? 'All' : status}
          </button>
        ))}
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
                <th>Next Due</th>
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
                      background: ['active', 'approved', 'closed'].includes(loan.status) ? '#c6f6d5' : '#fed7d7',
                      color: ['active', 'approved', 'closed'].includes(loan.status) ? '#22543d' : '#c53030'
                    }}>
                      {loan.status}
                    </span>
                  </td>
                  <td>{loan.nextDueDate ? new Date(loan.nextDueDate).toLocaleDateString() : '-'}</td>
                  <td>
                    {canReviewLoans && loan.status === 'pending_review' && (
                      <>
                        <button className="btn btn-sm btn-success" onClick={() => handleApprove(loan._id)}>Approve</button>
                        <button className="btn btn-sm btn-danger" onClick={() => handleReject(loan._id)}>Reject</button>
                      </>
                    )}
                    {canReviewLoans && loan.status === 'approved' && (
                      <button className="btn btn-sm btn-primary" onClick={() => handleDisburse(loan._id)}>Disburse</button>
                    )}
                    {activeRole === 'member' && loan.status === 'active' && loan.borrowerId?._id === user?._id && (
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <input
                          type="number"
                          placeholder="Pay amount"
                          value={repaymentAmount[loan._id] || ''}
                          onChange={(e) => setRepaymentAmount((prev) => ({ ...prev, [loan._id]: e.target.value }))}
                          style={{ width: 120 }}
                        />
                        <button className="btn btn-sm btn-primary" onClick={() => handleSubmitRepayment(loan._id)}>Submit</button>
                      </div>
                    )}
                    {isTreasurer && <span className="text-muted">Verify submitted repayments from notifications/queue</span>}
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
