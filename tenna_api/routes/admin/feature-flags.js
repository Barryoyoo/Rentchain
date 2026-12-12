const express = require('express');
const { requireRole, getCurrentUser } = require('../../middleware/auth');
const { featureFlags } = require('../../utils/featureFlags');
const router = express.Router();

// Optional authentication helper
const optionalAuth = async (req, res, next) => {
  try {
    req.user = await getCurrentUser(req);
  } catch {
    req.user = null;
  }
  next();
};

/**
 * @openapi
 * /api/feature-flags:
 *   get:
 *     summary: Retrieve evaluated feature flags for the current client context
 *     tags: [Feature Flags]
 */
router.get('/feature-flags', optionalAuth, async (req, res) => {
  try {
    const context = {
      role: req.user?.role || 'guest',
      companyId: req.user?.company_id || req.headers['x-subdomain'] || null,
      userId: req.user?.user_id || null
    };

    const evaluated = await featureFlags.evaluateAll(context);
    res.json({ flags: evaluated, context: { role: context.role, company_id: context.companyId } });
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});

/**
 * @openapi
 * /api/admin/feature-flags:
 *   get:
 *     summary: Retrieve all feature flags configurations and targeted companies
 *     tags: [Admin, Feature Flags]
 *     security:
 *       - bearerAuth: []
 */
router.get('/admin/feature-flags', requireRole(['superadmin']), async (req, res) => {
  try {
    const flagsMap = await featureFlags.loadFlags();
    const result = Array.from(flagsMap.values());
    res.json({ data: result });
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});

/**
 * @openapi
 * /api/admin/feature-flags/{key}:
 *   put:
 *     summary: Update a feature flag status or targeting rules
 *     tags: [Admin, Feature Flags]
 *     security:
 *       - bearerAuth: []
 */
router.put('/admin/feature-flags/:key', requireRole(['superadmin']), async (req, res) => {
  try {
    const { key } = req.params;
    const { enabled, description, allowed_roles, allowed_companies, denied_companies } = req.body;

    const updates = {};
    if (typeof enabled === 'boolean') updates.enabled = enabled;
    if (description) updates.description = description;
    if (Array.isArray(allowed_roles)) updates.allowed_roles = allowed_roles;
    if (Array.isArray(allowed_companies)) updates.allowed_companies = allowed_companies;
    if (Array.isArray(denied_companies)) updates.denied_companies = denied_companies;

    const updated = await featureFlags.setFlag(key, updates);
    res.json({ message: `Feature flag '${key}' updated successfully`, flag: updated });
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});

module.exports = router;
