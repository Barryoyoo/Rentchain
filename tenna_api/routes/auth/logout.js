const express = require('express');
const { getClearCookieOptions } = require('../../utils/helpers');
const router = express.Router();

router.post('/auth/logout', (req, res) => {
  const clearOpts = getClearCookieOptions(true);
  res.clearCookie('access_token', clearOpts);
  res.clearCookie('refresh_token', clearOpts);
  res.clearCookie('active_profile', getClearCookieOptions(false));
  res.json({ message: 'Logged out successfully' });
});

module.exports = router;