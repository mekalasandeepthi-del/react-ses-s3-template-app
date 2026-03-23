import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';

const backendUrl = 'http://localhost:5000';

const fieldLabels = {
  name: 'Name',
  companyName: 'Company Name',
  invoiceNumber: 'Invoice Number',
  amount: 'Amount',
  dueDate: 'Due Date',
  joiningDate: 'Joining Date',
  resetLink: 'Reset Link',
  message: 'Message',
};

function App() {
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  const [newTemplate, setNewTemplate] = useState({
    name: '',
    subject: '',
    htmlContent: '',
    textContent: '',
  });

  const [isEditing, setIsEditing] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState(null);

  const [templateDrafts, setTemplateDrafts] = useState({});

  const [placeholderValues, setPlaceholderValues] = useState({});
  const [toEmail, setToEmail] = useState('');
  const [renderedSubject, setRenderedSubject] = useState('');
  const [renderedHtml, setRenderedHtml] = useState('');
  const [renderedText, setRenderedText] = useState('');
  const [emailMessage, setEmailMessage] = useState('');

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [versions, setVersions] = useState([]);
  const [uploadMessage, setUploadMessage] = useState('');

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      const response = await axios.get(`${backendUrl}/templates`);
      setTemplates(response.data || []);
    } catch (error) {
      console.error('Fetch templates error:', error);
    }
  };

  const placeholders = useMemo(() => {
    if (!selectedTemplate) return [];
    return selectedTemplate.placeholders || [];
  }, [selectedTemplate]);

  const getDefaultValuesForTemplate = (templateName, placeholderList) => {
    const initialValues = {};

    placeholderList.forEach((key) => {
      initialValues[key] = '';
    });

    if (templateName === 'InvoiceTemplate') {
      initialValues.name = 'Sandeepthi';
      initialValues.companyName = 'Microsoft';
      initialValues.invoiceNumber = 'INV-1001';
      initialValues.amount = '₹5000';
      initialValues.dueDate = '20-04-2026';
    }

    if (templateName === 'WelcomeTemplate') {
      initialValues.name = 'Sandeepthi';
      initialValues.companyName = 'OpenAI';
      initialValues.joiningDate = '15-04-2026';
    }

    if (templateName === 'ResetPasswordTemplate') {
      initialValues.name = 'Sandeepthi';
      initialValues.resetLink = 'https://example.com/reset-password';
    }

    if (templateName === 'new_template') {
      initialValues.name = 'Sandeepthi';
      initialValues.companyName = 'OpenAI';
      initialValues.message = 'This is a custom email test';
    }

    return initialValues;
  };

  const loadTemplateState = (template) => {
    const savedDraft = templateDrafts[template.id];

    if (savedDraft) {
      setPlaceholderValues(savedDraft.placeholderValues || {});
      setRenderedSubject(savedDraft.renderedSubject || template.subject);
      setRenderedHtml(savedDraft.renderedHtml || template.htmlContent);
      setRenderedText(savedDraft.renderedText || template.textContent);
      setToEmail(savedDraft.toEmail || '');
      setSelectedFile(null);
      setUploadedFileName(savedDraft.uploadedFileName || '');
      setVersions(savedDraft.versions || []);
      setUploadMessage(savedDraft.uploadMessage || '');
      setEmailMessage(savedDraft.emailMessage || '');
    } else {
      const defaults = getDefaultValuesForTemplate(
        template.name,
        template.placeholders || []
      );

      setPlaceholderValues(defaults);
      setRenderedSubject(template.subject);
      setRenderedHtml(template.htmlContent);
      setRenderedText(template.textContent);
      setToEmail('');
      setSelectedFile(null);
      setUploadedFileName('');
      setVersions([]);
      setUploadMessage('');
      setEmailMessage('');
    }
  };

  const saveCurrentDraft = () => {
    if (!selectedTemplate) return;

    setTemplateDrafts((prev) => ({
      ...prev,
      [selectedTemplate.id]: {
        placeholderValues,
        renderedSubject,
        renderedHtml,
        renderedText,
        toEmail,
        uploadedFileName,
        versions,
        uploadMessage,
        emailMessage,
      },
    }));
  };

  useEffect(() => {
    const autoRender = async () => {
      if (!selectedTemplate) return;

      try {
        const response = await axios.post(`${backendUrl}/render-template`, {
          templateId: selectedTemplate.id,
          values: placeholderValues,
        });

        setRenderedSubject(response.data.subject);
        setRenderedHtml(response.data.html);
        setRenderedText(response.data.text);
      } catch (error) {
        console.error('Auto preview update error:', error);
      }
    };

    autoRender();
  }, [placeholderValues, selectedTemplate]);

  const resetTemplateForm = () => {
    setNewTemplate({
      name: '',
      subject: '',
      htmlContent: '',
      textContent: '',
    });
    setIsEditing(false);
    setEditingTemplateId(null);
  };

  const handlePlaceholderChange = (key, value) => {
    setPlaceholderValues((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleUseTemplate = (template) => {
    setSelectedTemplate(template);
    loadTemplateState(template);
  };

  const handleBack = () => {
    saveCurrentDraft();
    setSelectedTemplate(null);
  };

  const handleSendEmail = async () => {
  try {
    const endpoint = uploadedFileName
      ? `${backendUrl}/send-email-with-attachment`
      : `${backendUrl}/send-email`;

    const payload = uploadedFileName
      ? {
          toEmail,
          subject: renderedSubject,
          html: renderedHtml,
          text: renderedText,
          fileName: uploadedFileName,
        }
      : {
          toEmail,
          subject: renderedSubject,
          html: renderedHtml,
          text: renderedText,
        };

    const response = await axios.post(endpoint, payload);

    setEmailMessage(response.data.message);
    alert(response.data.message);
    saveCurrentDraft();
  } catch (error) {
    const msg =
      error.response?.data?.details ||
      error.response?.data?.error ||
      'Email sending failed';
    setEmailMessage(msg);
    alert(msg);
  }
};
  const handleFileChange = (e) => {
    setSelectedFile(e.target.files[0]);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setUploadMessage('Please select a file');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await axios.post(`${backendUrl}/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setUploadMessage(response.data.message);
      setUploadedFileName(response.data.fileName);
      fetchVersions(response.data.fileName);
    } catch (error) {
      setUploadMessage(
        error.response?.data?.details ||
          error.response?.data?.error ||
          'Upload failed'
      );
    }
  };

  const fetchVersions = async (fileName) => {
    try {
      const response = await axios.get(`${backendUrl}/versions/${fileName}`);
      setVersions(response.data.versions || []);
    } catch (error) {
      console.error('Fetch versions error:', error);
    }
  };

  const handleCreateTemplate = async () => {
    try {
      if (
        !newTemplate.name.trim() ||
        !newTemplate.subject.trim() ||
        !newTemplate.htmlContent.trim() ||
        !newTemplate.textContent.trim()
      ) {
        alert('Please fill all template fields');
        return;
      }

      const response = await axios.post(`${backendUrl}/templates`, newTemplate);

      alert(response.data.message || 'Template created successfully');
      resetTemplateForm();
      fetchTemplates();
    } catch (error) {
      alert(
        error.response?.data?.details ||
          error.response?.data?.error ||
          'Failed to create template'
      );
    }
  };

  const handleEditTemplate = (template) => {
    setIsEditing(true);
    setEditingTemplateId(template.id);
    setNewTemplate({
      name: template.name,
      subject: template.subject,
      htmlContent: template.htmlContent,
      textContent: template.textContent,
    });

    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: 'smooth',
    });
  };

  const handleUpdateTemplate = async () => {
    try {
      if (
        !newTemplate.name.trim() ||
        !newTemplate.subject.trim() ||
        !newTemplate.htmlContent.trim() ||
        !newTemplate.textContent.trim()
      ) {
        alert('Please fill all template fields');
        return;
      }

      const response = await axios.put(
        `${backendUrl}/templates/${editingTemplateId}`,
        newTemplate
      );

      alert(response.data.message || 'Template updated successfully');
      resetTemplateForm();
      fetchTemplates();
    } catch (error) {
      alert(
        error.response?.data?.details ||
          error.response?.data?.error ||
          'Failed to update template'
      );
    }
  };

  const handleDeleteTemplate = async (templateId) => {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this template?'
    );

    if (!confirmDelete) return;

    try {
      const response = await axios.delete(`${backendUrl}/templates/${templateId}`);
      alert(response.data.message || 'Template deleted successfully');
      fetchTemplates();

      if (editingTemplateId === templateId) {
        resetTemplateForm();
      }

      setTemplateDrafts((prev) => {
        const updated = { ...prev };
        delete updated[templateId];
        return updated;
      });
    } catch (error) {
      alert(
        error.response?.data?.details ||
          error.response?.data?.error ||
          'Failed to delete template'
      );
    }
  };

  const getDetailsSectionTitle = () => {
    if (!selectedTemplate) return 'Template Details';
    if (selectedTemplate.name === 'InvoiceTemplate') return 'Invoice Details';
    if (selectedTemplate.name === 'WelcomeTemplate') return 'Welcome Details';
    if (selectedTemplate.name === 'ResetPasswordTemplate') {
      return 'Reset Password Details';
    }
    return 'Template Details';
  };

  if (selectedTemplate) {
    return (
      <div style={styles.page}>
        <div style={styles.sendWrapper}>
          <button style={styles.backBtn} onClick={handleBack}>
            ← Back
          </button>

          <div style={styles.sendGrid}>
            <div style={styles.leftPanel}>
              <h2 style={styles.sectionTitle}>
                ✉ Send Email — {selectedTemplate.name}
              </h2>

              <input
                type="email"
                placeholder="To"
                value={toEmail}
                onChange={(e) => setToEmail(e.target.value)}
                style={styles.input}
              />

              <input
                type="text"
                value={renderedSubject}
                readOnly
                style={styles.input}
              />

              <div style={styles.card}>
                <h3 style={styles.smallTitle}>{getDetailsSectionTitle()}</h3>

                {placeholders.length > 0 ? (
                  placeholders.map((field) => (
                    <div key={field} style={{ marginBottom: 12 }}>
                      <label style={styles.label}>
                        {fieldLabels[field] || field}
                      </label>
                      <input
                        type="text"
                        value={placeholderValues[field] || ''}
                        onChange={(e) =>
                          handlePlaceholderChange(field, e.target.value)
                        }
                        style={styles.input}
                      />
                    </div>
                  ))
                ) : (
                  <p>No fields found</p>
                )}
              </div>

              <div style={styles.card}>
                <h3 style={styles.smallTitle}>Upload File to S3</h3>
                <div
                  style={{
                    display: 'flex',
                    gap: 10,
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  <input type="file" onChange={handleFileChange} />
                  <button style={styles.primaryBtn} onClick={handleUpload}>
                    Upload File
                  </button>
                </div>
                <p style={styles.successText}>{uploadMessage}</p>
              </div>

              <div style={styles.card}>
                <div style={styles.versionHeader}>
                  <h3 style={styles.smallTitle}>Version History</h3>
                  {uploadedFileName && (
                    <button
                      style={styles.secondaryBtn}
                      onClick={() => fetchVersions(uploadedFileName)}
                    >
                      Refresh Versions
                    </button>
                  )}
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.th}>File Name</th>
                        <th style={styles.th}>Version ID</th>
                        <th style={styles.th}>Latest</th>
                        <th style={styles.th}>Last Modified</th>
                        <th style={styles.th}>Size</th>
                      </tr>
                    </thead>
                    <tbody>
                      {versions.length > 0 ? (
                        versions.map((version, index) => (
                          <tr key={index}>
                            <td style={styles.td}>{version.key}</td>
                            <td style={styles.td}>{version.versionId}</td>
                            <td style={styles.td}>
                              {version.isLatest ? 'Yes' : 'No'}
                            </td>
                            <td style={styles.td}>
                              {new Date(version.lastModified).toLocaleString()}
                            </td>
                            <td style={styles.td}>{version.size}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td style={styles.td} colSpan="5">
                            No versions found
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <button style={styles.sendBtn} onClick={handleSendEmail}>
                Send Email ↥
              </button>

              <p style={styles.successText}>{emailMessage}</p>
            </div>

            <div style={styles.rightPanel}>
              <div style={styles.previewCard}>
                <h3 style={styles.previewTitle}>Preview</h3>
                <div
                  style={styles.previewBody}
                  dangerouslySetInnerHTML={{ __html: renderedHtml }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <div style={styles.dashboardCard}>
          <h1 style={styles.heading}>📁 Template Dashboard</h1>

          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>ID</th>
                <th style={styles.th}>Name</th>
                <th style={styles.th}>Use</th>
                <th style={styles.th}>Edit</th>
                <th style={styles.th}>Delete</th>
              </tr>
            </thead>
            <tbody>
              {templates.map((template) => (
                <tr key={template.id}>
                  <td style={styles.td}>{template.id}</td>
                  <td style={styles.td}>{template.name}</td>
                  <td style={styles.td}>
                    <button
                      style={styles.useBtn}
                      onClick={() => handleUseTemplate(template)}
                    >
                      Use
                    </button>
                  </td>
                  <td style={styles.td}>
                    <button
                      style={styles.editBtn}
                      onClick={() => handleEditTemplate(template)}
                    >
                      Edit
                    </button>
                  </td>
                  <td style={styles.td}>
                    <button
                      style={styles.deleteBtn}
                      onClick={() => handleDeleteTemplate(template.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={styles.formCard}>
          <h2 style={styles.sectionTitle}>
            {isEditing ? '✏ Edit Template' : '✨ Create New Template'}
          </h2>

          <label style={styles.label}>Template Name</label>
          <input
            type="text"
            style={styles.input}
            value={newTemplate.name}
            onChange={(e) =>
              setNewTemplate({ ...newTemplate, name: e.target.value })
            }
          />

          <label style={styles.label}>Subject</label>
          <input
            type="text"
            style={styles.input}
            value={newTemplate.subject}
            onChange={(e) =>
              setNewTemplate({ ...newTemplate, subject: e.target.value })
            }
          />

          <label style={styles.label}>HTML Content</label>
          <textarea
            rows="6"
            style={styles.textarea}
            value={newTemplate.htmlContent}
            onChange={(e) =>
              setNewTemplate({ ...newTemplate, htmlContent: e.target.value })
            }
          />

          <label style={styles.label}>Text Content</label>
          <textarea
            rows="4"
            style={styles.textarea}
            value={newTemplate.textContent}
            onChange={(e) =>
              setNewTemplate({ ...newTemplate, textContent: e.target.value })
            }
          />

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {isEditing ? (
              <>
                <button style={styles.createBtnHalf} onClick={handleUpdateTemplate}>
                  Update Template
                </button>
                <button style={styles.cancelBtn} onClick={resetTemplateForm}>
                  Cancel
                </button>
              </>
            ) : (
              <button style={styles.createBtn} onClick={handleCreateTemplate}>
                Create Template
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#f5f7fb',
    padding: '30px',
    fontFamily: 'Georgia, serif',
  },
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
  },
  dashboardCard: {
    background: '#fff',
    borderRadius: '16px',
    padding: '24px',
    boxShadow: '0 8px 24px rgba(0,0,0,0.06)',
    marginBottom: '30px',
  },
  heading: {
    textAlign: 'center',
    marginBottom: '24px',
    color: '#1b2a4a',
  },
  formCard: {
    background: '#fff',
    borderRadius: '16px',
    padding: '24px',
    boxShadow: '0 8px 24px rgba(0,0,0,0.06)',
  },
  sectionTitle: {
    color: '#1b2a4a',
    marginBottom: '20px',
  },
  label: {
    display: 'block',
    marginBottom: '8px',
    fontWeight: 'bold',
    color: '#222',
  },
  input: {
    width: '100%',
    padding: '12px',
    marginBottom: '18px',
    border: '1px solid #d0d7e2',
    borderRadius: '8px',
    fontSize: '14px',
    boxSizing: 'border-box',
  },
  textarea: {
    width: '100%',
    padding: '12px',
    marginBottom: '18px',
    border: '1px solid #d0d7e2',
    borderRadius: '8px',
    fontSize: '14px',
    boxSizing: 'border-box',
    resize: 'vertical',
  },
  createBtn: {
    width: '100%',
    background: '#0a45b5',
    color: '#fff',
    border: 'none',
    padding: '14px',
    borderRadius: '10px',
    cursor: 'pointer',
    fontWeight: 'bold',
  },
  createBtnHalf: {
    flex: 1,
    background: '#0a45b5',
    color: '#fff',
    border: 'none',
    padding: '14px',
    borderRadius: '10px',
    cursor: 'pointer',
    fontWeight: 'bold',
  },
  cancelBtn: {
    flex: 1,
    background: '#64748b',
    color: '#fff',
    border: 'none',
    padding: '14px',
    borderRadius: '10px',
    cursor: 'pointer',
    fontWeight: 'bold',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  th: {
    background: '#083b9a',
    color: '#fff',
    padding: '14px',
    border: '1px solid #dce3ef',
    textAlign: 'center',
  },
  td: {
    padding: '14px',
    border: '1px solid #e7edf5',
    textAlign: 'center',
    verticalAlign: 'top',
  },
  useBtn: {
    background: '#00a6d6',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    padding: '8px 14px',
    cursor: 'pointer',
  },
  editBtn: {
    background: '#d6a11a',
    color: '#222',
    border: 'none',
    borderRadius: '6px',
    padding: '8px 14px',
    cursor: 'pointer',
  },
  deleteBtn: {
    background: '#c9364f',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    padding: '8px 14px',
    cursor: 'pointer',
  },
  sendWrapper: {
    maxWidth: '1250px',
    margin: '0 auto',
  },
  backBtn: {
    background: '#e7eefc',
    border: 'none',
    padding: '10px 16px',
    borderRadius: '8px',
    cursor: 'pointer',
    marginBottom: '20px',
  },
  sendGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1.1fr',
    gap: '24px',
  },
  leftPanel: {
    background: '#fff',
    borderRadius: '16px',
    padding: '24px',
    boxShadow: '0 8px 24px rgba(0,0,0,0.06)',
  },
  rightPanel: {
    background: '#fff',
    borderRadius: '16px',
    padding: '24px',
    boxShadow: '0 8px 24px rgba(0,0,0,0.06)',
  },
  card: {
    background: '#f8fafc',
    border: '1px solid #e5ebf3',
    borderRadius: '12px',
    padding: '18px',
    marginBottom: '20px',
  },
  smallTitle: {
    marginTop: 0,
    color: '#1b2a4a',
  },
  primaryBtn: {
    background: '#0a45b5',
    color: '#fff',
    border: 'none',
    padding: '10px 16px',
    borderRadius: '8px',
    cursor: 'pointer',
  },
  secondaryBtn: {
    background: '#334155',
    color: '#fff',
    border: 'none',
    padding: '10px 16px',
    borderRadius: '8px',
    cursor: 'pointer',
  },
  sendBtn: {
    width: '100%',
    background: '#16a34a',
    color: '#fff',
    border: 'none',
    padding: '14px',
    borderRadius: '10px',
    cursor: 'pointer',
    fontWeight: 'bold',
    fontSize: '16px',
  },
  previewCard: {
    height: '100%',
  },
  previewTitle: {
    marginTop: 0,
    color: '#1b2a4a',
    marginBottom: '16px',
  },
  previewBody: {
    border: '1px solid #e5ebf3',
    borderRadius: '12px',
    padding: '20px',
    minHeight: '500px',
    background: '#fff',
    overflow: 'auto',
  },
  versionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '10px',
  },
  successText: {
    color: '#15803d',
    fontWeight: 'bold',
    marginTop: '10px',
  },
};

export default App;