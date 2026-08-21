const express = require('express');
const router = express.Router();

router.use(require('./create'));
router.use(require('./get-all'));
router.use(require('./verify'));
router.use(require('./mpesa-callback'));
router.use(require('./tenant-pay'));
router.use(require('./tenant-get-all'));
router.use(require('./tenant-manual-pay'));
router.use(require('./send-bill'));
router.use(require('./superadmin-invoice'));

module.exports = router;