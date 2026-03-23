module.exports = {
  id: 1,
  name: 'new_template',
  subject: 'Hello {{name}} from {{companyName}}',
  htmlContent: `
    <div style="font-family: Arial, sans-serif; padding: 20px;">
      <h2>Hello {{name}}</h2>
      <p>This is a custom email from <strong>{{companyName}}</strong>.</p>
      <p>{{message}}</p>
    </div>
  `,
  textContent: `
Hello {{name}},

This is a custom email from {{companyName}}.

{{message}}
  `,
};