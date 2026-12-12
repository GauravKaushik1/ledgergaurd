const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const TenantRegistry = require('../models/TenantRegistry');
const { getTenantConnection, getPoolStatus, evictTenantConnection } = require('../config/dbPool');

const GATEWAY_PRIVATE_KEY = fs.readFileSync(path.join(__dirname, '../config/keys/private.pem'), 'utf8');

// 1. Admin Login
exports.adminLogin = async (req, res) => {
  const { email, password } = req.body;
  const validEmail = process.env.ADMIN_EMAIL || 'admin@ledgerguard.io';
  const validPass = process.env.ADMIN_PASSWORD || 'Admin@12345';

  if (email !== validEmail || password !== validPass) {
    return res.status(401).json({ error: 'Invalid Super-Admin credentials' });
  }

  const token = jwt.sign(
    { role: 'PLATFORM_ADMIN', email: validEmail },
    GATEWAY_PRIVATE_KEY,
    { algorithm: 'RS256', expiresIn: '4h' }
  );

  return res.status(200).json({ token, email: validEmail, role: 'PLATFORM_ADMIN' });
};

// 2. Global Fleet Telemetry & Pool Overview
exports.getPlatformOverview = async (req, res) => {
  try {
    // Exclude password and privateKey strictly
    const tenants = await TenantRegistry.find({}, '-password -privateKey').sort({ createdAt: -1 }).lean();
    const poolStatus = getPoolStatus();
    const poolMap = new Map(poolStatus.map((p) => [p.tenantId, p.readyState]));

    // Inspect isolated DB metrics in parallel
    const enrichedTenants = await Promise.all(
      tenants.map(async (t) => {
        try {
          const conn = await getTenantConnection(t.tenantId);
          const Account = conn.model('Account');
          const Ledger = conn.model('Ledger');

          const [account, txCount, volumeAgg] = await Promise.all([
            Account.findOne().lean(),
            Ledger.countDocuments(),
            Ledger.aggregate([
              { $match: { status: 'COMPLETED', type: 'DEBIT' } },
              { $group: { _id: null, totalDebitCents: { $sum: '$amount' } } }
            ])
          ]);

          return {
            ...t,
            status: t.status || 'ACTIVE',
            poolState: poolMap.get(t.tenantId) || 'CONNECTED',
            balanceCents: account?.balance || 0,
            txCount,
            totalSpendCents: volumeAgg[0]?.totalDebitCents || 0
          };
        } catch (_) {
          return { ...t, poolState: 'ERROR', balanceCents: 0, txCount: 0, totalSpendCents: 0 };
        }
      })
    );

    const totalPlatformRevenueCents = enrichedTenants.reduce((s, t) => s + t.totalSpendCents, 0);
    const totalTransactions = enrichedTenants.reduce((s, t) => s + t.txCount, 0);

    return res.status(200).json({
      kpis: {
        totalTenants: enrichedTenants.length,
        activePools: getPoolStatus().length,
        totalTransactions,
        totalPlatformRevenueCents
      },
      tenants: enrichedTenants
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load platform overview', details: err.message });
  }
};

// 3. Suspend / Reactivate Tenant & Evict DB Connection Pool
exports.toggleTenantStatus = async (req, res) => {
  try {
    const { tenantId } = req.params;
    const tenant = await TenantRegistry.findOne({ tenantId });
    if (!tenant) return res.status(404).json({ error: 'Tenant not found' });

    tenant.status = tenant.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    await tenant.save();

    if (tenant.status === 'SUSPENDED') {
      await evictTenantConnection(tenantId); // Instantly sever active DB pool
    }

    return res.status(200).json({ tenantId, status: tenant.status });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update tenant status' });
  }
};

// 4. Credit / Top-Up Tenant Account (ACID Transaction)
exports.creditTenantBalance = async (req, res) => {
  const { tenantId } = req.params;
  const { amountCents } = req.body;

  if (!amountCents || amountCents <= 0) {
    return res.status(400).json({ error: 'Positive amountCents required' });
  }

  const conn = await getTenantConnection(tenantId);
  const Account = conn.model('Account');
  const Ledger = conn.model('Ledger');

  const session = await conn.startSession();
  session.startTransaction();

  try {
    const account = await Account.findOne().session(session);
    if (!account) throw new Error('Isolated tenant account missing');

    account.balance += Number(amountCents);
    await account.save({ session });

    await Ledger.create([{
      idempotencyKey: `admin-credit-${crypto.randomUUID()}`,
      accountId: account._id,
      type: 'CREDIT',
      amount: Number(amountCents),
      status: 'COMPLETED',
      metadata: {
        customerRef: 'PLATFORM_TREASURY',
        description: `Admin Quota Top-Up by ${req.admin.email}`
      }
    }], { session });

    await session.commitTransaction();
    return res.status(200).json({ tenantId, newBalanceCents: account.balance });
  } catch (err) {
    await session.abortTransaction();
    return res.status(500).json({ error: 'ACID credit top-up failed', details: err.message });
  } finally {
    session.endSession();
  }
};
