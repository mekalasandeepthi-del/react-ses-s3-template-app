require('dotenv').config();

console.log('Loaded SES_FROM_EMAIL:', process.env.SES_FROM_EMAIL);

const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const {
  S3Client,
  PutObjectCommand,
  ListObjectVersionsCommand,
  GetObjectCommand,
} = require('@aws-sdk/client-s3');
const {
  SESClient,
  SendEmailCommand,
} = require('@aws-sdk/client-ses');

const invoiceTemplate = require('./templates/invoiceTemplate');
const newTemplate = require('./templates/newTemplate');
const welcomeTemplate = require('./templates/welcomeTemplate');
const resetPasswordTemplate = require('./templates/resetPasswordTemplate');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
});

const s3Client = new S3Client({
  region: process.env.AWS_REGION,
});

const sesClient = new SESClient({
  region: process.env.AWS_REGION,
});

// ADD THIS HERE
async function streamToBuffer(stream) {
  return await new Promise((resolve, reject) => {
    const chunks = [];
    stream.on('data', (chunk) => chunks.push(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolve(Buffer.concat(chunks)));
  });
}

const templatesFilePath = path.join(__dirname, 'templates.json');

const defaultTemplates = [
  invoiceTemplate,
  newTemplate,
  welcomeTemplate,
  resetPasswordTemplate,
];

function ensureTemplatesFile() {
  if (!fs.existsSync(templatesFilePath)) {
    fs.writeFileSync(
      templatesFilePath,
      JSON.stringify(defaultTemplates, null, 2),
      'utf-8'
    );
  }
}

function readTemplates() {
  ensureTemplatesFile();
  const content = fs.readFileSync(templatesFilePath, 'utf-8');
  return JSON.parse(content);
}

function saveTemplates(data) {
  fs.writeFileSync(templatesFilePath, JSON.stringify(data, null, 2), 'utf-8');
}

function extractPlaceholders(content) {
  const matches = content.match(/{{(.*?)}}/g) || [];
  return [...new Set(matches.map((m) => m.replace(/[{}]/g, '').trim()))];
}

function replacePlaceholders(content, values) {
  let result = content;
  Object.keys(values).forEach((key) => {
    const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
    result = result.replace(regex, values[key] || '');
  });
  return result;
}

function enrichTemplate(template) {
  return {
    ...template,
    placeholders: extractPlaceholders(
      `${template.subject} ${template.htmlContent} ${template.textContent}`
    ),
  };
}

app.get('/', (req, res) => {
  res.json({ message: 'Backend is running successfully' });
});

app.get('/templates', (req, res) => {
  try {
    const templates = readTemplates().map(enrichTemplate);
    res.json(templates);
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch templates',
      details: error.message,
    });
  }
});

app.post('/templates', (req, res) => {
  try {
    const { name, subject, htmlContent, textContent } = req.body;

    if (!name || !subject || !htmlContent || !textContent) {
      return res.status(400).json({
        error: 'name, subject, htmlContent and textContent are required',
      });
    }

    const templates = readTemplates();

    const newItem = {
      id: templates.length > 0 ? Math.max(...templates.map((t) => t.id)) + 1 : 0,
      name,
      subject,
      htmlContent,
      textContent,
    };

    templates.push(newItem);
    saveTemplates(templates);

    res.status(201).json({
      message: 'Template created successfully',
      template: enrichTemplate(newItem),
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to create template',
      details: error.message,
    });
  }
});

app.put('/templates/:id', (req, res) => {
  try {
    const templateId = Number(req.params.id);
    const { name, subject, htmlContent, textContent } = req.body;

    const templates = readTemplates();
    const index = templates.findIndex((t) => t.id === templateId);

    if (index === -1) {
      return res.status(404).json({ error: 'Template not found' });
    }

    templates[index] = {
      ...templates[index],
      name,
      subject,
      htmlContent,
      textContent,
    };

    saveTemplates(templates);

    res.json({
      message: 'Template updated successfully',
      template: enrichTemplate(templates[index]),
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to update template',
      details: error.message,
    });
  }
});

