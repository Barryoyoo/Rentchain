const jwt = require('jsonwebtoken');
const { db } = require('../db');
const { JWT_SECRET, generateUUID } = require('../utils/helpers');

const getCurrentUser = async (req) => {
  let token = req.cookies.access_token;
  if (!token && req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.slice(7);
  }
  if (!token) throw new Error('Not authenticated');

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (payload.type !== 'access') throw new Error('Invalid token type');

    const user = await db.collection('users').findOne(
      { user_id: payload.sub },
      { projection: { _id: 0, password_hash: 0, totp_secret: 0 } }
    );
    if (!user) throw new Error('User not found');
    if (user.status === 'frozen') throw new Error('Account is frozen');
    if (user.status === 'deleted') throw new Error('Account has been deleted');
    
    user.context_id = payload.contextId; // Attach selected profile context ID
    return user;
  } catch (error) {
    if (error.name === 'TokenExpiredError') throw new Error('Token expired');
    throw new Error('Invalid token');
  }
};

const authenticate = async (req, res, next) => {
  try {
    req.user = await getCurrentUser(req);
    try {
      const { setRequestContextUser } = require('./requestTracing');
      setRequestContextUser(req.user.user_id, req.user.company_id);
    } catch {}
    next();
  } catch (error) {
    res.status(401).json({ detail: error.message });
  }
};

const requireRole = (allowedRoles) => async (req, res, next) => {
  try {
    const user = await getCurrentUser(req);
    try {
      const { setRequestContextUser } = require('./requestTracing');
      setRequestContextUser(user.user_id, user.company_id);
    } catch {}
    // Superadmin bypasses normal role checks for admin roles
    if (user.role === 'superadmin' || allowedRoles.includes(user.role)) {
      req.user = user;
      return next();
    }
    return res.status(403).json({ detail: 'Insufficient permissions' });
  } catch (error) {
    res.status(401).json({ detail: error.message });
  }
};

const logAudit = async (userId, userEmail, action, resourceType, resourceId = null, details = {}, ipAddress = null) => {
  let companyId = null;
  if (db && userId) {
    const user = await db.collection('users').findOne({ user_id: userId });
    if (user) companyId = user.company_id;
  }
  await db.collection('audit_logs').insertOne({
    log_id: `log_${generateUUID()}`,
    user_id: userId,
    company_id: companyId,
    user_email: userEmail,
    action,
    resource_type: resourceType,
    resource_id: resourceId,
    details: details || {},
    ip_address: ipAddress,
    created_at: new Date()
  });
};

const getAgentPropertyIds = async (req) => {
  if (req.user.role === 'admin') return null;
  const props = await db.collection('properties').find({ owner_id: req.user.user_id }).toArray();
  return props.map(p => p.property_id);
};

async function getTenantForUser(user) {
  if (user.context_id) {
    const t = await db.collection('tenants').findOne({ tenant_id: user.context_id });
    if (t) return t;
  }
  const acc = await db.collection('tenant_accounts').findOne({ user_id: user.user_id });
  if (acc) return await db.collection('tenants').findOne({ tenant_id: acc.tenant_id });
  return await db.collection('tenants').findOne({ email: user.email });
}

// Anti-IDOR Middleware: Property Resource Authorization
const validatePropertyOwnership = (paramName = 'id') => async (req, res, next) => {
  try {
    const propertyId = req.params[paramName] || req.body.property_id;
    if (!propertyId) return next();

    // Superadmins have universal access
    if (req.user.role === 'superadmin') return next();

    const property = await db.collection('properties').findOne({ property_id: propertyId });
    if (!property) {
      return res.status(404).json({ detail: 'Property not found' });
    }

    // Ownership check (Landlord / Listing Agent)
    if (property.owner_id && property.owner_id !== req.user.user_id && req.user.role !== 'admin') {
      return res.status(403).json({ detail: 'Anti-IDOR Violation: You do not have permission to access or mutate this property resource' });
    }

    req.targetProperty = property;
    next();
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
};

// Anti-IDOR Middleware: Tenant Resource Authorization
const validateTenantOwnership = (paramName = 'id') => async (req, res, next) => {
  try {
    const tenantId = req.params[paramName] || req.body.tenant_id;
    if (!tenantId) return next();

    if (req.user.role === 'superadmin') return next();

    const tenant = await db.collection('tenants').findOne({ tenant_id: tenantId });
    if (!tenant) {
      return res.status(404).json({ detail: 'Tenant record not found' });
    }

    // Check if user is the tenant themselves
    const isSelf = tenant.email === req.user.email || tenant.phone_number === req.user.phone_number || tenant.user_id === req.user.user_id;
    
    // Check if user is the landlord of the property
    let isLandlord = false;
    if (tenant.property_id) {
      const property = await db.collection('properties').findOne({ property_id: tenant.property_id });
      if (property && property.owner_id === req.user.user_id) {
        isLandlord = true;
      }
    }

    if (!isSelf && !isLandlord && req.user.role !== 'admin') {
      return res.status(403).json({ detail: 'Anti-IDOR Violation: Access to this tenant record is forbidden' });
    }

    req.targetTenant = tenant;
    next();
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
};

module.exports = {
  getCurrentUser,
  authenticate,
  requireRole,
  logAudit,
  getAgentPropertyIds,
  getTenantForUser,
  validatePropertyOwnership,
  validateTenantOwnership
};
