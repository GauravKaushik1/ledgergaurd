const dotenv = require('dotenv');
dotenv.config();

const crypto = require('crypto');
const mongoose = require('mongoose');
const TenantRegistry = require('../models/TenantRegistry');
const { getTenantConnection } = require('../config/dbPool');

const SUB_TENANTS = [
  'client-acme-prod',
  'client-stark-ai',
  'client-wayne-cloud',
  'client-umbrella-bio',
  'client-cyberdyne-ops'
];

const DESCRIPTIONS = {
  DEBIT: [
    'GPU Cluster Compute Metering',
    'Zero-Knowledge API Gateway Calls',
    'Isolated Storage Snapshot',
    'High-Throughput Webhook Relay'
  ],
  CREDIT: [
    'Enterprise Retainer Top-Up',
    'Automated Quota Replenishment'
  ]
};

async function seedTenantData(tenantIdArg) {
  try {
    // 1. Connect to Admin Registry on Atlas
    await mongoose.connect(process.env.BASE_MONGO_URI, {
      dbName: 'ledgerguard_admin'
    });
    console.log('Connected to Atlas Admin Registry.');

    // 2. Find target tenant(s)
    const query = tenantIdArg ? { tenantId: tenantIdArg } : {};
    const tenants = await TenantRegistry.find(query);

    if (tenants.length === 0) {
      console.error('No registered tenants found! Register a tenant in the UI first.');
      process.exit(1);
    }

    for (const tenant of tenants) {
      console.log(`\nSeeding isolated Atlas DB for: ${tenant.organizationName} (${tenant.tenantId})...`);
      const conn = await getTenantConnection(tenant.tenantId);
      const Account = conn.model('Account');
      const Ledger = conn.model('Ledger');

      // Ensure Account exists
      let account = await Account.findOne();
      if (!account) {
        account = await Account.create({
          organizationName: tenant.organizationName,
          balance: 500000, // $5,000.00 base
          currency: 'USD'
        });
      }

      // Optional: Clear old demo ledger entries so chart looks clean
      await Ledger.deleteMany({});

      const entries = [];
      let netDelta = 0;
      const now = Date.now();

      // Generate ~90 transactions spread across the last 30 days (including last 24h)
      for (let i = 0; i < 90; i++) {
        // Bias more points into the last 7 days & 24 hours so all 3 chart tabs look rich
        let hoursAgo;
        if (i < 20) {
          hoursAgo = Math.floor(Math.random() * 24); // Last 24h (hourly buckets)
        } else if (i < 55) {
          hoursAgo = Math.floor(Math.random() * 24 * 7); // Last 7d
        } else {
          hoursAgo = Math.floor(Math.random() * 24 * 30); // Last 30d
        }

        const timestamp = new Date(now - hoursAgo * 60 * 60 * 1000);
        const isCredit = i % 6 === 0; // 1 top-up every 6 debits
        const type = isCredit ? 'CREDIT' : 'DEBIT';

        // Amounts between $15.00 (1500c) and $180.00 (18000c)
        const amount = isCredit
          ? Math.floor(Math.random() * 30000) + 15000
          : Math.floor(Math.random() * 14000) + 1500;

        const customerRef = SUB_TENANTS[Math.floor(Math.random() * SUB_TENANTS.length)];
        const descList = DESCRIPTIONS[type];
        const description = descList[Math.floor(Math.random() * descList.length)];

        netDelta += isCredit ? amount : -amount;

        entries.push({
          idempotencyKey: `seed-${crypto.randomUUID()}`,
          accountId: account._id,
          type,
          amount,
          status: 'COMPLETED',
          metadata: {
            customerRef,
            description
          },
          createdAt: timestamp,
          updatedAt: timestamp
        });
      }

      // Add 2 rolled-back fault examples for the Live Ledger Table
      entries.push({
        idempotencyKey: `fault-${crypto.randomUUID()}`,
        accountId: account._id,
        type: 'DEBIT',
        amount: 9500,
        status: 'ROLLED_BACK',
        metadata: {
          customerRef: 'client-stark-ai',
          description: 'Simulated Network Drop (Rolled Back)'
        },
        createdAt: new Date(now - 2 * 60 * 60 * 1000),
        updatedAt: new Date(now - 2 * 60 * 60 * 1000)
      });

      // Bulk insert into Atlas
      await Ledger.insertMany(entries);

      // Keep account balance positive & accurate
      account.balance = Math.max(250000 + netDelta, 125000);
      await account.save();

      console.log(`Inserted ${entries.length} ledger records into ledgerguard_${tenant.tenantId}`);
      console.log(`Updated Account Balance: $${(account.balance / 100).toFixed(2)}`);
    }

    console.log('\nSeeding complete! Refresh your React Dashboard to view the charts.');
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed:', err);
    process.exit(1);
  }
}

// Pass optional tenantId via CLI: node scripts/seedChartData.js acme-corp-1a2b
seedTenantData(process.argv[2]);