app.delete('/templates/:id', (req, res) => {
  try {
    const templateId = Number(req.params.id);
    const templates = readTemplates();
    const filtered = templates.filter((t) => t.id !== templateId);

    if (filtered.length === templates.length) {
      return res.status(404).json({ error: 'Template not found' });
    }

    saveTemplates(filtered);

    res.json({ message: 'Template deleted successfully' });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to delete template',
      details: error.message,
    });
  }
});

app.post('/render-template', (req, res) => {
  try {
    const { templateId, values } = req.body;
    const templates = readTemplates();
    const template = templates.find((t) => t.id === Number(templateId));

    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    const renderedSubject = replacePlaceholders(template.subject, values || {});
    const renderedHtml = replacePlaceholders(template.htmlContent, values || {});
    const renderedText = replacePlaceholders(template.textContent, values || {});

    res.json({
      subject: renderedSubject,
      html: renderedHtml,
      text: renderedText,
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to render template',
      details: error.message,
    });
  }
});

app.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const fileName = req.file.originalname;

    const command = new PutObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: fileName,
      Body: req.file.buffer,
      ContentType: req.file.mimetype,
    });

    await s3Client.send(command);

    res.json({
      message: 'File uploaded successfully',
      fileName,
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({
      error: 'Upload failed',
      details: error.message,
    });
  }
});

app.get('/versions/:fileName', async (req, res) => {
  try {
    const { fileName } = req.params;

    const command = new ListObjectVersionsCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Prefix: fileName,
    });

    const response = await s3Client.send(command);

    const versions = (response.Versions || [])
      .filter((item) => item.Key === fileName)
      .map((item) => ({
        key: item.Key,
        versionId: item.VersionId,
        isLatest: item.IsLatest,
        lastModified: item.LastModified,
        size: item.Size,
      }))
      .sort((a, b) => new Date(b.lastModified) - new Date(a.lastModified));

    res.json({ versions });
  } catch (error) {
    console.error('Versions error:', error);
    res.status(500).json({
      error: 'Failed to fetch versions',
      details: error.message,
    });
  }
});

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
app.post('/send-email-with-attachment', async (req, res) => {
  try {
    const { toEmail, subject, html, text, fileName } = req.body;

    if (!process.env.SES_FROM_EMAIL) {
      return res.status(500).json({
        error: 'SES_FROM_EMAIL is missing in backend .env',
      });
    }

    if (!toEmail || !subject || (!html && !text) || !fileName) {
      return res.status(400).json({
        error: 'toEmail, subject, email body and fileName are required',
      });
    }

    const fileCommand = new GetObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: fileName,
    });

    const s3Response = await s3Client.send(fileCommand);
    const fileBuffer = await streamToBuffer(s3Response.Body);

    const boundary = `NextPart_${Date.now()}`;

    const rawMessage = [
      `From: ${process.env.SES_FROM_EMAIL}`,
      `To: ${toEmail}`,
      `Subject: ${subject}`,
      'MIME-Version: 1.0',
      `Content-Type: multipart/mixed; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/html; charset=UTF-8',
      'Content-Transfer-Encoding: 7bit',
      '',
      html || '<p>No content</p>',
      '',
      `--${boundary}`,
      `Content-Type: application/octet-stream; name="${fileName}"`,
      `Content-Disposition: attachment; filename="${fileName}"`,
      'Content-Transfer-Encoding: base64',
      '',
      fileBuffer.toString('base64'),
      '',
      `--${boundary}--`,
    ].join('\n');

    const { SendRawEmailCommand } = require('@aws-sdk/client-ses');

    const command = new SendRawEmailCommand({
      RawMessage: {
        Data: Buffer.from(rawMessage),
      },
    });

    await sesClient.send(command);

    res.json({ message: 'Email sent successfully with attachment' });
  } catch (error) {
    console.error('SES attachment error:', error);
    res.status(500).json({
      error: 'Failed to send email with attachment',
      details: error.message,
    });
  }
});

ensureTemplatesFile();

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});