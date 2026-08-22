const express = require('express');
const router = express.Router();

router.use(require('./create'));
router.use(require('./get-all'));
router.use(require('./get-me'));
router.use(require('./get-by-id'));
router.use(require('./update'));
router.use(require('./accept-agreement'));
router.use(require('./delete'));
router.use(require('./get-maintenance-me'));
router.use(require('./get-maintenance'));
router.use(require('./create-maintenance'));
router.use(require('./create-announcement'));
router.use(require('./get-announcements'));
router.use(require('./update-maintenance-status'));

module.exports = router;