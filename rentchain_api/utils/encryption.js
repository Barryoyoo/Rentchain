const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY 
  ? Buffer.from(process.env.ENCRYPTION_KEY, 'hex') 
  : crypto.scryptSync(process.env.JWT_SECRET || 'rentchain-e2ee-secret-master-2026', 'salt_rc_e2ee', 32);

/**
 * Server-side Envelope Encryption for sensitive credentials & PII fields
 */
function encryptServerField(text) {
  if (!text) return text;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  
  let encrypted = cipher.update(String(text), 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');

  return `enc:${iv.toString('hex')}:${authTag}:${encrypted}`;
}

/**
 * Server-side Envelope Decryption
 */
function decryptServerField(encryptedPayload) {
  if (!encryptedPayload || !String(encryptedPayload).startsWith('enc:')) {
    return encryptedPayload;
  }

  try {
    const [, ivHex, authTagHex, encryptedHex] = encryptedPayload.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    
    const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error('[E2EE Decrypt Error]', err.message);
    return '*** ENCRYPTED ***';
  }
}

/**
 * Check if incoming payload is a Zero-Knowledge Client E2EE Package
 */
function isClientE2EEPackage(obj) {
  return obj && typeof obj === 'object' && obj.is_e2ee === true && Boolean(obj.ciphertext) && Boolean(obj.iv);
}

module.exports = {
  encryptServerField,
  decryptServerField,
  isClientE2EEPackage
};
