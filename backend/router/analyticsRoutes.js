const router = require('express').Router();
const { verifyGatewayToken } = require('../middlewares/authGateway');
const { attachTenantDB } = require('../middlewares/tenantResolver');
const { getUsageMetrics } = require('../controllers/analyticsController');

router.use(verifyGatewayToken, attachTenantDB);
router.get('/usage', getUsageMetrics);

module.exports = router;
