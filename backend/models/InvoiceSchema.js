const { Schema } = require('mongoose');

module.exports = new Schema({
  invoiceNumber: { type: String, required: true, unique: true, index: true },
  customerRef: { type: String, required: true, index: true }, // Sub-tenant ID (e.g., client-acme-prod)
  organizationName: { type: String, required: true },         // Issuing Tenant Name
  periodStart: { type: Date, required: true },
  periodEnd: { type: Date, required: true },
  lineItems: [
    {
      ledgerId: { type: Schema.Types.ObjectId, ref: 'Ledger' },
      description: String,
      amountCents: Number,
      timestamp: Date
    }
  ],
  subtotalCents: { type: Number, required: true },
  taxRatePct: { type: Number, default: 18 }, // Default 18% GST / Tax
  taxCents: { type: Number, required: true },
  totalCents: { type: Number, required: true },
  status: { type: String, enum: ['ISSUED', 'PAID', 'VOID'], default: 'ISSUED' },
  integrityHash: { type: String, required: true } // SHA-256 tamper-evident invoice seal
}, { timestamps: true });
