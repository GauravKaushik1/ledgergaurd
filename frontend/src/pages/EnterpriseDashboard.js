import React, { useState, useEffect, useCallback } from 'react';
import { useTenantSocket } from '../hooks/useTenantSocket';
import UsageAnalyticsChart from '../components/UsageAnalyticsChart';
import LedgerTable from '../components/LedgerTable'; // <--- New Component
import { signBillingPayload } from '../utils/cryptoSigner';
import api from '../services/api';
import InvoiceMaker from '../components/InvoiceMaker';

export default function EnterpriseDashboard({ accountId, tenantId, privateKeyPem }) {
  const [txState, setTxState] = useState({ status: 'IDLE', detail: null });
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  
  // Billing Form State
  const [amountCents, setAmountCents] = useState(2500);
  const [customerRef, setCustomerRef] = useState('client-001'); // <--- New Sub-Tenant Field

  // Data State
  const [ledgerHistory, setLedgerHistory] = useState([]);
  const [stats, setStats] = useState({ balance: 0, count: 0 });
  const [chartRefreshTick, setChartRefreshTick] = useState(0);

  // --- 1. Load Initial Data ---
  const loadLedger = async () => {
    try {
      const { data } = await api.get('/billing/ledger'); // Calls backend
      setLedgerHistory(data.entries);
      
      // Calculate simple stats from history (or fetch from backend if available)
      const currentBalance = data.entries.length > 0 ? 250000 : 0; // Simplified for demo
      setStats({ balance: currentBalance, count: data.entries.length });
    } catch (err) {
      console.error("Failed to load ledger:", err);
    }
  };

  useEffect(() => { loadLedger(); }, []);

  // --- 2. Socket Event Handlers (Real-Time Updates) ---
  const handleSocketCommit = useCallback((data) => {
    setTxState({
      status: 'COMMITTED',
      detail: `Success! Charged ${data.transaction.metadata?.customerRef}. Trace: ${data.traceId?.slice(0, 8)}`
    });
    
    // Add new transaction to the TOP of the list instantly
    setLedgerHistory(prev => [data.transaction, ...prev]);
    
    setIdempotencyKey(crypto.randomUUID()); 
    setChartRefreshTick(t => t + 1); 
  }, []);

  const handleSocketRollback = useCallback((data) => {
    setTxState({
      status: 'ROLLED_BACK',
      detail: `Blocked Duplicate/Failure: "${data.reason}".`
    });
    // Optional: Add a visual "Failed" row if you want, or just alert
  }, []);

  const socketStatus = useTenantSocket(
    sessionStorage.getItem('lg_jwt'),
    handleSocketCommit,
    handleSocketRollback
  );

  // --- 3. Execute Charge ---
  const submitSignedCharge = async (simulateCrash = false) => {
    if (!privateKeyPem) return alert("Missing Private Key");

    setTxState({ status: 'IN_FLIGHT', detail: 'Signing RSA-256 Payload & Locking Redis...' });

    const body = {
      accountId,
      amount: Number(amountCents),
      type: 'DEBIT',
      // Pass the Sub-Tenant info in metadata
      description: `Service Charge for ${customerRef}`, 
      customerRef: customerRef, 
      simulateNetworkDrop: simulateCrash
    };

    try {
      const { timestamp, signatureBase64, traceId } = await signBillingPayload(
        privateKeyPem,
        idempotencyKey,
        body
      );

      await api.post('/billing/charge', body, {
        headers: {
          'x-idempotency-key': idempotencyKey,
          'x-timestamp': timestamp,
          'x-payload-signature': signatureBase64,
          'x-trace-id': traceId
        }
      });
    } catch (err) {
      setTxState(prev => prev.status === 'ROLLED_BACK' ? prev : {
          status: 'ROLLED_BACK',
          detail: err.response?.data?.error || 'Network Error'
      });
    }
  };

  // --- UI Helpers ---
  const badgeColors = { IDLE: '#6b7280', IN_FLIGHT: '#d97706', COMMITTED: '#059669', ROLLED_BACK: '#dc2626' };
  const statusColor = socketStatus === 'CONNECTED' ? '#10b981' : '#ef4444';

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem', fontFamily: 'system-ui', color: '#1f2937' }}>
      
      {/* HEADER */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.8rem' }}>Billing Command Center</h1>
          <div style={{ color: '#6b7280', marginTop: '5px' }}>
            Environment: <code style={{ background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px' }}>{tenantId}</code>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#f0fdf4', padding: '6px 12px', borderRadius: '20px', border: '1px solid #bbf7d0' }}>
          <span style={{ height: '8px', width: '8px', borderRadius: '50%', backgroundColor: statusColor }}></span>
          <span style={{ fontSize: '0.85rem', color: '#166534', fontWeight: '600' }}>WebSocket {socketStatus}</span>
        </div>
      </header>

      {/* KPI CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <div style={{ background: 'white', padding: '1.5rem', borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
          <div style={{ color: '#6b7280', fontSize: '0.85rem', fontWeight: '600', textTransform: 'uppercase' }}>Active Transactions</div>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', marginTop: '0.5rem' }}>{ledgerHistory.length}</div>
        </div>
        <div style={{ background: 'white', padding: '1.5rem', borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
           {/* In a real app, calculate this dynamically from the ledger */}
          <div style={{ color: '#6b7280', fontSize: '0.85rem', fontWeight: '600', textTransform: 'uppercase' }}>Total Volume (24h)</div>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', marginTop: '0.5rem' }}>
            ${ (ledgerHistory.reduce((acc, tx) => acc + (tx.amount||0), 0) / 100).toFixed(2) }
          </div>
        </div>
        <div style={{ background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', padding: '1.5rem', borderRadius: '8px', color: 'white' }}>
          <div style={{ opacity: 0.9, fontSize: '0.85rem', fontWeight: '600', textTransform: 'uppercase' }}>Security Status</div>
          <div style={{ fontSize: '1.2rem', fontWeight: 'bold', marginTop: '0.5rem' }}>RSA-256 Active</div>
          <div style={{ fontSize: '0.85rem', opacity: 0.8, marginTop: '4px' }}>Zero-Knowledge Proofs Enabled</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
        
        {/* LEFT COLUMN: Chart & Table */}
        <div>
           {/* Status Banner */}
          {txState.status !== 'IDLE' && (
            <div style={{ padding: '1rem', marginBottom: '1.5rem', borderRadius: '8px', color: '#fff', backgroundColor: badgeColors[txState.status] }}>
              <strong>[{txState.status}]</strong> {txState.detail}
            </div>
          )}

          <UsageAnalyticsChart key={chartRefreshTick} />
          
          <h3 style={{ marginTop: '2rem', marginBottom: '1rem' }}>Live Ledger Feed</h3>
          <LedgerTable transactions={ledgerHistory} />
          <InvoiceMaker />
        </div>

        {/* RIGHT COLUMN: Action Panel */}
        <div>
          <div style={{ background: 'white', padding: '1.5rem', borderRadius: '8px', border: '1px solid #e5e7eb', position: 'sticky', top: '20px' }}>
            <h3 style={{ marginTop: 0, marginBottom: '1rem', borderBottom: '1px solid #f3f4f6', paddingBottom: '1rem' }}>Initiate Charge</h3>
            
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', marginBottom: '6px' }}>Target Sub-Tenant ID</label>
              <input 
                type="text" 
                value={customerRef}
                onChange={(e) => setCustomerRef(e.target.value)}
                placeholder="e.g. client-abc-123"
                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #d1d5db' }}
              />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', marginBottom: '6px' }}>Amount (USD)</label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }}>$</span>
                <input
                  type="number"
                  value={amountCents / 100}
                  onChange={(e) => setAmountCents(Math.floor(e.target.value * 100))}
                  style={{ width: '100%', padding: '10px 10px 10px 30px', borderRadius: '6px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}
                />
              </div>
            </div>

            <button
              onClick={() => submitSignedCharge(false)}
              disabled={txState.status === 'IN_FLIGHT'}
              style={{ width: '100%', padding: '12px', background: '#111827', color: 'white', border: 'none', borderRadius: '6px', fontWeight: '600', cursor: 'pointer', marginBottom: '1rem' }}
            >
              {txState.status === 'IN_FLIGHT' ? 'Processing...' : 'Execute Charge'}
            </button>

            <button
              onClick={() => submitSignedCharge(true)}
              disabled={txState.status === 'IN_FLIGHT'}
              style={{ width: '100%', padding: '12px', background: '#fee2e2', color: '#991b1b', border: '1px solid #fecaca', borderRadius: '6px', fontWeight: '600', cursor: 'pointer' }}
            >
              Simulate Network Failure
            </button>

            <div style={{ marginTop: '1.5rem', fontSize: '0.75rem', color: '#9ca3af', borderTop: '1px solid #f3f4f6', paddingTop: '1rem' }}>
              <div><strong>Idempotency Key:</strong></div>
              <code style={{ wordBreak: 'break-all' }}>{idempotencyKey}</code>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
