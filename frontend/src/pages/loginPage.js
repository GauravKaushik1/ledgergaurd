import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import api from '../services/api';

function LoginPage({ onLogin }) {
  const [formData, setFormData] = useState({
    tenantId: '',
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Send both fields. The backend will prioritize Tenant ID if present, else use Email.
      const payload = {
        password: formData.password
      };
      if (formData.tenantId) payload.tenantId = formData.tenantId.trim();
      if (formData.email) payload.email = formData.email.trim();

      const { data } = await api.post('/auth/login', payload);

      sessionStorage.setItem('lg_jwt', data.token);

      if (onLogin) {
        onLogin(data);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid Credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      <form className="login-form" onSubmit={handleSubmit}>
        <h2>LG - LedgerGuard Login</h2>
        
        {error && <div style={{ color: '#ff6b6b', marginBottom: '10px', fontSize: '0.9em' }}>{error}</div>}

        <label style={{display: 'block', textAlign: 'left', marginBottom: '5px'}}>Tenant ID</label>
        <input
          type="text"
          placeholder="e.g. acme-corp-x92"
          name="tenantId"
          value={formData.tenantId}
          onChange={handleChange}
        />

        <div style={{ textAlign: 'center', margin: '5px 0', fontSize: '0.8em', color: '#ccc' }}>- OR -</div>

        <label style={{display: 'block', textAlign: 'left', marginBottom: '5px'}}>Email</label>
        <input
          type="email"
          placeholder="name@company.com"
          name="email"
          value={formData.email}
          onChange={handleChange}
        />

        <label style={{display: 'block', textAlign: 'left', marginBottom: '5px', marginTop: '10px'}}>Password</label>
        <input
          type="password"
          placeholder="Enter password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Authenticating...' : 'Submit'}
        </button>
        
        <NavLink to="/register">Not registered? Register here</NavLink>
      </form>
    </div>
  );
}

export default LoginPage;