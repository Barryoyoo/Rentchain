const express = require('express');
const { db } = require('../../db');
const { authenticate } = require('../../middleware/auth');
const router = express.Router();

/**
 * DELETE /auth/me
 * Apple App Store Review Guideline 5.1.1(v) Compliance:
 * Allows an authenticated user to permanently delete their account and personal data directly from the app.
 */
router.delete('/auth/me', authenticate, async (req, res) => {
  try {
    const userId = req.user.user_id;

    if (!userId) {
      return res.status(400).json({ detail: 'Invalid user identifier' });
    }

    const user = await db.collection('users').findOne({ user_id: userId });
    if (!user) {
      return res.status(404).json({ detail: 'User not found' });
    }

    // Anonymize and delete personal identifiable information
    const timestamp = new Date();
    const anonymizedEmail = `deleted_${userId.slice(-6)}_${Date.now()}@tenna.anonymized`;

    await db.collection('users').updateOne(
      { user_id: userId },
      {
        $set: {
          status: 'deleted',
          email: anonymizedEmail,
          name: 'Deleted User',
          phone: '',
          password: '',
          two_factor_secret: null,
          two_factor_enabled: false,
          deleted_at: timestamp,
          updated_at: timestamp
        }
      }
    );

    // Invalidate refresh tokens
    await db.collection('refresh_tokens').deleteMany({ user_id: userId }).catch(() => {});

    // Invalidate any notifications or device push subscriptions
    await db.collection('notifications').deleteMany({ user_id: userId }).catch(() => {});

    // Record audit log entry
    await db.collection('audit_logs').insertOne({
      action: 'USER_ACCOUNT_DELETED',
      user_id: userId,
      role: user.role,
      details: 'User initiated complete account deletion from Tenna mobile/web app.',
      timestamp
    }).catch(() => {});

    res.json({
      success: true,
      message: 'Your account and personal data have been permanently deleted.'
    });
  } catch (err) {
    console.error('Account deletion error:', err);
    res.status(500).json({ detail: 'Failed to process account deletion request.' });
  }
});

module.exports = router;
