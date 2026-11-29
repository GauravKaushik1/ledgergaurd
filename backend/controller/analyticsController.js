exports.getUsageMetrics = async (req, res) => {
  try {
    const { scope = '7d' } = req.query; // '24h' | '7d' | '30d'
    const conn = req.dbConnection;
    const Ledger = conn.model('Ledger');
    const Account = conn.model('Account');

    const now = new Date();
    const scopeMap = {
      '24h': { start: new Date(now - 24 * 60 * 60 * 1000), format: '%Y-%m-%d %H:00' },
      '7d':  { start: new Date(now - 7 * 24 * 60 * 60 * 1000), format: '%Y-%m-%d' },
      '30d': { start: new Date(now - 30 * 24 * 60 * 60 * 1000), format: '%Y-%m-%d' }
    };

    const selected = scopeMap[scope] || scopeMap['7d'];

    // Run aggregation and account limit lookup in parallel on isolated tenant DB
    const [timeSeries, account] = await Promise.all([
      Ledger.aggregate([
        {
          $match: {
            status: 'COMPLETED',
            createdAt: { $gte: selected.start }
          }
        },
        {
          $group: {
            _id: {
              bucket: { $dateToString: { format: selected.format, date: '$createdAt' } },
              type: '$type'
            },
            totalCents: { $sum: '$amount' },
            txCount: { $sum: 1 }
          }
        },
        {
          $group: {
            _id: '$_id.bucket',
            debitCents: {
              $sum: { $cond: [{ $eq: ['$_id.type', 'DEBIT'] }, '$totalCents', 0] }
            },
            creditCents: {
              $sum: { $cond: [{ $eq: ['$_id.type', 'CREDIT'] }, '$totalCents', 0] }
            },
            transactions: { $sum: '$txCount' }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      Account.findOne().lean()
    ]);

    const totalExpenditureCents = timeSeries.reduce((acc, cur) => acc + cur.debitCents, 0);
    const spendingLimitCents = 500000; // Example $5,000.00 enterprise quota

    return res.status(200).json({
      tenantId: req.tenantId,
      scope,
      summary: {
        currentBalanceCents: account?.balance || 0,
        totalExpenditureCents,
        spendingLimitCents,
        utilizationPct: ((totalExpenditureCents / spendingLimitCents) * 100).toFixed(2)
      },
      series: timeSeries
    });
  } catch (err) {
    return res.status(500).json({ error: 'Analytics aggregation failed', details: err.message });
  }
};
