const mongoose = require('mongoose');

const TenantRegistrySchema = new mongoose.Schema({
  tenantId: { type: String, required: true, unique: true, index: true },
  organizationName: { type: String, required: true },
  
  // NEW: Hashed Password Field
  password: { type: String, required: true },

  // Security Keys
  publicKey: { type: String},
  privateKey: { type: String },
  
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('TenantRegistry', TenantRegistrySchema);