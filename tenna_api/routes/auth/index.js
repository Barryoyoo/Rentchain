const express = require('express');
const router = express.Router();

router.use(require('./register-landlord'));
router.use(require('./register'));
router.use(require('./login'));
router.use(require('./login-2fa'));
router.use(require('./logout'));
router.use(require('./refresh'));
router.use(require('./change-password'));
router.use(require('./forgot-password'));
router.use(require('./reset-password'));
router.use(require('./me'));
router.use(require('./delete-me'));
router.use(require('./two-factor-setup'));
router.use(require('./two-factor-verify'));
router.use(require('./two-factor-disable'));

module.exports = router;