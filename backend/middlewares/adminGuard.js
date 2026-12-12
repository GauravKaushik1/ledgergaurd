const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

const PUBLIC_KEY = fs.readFileSync(path.join(__dirname, '../config/keys/public.pem'), 'utf8');

exports.verifyAdminToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing Admin Authorization Token' });
  }

  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, PUBLIC_KEY, { algorithms: ['RS256'] });

    if (decoded.role !== 'PLATFORM_ADMIN') {
      return res.status(403).json({ error: 'Insufficient privileges: Platform Admin required' });
    }

    req.admin = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired Admin signature' });
  }
};
