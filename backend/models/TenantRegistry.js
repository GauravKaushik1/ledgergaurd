const mongoose = require('mongoose');

const TenantRegistrySchema = new mongoose.Schema({
  tenantId: { type: String, required: true, unique: true, index: true },
  organizationName: { type: String, required: true },
  email: { type: String, required: true, unique: true, index: true },
  password: { type: String, required: true },
  status: { type: String, enum: ['ACTIVE', 'SUSPENDED'], default: 'ACTIVE' }, // <-- NEW
  publicKey: { type: String},
  privateKey: { type: String},
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('TenantRegistry', TenantRegistrySchema);
