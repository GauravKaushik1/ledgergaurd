function pemToArrayBuffer(pem) {
  const b64 = pem.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s+/g, '');
  const binary = window.atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

export async function signBillingPayload(privateKeyPem, idempotencyKey, bodyObj) {
  const timestamp = Date.now().toString();
  const canonical = `${timestamp}.${idempotencyKey}.${JSON.stringify(bodyObj)}`;

  const cryptoKey = await window.crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(privateKeyPem),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const encoded = new TextEncoder().encode(canonical);
  const signatureBuffer = await window.crypto.subtle.sign('RSASSA-PKCS1-v1_5', cryptoKey, encoded);
  const signatureBase64 = window.btoa(String.fromCharCode(...new Uint8Array(signatureBuffer)));

  return { timestamp, signatureBase64, traceId: crypto.randomUUID() };
}
