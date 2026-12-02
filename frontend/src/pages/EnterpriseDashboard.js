import React, { useState, useCallback } from 'react';
import { useTenantSocket } from '../hooks/useTenantSocket';
import UsageAnalyticsChart from '../components/UsageAnalyticsChart';
import { signBillingPayload } from '../utils/cryptoSigner';
import api from '../services/api';

export default function EnterpriseDashboard({ accountId, tenantId, privateKeyPem }) {
  const [txState, setTxState] = useState({ status: 'IDLE', detail: null }); // IDLE | IN_FLIGHT | COMMITTED | ROLLED_BACK
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [amountCents, setAmountCents] = useState(2500);
  const [chartRefreshTick, setChartRefreshTick] = useState(0);

  const handleSocketCommit = useCallback((data) => {
    setTxState({
      status: 'COMMITTED',
      detail: `ACID Commit Verified (Trace: ${data.traceId.slice(0, 8)}). Balance: $${(data.newBalanceCents / 100).toFixed(2)}`
    });
    setIdempotencyKey(crypto.randomUUID()); // Rotate key ONLY on confirmed commit
    setChartRefreshTick((t) => t + 1);       // Trigger instant Chart.js re-fetch
  }, []);

  const handleSocketRollback = useCallback((data) => {
    setTxState({
      status: 'ROLLED_BACK',
      detail: `ACID Rollback Executed: "${data.reason}". Balance untouched. Safe to retry with locked key ${data.idempotencyKey.slice(0, 8)}.`
    });
  }, []);

  const socketStatus = useTenantSocket(
    localStorage.getItem('lg_jwt'),
    handleSocketCommit,
    handleSocketRollback
  );

  const submitSignedCharge = async (simulateCrash = false) => {
    setTxState({ status: 'IN_FLIGHT', detail: 'Signing payload (RSA-256) & acquiring Redis lock...' });

    const body = {
      accountId,
      amount: Number(amountCents),
      type: 'DEBIT',
      description: simulateCrash ? 'CHAOS_TEST_FAULT' : 'Compute Usage Metering',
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
      // Fallback resiliency if HTTP fails before or after WebSocket event
      setTxState((prev) =>
        prev.status === 'ROLLED_BACK'
          ? prev
          : {
              status: 'ROLLED_BACK',
              detail: err.response?.data?.error || 'Network drop — MongoDB session aborted cleanly.'
            }
      );
    }
  };

  const badgeColors = {
    IDLE: '#6b7280',
    IN_FLIGHT: '#d97706',
    COMMITTED: '#059669',
    ROLLED_BACK: '#dc2626'
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '2rem', fontFamily: 'system-ui' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ margin: 0 }}>LedgerGuard Zero-Knowledge Billing</h2>
          <small>Tenant Cluster: <code>{tenantId}</code></small>
        </div>
        <span>WebSocket Stream: <strong>{socketStatus}</strong></span>
      </header>

      {/* State Resiliency Banner */}
      {txState.status !== 'IDLE' && (
        <div style={{
          padding: '1rem',
          marginBottom: '1.5rem',
          borderRadius: '6px',
          color: '#fff',
          backgroundColor: badgeColors[txState.status]
        }}>
          <strong>[{txState.status}]</strong> {txState.detail}
        </div>
      )}

      {/* Real-Time Chart.js Visualization (re-renders automatically on Socket commit) */}
      <UsageAnalyticsChart key={chartRefreshTick} />

      {/* Controls for Normal Charge vs. Rollback Demonstration */}
      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
        <input
          type="number"
          value={amountCents}
          onChange={(e) => setAmountCents(e.target.value)}
          disabled={txState.status === 'IN_FLIGHT'}
        />
        <button
          onClick={() => submitSignedCharge(false)}
          disabled={txState.status === 'IN_FLIGHT'}
        >
          Execute Signed Charge ($ {(amountCents / 100).toFixed(2)})
        </button>
        <button
          onClick={() => submitSignedCharge(true)}
          disabled={txState.status === 'IN_FLIGHT'}
          style={{ borderColor: '#dc2626', color: '#dc2626' }}
        >
          Simulate Mid-Flight Fault (Demo Rollback)
        </button>
      </div>
    </div>
  );
}
