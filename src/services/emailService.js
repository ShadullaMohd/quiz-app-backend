const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  service: 'gmail', // Or use 'host' and 'port' for other providers
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS // App Password, not login password
  }
});

exports.sendOTPEmail = async (to, otp) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to,
    subject: 'Your Quiz App Verification Code',
    text: `Your OTP code is: ${otp}. It expires in 10 minutes.`,
    html: `<div style="font-family: Arial, sans-serif; padding: 20px;">
             <h2>Quiz App Verification</h2>
             <p>Your OTP code is:</p>
             <h1 style="color: #4A90E2; letter-spacing: 5px;">${otp}</h1>
             <p>This code expires in 10 minutes.</p>
           </div>`
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Email sent to ${to}`);
    return true;
  } catch (error) {
    console.error('Email send error:', error);
    return false;
  }
};
