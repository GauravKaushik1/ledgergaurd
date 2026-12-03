const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const keysDir = path.join(__dirname, '../config/keys');
fs.mkdirSync(keysDir, { recursive: true });

function makePair() {
  return crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
  });
}

// 1. Gateway JWT Signing Keys
const gateway = makePair();
fs.writeFileSync(path.join(keysDir, 'private.pem'), gateway.privateKey);
fs.writeFileSync(path.join(keysDir, 'public.pem'), gateway.publicKey);

// 2. Tenant Payload Signing Keys (Zero-Knowledge Client Keys)
const alpha = makePair();
const beta = makePair();
fs.writeFileSync(path.join(keysDir, 'alpha_private.pem'), alpha.privateKey);
fs.writeFileSync(path.join(keysDir, 'beta_private.pem'), beta.privateKey);

const envContent = `PORT=5000
CLIENT_ORIGIN=http://localhost:5173
BASE_MONGO_URI=mongodb://127.0.0.1:27017
REDIS_URL=redis://127.0.0.1:6379
TENANT_PUBKEY_COMPANY_ALPHA="${alpha.publicKey.replace(/\n/g, '\\n')}"
TENANT_PUBKEY_COMPANY_BETA="${beta.publicKey.replace(/\n/g, '\\n')}"
`;

fs.writeFileSync(path.join(__dirname, '../.env'), envContent);
console.log('RSA-256 Gateway + Tenant keys and .env generated successfully.');
