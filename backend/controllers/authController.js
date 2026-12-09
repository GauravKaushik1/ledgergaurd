const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const { getTenantConnection } = require('../config/dbPool');

const TenantRegistry = require('../models/TenantRegistry');


const PRIVATE_KEY = fs.readFileSync(path.join(__dirname, '../config/keys/private.pem'), 'utf8');

const generateTenantKeys = () => {
  return crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
  });
};

exports.registerTenant = async (req, res) => {
  try {
    // 1. Accept Email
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
      email, // <--- Save Email
      password: hashedPassword,
      publicKey,
      privateKey
    });

    return res.status(201).json({
      message: 'Registered successfully',
      tenantId: newTenant.tenantId,
      organizationName: newTenant.organizationName
    });

  } catch (err) {
    // Handle duplicate email error
    if (err.code === 11000 && err.keyPattern.email) {
      return res.status(400).json({ error: 'Email already registered' });
    }
    return res.status(500).json({ error: 'Registration failed', details: err.message });
  }
};

// --- LOGIN ---
exports.loginAndProvisionTenant = async (req, res) => {
  try {
    // Accept tenantId OR email
    const { tenantId, email, password } = req.body; 
    
    if (!password) return res.status(400).json({ error: 'Password is required' });

    // 1. Build Query: Lookup by Tenant ID if provided, otherwise by Email
    const query = {};
    if (tenantId) query.tenantId = tenantId.trim();
    else if (email) query.email = email.trim();
    else return res.status(400).json({ error: 'Tenant ID or Email is required' });

    // 2. Lookup
    const tenantRecord = await TenantRegistry.findOne(query);
    if (!tenantRecord) {
      return res.status(404).json({ error: 'Tenant/User not found.' });
    }

    // 3. Verify Password
    const isMatch = await bcrypt.compare(password, tenantRecord.password);
    if (!isMatch) return res.status(401).json({ error: 'Invalid Credentials' });

    // 4. Provision DB (Standard Logic...)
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

