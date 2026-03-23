module.exports = {
  id: 2,
  name: 'WelcomeTemplate',
  subject: 'Welcome to {{companyName}}',
  htmlContent: `
    <div style="font-family: Arial, sans-serif; padding: 20px;">
      <h1>Welcome {{name}}!</h1>
      <p>We are happy to have you at {{companyName}}.</p>
      <p>Your joining date is {{joiningDate}}.</p>
    </div>
  `,
  textContent: `
Welcome {{name}}!
We are happy to have you at {{companyName}}.
Your joining date is {{joiningDate}}.
  `,
};