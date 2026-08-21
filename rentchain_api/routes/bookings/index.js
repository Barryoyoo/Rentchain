const express = require('express');
const router = express.Router();

router.use(require('./create'));
router.use(require('./check-availability'));
router.use(require('./get-all'));
router.use(require('./get-by-id'));
router.use(require('./confirm'));
router.use(require('./cancel'));

module.exports = router;
