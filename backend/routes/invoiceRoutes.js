// backend/routes/invoiceRoutes.js
const router = require('express').Router();
const { verifyGatewayToken } = require('../middlewares/authGateway');
const { attachTenantDB } = require('../middlewares/tenantResolver');
const invoiceController = require('../controllers/invoiceController');

router.use(verifyGatewayToken, attachTenantDB);

router.get('/', invoiceController.listInvoices);
router.post('/generate', invoiceController.generateInvoice);
router.patch('/:invoiceId/status', invoiceController.updateInvoiceStatus);

module.exports = router;
