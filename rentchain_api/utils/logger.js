const maskString = (str) => {
  if (typeof str !== 'string') return str;

  // Mask Emails: email@domain.com -> e***l@domain.com
  let result = str.replace(/([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, (match, emailPart, domainPart) => {
    if (emailPart.length <= 2) return `${emailPart[0] || ''}***@${domainPart}`;
    return `${emailPart[0]}***${emailPart[emailPart.length - 1]}@${domainPart}`;
  });

  // Mask Phone numbers: +254712345678 -> +254*****5678
  result = result.replace(/(\+?[0-9]{3})([0-9]{4,5})([0-9]{3,4})/g, (match, prefix, middle, suffix) => {
    return `${prefix}${'*'.repeat(middle.length)}${suffix}`;
  });

  return result;
};

const maskObject = (obj) => {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) return obj.map(maskObject);
  if (typeof obj === 'object') {
    const masked = {};
    for (const [key, value] of Object.entries(obj)) {
      const lowerKey = key.toLowerCase();
      if (['password', 'password_hash', 'totp_secret', 'pending_totp_secret', 'reset_token', 'reset_token_expires'].includes(lowerKey)) {
        masked[key] = '[SENSITIVE_CREDENTIAL_HIDDEN]';
      } else if (['email', 'phone', 'phone_number'].includes(lowerKey) && typeof value === 'string') {
        masked[key] = maskString(value);
      } else if (['name', 'full_name'].includes(lowerKey) && typeof value === 'string') {
        masked[key] = value.length <= 2 ? `${value[0] || ''}*` : `${value[0]}***${value[value.length - 1]}`;
      } else if (typeof value === 'object') {
        masked[key] = maskObject(value);
      } else if (typeof value === 'string') {
        masked[key] = maskString(value);
      } else {
        masked[key] = value;
      }
    }
    return masked;
  }
  return maskString(obj);
};

const formatMessage = (args) => {
  return args.map(arg => {
    if (typeof arg === 'object') return JSON.stringify(maskObject(arg));
    return maskString(String(arg));
  }).join(' ');
};

const logger = {
  info: (...args) => {
    console.log(`[INFO] [${new Date().toISOString()}] ${formatMessage(args)}`);
  },
  warn: (...args) => {
    console.warn(`[WARN] [${new Date().toISOString()}] ${formatMessage(args)}`);
  },
  error: (...args) => {
    console.error(`[ERROR] [${new Date().toISOString()}] ${formatMessage(args)}`);
  }
};

module.exports = logger;
