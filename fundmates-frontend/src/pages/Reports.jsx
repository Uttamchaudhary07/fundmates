import React, { useState } from 'react';
import { reportsApi } from '../services/api';
import './Reports.css';

export default function Reports() {
  const [report, setReport] = useState('loans');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const generateReport = async () => {
    try {
      setLoading(true);
      let response;
      if (report === 'loans') {
        response = await reportsApi.getLoanReport();
      } else if (report === 'contributions') {
        response = await reportsApi.getContributionReport();
      } else if (report === 'members') {
        response = await reportsApi.getMemberReport();
      }
      
      if (response.data.success) {
        setData(response.data.data);
      }
    } catch (error) {
      alert('Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const downloadAsCSV = () => {
    if (!data) return;
    
    let csv = 'Report: ' + data.report + '\n';
    csv += 'Generated: ' + new Date(data.generatedAt).toLocaleString() + '\n\n';

    if (report === 'loans' && data.loans) {
      csv += 'Borrower,Amount,Reason,Status,Duration\n';
      data.loans.forEach(loan => {
        csv += `"${loan.borrowerId?.name}",${loan.amount},"${loan.reason}",${loan.status},${loan.duration}\n`;
      });
    } else if (report === 'contributions' && data.contributions) {
      csv += 'Member,Amount,Month,Status,Total\n';
      csv += ',' + data.totalAmount + '\n';
      csv += 'Member,Amount,Month,Status\n';
      data.contributions.forEach(contrib => {
        csv += `"${contrib.memberId?.name}",${contrib.amount},${contrib.month},${contrib.status}\n`;
      });
    } else if (report === 'members' && data.members) {
      csv += 'Name,Email,Phone,Role,Status\n';
      data.members.forEach(member => {
        csv += `"${member.name}","${member.email}",${member.phone},${member.role},${member.status}\n`;
      });
    }

    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv));
    element.setAttribute('download', `${report}-report-${Date.now()}.csv`);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="reports">
      <h1>Reports</h1>

      <div className="reports-header">
        <div className="form-group">
          <label>Report Type</label>
          <select value={report} onChange={(e) => { setReport(e.target.value); setData(null); }}>
            <option value="loans">Loan Report</option>
            <option value="contributions">Contribution Report</option>
            <option value="members">Member Report</option>
          </select>
        </div>
        <button className="btn btn-primary" onClick={generateReport} disabled={loading}>
          {loading ? 'Generating...' : 'Generate Report'}
        </button>
      </div>

      {data && (
        <div className="report-card">
          <div className="report-header">
            <div>
              <h2>{data.report}</h2>
              <p className="text-muted">Generated: {new Date(data.generatedAt).toLocaleString()}</p>
            </div>
            <button className="btn btn-success" onClick={downloadAsCSV}>
              📥 Download CSV
            </button>
          </div>

          {report === 'loans' && data.loans && (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Borrower</th>
                    <th>Amount</th>
                    <th>Reason</th>
                    <th>Duration</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.loans.map((loan) => (
                    <tr key={loan._id}>
                      <td>{loan.borrowerId?.name}</td>
                      <td>₹{loan.amount.toLocaleString()}</td>
                      <td>{loan.reason}</td>
                      <td>{loan.duration} months</td>
                      <td><span className="badge">{loan.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {report === 'contributions' && data.contributions && (
            <div>
              <div className="summary-box">
                <h3>Total Contributions: ₹{data.totalAmount?.toLocaleString()}</h3>
              </div>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Amount</th>
                      <th>Month</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.contributions.map((contrib) => (
                      <tr key={contrib._id}>
                        <td>{contrib.memberId?.name}</td>
                        <td>₹{contrib.amount.toLocaleString()}</td>
                        <td>{contrib.month}</td>
                        <td><span className="badge">{contrib.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {report === 'members' && data.members && (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.members.map((member) => (
                    <tr key={member._id}>
                      <td>{member.name}</td>
                      <td>{member.email}</td>
                      <td>{member.phone}</td>
                      <td><span className="badge">{member.role}</span></td>
                      <td><span className="badge">{member.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
