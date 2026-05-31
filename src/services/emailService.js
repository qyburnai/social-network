const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

const sendWelcomeEmail = async (email, username) => {
  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'noreply@socialnetwork.com',
      to: email,
      subject: 'Welcome to Social Network',
      html: `
        <h1>Welcome ${username}!</h1>
        <p>Thank you for joining our social network.</p>
        <p>Start connecting with friends and sharing your moments.</p>
      `
    });
    return true;
  } catch (error) {
    console.error('Error sending welcome email:', error);
    return false;
  }
};

const sendPasswordResetEmail = async (email, resetToken) => {
  try {
    const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;

    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'noreply@socialnetwork.com',
      to: email,
      subject: 'Password Reset Request',
      html: `
        <h1>Password Reset</h1>
        <p>You requested a password reset.</p>
        <p>Click the link below to reset your password:</p>
        <a href="${resetUrl}">${resetUrl}</a>
        <p>This link will expire in 1 hour.</p>
      `
    });
    return true;
  } catch (error) {
    console.error('Error sending password reset email:', error);
    return false;
  }
};

const sendNotificationEmail = async (email, username, notificationType, content) => {
  try {
    let subject = '';
    let message = '';

    switch (notificationType) {
      case 'friend_request':
        subject = 'New Friend Request';
        message = `${content.senderName} sent you a friend request.`;
        break;
      case 'post_like':
        subject = 'Someone liked your post';
        message = `${content.senderName} liked your post.`;
        break;
      case 'comment':
        subject = 'New comment on your post';
        message = `${content.senderName} commented on your post.`;
        break;
      default:
        subject = 'New Notification';
        message = 'You have a new notification.';
    }

    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'noreply@socialnetwork.com',
      to: email,
      subject,
      html: `
        <h1>Hi ${username},</h1>
        <p>${message}</p>
        <p><a href="${process.env.CLIENT_URL}">Visit Social Network</a></p>
      `
    });
    return true;
  } catch (error) {
    console.error('Error sending notification email:', error);
    return false;
  }
};

module.exports = {
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendNotificationEmail
};
