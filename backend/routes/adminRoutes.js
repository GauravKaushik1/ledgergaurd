// backend/routes/adminRoutes.js
const router = require('express').Router();
const { verifyAdminToken } = require('../middlewares/adminGuard');
const adminController = require('../controllers/adminController');

// Public Admin Auth
router.post('/login', adminController.adminLogin);

// Protected Super-Admin Endpoints
router.use(verifyAdminToken);
router.get('/overview', adminController.getPlatformOverview);
router.patch('/tenants/:tenantId/status', adminController.toggleTenantStatus);
router.post('/tenants/:tenantId/credit', adminController.creditTenantBalance);

module.exports = router;
