const express = require('express');
const router = express.Router();

router.use(require('./create'));
router.use(require('./get-all'));
router.use(require('./get-by-token'));
router.use(require('./get-public-all'));
router.use(require('./get-public-by-id'));
router.use(require('./create-public-inquiry'));
router.use(require('./get-inquiries'));
router.use(require('./update-inquiry-status'));
router.use(require('./update'));
router.use(require('./delete'));
router.use(require('./submit-verification'));
router.use(require('./get-verifications'));
router.use(require('./approve-verification'));
router.use(require('./reject-verification'));
router.use(require('./upload'));

module.exports = router;