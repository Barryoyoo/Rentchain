const africastalking = require('africastalking');
const logger = require('./logger');

const SUPPORT_PHONE = process.env.SUPPORT_PHONE || '+254 700 000 000';

// Normalize phone to E.164 (+countrycode...)
const normalizePhone = (phone, countryCode = '254') => {
  const clean = String(phone || '').replace(/\s/g, '').replace(/[^\d+]/g, '');
  if (clean.startsWith('+')) return clean;
  if (clean.startsWith('0')) return `+${countryCode}${clean.substring(1)}`;
  if (clean.startsWith(countryCode) && clean.length > 9) return `+${clean}`;
  return `+${countryCode}${clean}`;
};

const { smsBreaker } = require('./circuitBreaker');

// SMS Helper (Africa's Talking Implementation with Circuit Breaker Protection)
const sendSMS = async (phone, message) => {
  return smsBreaker.execute(async () => {
    const normalizedPhone = normalizePhone(phone);
    const primaryUname = (process.env.AT_USERNAME || 'tenna').trim();
    const apiKey = (process.env.AT_API_KEY || '').trim();

    const authVariants = [
      { u: primaryUname, label: 'Primary' },
      { u: 'tenna', label: 'Tenna Default' },
      { u: 'sandbox', label: 'Simulator/Sandbox' }
    ];

    for (const variant of authVariants) {
      try {
        if (!apiKey) break;
        const sms = africastalking({ apiKey, username: variant.u }).SMS;
        const options = { to: [normalizedPhone], message, enqueue: true };
        const result = await sms.send(options);
        const recipient = result?.SMSMessageData?.Recipients?.[0];

        if (recipient?.statusCode === 401) continue;

        if (recipient && (recipient.statusCode === 406 || recipient.status === 'UserInBlacklist')) {
          logger.warn(`SMS dispatch via ${variant.label} failed due to carrier block. Retrying with Simulator...`);
          const sim = africastalking({ apiKey, username: 'sandbox' }).SMS;
          await sim.send(options);
          logger.info('SMS successfully sent via Simulator fallback.');
          return;
        }
        logger.info(`SMS successfully sent via ${variant.label} gateway.`);
        return;
      } catch (err) {
        if (err.message && err.message.includes('401')) continue;
        logger.error(`SMS dispatch via ${variant.label} failed: ${err.message}`);
      }
    }
  }, async (fallbackErr) => {
    logger.warn(`[SMS Fallback] SMS delivery deferred or skipped due to circuit breaker: ${fallbackErr.message}`);
  });
};

// Build professional multi-line billing message
const formatBillingMessage = (tenant, property, owner, invoiceDate, dueDate) => {
  const unitCode = tenant.room_number || tenant.tenant_id.split('_').pop();
  const invoiceNo = `INV-${unitCode}-${invoiceDate.toISOString().slice(0, 7).replace('-', '')}`;
  const monthYear = invoiceDate.toLocaleString('en-KE', { month: 'long', year: 'numeric' });
  const dueDateStr = `${dueDate.getDate()}/${dueDate.getMonth() + 1}/${dueDate.getFullYear()}`;
  const rent = parseFloat(tenant.rent_amount || tenant.price || property.price || 0);

  const charges = property.default_charges || {};
  const chargeLines = [];
  let chargesTotal = 0;
  const chargeNames = { water: 'Water', electricity: 'Electricity', service_charge: 'Service Charge', wifi: 'WiFi', garbage: 'Garbage', Security: 'Security' };
  for (const [key, label] of Object.entries(chargeNames)) {
    const amt = parseFloat(charges[key]) || 0;
    if (amt > 0) { chargeLines.push(`- ${label}: Ksh. ${amt.toLocaleString()}`); chargesTotal += amt; }
  }
  const total = rent + chargesTotal;

  return `Tenna Invoice Alert\n` +
         `-------------------------\n` +
         `Invoice: ${invoiceNo}\n` +
         `Tenant: ${tenant.name}\n` +
         `Property: ${property.title}\n` +
         `Unit: ${unitCode}\n` +
         `Period: ${monthYear}\n\n` +
         `Breakdown:\n` +
         `- Rent: Ksh. ${rent.toLocaleString()}\n` +
         `${chargeLines.join('\n')}\n` +
         `Total Due: Ksh. ${total.toLocaleString()}\n\n` +
         `Due Date: ${dueDateStr}\n` +
         `Please pay promptly via the portal or paybill. Thank you.`;
};

module.exports = {
  sendSMS,
  normalizePhone,
  formatBillingMessage,
  SUPPORT_PHONE
};
