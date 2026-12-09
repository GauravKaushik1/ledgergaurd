// src/pages/EnterpriseDashboard.jsx
import React, { useState, useCallback } from 'react';
import { useTenantSocket } from '../hooks/useTenantSocket';
import UsageAnalyticsChart from '../components/UsageAnalyticsChart';
import { signBillingPayload } from '../utils/cryptoSigner';
import api from '../services/api';

export default function EnterpriseDashboard({ accountId, tenantId, privateKeyPem }) {
  // Transaction State Machine: IDLE -> IN_FLIGHT -> COMMITTED | ROLLED_BACK
  const [txState, setTxState] = useState({ status: 'IDLE', detail: null });
  
  // Idempotency Key (UUIDv4) - Prevents double charges
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  
  const [amountCents, setAmountCents] = useState(2500);
  const [chartRefreshTick, setChartRefreshTick] = useState(0);

  // --- Socket Event Handlers ---
  
  const handleSocketCommit = useCallback((data) => {
    setTxState({
      status: 'COMMITTED',
      detail: `ACID Commit Verified (Trace: ${data.traceId?.slice(0, 8)}). Balance: $${(data.newBalanceCents / 100).toFixed(2)}`
    });
    // ROTATE KEY: Transaction succeeded, so we need a new key for the next one.
    setIdempotencyKey(crypto.randomUUID()); 
    // Trigger Chart Refresh
    setChartRefreshTick((t) => t + 1); 
  }, []);

  const handleSocketRollback = useCallback((data) => {
    setTxState({
      status: 'ROLLED_BACK',
      detail: `ACID Rollback Executed: "${data.reason}". Balance untouched. Safe to retry with same key.`
    });
    // DO NOT ROTATE KEY: We keep the same key so the user can safely retry the exact same request.
  }, []);

  // Initialize Socket Hook
  const socketStatus = useTenantSocket(
    sessionStorage.getItem('lg_jwt'),
    handleSocketCommit,
    handleSocketRollback
  );

  // --- Charge Execution ---

  const submitSignedCharge = async (simulateCrash = false) => {
    if (!privateKeyPem) {
      alert("Missing Client Private Key. Cannot sign payload.");
      return;
    }

    setTxState({ status: 'IN_FLIGHT', detail: 'Signing payload (RSA-256) & acquiring Redis lock...' });

    const body = {
      accountId,
      amount: Number(amountCents),
      type: 'DEBIT',
      description: simulateCrash ? 'CHAOS_TEST_FAULT' : 'Compute Usage Metering',
      simulateNetworkDrop: simulateCrash
    };

    try {
      // 1. Sign Payload in Browser (Zero-Knowledge)
      const { timestamp, signatureBase64, traceId } = await signBillingPayload(
        privateKeyPem,
        idempotencyKey,
        body
      );

      // 2. Send to API Gateway
      await api.post('/billing/charge', body, {
        headers: {
          'x-idempotency-key': idempotencyKey,
          'x-timestamp': timestamp,
          'x-payload-signature': signatureBase64,
          'x-trace-id': traceId
        }
      });
      
      // Note: We don't set 'COMMITTED' here immediately. 
      // We wait for the WebSocket 'ledger:committed' event to confirm data durability.

    } catch (err) {
      // If the HTTP request fails before the Socket event arrives
      setTxState((prev) => 
        prev.status === 'ROLLED_BACK' ? prev : {
          status: 'ROLLED_BACK',
          detail: err.response?.data?.error || 'Network drop — MongoDB session aborted cleanly.'
        }
      );
    }
  };

  // --- UI Helpers ---

  const badgeColors = {
    IDLE: '#6b7280',
    IN_FLIGHT: '#d97706',
    COMMITTED: '#059669',
    ROLLED_BACK: '#dc2626'
  };

  const statusColor = socketStatus === 'CONNECTED' ? '#10b981' : '#ef4444';

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '2rem', fontFamily: 'system-ui' }}>
      
      {/* Header */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', paddingBottom: '1rem', borderBottom: '1px solid #e5e7eb' }}>
        <div>
          <h2 style={{ margin: 0, color: '#111827' }}>Enterprise Billing Dashboard</h2>
          <div style={{ color: '#6b7280', fontSize: '0.9rem', marginTop: '4px' }}>
            Tenant Cluster: <code style={{ background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px' }}>{tenantId}</code>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}>
          <span style={{ height: '10px', width: '10px', borderRadius: '50%', backgroundColor: statusColor }}></span>
          Socket Stream: <strong>{socketStatus}</strong>
        </div>
      </header>

      {/* Transaction Status Banner */}
      {txState.status !== 'IDLE' && (
        <div style={{
          padding: '1rem',
          marginBottom: '2rem',
          borderRadius: '8px',
          color: '#fff',
          backgroundColor: badgeColors[txState.status],
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <strong>[{txState.status}]</strong> {txState.detail}
        </div>
      )}

      {/* Analytics Chart (Auto-refreshes on Commit) */}
      <UsageAnalyticsChart key={chartRefreshTick} />

      {/* Billing Controls */}
      <div style={{ background: '#f9fafb', padding: '1.5rem', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
        <h3 style={{ marginTop: 0, color: '#374151' }}>Execute Billing Event</h3>
        <p style={{ fontSize: '0.9rem', color: '#6b7280', marginBottom: '1rem' }}>
          This payload will be cryptographically signed with your private key before leaving the browser.
        </p>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }}>$</span>
            <input
              type="number"
              value={amountCents / 100} // Display in Dollars
              onChange={(e) => setAmountCents(Math.floor(e.target.value * 100))} // Store in Cents
              disabled={txState.status === 'IN_FLIGHT'}
              style={{ padding: '10px 10px 10px 25px', borderRadius: '6px', border: '1px solid #d1d5db', width: '120px' }}
            />
          </div>

          <button
            onClick={() => submitSignedCharge(false)}
            disabled={txState.status === 'IN_FLIGHT'}
            style={{ 
              padding: '10px 20px', 
              backgroundColor: '#2563eb', 
              color: 'white', 
              border: 'none', 
              borderRadius: '6px', 
              cursor: 'pointer',
              fontWeight: '600'
            }}
          >
            {txState.status === 'IN_FLIGHT' ? 'Processing...' : 'Charge Tenant'}
          </button>

          <div style={{ width: '1px', height: '30px', background: '#d1d5db', margin: '0 10px' }}></div>

          <button
            onClick={() => submitSignedCharge(true)}
            disabled={txState.status === 'IN_FLIGHT'}
            style={{ 
              padding: '10px 20px', 
              backgroundColor: '#fee2e2', 
              color: '#dc2626', 
              border: '1px solid #fca5a5', 
              borderRadius: '6px', 
              cursor: 'pointer',
              fontWeight: '600'
            }}
          >
            Simulate Network Failure (ACID Rollback)
          </button>
        </div>
        
        <div style={{ marginTop: '1rem', fontSize: '0.8rem', color: '#9ca3af' }}>
          Idempotency Key: {idempotencyKey}
        </div>
      </div>
    </div>
  );
}
