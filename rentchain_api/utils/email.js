const nodemailer = require('nodemailer');
const logger = require('./logger');

const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'support@rentchain.co.ke';

const sendEmail = async ({ to, subject, html, text, attachments }) => {
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_PORT === "465",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const info = await transporter.sendMail({
      from: `"RentChain Kenya" <${process.env.EMAIL_USER || SUPPORT_EMAIL}>`,
      to,
      subject,
      text,
      html,
      attachments: attachments || []
    });
    logger.info(`Email successfully dispatched: ${info.messageId}`);
    return info;
  } catch (err) {
    logger.error(`Failed to send email to ${to}: ${err.message}`);
    throw err;
  }
};

const sendApprovalEmail = async (userEmail, userName) => {
  try {
    await sendEmail({
      to: userEmail,
      subject: "Account Approved - RentChain Kenya",
      html: `<h3>Welcome to RentChain, ${userName}!</h3><p>Your agent account has been manually verified and approved by our administration team.</p><p>You can now safely log into your dashboard to set up your portfolio.</p>`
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
  const propertyTitle = property?.title || 'RentChain Verified Property';
  const propertyLocation = property?.location || 'Nairobi, Kenya';
  const managerName = manager?.name || property?.agent_name || 'Property Manager';
  const managerContact = manager?.email || property?.agent_email || property?.agent_phone || SUPPORT_EMAIL;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; color: #1e293b; margin: 0; padding: 24px; }
        .card { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 20px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05); }
        .header { background: #064e3b; padding: 36px 28px; text-align: center; color: #ffffff; }
        .header h1 { margin: 0 0 6px 0; font-size: 24px; font-weight: 900; letter-spacing: -0.5px; }
        .header p { margin: 0; color: #6ee7b7; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; }
        .content { padding: 32px 28px; }
        .badge { display: inline-block; background: #ecfdf5; color: #059669; font-weight: 800; font-size: 12px; padding: 6px 14px; border-radius: 9999px; border: 1px solid #a7f3d0; margin-bottom: 20px; }
        .details-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 22px; margin: 22px 0; }
        .row { display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 14px; }
        .row:last-child { margin-bottom: 0; }
        .label { color: #64748b; font-weight: 600; }
        .value { color: #0f172a; font-weight: 700; text-align: right; }
        .price-total { border-top: 2px dashed #cbd5e1; padding-top: 14px; margin-top: 14px; font-size: 16px; }
        .price-total .value { color: #059669; font-size: 20px; font-weight: 900; }
        .instructions { background: #ecfdf5; border-left: 4px solid #10b981; padding: 16px; border-radius: 8px; font-size: 13px; color: #065f46; margin-top: 20px; line-height: 1.5; }
        .footer { text-align: center; padding: 24px; color: #94a3b8; font-size: 12px; border-top: 1px solid #e2e8f0; background: #fafafa; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="header">
          <h1>Booking Confirmed</h1>
          <p>RentChain Verified Stay</p>
        </div>
        <div class="content">
          <span class="badge">✓ Approved by Property Manager</span>
          <p style="font-size: 16px; line-height: 1.6; margin-top: 0;">
            Hello <strong>${booking.guest_name}</strong>,<br>
            Great news! Your booking request for <strong>${propertyTitle}</strong> has been officially accepted and confirmed by the property management team.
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
              <span class="label">Check-in Date</span>
              <span class="value">${checkInFormatted} (from 2:00 PM)</span>
            </div>
            <div class="row">
              <span class="label">Check-out Date</span>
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
            <strong>Check-in & Key Collection:</strong><br>
            Your host <strong>${managerName}</strong> (${managerContact}) will contact you or assist with key collection and access codes upon arrival.
          </div>

          <p style="font-size: 13px; color: #64748b; margin-top: 24px; line-height: 1.5;">
            Need help or changes to your booking? Contact support at <a href="mailto:${SUPPORT_EMAIL}" style="color: #059669; text-decoration: none; font-weight: 700;">${SUPPORT_EMAIL}</a>.
          </p>
        </div>
        <div class="footer">
          &copy; ${new Date().getFullYear()} RentChain Kenya. All rights reserved.<br>
          Blockchain Verified Real Estate Management.
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    await sendEmail({
      to: booking.guest_email,
      subject: `Booking Confirmed: ${propertyTitle} (Unit ${booking.room_number}) - RentChain`,
      html
    });
    logger.info(`Booking confirmation email sent to guest: ${booking.guest_email}`);
  } catch (err) {
    logger.error(`Could not send booking confirmation email to ${booking.guest_email}: ${err.message}`);
  }
};

module.exports = {
  sendEmail,
  sendApprovalEmail,
  sendBookingConfirmationEmail,
  SUPPORT_EMAIL
};
