const nodemailer = require('nodemailer');

let transport;

const getTransport = () => {
  if (transport) return transport;

  if (process.env.SMTP_HOST) {
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } else {
    transport = {
      sendMail: async (options) => {
        console.log('[MAIL] sendMail called with:', {
          to: options.to,
          subject: options.subject,
        });
        return Promise.resolve();
      },
    };
  }

  return transport;
};

exports.sendWelcomeEmail = async (to, name) => {
  const transporter = getTransport();
  const mailOptions = {
    from: process.env.MAIL_FROM || 'no-reply@example.com',
    to,
    subject: 'Welcome to Mission Advanced',
    text: `Hi ${name || 'there'}, welcome to Mission Advanced!`,
  };

  await transporter.sendMail(mailOptions);
};
