const express = require('express');
const router = express.Router();

router.use(require('./dashboard'));
router.use(require('./property-analytics'));

module.exports = router;