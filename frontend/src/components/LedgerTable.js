import React from 'react';

export default function LedgerTable({ transactions }) {
  if (!transactions || transactions.length === 0) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: '#6b7280', background: '#f9fafb', borderRadius: '8px' }}>No transactions found.</div>;
  }

  return (
    <div style={{ overflowX: 'auto', border: '1px solid #e5e7eb', borderRadius: '8px', marginTop: '1rem' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', fontFamily: 'system-ui' }}>
        <thead style={{ background: '#f3f4f6', color: '#374151', textAlign: 'left' }}>
          <tr>
            <th style={{ padding: '12px' }}>Status</th>
            <th style={{ padding: '12px' }}>Time</th>
            <th style={{ padding: '12px' }}>Sub-Tenant / Ref</th>
            <th style={{ padding: '12px' }}>Description</th>
            <th style={{ padding: '12px', textAlign: 'right' }}>Amount</th>
            <th style={{ padding: '12px' }}>Trace ID</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx) => (
            <tr key={tx._id || tx.idempotencyKey} style={{ borderTop: '1px solid #e5e7eb', background: tx.status === 'ROLLED_BACK' ? '#fef2f2' : 'white' }}>
              <td style={{ padding: '12px' }}>
                <span style={{
                  padding: '2px 8px',
                  borderRadius: '12px',
                  fontSize: '0.75rem',
                  fontWeight: 'bold',
                  backgroundColor: tx.status === 'COMPLETED' ? '#d1fae5' : '#fee2e2',
                  color: tx.status === 'COMPLETED' ? '#065f46' : '#991b1b'
                }}>
                  {tx.status}
                </span>
              </td>
              <td style={{ padding: '12px', color: '#4b5563' }}>
                {new Date(tx.createdAt).toLocaleTimeString()}
              </td>
              <td style={{ padding: '12px', fontWeight: '500' }}>
                {/* Show the Sub-Tenant ID stored in metadata */}
                {tx.metadata?.customerRef || 'N/A'}
              </td>
              <td style={{ padding: '12px', color: '#6b7280' }}>
                {tx.metadata?.description || tx.type}
              </td>
              <td style={{ padding: '12px', textAlign: 'right', fontWeight: 'bold', color: tx.type === 'CREDIT' ? '#059669' : '#1f2937' }}>
                {tx.type === 'DEBIT' ? '-' : '+'}${ (tx.amount / 100).toFixed(2) }
              </td>
              <td style={{ padding: '12px' }}>
                <code style={{ background: '#f3f4f6', padding: '2px 4px', borderRadius: '4px', fontSize: '0.8em' }}>
                  {tx.idempotencyKey.slice(0, 8)}...
                </code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
