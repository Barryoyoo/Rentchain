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

module.exports = {
  sendEmail,
  sendApprovalEmail,
  SUPPORT_EMAIL
};
