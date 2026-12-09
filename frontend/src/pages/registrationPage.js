import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import api from '../services/api';

function RegistrationPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  
  const [formData, setFormData] = useState({
    companyName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if(formData.password !== formData.confirmPassword) {
      alert("Passwords do not match!");
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', { 
        companyName: formData.companyName,
        email: formData.email,
        password: formData.password // Send Password to Backend
      });
      setResult(data);
    } catch (err) {
      // FIX: Show the detailed message from the backend (if available)
      const errorMessage = err.response?.data?.error || 'Registration Request Failed';
      const errorDetails = err.response?.data?.details || ''; // <--- Capture details
      alert(`${errorMessage}\n${errorDetails}`);
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    return (
      <div className="login-wrapper">
        <div className="login-form" style={{ textAlign: 'center', color: 'white' }}>
          <h2 style={{ color: '#4ade80' }}>Registration Successful!</h2>
          <div style={{ background: 'rgba(255,255,255,0.1)', padding: '15px', borderRadius: '8px', margin: '20px 0', textAlign: 'left' }}>
            <div style={{ marginBottom: '10px' }}>Organization: <strong>{result.organizationName}</strong></div>
            <div>Tenant ID: <code style={{ background: '#111', padding: '4px', borderRadius: '4px', color: '#fbbf24' }}>{result.tenantId}</code></div>
          </div>
          <button onClick={() => navigate('/')} style={{ width: '100%', padding: '12px', cursor: 'pointer' }}>Go to Login</button>
        </div>
      </div>
    );
  }

  return (
    <div className="login-wrapper">
      <form className="login-form" onSubmit={handleSubmit}>
        <h2>LG - LedgerGuard Register</h2>
        
        Organization Name
        <input type="text" placeholder="e.g. Acme Corp" name="companyName" value={formData.companyName} onChange={handleChange} required />

        Email
        <input type="email" placeholder="Enter email" name="email" value={formData.email} onChange={handleChange} />

        Password
        <input type="password" placeholder="Create password" name="password" value={formData.password} onChange={handleChange} required />

        Confirm Password
        <input type="password" placeholder="Confirm password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} required />

        <button type="submit" disabled={loading}>{loading ? 'Registering...' : 'Register'}</button>
        <NavLink to="/">Already Registered? Login here</NavLink>
      </form>
    </div>
  );
}

export default RegistrationPage;