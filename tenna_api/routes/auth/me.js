const express = require('express');
const { authenticate } = require('../../middleware/auth');
const router = express.Router();

router.get('/auth/me', authenticate, (req, res) => res.json(req.user));

module.exports = router;