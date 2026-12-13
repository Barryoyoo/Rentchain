const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../db');
const logger = require('./logger');

const { sendEmail, sendNotificationEmail, sendApprovalEmail, sendBookingConfirmationEmail, SUPPORT_EMAIL } = require('./email');
const { sendSMS, normalizePhone, formatBillingMessage, SUPPORT_PHONE } = require('./sms');

const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-change-in-production';

const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(password, salt);
};

const verifyPassword = async (plainPassword, hashedPassword) => {
  return await bcrypt.compare(plainPassword, hashedPassword);
};

const createAccessToken = (userId, email, role, contextId = null) => {
  return jwt.sign({ sub: userId, email, role, type: "access", contextId }, JWT_SECRET, { expiresIn: '24h' });
};

const createRefreshToken = (userId) => {
  return jwt.sign({ sub: userId, type: "refresh" }, JWT_SECRET, { expiresIn: '7d' });
};

const generateReceiptNumber = () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `RC-${dateStr}-${uuidv4().slice(0, 8).toUpperCase()}`;
};

const generateBlockchainHash = () => `0x${uuidv4().replace(/-/g, '')}${uuidv4().replace(/-/g, '')}`.slice(0, 66);

const generateUUID = (prefix = '') => {
  const id = uuidv4().replace(/-/g, '').slice(0, 12);
  return prefix ? `${prefix}_${id}` : id;
};

const generateSubdomain = (name) => {
  return name.toLowerCase()
    .trim()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 20);
};

const updatePropertyStatus = async (property_id) => {
  if (!db) return;
  const propIdStr = String(property_id);
  const property = await db.collection('properties').findOne({ property_id: propIdStr });
  if (!property) return;

  let newStatus = 'available';
  if (['pending_review', 'unverified'].includes(property.status)) return;
  if (property.rooms && property.rooms.length > 0) {
    const hasVacantRooms = property.rooms.some(r => r.status === 'vacant');
    newStatus = hasVacantRooms ? 'available' : 'occupied';
  } else {
    const tenantCount = await db.collection('tenants').countDocuments({ property_id: propIdStr });
    newStatus = tenantCount > 0 ? 'occupied' : 'available';
  }

  if (property.status !== newStatus) {
    await db.collection('properties').updateOne(
      { property_id: propIdStr },
      { $set: { status: newStatus, updated_at: new Date() } }
    );
    try {
      const { cache } = require('./cache');
      cache.invalidatePrefix('public_prop:').catch(() => {});
    } catch {}
  }
};

const getCookieOptions = (maxAgeMs = 86400000, isHttpOnly = true) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const options = {
    httpOnly: isHttpOnly,
    secure: isProduction,
    sameSite: isProduction ? (process.env.COOKIE_SAMESITE || 'lax') : 'lax',
    maxAge: maxAgeMs,
    path: '/'
  };
  if (isProduction && process.env.COOKIE_DOMAIN) {
    options.domain = process.env.COOKIE_DOMAIN;
  }
  return options;
};

const getClearCookieOptions = (isHttpOnly = true) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const options = {
    httpOnly: isHttpOnly,
    secure: isProduction,
    sameSite: isProduction ? (process.env.COOKIE_SAMESITE || 'lax') : 'lax',
    path: '/'
  };
  if (isProduction && process.env.COOKIE_DOMAIN) {
    options.domain = process.env.COOKIE_DOMAIN;
  }
  return options;
};

module.exports = {
  JWT_SECRET,
  SUPPORT_EMAIL,
  SUPPORT_PHONE,
  hashPassword,
  verifyPassword,
  createAccessToken,
  createRefreshToken,
  generateReceiptNumber,
  generateBlockchainHash,
  generateUUID,
  generateSubdomain,
  updatePropertyStatus,
  sendEmail,
  sendNotificationEmail,
  sendApprovalEmail,
  sendBookingConfirmationEmail,
  normalizePhone,
  sendSMS,
  formatBillingMessage,
  getCookieOptions,
  getClearCookieOptions,
  logger
};
