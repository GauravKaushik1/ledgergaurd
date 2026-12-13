// 1. Force Google DNS (Must be the very first lines)
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const dotenv = require('dotenv');
dotenv.config();

// Normalize escaped newlines in .env PEM public keys BEFORE importing middlewares
Object.keys(process.env).forEach((k) => {
  if (k.startsWith('TENANT_PUBKEY_')) {
    process.env[k] = process.env[k].replace(/\\n/g, '\n');
  }
});

const http = require('http');
const express = require('express');
const cors = require('cors');

const { traceLogger } = require('./middlewares/traceLogger');
const { initSocketServer } = require('./sockets/ledgerSocket');
const { loginAndProvisionTenant, registerTenant } = require('./controllers/authController');

const billingRoutes = require('./routes/billingRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const userRouter = require('./router/user.Router.js');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const server = http.createServer(app);
const port = process.env.PORT || 5000;

// Initialize RS256-authenticated Socket.io server on the HTTP server
initSocketServer(server);

// Global Middlewares
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());
app.use(traceLogger);

// Add this near the top of server.js
const mongoose = require('mongoose');

// Connect to the Shared Admin DB (Metadata only)
// CORRECT:
mongoose.connect(process.env.BASE_MONGO_URI,{
  dbName: 'ledgerguard_admin'
})

// Healthcheck
app.get('/', (req, res) => {
  res.json({ service: 'LedgerGuard Zero-Knowledge Gateway', status: 'ONLINE' });
});

// Optional userRouter guard (mounts safely if exported properly)
if (typeof userRouter === 'function') {
  app.use('/api/users', userRouter);
}

// Auth + Multi-Tenant Protected Routes
app.post('/api/auth/register', registerTenant);
app.post('/api/auth/login', loginAndProvisionTenant);
app.use('/api/billing', billingRoutes);
app.use('/api/analytics', analyticsRoutes);
const invoiceRoutes = require('./routes/invoiceRoutes');
app.use('/api/invoices', invoiceRoutes);
app.use('/api/admin', adminRoutes);

// IMPORTANT: Use server.listen (NOT app.listen) so Socket.io works!
server.listen(port, () => {
  console.log(`LedgerGuard Gateway + Socket.io running on http://localhost:${port}`);
});
