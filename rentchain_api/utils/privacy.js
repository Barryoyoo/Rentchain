/**
 * PII Masking Utilities for Tenant and Client Data Privacy
 */

const maskNationalId = (idNumber) => {
  if (!idNumber) return '—';
  const clean = String(idNumber).trim();
  if (clean.length <= 4) return '****';
  return `${clean.slice(0, 2)}${'*'.repeat(Math.max(2, clean.length - 4))}${clean.slice(-2)}`;
};

const maskPhoneNumber = (phone) => {
  if (!phone) return '—';
  const clean = String(phone).trim().replace(/\s+/g, '');
  if (clean.length <= 6) return '*******';
  const start = clean.slice(0, 4); // e.g. +254 or 0712
  const end = clean.slice(-3);     // e.g. 502
  return `${start} *** *** ${end}`;
};

const maskEmail = (email) => {
  if (!email || !email.includes('@')) return '—';
  const [user, domain] = email.split('@');
  if (user.length <= 2) return `*@${domain}`;
  const maskedUser = `${user[0]}${'*'.repeat(Math.min(5, user.length - 2))}${user[user.length - 1]}`;
  return `${maskedUser}@${domain}`;
};

const maskBankOrMpesaAcc = (accountNumber) => {
  if (!accountNumber) return '—';
  const clean = String(accountNumber).trim();
  if (clean.length <= 4) return '****';
  return `ACC-***${clean.slice(-4)}`;
};

module.exports = {
  maskNationalId,
  maskPhoneNumber,
  maskEmail,
  maskBankOrMpesaAcc
};
