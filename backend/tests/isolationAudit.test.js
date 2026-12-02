require('dotenv').config();
const assert = require('assert');
const { getTenantConnection } = require('../config/dbPool');

async function runIsolationAndLoadAudit() {
  console.log('--- STARTING LEDGERGUARD ISOLATION & DB-SWITCHING AUDIT ---');

  // 1. Seed Isolated Tenants
  const connA = await getTenantConnection('company_alpha');
  const connB = await getTenantConnection('company_beta');

  assert.notStrictEqual(connA.name, connB.name, 'CRITICAL: Tenants share the same DB name!');

  const AccountA = connA.model('Account');
  const AccountB = connB.model('Account');
  const LedgerA = connA.model('Ledger');
  const LedgerB = connB.model('Ledger');

  await Promise.all([AccountA.deleteMany({}), AccountB.deleteMany({}), LedgerA.deleteMany({}), LedgerB.deleteMany({})]);

  const accA = await AccountA.create({ organizationName: 'Company Alpha', balance: 100000 });
  const accB = await AccountB.create({ organizationName: 'Company Beta', balance: 100000 });

  // 2. Mock Trace Test: 100 Interleaved Concurrent DB Switches Under Load
  const startLoad = process.hrtime.bigint();
  const tasks = Array.from({ length: 100 }, (_, i) => {
    const tenant = i % 2 === 0 ? 'company_alpha' : 'company_beta';
    const targetAcc = i % 2 === 0 ? accA._id : accB._id;

    return (async () => {
      const switchStart = process.hrtime.bigint();
      const activeConn = await getTenantConnection(tenant);
      const switchMs = Number(process.hrtime.bigint() - switchStart) / 1e6;

      const Ledger = activeConn.model('Ledger');
      await Ledger.create({
        idempotencyKey: `audit-key-${i}-${Date.now()}`,
        accountId: targetAcc,
        type: 'DEBIT',
        amount: 100,
        metadata: { tenantOwner: tenant }
      });

      return switchMs;
    })();
  });

  const latencies = await Promise.all(tasks);
  const totalLoadMs = Number(process.hrtime.bigint() - startLoad) / 1e6;
  const avgSwitchMs = (latencies.reduce((a, b) => a + b, 0) / latencies.length).toFixed(4);

  // 3. Prove Zero Cross-Tenant Leakage
  const leakedInA = await LedgerA.countDocuments({ 'metadata.tenantOwner': 'company_beta' });
  const leakedInB = await LedgerB.countDocuments({ 'metadata.tenantOwner': 'company_alpha' });
  const countA = await LedgerA.countDocuments();
  const countB = await LedgerB.countDocuments();

  assert.strictEqual(leakedInA, 0, 'BREACH: Company Beta data found in Company Alpha DB!');
  assert.strictEqual(leakedInB, 0, 'BREACH: Company Alpha data found in Company Beta DB!');
  assert.strictEqual(countA, 50);
  assert.strictEqual(countB, 50);

  // 4. Prove ACID Rollback on Simulated Mid-Flight Crash
  const session = await connA.startSession();
  session.startTransaction();
  try {
    await AccountA.updateOne({ _id: accA._id }, { $inc: { balance: -50000 } }).session(session);
    throw new Error('SIMULATED_NETWORK_TIMEOUT_MID_FLIGHT');
  } catch (_) {
    await session.abortTransaction();
  } finally {
    session.endSession();
  }

  const postCrashAccA = await AccountA.findById(accA._id);
  assert.strictEqual(postCrashAccA.balance, 100000, 'ACID FAILURE: Balance mutated despite rollback!');

  console.log(JSON.stringify({
    auditStatus: 'PASSED_ZERO_LEAKAGE',
    concurrentRequests: 100,
    avgConnectionSwitchMs: Number(avgSwitchMs),
    totalExecutionMs: Number(totalLoadMs.toFixed(2)),
    alphaRecords: countA,
    betaRecords: countB,
    crossTenantLeaks: leakedInA + leakedInB,
    acidRollbackVerified: true
  }, null, 2));

  process.exit(0);
}

runIsolationAndLoadAudit();
