import React, { useState, useEffect } from 'react';
import axios from 'axios';

const adminApi = axios.create({ baseURL: 'http://localhost:5000/api/admin' });
adminApi.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('lg_admin_jwt');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default function AdminPanel() {
  const [adminToken, setAdminToken] = useState(() => sessionStorage.getItem('lg_admin_jwt'));
  const [creds, setCreds] = useState({ email: 'admin@ledgerguard.io', password: '' });
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadOverview = async () => {
    setLoading(true);
    try {
      const { data } = await adminApi.get('/overview');
      setOverview(data);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        handleAdminLogout();
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (adminToken) loadOverview();
  }, [adminToken]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await adminApi.post('/login', creds);
      sessionStorage.setItem('lg_admin_jwt', data.token);
      setAdminToken(data.token);
    } catch (err) {
      setError(err.response?.data?.error || 'Admin authentication failed');
    }
  };

  const handleAdminLogout = () => {
    sessionStorage.removeItem('lg_admin_jwt');
    setAdminToken(null);
    setOverview(null);
  };

  const handleToggleStatus = async (tenantId) => {
    await adminApi.patch(`/tenants/${tenantId}/status`);
    loadOverview();
  };

  const handleTopUp = async (tenantId, orgName) => {
    const dollars = window.prompt(`Enter USD Credit amount to mint for ${orgName}:`, '500');
    if (!dollars || isNaN(dollars) || Number(dollars) <= 0) return;
    await adminApi.post(`/tenants/${tenantId}/credit`, {
      amountCents: Math.round(Number(dollars) * 100)
    });
    loadOverview();
  };

  // --- VIEW 1: ADMIN LOGIN GATE ---
  if (!adminToken) {
    return (
      <div className="login-wrapper">
        <form className="login-form" onSubmit={handleAdminLogin}>
          <h2>LedgerGuard Control Plane</h2>
          <p style={{ fontSize: '0.85rem', color: '#9ca3af', marginBottom: '1rem' }}>
            Platform Super-Admin Authentication
          </p>
          {error && <div style={{ color: '#ef4444', marginBottom: '10px', fontSize: '0.9rem' }}>{error}</div>}
          <label style={{ display: 'block', textAlign: 'left', marginBottom: '4px' }}>Admin Email</label>
          <input
            type="email"
            value={creds.email}
            onChange={(e) => setCreds({ ...creds, email: e.target.value })}
            required
          />
          <label style={{ display: 'block', textAlign: 'left', marginBottom: '4px' }}>Master Password</label>
          <input
            type="password"
            value={creds.password}
            onChange={(e) => setCreds({ ...creds, password: e.target.value })}
            required
          />
          <button type="submit">Unlock Admin Console</button>
        </form>
      </div>
    );
  }

  // --- VIEW 2: FLEET GOVERNANCE CONSOLE ---
  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '2rem', fontFamily: 'system-ui', color: '#111827' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', paddingBottom: '1rem', borderBottom: '1px solid #e5e7eb' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.75rem' }}>LedgerGuard Super-Admin Control Plane</h1>
          <small style={{ color: '#6b7280' }}>Zero-Knowledge Multi-Tenant Cluster Orchestrator</small>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={loadOverview} style={{ padding: '8px 14px', cursor: 'pointer', borderRadius: '6px', border: '1px solid #d1d5db', background: '#fff' }}>
            {loading ? 'Refreshing...' : 'Refresh Telemetry'}
          </button>
          <button onClick={handleAdminLogout} style={{ padding: '8px 14px', cursor: 'pointer', borderRadius: '6px', border: 'none', background: '#111827', color: '#fff' }}>
            Lock Console
          </button>
        </div>
      </header>

      {/* GLOBAL KPI STRIP */}
      {overview && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
            <div style={{ background: '#fff', padding: '1.25rem', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
              <div style={{ fontSize: '0.8rem', color: '#6b7280', fontWeight: 600 }}>PROVISIONED TENANTS</div>
              <div style={{ fontSize: '1.9rem', fontWeight: 700, marginTop: '6px' }}>{overview.kpis.totalTenants}</div>
            </div>
            <div style={{ background: '#fff', padding: '1.25rem', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
              <div style={{ fontSize: '0.8rem', color: '#6b7280', fontWeight: 600 }}>LIVE MONGOOSE DB POOLS</div>
              <div style={{ fontSize: '1.9rem', fontWeight: 700, marginTop: '6px', color: '#2563eb' }}>{overview.kpis.activePools}</div>
            </div>
            <div style={{ background: '#fff', padding: '1.25rem', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
              <div style={{ fontSize: '0.8rem', color: '#6b7280', fontWeight: 600 }}>GLOBAL ACID LEDGER EVENTS</div>
              <div style={{ fontSize: '1.9rem', fontWeight: 700, marginTop: '6px' }}>{overview.kpis.totalTransactions}</div>
            </div>
            <div style={{ background: '#fff', padding: '1.25rem', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
              <div style={{ fontSize: '0.8rem', color: '#6b7280', fontWeight: 600 }}>PLATFORM METERED REVENUE</div>
              <div style={{ fontSize: '1.9rem', fontWeight: 700, marginTop: '6px', color: '#059669' }}>
                ${(overview.kpis.totalPlatformRevenueCents / 100).toFixed(2)}
              </div>
            </div>
          </div>

          {/* ISOLATED TENANT CLUSTERS TABLE */}
          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead style={{ background: '#f9fafb', textAlign: 'left', borderBottom: '1px solid #e5e7eb' }}>
                <tr>
                  <th style={{ padding: '12px 16px' }}>Organization</th>
                  <th style={{ padding: '12px 16px' }}>Isolated DB Cluster</th>
                  <th style={{ padding: '12px 16px' }}>Pool State</th>
                  <th style={{ padding: '12px 16px' }}>Access Status</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>Balance</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>Metered Spend</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>Tx Count</th>
                  <th style={{ padding: '12px 16px', textAlign: 'center' }}>Governance Actions</th>
                </tr>
              </thead>
              <tbody>
                {overview.tenants.map((t) => (
                  <tr key={t.tenantId} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '12px 16px' }}>
                      <strong>{t.organizationName}</strong>
                      <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>{t.email}</div>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <code style={{ background: '#f3f4f6', padding: '3px 6px', borderRadius: '4px', fontSize: '0.8rem' }}>
                        ledgerguard_{t.tenantId}
                      </code>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ color: t.poolState === 'CONNECTED' ? '#059669' : '#6b7280', fontWeight: 600, fontSize: '0.8rem' }}>
                        ● {t.poolState}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{
                        padding: '3px 8px',
                        borderRadius: '12px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        background: t.status === 'ACTIVE' ? '#d1fae5' : '#fee2e2',
                        color: t.status === 'ACTIVE' ? '#065f46' : '#991b1b'
                      }}>
                        {t.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600 }}>
                      ${(t.balanceCents / 100).toFixed(2)}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: '#dc2626' }}>
                      ${(t.totalSpendCents / 100).toFixed(2)}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>{t.txCount}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                        <button
                          onClick={() => handleTopUp(t.tenantId, t.organizationName)}
                          style={{ padding: '6px 10px', fontSize: '0.8rem', borderRadius: '4px', border: '1px solid #10b981', background: '#ecfdf5', color: '#065f46', cursor: 'pointer', fontWeight: 600 }}
                        >
                          + Credit Quota
                        </button>
                        <button
                          onClick={() => handleToggleStatus(t.tenantId)}
                          style={{
                            padding: '6px 10px',
                            fontSize: '0.8rem',
                            borderRadius: '4px',
                            border: 'none',
                            background: t.status === 'ACTIVE' ? '#fee2e2' : '#dbeafe',
                            color: t.status === 'ACTIVE' ? '#991b1b' : '#1e40af',
                            cursor: 'pointer',
                            fontWeight: 600
                          }}
                        >
                          {t.status === 'ACTIVE' ? 'Suspend & Evict' : 'Reactivate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
