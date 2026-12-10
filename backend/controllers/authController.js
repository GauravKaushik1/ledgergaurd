const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const TenantRegistry = require('../models/TenantRegistry');
const { getTenantConnection } = require('../config/dbPool');

// --- CRITICAL: LOAD THE GATEWAY KEY ---
// This was missing, causing your ReferenceError
const GATEWAY_PRIVATE_KEY = fs.readFileSync(path.join(__dirname, '../config/keys/private.pem'), 'utf8');

// Helper to generate keys for new tenants
const generateTenantKeys = () => {
  return crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
  });
};

// --- REGISTER ---
exports.registerTenant = async (req, res) => {
  try {
    const { companyName, password, email } = req.body;
    
    if (!companyName || !password || !email) {
      return res.status(400).json({ error: 'Company Name, Email, and Password are required' });
    }

    const tenantId = companyName.toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + crypto.randomBytes(2).toString('hex');
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const { publicKey, privateKey } = generateTenantKeys();

    const newTenant = await TenantRegistry.create({
      tenantId,
      organizationName: companyName,
      email,
      password: hashedPassword,
      publicKey,
      privateKey
    });

    return res.status(201).json({
      message: 'Tenant registered successfully',
      tenantId: newTenant.tenantId,
      organizationName: newTenant.organizationName
    });

  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ error: 'Tenant ID or Email already exists.' });
    }
    return res.status(500).json({ error: 'Registration failed', details: err.message });
  }
};

// --- LOGIN ---
exports.loginAndProvisionTenant = async (req, res) => {
  try {
    const { tenantId, email, password } = req.body;
    
    if (!password) return res.status(400).json({ error: 'Password is required' });

    // 1. Lookup
    const query = {};
    if (tenantId) query.tenantId = tenantId.trim();
    else if (email) query.email = email.trim();
    else return res.status(400).json({ error: 'Tenant ID or Email is required' });

    const tenantRecord = await TenantRegistry.findOne(query);
    if (!tenantRecord) {
      return res.status(404).json({ error: 'Tenant/User not found.' });
    }

    // 2. Verify Password
    const isMatch = await bcrypt.compare(password, tenantRecord.password);
    if (!isMatch) return res.status(401).json({ error: 'Invalid Credentials' });

    // 3. Provision DB
    const conn = await getTenantConnection(tenantRecord.tenantId);
    const Account = conn.model('Account');

    let account = await Account.findOne();
    if (!account) {
      account = await Account.create({
        organizationName: tenantRecord.organizationName,
        balance: 250000,
        currency: 'USD'
      });
    }

    // 4. Sign JWT using the key defined at the top
    const token = jwt.sign(
      { tenantId: tenantRecord.tenantId, orgName: tenantRecord.organizationName, accountId: account._id.toString() },
      GATEWAY_PRIVATE_KEY,
      { algorithm: 'RS256', expiresIn: '8h' }
    );

    process.env[`TENANT_PUBKEY_${tenantRecord.tenantId.toUpperCase()}`] = tenantRecord.publicKey;

    return res.status(200).json({
      token,
      tenantId: tenantRecord.tenantId,
      orgName: tenantRecord.organizationName,
      accountId: account._id,
      balanceCents: account.balance,
      clientSigningKey: tenantRecord.privateKey 
    });

  } catch (err) {
    console.error("Login Error Details:", err);
    return res.status(500).json({ error: 'Login failed', details: err.message });
  }
};
