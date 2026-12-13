import React, { useState, useEffect } from 'react';
import api from '../services/api';

export default function InvoiceMaker() {
  const [invoices, setInvoices] = useState([]);
  const [subTenants, setSubTenants] = useState([]);
  const [customerRef, setCustomerRef] = useState('');
  const [daysBack, setDaysBack] = useState(30);
  const [taxRatePct, setTaxRatePct] = useState(18);
  const [customDesc, setCustomDesc] = useState('');
  const [customDollars, setCustomDollars] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchInvoices = async () => {
    try {
      const { data } = await api.get('/invoices');
      setInvoices(data.invoices || []);
      setSubTenants(data.subTenants || []);
      if (!customerRef && data.subTenants?.length > 0) {
        setCustomerRef(data.subTenants[0]);
      }
    } catch (err) {
      console.error('Failed to fetch invoices:', err);
    }
  };

  useEffect(() => { fetchInvoices(); }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const customItems = customDesc && Number(customDollars) > 0
        ? [{ description: customDesc, amountCents: Math.round(Number(customDollars) * 100) }]
        : [];

      const { data } = await api.post('/invoices/generate', {
        customerRef,
        daysBack,
        taxRatePct,
        customItems
      });

      setCustomDesc('');
      setCustomDollars('');
      setSelectedInvoice(data.invoice);
      fetchInvoices();
    } catch (err) {
      alert(err.response?.data?.error || 'Could not generate invoice');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkPaid = async (id) => {
    await api.patch(`/invoices/${id}/status`, { status: 'PAID' });
    fetchInvoices();
    if (selectedInvoice?._id === id) {
      setSelectedInvoice({ ...selectedInvoice, status: 'PAID' });
    }
  };

  const printInvoiceWindow = (inv) => {
    const win = window.open('', '_blank', 'width=850,height=900');
    const rowsHtml = inv.lineItems.map((item) => `
      <tr>
        <td style="padding:10px;border-bottom:1px solid #e5e7eb;">${new Date(item.timestamp).toLocaleDateString()}</td>
        <td style="padding:10px;border-bottom:1px solid #e5e7eb;">${item.description}</td>
        <td style="padding:10px;border-bottom:1px solid #e5e7eb;text-align:right;">$${(item.amountCents / 100).toFixed(2)}</td>
      </tr>
    `).join('');

    win.document.write(`
      <html>
        <head><title>${inv.invoiceNumber}</title></head>
        <body style="font-family:system-ui,sans-serif;padding:40px;color:#111827;max-width:760px;margin:auto;">
          <div style="display:flex;justify-content:space-between;border-bottom:2px solid #111827;padding-bottom:20px;">
            <div>
              <h1 style="margin:0;">INVOICE</h1>
              <p style="margin:4px 0;color:#4b5563;">${inv.invoiceNumber}</p>
              <span style="background:#111827;color:#fff;padding:3px 10px;border-radius:4px;font-size:12px;">${inv.status}</span>
            </div>
            <div style="text-align:right;">
              <h3 style="margin:0;">${inv.organizationName}</h3>
              <p style="margin:4px 0;font-size:13px;color:#6b7280;">Issued: ${new Date(inv.createdAt).toLocaleDateString()}</p>
              <p style="margin:4px 0;font-size:13px;color:#6b7280;">Billed To: <strong>${inv.customerRef}</strong></p>
            </div>
          </div>

          <table style="width:100%;border-collapse:collapse;margin-top:24px;font-size:14px;">
            <thead style="background:#f3f4f6;text-align:left;">
              <tr>
                <th style="padding:10px;">Date</th>
                <th style="padding:10px;">Metered Resource / Description</th>
                <th style="padding:10px;text-align:right;">Amount (USD)</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>

          <div style="margin-top:24px;text-align:right;font-size:15px;">
            <div>Subtotal: <strong>$${(inv.subtotalCents / 100).toFixed(2)}</strong></div>
            <div style="margin:6px 0;">Tax (${inv.taxRatePct}%): <strong>$${(inv.taxCents / 100).toFixed(2)}</strong></div>
            <div style="font-size:20px;margin-top:10px;border-top:1px solid #d1d5db;padding-top:10px;">
              Total Due: <strong>$${(inv.totalCents / 100).toFixed(2)}</strong>
            </div>
          </div>

          <div style="margin-top:40px;padding:12px;background:#f9fafb;border:1px solid #e5e7eb;font-size:11px;color:#6b7280;">
            <strong>Zero-Knowledge SHA-256 Integrity Seal:</strong><br/>
            <code>${inv.integrityHash}</code>
          </div>
          <script>window.onload = () => window.print();</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '1.5rem', marginTop: '2rem' }}>
      <h3 style={{ marginTop: 0 }}>Automated Sub-Tenant Invoice Maker</h3>
      <p style={{ fontSize: '0.9rem', color: '#6b7280', marginBottom: '1.25rem' }}>
        Aggregate verified ACID ledger debits per sub-tenant into a cryptographically sealed, printable PDF invoice.
      </p>

      {/* GENERATOR FORM */}
      <form onSubmit={handleGenerate} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', alignItems: 'end', marginBottom: '1.5rem', background: '#f9fafb', padding: '1rem', borderRadius: '8px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Sub-Tenant ID</label>
          <input
            list="subtenant-list"
            value={customerRef}
            onChange={(e) => setCustomerRef(e.target.value)}
            placeholder="e.g. client-001"
            required
            style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}
          />
          <datalist id="subtenant-list">
            {subTenants.map((st) => <option key={st} value={st} />)}
          </datalist>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Billing Window</label>
          <select value={daysBack} onChange={(e) => setDaysBack(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #d1d5db' }}>
            <option value={1}>Last 24 Hours</option>
            <option value={7}>Last 7 Days</option>
            <option value={30}>Last 30 Days</option>
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Tax / GST (%)</label>
          <input type="number" value={taxRatePct} onChange={(e) => setTaxRatePct(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #d1d5db', boxSizing: 'border-box' }} />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Optional Fee Label</label>
          <input type="text" placeholder="SLA Support Fee" value={customDesc} onChange={(e) => setCustomDesc(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #d1d5db', boxSizing: 'border-box' }} />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Optional Fee ($)</label>
          <input type="number" placeholder="0.00" value={customDollars} onChange={(e) => setCustomDollars(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #d1d5db', boxSizing: 'border-box' }} />
        </div>

        <button type="submit" disabled={loading} style={{ padding: '9px 16px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}>
          {loading ? 'Compiling...' : 'Generate Invoice'}
        </button>
      </form>

      {/* GENERATED INVOICES LIST */}
      {invoices.length > 0 && (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
          <thead style={{ background: '#f3f4f6', textAlign: 'left' }}>
            <tr>
              <th style={{ padding: '10px' }}>Invoice #</th>
              <th style={{ padding: '10px' }}>Sub-Tenant</th>
              <th style={{ padding: '10px' }}>Items</th>
              <th style={{ padding: '10px', textAlign: 'right' }}>Total (incl. Tax)</th>
              <th style={{ padding: '10px' }}>Status</th>
              <th style={{ padding: '10px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => (
              <tr key={inv._id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                <td style={{ padding: '10px', fontWeight: 600 }}>{inv.invoiceNumber}</td>
                <td style={{ padding: '10px' }}>{inv.customerRef}</td>
                <td style={{ padding: '10px' }}>{inv.lineItems.length} charges</td>
                <td style={{ padding: '10px', textAlign: 'right', fontWeight: 700 }}>${(inv.totalCents / 100).toFixed(2)}</td>
                <td style={{ padding: '10px' }}>
                  <span style={{
                    padding: '2px 8px',
                    borderRadius: '12px',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    background: inv.status === 'PAID' ? '#d1fae5' : '#fef3c7',
                    color: inv.status === 'PAID' ? '#065f46' : '#92400e'
                  }}>
                    {inv.status}
                  </span>
                </td>
                <td style={{ padding: '10px', textAlign: 'right', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  <button onClick={() => printInvoiceWindow(inv)} style={{ padding: '5px 10px', cursor: 'pointer', borderRadius: '4px', border: '1px solid #d1d5db', background: '#fff', fontSize: '0.8rem' }}>
                    Print / Save PDF
                  </button>
                  {inv.status !== 'PAID' && (
                    <button onClick={() => handleMarkPaid(inv._id)} style={{ padding: '5px 10px', cursor: 'pointer', borderRadius: '4px', border: 'none', background: '#059669', color: '#fff', fontSize: '0.8rem' }}>
                      Mark Paid
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
