const crypto = require('crypto');

exports.verifyPayloadSignature = async (req, res, next) => {
  try {
    const signatureBase64 = req.headers['x-payload-signature'];
    const timestamp = req.headers['x-timestamp'];

    if (!signatureBase64 || !timestamp) {
      return res.status(401).json({ error: 'Missing RSA-256 cryptographic signature headers' });
    }

    // Block replay attacks older than 60 seconds
    if (Math.abs(Date.now() - Number(timestamp)) > 60000) {
      return res.status(408).json({ error: 'Payload timestamp expired (Replay protection)' });
    }

    // Fetch Tenant's registered RSA Public Key (from tenant config / env)
    const tenantPublicKey = process.env[`TENANT_PUBKEY_${req.tenantId.toUpperCase()}`];
    if (!tenantPublicKey) {
      return res.status(403).json({ error: 'No RSA public key registered for tenant' });
    }

    // Canonical string: timestamp + idempotencyKey + raw JSON body
    const canonicalPayload = `${timestamp}.${req.headers['x-idempotency-key']}.${JSON.stringify(req.body)}`;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(canonicalPayload);
    verifier.end();

    const isAuthentic = verifier.verify(tenantPublicKey, signatureBase64, 'base64');
    if (!isAuthentic) {
      return res.status(403).json({ error: 'RSA-256 Payload Signature Mismatch — Tampering Detected' });
    }

    next();
  } catch (err) {
    return res.status(400).json({ error: 'Cryptographic verification failure' });
  }
};
