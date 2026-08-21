const express = require('express');
const router = express.Router();

router.use(require('./subscribe'));
router.use(require('./health'));
router.use(require('./test-sms-get'));
router.use(require('./test-sms-post'));
router.use(require('./resolve-subdomain'));
router.use(require('./get-users'));
router.use(require('./get-user-by-id'));
router.use(require('./update-user-status'));
router.use(require('./update-user'));
router.use(require('./delete-user'));
router.use(require('./get-notifications'));
router.use(require('./mark-notification-read'));
router.use(require('./get-companies'));
router.use(require('./update-company-status'));
router.use(require('./get-billing-report'));
router.use(require('./approve-company-setup'));
router.use(require('./lead-inquiry'));
router.use(require('./get-agency-settings'));
router.use(require('./update-agency-settings'));
router.use(require('./get-system-settings'));
router.use(require('./update-system-settings'));
router.use(require('./get-audit-logs'));

module.exports = router;