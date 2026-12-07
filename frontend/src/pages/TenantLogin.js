import React, { useState } from 'react';
import api from '../services/api';

export default function TenantLogin({ onLogin }) {
  const [loading, setLoading] = useState(false);

  const loginAsTenant = async (tenantId) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { tenantId });
      // Store token for persistent requests
      sessionStorage.setItem('lg_jwt', data.token);
      // Update parent state (App.js)
      onLogin(data);
    } catch (err) {
      alert(err.response?.data?.error || 'Gateway login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#f3f4f6' }}>
      <div style={{ maxWidth: '460px', width: '100%', padding: '2rem', background: 'white', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', fontFamily: 'system-ui' }}>
        <h2 style={{ marginBottom: '1rem', color: '#111827' }}>LedgerGuard Enterprise Portal</h2>
        <p style={{ color: '#4b5563', marginBottom: '1.5rem' }}>
          Select an organization to dynamically provision its isolated MongoDB cluster and initialize RSA-256 session keys.
        </p>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <button 
            disabled={loading} 
            onClick={() => loginAsTenant('company_alpha')} 
            style={{ padding: '12px', cursor: 'pointer', backgroundColor: '#2563eb', color: 'white', border: 'none', borderRadius: '4px', fontWeight: 'bold' }}
          >
            {loading ? 'Provisioning...' : 'Authenticate as Company Alpha'}
          </button>
          
          <button 
            disabled={loading} 
            onClick={() => loginAsTenant('company_beta')} 
            style={{ padding: '12px', cursor: 'pointer', backgroundColor: '#059669', color: 'white', border: 'none', borderRadius: '4px', fontWeight: 'bold' }}
          >
            {loading ? 'Provisioning...' : 'Authenticate as Company Beta'}
          </button>
        </div>
      </div>
    </div>
  );
}
