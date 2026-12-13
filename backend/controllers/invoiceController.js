const crypto = require('crypto');

// 1. Generate Invoice (from Sub-Tenant Ledger Usage OR Custom Line Items)
exports.generateInvoice = async (req, res) => {
  try {
    const { customerRef, daysBack = 30, taxRatePct = 18, customItems = [] } = req.body;
    if (!customerRef) {
      return res.status(400).json({ error: 'Target Sub-Tenant (customerRef) is required' });
    }

    const conn = req.dbConnection;
    const Ledger = conn.model('Ledger');
    const Account = conn.model('Account');
    const Invoice = conn.model('Invoice');

    const account = await Account.findOne().lean();
    const periodEnd = new Date();
    const periodStart = new Date(Date.now() - Number(daysBack) * 24 * 60 * 60 * 1000);

    // Pull completed DEBIT ledger events for this sub-tenant in the billing window
    const ledgerEntries = await Ledger.find({
      type: 'DEBIT',
      status: 'COMPLETED',
      'metadata.customerRef': customerRef.trim(),
      createdAt: { $gte: periodStart, $lte: periodEnd }
    }).sort({ createdAt: 1 }).lean();

    const lineItems = ledgerEntries.map((tx) => ({
      ledgerId: tx._id,
      description: tx.metadata?.description || 'Metered API / Compute Usage',
      amountCents: tx.amount,
      timestamp: tx.createdAt
    }));

    // Append any manual custom items added in the Invoice Maker UI
    customItems.forEach((item) => {
      if (item.description && Number(item.amountCents) > 0) {
        lineItems.push({
          description: item.description,
          amountCents: Math.round(Number(item.amountCents)),
          timestamp: new Date()
        });
      }
    });

    if (lineItems.length === 0) {
      return res.status(404).json({
        error: `No billable ledger charges found for "${customerRef}" in the last ${daysBack} days.`
      });
    }

    const subtotalCents = lineItems.reduce((sum, item) => sum + item.amountCents, 0);
    const taxCents = Math.round(subtotalCents * (Number(taxRatePct) / 100));
    const totalCents = subtotalCents + taxCents;

    const invoiceNumber = `INV-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    // Cryptographic SHA-256 Seal over invoice contents
    const integrityHash = crypto
      .createHash('sha256')
      .update(`${invoiceNumber}|${req.tenantId}|${customerRef}|${totalCents}|${lineItems.length}`)
      .digest('hex');

    const invoice = await Invoice.create({
      invoiceNumber,
      customerRef: customerRef.trim(),
      organizationName: account?.organizationName || req.user?.orgName || req.tenantId,
      periodStart,
      periodEnd,
      lineItems,
      subtotalCents,
      taxRatePct: Number(taxRatePct),
      taxCents,
      totalCents,
      integrityHash
    });

    return res.status(201).json({ invoice });
  } catch (err) {
    return res.status(500).json({ error: 'Invoice generation failed', details: err.message });
  }
};

// 2. List All Tenant Invoices & Distinct Sub-Tenants
exports.listInvoices = async (req, res) => {
  try {
    const conn = req.dbConnection;
    const Invoice = conn.model('Invoice');
    const Ledger = conn.model('Ledger');

    const [invoices, subTenants] = await Promise.all([
      Invoice.find().sort({ createdAt: -1 }).limit(50).lean(),
      Ledger.distinct('metadata.customerRef', { type: 'DEBIT', status: 'COMPLETED' })
    ]);

    return res.status(200).json({ invoices, subTenants: subTenants.filter(Boolean) });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load invoices' });
  }
};

// 3. Mark Invoice Paid / Void
exports.updateInvoiceStatus = async (req, res) => {
  try {
    const { invoiceId } = req.params;
    const { status } = req.body;
    const Invoice = req.dbConnection.model('Invoice');

    const updated = await Invoice.findByIdAndUpdate(invoiceId, { status }, { new: true });
    return res.status(200).json({ invoice: updated });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update invoice status' });
  }
};
