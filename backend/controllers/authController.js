const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const { getTenantConnection } = require('../config/dbPool');

const PRIVATE_KEY = fs.readFileSync(path.join(__dirname, '../config/keys/private.pem'), 'utf8');

const ALLOWED_TENANTS = {
  company_alpha: {
    name: 'Company Alpha Corp',
    keyFile: 'alpha_private.pem'
  },
  company_beta: {
    name: 'Company Beta Labs',
    keyFile: 'beta_private.pem'
  }
};

exports.loginAndProvisionTenant = async (req, res) => {
  try {
    const { tenantId } = req.body;
    const meta = ALLOWED_TENANTS[tenantId];
    if (!meta) return res.status(400).json({ error: 'Unknown enterprise tenant ID' });

    // 1. Dynamically open isolated MongoDB cluster for this tenant
    const conn = await getTenantConnection(tenantId);
    const Account = conn.model('Account');

    // 2. Ensure default billing account exists inside isolated DB
    let account = await Account.findOne();
    if (!account) {
      account = await Account.create({
        organizationName: meta.name,
        balance: 250000, // $2,500.00 initial credit
        currency: 'USD'
      });
    }

    // 3. Issue RS256 Asymmetric Gateway JWT
    const token = jwt.sign(
      { tenantId, orgName: meta.name, accountId: account._id.toString() },
      PRIVATE_KEY,
      { algorithm: 'RS256', expiresIn: '8h' }
    );

    // 4. Demo helper: send client PKCS#8 private key so browser WebCrypto can sign payloads
    const clientSigningKey = fs.readFileSync(
      path.join(__dirname, `../config/keys/${meta.keyFile}`),
      'utf8'
    );

    return res.status(200).json({
      token,
      tenantId,
      orgName: meta.name,
      accountId: account._id,
      balanceCents: account.balance,
      clientSigningKey
    });
  } catch (err) {
    return res.status(500).json({ error: 'Tenant provisioning failed', details: err.message });
  }
};
