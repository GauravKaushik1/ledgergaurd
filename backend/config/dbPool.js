const mongoose = require('mongoose');
const AccountSchema = require('../models/AccountSchema');
const LedgerSchema = require('../models/LedgerSchema');

const InvoiceSchema = require('../models/InvoiceSchema'); 


const connectionPool = new Map();

/**
 * Dynamically boots or reuses an isolated MongoDB connection per tenant
 */
const getTenantConnection = async (tenantId) => {
  // 1. Return cached connection if active
  if (connectionPool.has(tenantId)) {
    const conn = connectionPool.get(tenantId);
    if (conn.readyState === 1) return conn;
  }

  // 2. Define the Isolated Database Name
  const dbName = `ledgerguard_${tenantId}`;

  try {
    // 3. Create Connection using 'dbName' option (Safe for Atlas URIs)
    const connection = await mongoose.createConnection(process.env.BASE_MONGO_URI, {
      dbName: dbName, // <--- FIX: Switch DB without breaking the URI string
      maxPoolSize: 10,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 5000,
    }).asPromise();

    // 4. Attach Models to this specific connection
    connection.model('Account', AccountSchema);
    connection.model('Ledger', LedgerSchema);
connection.model('Invoice', InvoiceSchema);

    // 5. Cache and Return
    connectionPool.set(tenantId, connection);
    console.log(`[Pool] Connected to isolated DB: ${dbName}`);
    return connection;

  } catch (err) {
    console.error(`[Pool] Failed to connect to ${dbName}:`, err.message);
    throw err;
  }
};

const getPoolStatus = () => {
  const active = [];
  for (const [tenantId, conn] of connectionPool.entries()) {
    active.push({
      tenantId,
      dbName: conn.name,
      readyState: conn.readyState === 1 ? 'CONNECTED' : 'DISCONNECTED'
    });
  }
  return active;
}


const evictTenantConnection = async (tenantId) => {
  if (connectionPool.has(tenantId)) {
    const conn = connectionPool.get(tenantId);
    await conn.close();
    connectionPool.delete(tenantId);
    return true;
  }
  return false;
};


module.exports = { getTenantConnection, getPoolStatus, evictTenantConnection };
