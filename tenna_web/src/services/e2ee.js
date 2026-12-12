/**
 * End-to-End Encryption (E2EE) Cryptographic Engine
 * Uses the Web Cryptography API (SubtleCrypto) for zero-knowledge client-side encryption.
 * Algorithm: AES-256-GCM with PBKDF2 100,000 iterations & SHA-256 key derivation.
 */

const ENCRYPTION_ALGORITHM = 'AES-GCM';
const KEY_DERIVATION_ALGORITHM = 'PBKDF2';
const HASH_ALGORITHM = 'SHA-256';
const ITERATIONS = 100000;
const KEY_LENGTH = 256;

/**
 * Convert string to Uint8Array buffer
 */
const strToBuffer = (str) => new TextEncoder().encode(str);

/**
 * Convert buffer to string
 */
const bufferToStr = (buf) => new TextDecoder().decode(buf);

/**
 * Convert ArrayBuffer to Hex String
 */
export const bufferToHex = (buf) => {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
};

/**
 * Convert Hex String to Uint8Array
 */
export const hexToBuffer = (hex) => {
  const bytes = new Uint8Array(Math.ceil(hex.length / 2));
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return bytes;
};

/**
 * Derive a 256-bit AES-GCM CryptoKey from a user passphrase / biometric secret and salt
 */
export const deriveKey = async (passphrase, saltBuffer) => {
  const passwordKey = await window.crypto.subtle.importKey(
    'raw',
    strToBuffer(passphrase),
    { name: KEY_DERIVATION_ALGORITHM },
    false,
    ['deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: KEY_DERIVATION_ALGORITHM,
      salt: saltBuffer,
      iterations: ITERATIONS,
      hash: HASH_ALGORITHM,
    },
    passwordKey,
    { name: ENCRYPTION_ALGORITHM, length: KEY_LENGTH },
    false,
    ['encrypt', 'decrypt']
  );
};

/**
 * Encrypt a plaintext string or JSON payload using AES-256-GCM
 * Returns an E2EE payload { ciphertext, iv, salt, algorithm: 'AES-256-GCM' }
 */
export const encryptPayload = async (data, passphrase) => {
  const plaintext = typeof data === 'string' ? data : JSON.stringify(data);
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12)); // 96-bit IV standard for GCM

  const key = await deriveKey(passphrase, salt);

  const encryptedBuffer = await window.crypto.subtle.encrypt(
    {
      name: ENCRYPTION_ALGORITHM,
      iv: iv,
    },
    key,
    strToBuffer(plaintext)
  );

  return {
    ciphertext: bufferToHex(encryptedBuffer),
    iv: bufferToHex(iv),
    salt: bufferToHex(salt),
    algorithm: 'AES-256-GCM',
    timestamp: new Date().toISOString(),
    is_e2ee: true,
  };
};

/**
 * Decrypt an E2EE payload using AES-256-GCM
 */
export const decryptPayload = async (e2eePackage, passphrase) => {
  if (!e2eePackage || !e2eePackage.ciphertext || !e2eePackage.iv || !e2eePackage.salt) {
    throw new Error('Invalid E2EE package structure');
  }

  const salt = hexToBuffer(e2eePackage.salt);
  const iv = hexToBuffer(e2eePackage.iv);
  const ciphertext = hexToBuffer(e2eePackage.ciphertext);

  const key = await deriveKey(passphrase, salt);

  const decryptedBuffer = await window.crypto.subtle.decrypt(
    {
      name: ENCRYPTION_ALGORITHM,
      iv: iv,
    },
    key,
    ciphertext
  );

  const decryptedText = bufferToStr(decryptedBuffer);

  try {
    return JSON.parse(decryptedText);
  } catch {
    return decryptedText;
  }
};

/**
 * Generate a Cryptographic Key Pair (ECDH / P-256) for asymmetric messaging exchange
 */
export const generateAsymmetricKeyPair = async () => {
  return window.crypto.subtle.generateKey(
    {
      name: 'ECDH',
      namedCurve: 'P-256',
    },
    true,
    ['deriveKey', 'deriveBits']
  );
};
