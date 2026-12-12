const { getRequestContext } = require('../middleware/requestTracing');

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

const writeLog = (level, ...args) => {
  const timestamp = new Date().toISOString();
  let ctx = null;
  try {
    ctx = getRequestContext();
  } catch {}

  const requestId = ctx?.requestId || null;
  const userId = ctx?.userId || null;
  const message = formatMessage(args);

  // Production or JSON mode: emit structured JSON for Datadog, Loki, AWS CloudWatch
  if (process.env.LOG_FORMAT === 'json') {
    const payload = {
      timestamp,
      level,
      message,
      ...(requestId && { requestId }),
      ...(userId && { userId }),
      ...(ctx?.ip && { ip: ctx.ip })
    };
    process.stdout.write(JSON.stringify(payload) + '\n');
    return;
  }

  // Development/Human-readable mode
  const reqTag = requestId ? ` [${requestId}]` : '';
  const userTag = userId ? ` [usr:${userId}]` : '';
  const prefix = `[${level.toUpperCase()}] [${timestamp}]${reqTag}${userTag}`;

  if (level === 'error') {
    console.error(`${prefix} ${message}`);
  } else if (level === 'warn') {
    console.warn(`${prefix} ${message}`);
  } else {
    console.log(`${prefix} ${message}`);
  }
};

const logger = {
  debug: (...args) => {
    if (process.env.DEBUG || process.env.NODE_ENV === 'development') {
      writeLog('debug', ...args);
    }
  },
  info: (...args) => writeLog('info', ...args),
  warn: (...args) => writeLog('warn', ...args),
  error: (...args) => writeLog('error', ...args),
  maskObject,
  maskString
};

module.exports = logger;
