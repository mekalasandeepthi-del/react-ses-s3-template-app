module.exports = {
  id: 0,
  name: 'InvoiceTemplate',
  subject: 'Invoice #{{invoiceNumber}}: Microsoft Pending Payment',
  htmlContent: `
    <div style="font-family: Arial, sans-serif; padding: 20px; color: #222;">
      <div style="background: #1fa34a; color: white; padding: 20px; text-align: center; font-size: 30px; font-weight: bold; margin-bottom: 20px;">
        Invoice Summary
      </div>

      <p>Hello {{name}},</p>
      <p>
        Thank you for your continued partnership with {{companyName}}.
        Please find the details of your invoice below.
      </p>

      <table border="1" cellpadding="10" cellspacing="0" style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <tr>
          <td><strong>Invoice Number</strong></td>
          <td>{{invoiceNumber}}</td>
        </tr>
        <tr>
          <td><strong>Total Amount</strong></td>
          <td>{{amount}}</td>
        </tr>
        <tr>
          <td><strong>Due Date</strong></td>
          <td>{{dueDate}}</td>
        </tr>
      </table>

      <p>Please ensure payment is completed by the due date to avoid service interruption.</p>
      <p>If you have any questions regarding this invoice, please contact our billing department.</p>

      <p style="margin-top: 30px;">
        Regards,<br />
        <strong>Billing Department</strong><br />
        {{companyName}}
      </p>
    </div>
  `,
  textContent: `
Hello {{name}},

Thank you for your continued partnership with {{companyName}}.

Invoice Number: {{invoiceNumber}}
Total Amount: {{amount}}
Due Date: {{dueDate}}

Please complete payment before the due date.

Regards,
Billing Department
{{companyName}}
  `,
};