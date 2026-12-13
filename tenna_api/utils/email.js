const nodemailer = require('nodemailer');
const axios = require('axios');
const logger = require('./logger');

const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'support@tenna.co.ke';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

const { emailBreaker } = require('./circuitBreaker');

const sendEmail = async ({ to, subject, html, text, attachments }) => {
  if (!to) return null;
  const fromEmail = process.env.EMAIL_FROM || process.env.EMAIL_USER || SUPPORT_EMAIL;

  return emailBreaker.execute(async () => {
    // Prefer HTTPS email API (Resend) when configured — works on Google Cloud even when SMTP ports are blocked
    if (process.env.RESEND_API_KEY) {
      const resp = await axios.post(
        'https://api.resend.com/emails',
        {
          from: `Tenna Kenya <${fromEmail}>`,
          to: Array.isArray(to) ? to : [to],
          subject,
          html: html || undefined,
          text: text || undefined,
        },
        {
          headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
          timeout: 10000,
        }
      );
      logger.info(`Email dispatched via Resend to ${to}: ${resp.data?.id || 'ok'}`);
      return resp.data;
    }

    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      logger.warn(`[Email] Skipping email to ${to}: EMAIL_USER / EMAIL_PASS not configured.`);
      return null;
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: parseInt(process.env.SMTP_PORT, 10) || 587,
      secure: String(process.env.SMTP_PORT) === "465",
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const info = await transporter.sendMail({
      from: `"Tenna Kenya" <${fromEmail}>`,
      to,
      subject,
      text,
      html,
      attachments: attachments || []
    });
    logger.info(`Email successfully dispatched to ${to}: ${info.messageId}`);
    return info;
  }, async (fallbackErr) => {
    logger.error(`[Email Fallback] Failed sending email to ${to}: ${fallbackErr.message}`);
    return null;
  });
};

