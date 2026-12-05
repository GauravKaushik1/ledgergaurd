const express = require('express')

const dotenv = require('dotenv')

const userRouter = require('./router/user.Router.js')

const app = express()

dotenv.config()

Object.keys(process.env).forEach((k) => {
  if (k.startsWith('TENANT_PUBKEY_')) {
    process.env[k] = process.env[k].replace(/\\n/g, '\n');
  }
});

const http = require('http');
const cors = require('cors');

// Named exports (use curly braces):
const { traceLogger } = require('./middlewares/traceLogger');
const { initSocketServer } = require('./sockets/ledgerSocket');
const { loginAndProvisionTenant } = require('./controllers/authController');

// Default Router exports (NO curly braces):
const billingRoutes = require('./routes/billingRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');

const server = http.createServer(app);

const port = process.env.PORT || 3000

app.get('/', (req,res) => {
    res.send('Hello World')
})
// Initialize RS256-authenticated Socket.io server
initSocketServer(server);

// Middleware & Route mounting:
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());
app.use(traceLogger); // <-- Must be a function, not an object

app.use('/api/users',userRouter)

app.post('/api/auth/login', loginAndProvisionTenant);
app.use('/api/billing', billingRoutes);     // <-- Line ~42: billingRoutes must be a Router function
app.use('/api/analytics', analyticsRoutes); // <-- analyticsRoutes must be a Router function

router.post(
  '/charge',
  verifyGatewayToken,       // 1. Verify RS256 JWT Identity
  attachTenantDB,           // 2. Switch to Isolated MongoDB Cluster
  verifyPayloadSignature,   // 3. Verify RSA-256 Payload Authenticity
  acquireIdempotencyLock,   // 4. Acquire Redis Distributed Lock
  billingController.processCharge // 5. Execute MongoDB ACID Transaction
);





app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`)
})
