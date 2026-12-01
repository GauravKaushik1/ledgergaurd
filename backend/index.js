const express = require('express')

const dotenv = require('dotenv')

const userRouter = require('./router/user.Router.js')

const app = express()

dotenv.config()

const port = process.env.PORT || 3000

app.get('/', (req,res) => {
    res.send('Hello World')
})

app.use('/api/users',userRouter)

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
