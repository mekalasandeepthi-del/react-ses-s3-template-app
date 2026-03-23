module.exports = {
  id: 3,
  name: 'ResetPasswordTemplate',
  subject: 'Reset your password',
  htmlContent: `
    <div style="font-family: Arial, sans-serif; padding: 20px;">
      <h2>Password Reset Request</h2>
      <p>Hello {{name}},</p>
      <p>We received a request to reset your password.</p>
      <p>Click the link below to reset it:</p>
      <p>
        <a href="{{resetLink}}" target="_blank" rel="noreferrer">
          Reset Password
        </a>
      </p>
      <p>If you did not request this, please ignore this email.</p>
    </div>
  `,
  textContent: `
Hello {{name}},

We received a request to reset your password.

Reset here: {{resetLink}}

If you did not request this, please ignore this email.
  `,
};