const sendNotificationEmail = async ({ to, subject, badge = 'Notification', title, message, ctaText, ctaPath }) => {
  if (!to) return null;
  const actionUrl = ctaPath ? `${FRONTEND_URL.replace(/\/$/, '')}${ctaPath}` : null;
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f7f9f7; color: #121614; margin: 0; padding: 24px; }
        .card { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8e4; }
        .header { background: #141A17; padding: 26px 24px; text-align: center; }
        .content { padding: 30px 26px; }
        .badge { display: inline-block; background: #EAF3EE; color: #1E3A2F; font-weight: 700; font-size: 12px; padding: 6px 12px; border-radius: 8px; border: 1px solid #D0DDD5; margin-bottom: 16px; }
        .cta { display: inline-block; margin-top: 18px; background: #141A17; color: #ffffff !important; text-decoration: none; font-weight: 700; font-size: 13px; padding: 11px 20px; border-radius: 10px; }
        .footer { text-align: center; padding: 18px; color: #8C9B93; font-size: 11px; border-top: 1px solid #e2e8e4; background: #fbfcfb; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="header">
          <h1 style="color: #F0F5F2; margin: 0; font-size: 22px; font-weight: 800;">Tenna Kenya</h1>
          <p style="color: #A3C9B6; margin: 4px 0 0 0; font-size: 11px; text-transform: uppercase; letter-spacing: 1px;">Verified Real Estate OS</p>
        </div>
        <div class="content">
          <span class="badge">${badge}</span>
          <h2 style="margin-top: 0; font-size: 18px; color: #121614;">${title}</h2>
          <p style="font-size: 14px; line-height: 1.6; color: #4A5750;">${message}</p>
          ${actionUrl && ctaText ? `<a class="cta" href="${actionUrl}">${ctaText}</a>` : ''}
        </div>
        <div class="footer">
          &copy; ${new Date().getFullYear()} Tenna Kenya. Need help? Contact ${SUPPORT_EMAIL}
        </div>
      </div>
    </body>
    </html>
  `;
  return sendEmail({ to, subject, html });
};

const sendApprovalEmail = async (userEmail, userName) => {
  try {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f7f9f7; color: #121614; margin: 0; padding: 24px; }
          .card { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8e4; }
          .header { background: #141A17; padding: 28px 24px; text-align: center; }
          .header img { max-height: 48px; width: auto; }
          .content { padding: 32px 28px; }
          .badge { display: inline-block; background: #EAF3EE; color: #1E3A2F; font-weight: 700; font-size: 12px; padding: 6px 12px; border-radius: 8px; border: 1px solid #D0DDD5; margin-bottom: 16px; }
          .footer { text-align: center; padding: 20px; color: #8C9B93; font-size: 11px; border-top: 1px solid #e2e8e4; background: #fbfcfb; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="header">
            <h1 style="color: #F0F5F2; margin: 0; font-size: 22px; font-weight: 800;">Tenna Kenya</h1>
            <p style="color: #A3C9B6; margin: 4px 0 0 0; font-size: 11px; text-transform: uppercase; letter-spacing: 1px;">Verified Real Estate OS</p>
          </div>
          <div class="content">
            <span class="badge">✓ Account Approved</span>
            <h2 style="margin-top: 0; font-size: 18px; color: #121614;">Welcome, ${userName}!</h2>
            <p style="font-size: 14px; line-height: 1.6; color: #4A5750;">
              Your account has been officially verified and approved by the Tenna administration team. You can now access your portfolio, property management tools, and lease workflows.
            </p>
          </div>
          <div class="footer">
            &copy; ${new Date().getFullYear()} Tenna Kenya. Verified Property OS.
          </div>
        </div>
      </body>
      </html>
    `;

    await sendEmail({
      to: userEmail,
      subject: "Account Approved - Tenna Kenya",
      html
    });
    logger.info(`Approval email successfully sent to: ${userEmail}`);
  } catch (err) {
    logger.error(`Failed to send approval email: ${err.message}`);
  }
};

/**
 * Sends a rich booking confirmation email to the guest after manager approval
 */
const sendBookingConfirmationEmail = async ({ booking, property, manager }) => {
  if (!booking?.guest_email) {
    logger.info(`No guest email provided for booking ${booking?.booking_id}, skipping email dispatch.`);
    return;
  }

  const checkInFormatted = new Date(booking.check_in_date).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  const checkOutFormatted = new Date(booking.check_out_date).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  const formattedAmount = `KES ${Number(booking.total_amount || 0).toLocaleString()}`;
  const propertyTitle = property?.title || 'Tenna Verified Property';
  const propertyLocation = property?.location || 'Nairobi, Kenya';
  const managerName = manager?.name || property?.agent_name || 'Property Manager';
  const managerContact = manager?.email || property?.agent_email || property?.agent_phone || SUPPORT_EMAIL;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f7f9f7; color: #121614; margin: 0; padding: 24px; }
        .card { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8e4; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.04); }
        .header { background: #141A17; padding: 28px 24px; text-align: center; }
        .header h1 { margin: 0; color: #F0F5F2; font-size: 22px; font-weight: 800; }
        .header p { margin: 4px 0 0 0; color: #A3C9B6; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; }
        .content { padding: 30px 24px; }
        .badge { display: inline-block; background: #EAF3EE; color: #1E3A2F; font-weight: 700; font-size: 12px; padding: 6px 12px; border-radius: 8px; border: 1px solid #D0DDD5; margin-bottom: 16px; }
        .details-box { background: #F7F9F7; border: 1px solid #e2e8e4; border-radius: 12px; padding: 18px; margin: 20px 0; }
        .row { display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 13px; }
        .row:last-child { margin-bottom: 0; }
        .label { color: #637069; font-weight: 600; }
        .value { color: #121614; font-weight: 700; text-align: right; }
        .price-total { border-top: 1px dashed #D0DDD5; padding-top: 12px; margin-top: 12px; font-size: 15px; }
        .price-total .value { color: #1E3A2F; font-size: 18px; font-weight: 800; }
        .instructions { background: #EAF3EE; border-left: 3px solid #1E3A2F; padding: 14px; border-radius: 6px; font-size: 12px; color: #1E3A2F; margin-top: 18px; line-height: 1.5; }
        .footer { text-align: center; padding: 20px; color: #8C9B93; font-size: 11px; border-top: 1px solid #e2e8e4; background: #fafafa; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="header">
          <h1>Tenna Kenya</h1>
          <p>Verified Booking Confirmation</p>
        </div>
        <div class="content">
          <span class="badge">✓ Confirmed by Property Manager</span>
          <p style="font-size: 15px; line-height: 1.6; margin-top: 0; color: #121614;">
            Hello <strong>${booking.guest_name}</strong>,<br>
            Your reservation for <strong>${propertyTitle}</strong> is officially accepted and confirmed.
          </p>

          <div class="details-box">
            <div class="row">
              <span class="label">Booking Ref #</span>
              <span class="value">${booking.booking_id}</span>
            </div>
            <div class="row">
              <span class="label">Property & Unit</span>
              <span class="value">${propertyTitle} (Unit ${booking.room_number})</span>
            </div>
            <div class="row">
              <span class="label">Location</span>
              <span class="value">${propertyLocation}</span>
            </div>
            <div class="row">
              <span class="label">Check-in</span>
              <span class="value">${checkInFormatted} (from 2:00 PM)</span>
            </div>
            <div class="row">
              <span class="label">Check-out</span>
              <span class="value">${checkOutFormatted} (by 11:00 AM)</span>
            </div>
            <div class="row">
              <span class="label">Duration</span>
              <span class="value">${booking.nights} Night${booking.nights > 1 ? 's' : ''}</span>
            </div>
            <div class="row price-total">
              <span class="label">Total Amount</span>
              <span class="value">${formattedAmount}</span>
            </div>
          </div>

          <div class="instructions">
            <strong>Key Collection & Access:</strong><br>
            Your host <strong>${managerName}</strong> (${managerContact}) will contact you to coordinate access upon arrival.
          </div>

          <p style="font-size: 12px; color: #637069; margin-top: 20px; line-height: 1.5;">
            Questions or inquiries? Contact support at <a href="mailto:${SUPPORT_EMAIL}" style="color: #1E3A2F; text-decoration: none; font-weight: 700;">${SUPPORT_EMAIL}</a>.
          </p>
        </div>
        <div class="footer">
          &copy; ${new Date().getFullYear()} Tenna Kenya. Verified Real Estate Platform.
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    await sendEmail({
      to: booking.guest_email,
      subject: `Booking Confirmed: ${propertyTitle} (Unit ${booking.room_number}) - Tenna`,
      html
    });
    logger.info(`Booking confirmation email sent to guest: ${booking.guest_email}`);
  } catch (err) {
    logger.error(`Could not send booking confirmation email to ${booking.guest_email}: ${err.message}`);
  }
};

module.exports = {
  sendEmail,
  sendNotificationEmail,
  sendApprovalEmail,
  sendBookingConfirmationEmail,
  SUPPORT_EMAIL
};
