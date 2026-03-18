import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/api';
import './Login.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      console.log('🚀 [LOGIN] Starting login attempt');
      console.log('📧 Email:', email);
      console.log('🔐 Password length:', password.length);
      
      const response = await authApi.login({ email, password });
      
      console.log('✅ [LOGIN] Got response:', {
        status: response.status,
        statusText: response.statusText,
        data: response.data
      });
      
      console.log('🔍 [LOGIN] Response structure:', {
        hasData: !!response.data,
        hasSuccess: 'success' in response.data,
        successValue: response.data.success,
        hasDataData: !!response.data.data,
        dataKeys: Object.keys(response.data)
      });
      
      if (response.data && response.data.success) {
        console.log('✅ [LOGIN] Success flag is true');
        
        if (response.data.data) {
          const { user, token } = response.data.data;
          console.log('👤 [LOGIN] User data:', user);
          console.log('🎫 [LOGIN] Token:', token ? 'Present (length: ' + token.length + ')' : 'MISSING');
          
          if (user && token) {
            console.log('💾 [LOGIN] Calling login() function');
            login(user, token);
            console.log('🧭 [LOGIN] Navigating to dashboard');
            navigate('/');
          } else {
            console.error('❌ [LOGIN] Missing user or token in response.data.data');
            setError('Invalid response from server: missing credentials');
          }
        } else {
          console.error('❌ [LOGIN] response.data.data is missing');
          setError('Invalid response from server: missing data');
        }
      } else {
        console.error('❌ [LOGIN] Response success is false or missing');
        console.error('Response.data:', response.data);
        setError(response.data?.message || 'Login failed. Please try again.');
      }
    } catch (err) {
      console.error('❌ [LOGIN] Caught error:', err);
      console.error('Error name:', err.name);
      console.error('Error message:', err.message);
      console.error('Error response:', err.response);
      console.error('Error response data:', err.response?.data);
      console.error('Error response status:', err.response?.status);
      setError(err.response?.data?.message || err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
      console.log('🏁 [LOGIN] Request finished');
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-card">
          <h1 className="login-logo">FundMates</h1>
          <p className="login-subtitle">Community Fund Manager</p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                required
              />
            </div>

            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                required
              />
            </div>

            <button type="submit" className="btn-login" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <p className="login-footer">
            Default credentials: admin@fundmates.com / admin123
          </p>
        </div>
      </div>
    </div>
  );
}
