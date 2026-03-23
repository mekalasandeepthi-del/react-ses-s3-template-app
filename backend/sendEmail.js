app.post('/send-email', async (req, res) => {
  try {
    const { toEmail, subject, html, text } = req.body;

    console.log('SES_FROM_EMAIL:', process.env.SES_FROM_EMAIL);

    if (!process.env.SES_FROM_EMAIL) {
      return res.status(500).json({
        error: 'SES_FROM_EMAIL is missing in backend .env',
      });
    }

    if (!toEmail || !subject || (!html && !text)) {
      return res.status(400).json({
        error: 'toEmail, subject and email body are required',
      });
    }

    const command = new SendEmailCommand({
      Source: process.env.SES_FROM_EMAIL,
      Destination: {
        ToAddresses: [toEmail],
      },
      Message: {
        Subject: {
          Data: subject,
        },
        Body: {
          Html: {
            Data: html || '<p>No content</p>',
          },
          Text: {
            Data: text || 'No content',
          },
        },
      },
    });

    await sesClient.send(command);

    res.json({ message: 'Email sent successfully' });
  } catch (error) {
    console.error('SES error:', error);
    res.status(500).json({
      error: 'Failed to send email',
      details: error.message,
    });
  }
});