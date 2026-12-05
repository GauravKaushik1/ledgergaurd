const crypto = require('crypto');

exports.traceLogger = (req, res, next) => {
  const traceId = req.headers['x-trace-id'] || crypto.randomUUID();
  const start = process.hrtime.bigint();

  req.traceId = traceId;
  res.setHeader('x-trace-id', traceId);

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      traceId,
      tenantHash: req.tenantId
        ? crypto.createHash('sha256').update(req.tenantId).digest('hex').slice(0, 12)
        : 'unauthenticated',
      method: req.method,
      route: req.originalUrl,
      statusCode: res.statusCode,
      latencyMs: durationMs.toFixed(2)
    }));
  });

  next();
};
