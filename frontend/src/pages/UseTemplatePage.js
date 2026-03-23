import React, { useEffect, useState } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";

function UseTemplatePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [template, setTemplate] = useState(null);
  const [recipientEmail, setRecipientEmail] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadMessage, setUploadMessage] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    invoiceNumber: "",
    amount: "",
    dueDate: "",
    resetLink: "",
  });

  useEffect(() => {
    axios
      .get(`http://localhost:5000/templates/${id}`)
      .then((response) => {
        setTemplate(response.data);
      })
      .catch((error) => {
        console.error("Error fetching template:", error);
      });
  }, [id]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleFileChange = (e) => {
    setSelectedFile(e.target.files[0]);
  };

  const handleFileUpload = async () => {
    if (!selectedFile) {
      setUploadMessage("Please select a file first");
      return;
    }

    const formDataToSend = new FormData();
    formDataToSend.append("file", selectedFile);

    try {
      const response = await axios.post(
        "http://localhost:5000/upload",
        formDataToSend,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setUploadMessage(response.data.message);
    } catch (error) {
      console.error("Error uploading file:", error);
      setUploadMessage("File upload failed");
    }
  };

  const replacePlaceholders = (content) => {
    let updatedContent = content;

    Object.keys(formData).forEach((key) => {
      const regex = new RegExp(`{{${key}}}`, "g");
      updatedContent = updatedContent.replace(regex, formData[key] || "");
    });

    return updatedContent;
  };

  if (!template) {
    return <p className="text-center mt-5">Loading template...</p>;
  }

  const previewHtml = replacePlaceholders(template.htmlContent);

  return (
    <div className="container mt-5">
      <button className="btn btn-secondary mb-3" onClick={() => navigate("/")}>
        Back
      </button>

      <div className="card shadow p-4">
        <h2 className="mb-4">Use Template: {template.name}</h2>

        <div className="mb-3">
          <label className="form-label">Recipient Email</label>
          <input
            type="email"
            className="form-control"
            placeholder="Enter recipient email"
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
          />
        </div>

        {template.name === "InvoiceTemplate" && (
          <>
            <div className="mb-3">
              <label className="form-label">Name</label>
              <input
                type="text"
                name="name"
                className="form-control"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter customer name"
              />
            </div>

            <div className="mb-3">
              <label className="form-label">Invoice Number</label>
              <input
                type="text"
                name="invoiceNumber"
                className="form-control"
                value={formData.invoiceNumber}
                onChange={handleChange}
                placeholder="Enter invoice number"
              />
            </div>

            <div className="mb-3">
              <label className="form-label">Amount</label>
              <input
                type="text"
                name="amount"
                className="form-control"
                value={formData.amount}
                onChange={handleChange}
                placeholder="Enter amount"
              />
            </div>

            <div className="mb-3">
              <label className="form-label">Due Date</label>
              <input
                type="text"
                name="dueDate"
                className="form-control"
                value={formData.dueDate}
                onChange={handleChange}
                placeholder="Enter due date"
              />
            </div>
          </>
        )}

        {template.name === "WelcomeTemplate" && (
          <div className="mb-3">
            <label className="form-label">Name</label>
            <input
              type="text"
              name="name"
              className="form-control"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter name"
            />
          </div>
        )}

        {template.name === "ResetPasswordTemplate" && (
          <>
            <div className="mb-3">
              <label className="form-label">Name</label>
              <input
                type="text"
                name="name"
                className="form-control"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter name"
              />
            </div>

            <div className="mb-3">
              <label className="form-label">Reset Link</label>
              <input
                type="text"
                name="resetLink"
                className="form-control"
                value={formData.resetLink}
                onChange={handleChange}
                placeholder="Enter reset link"
              />
            </div>
          </>
        )}

        {template.name === "NewTemplate" && (
          <div className="mb-3">
            <label className="form-label">Name</label>
            <input
              type="text"
              name="name"
              className="form-control"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter name"
            />
          </div>
        )}

        <div className="mb-3">
          <label className="form-label">Subject</label>
          <input
            type="text"
            className="form-control"
            value={template.subject}
            readOnly
          />
        </div>

        <div className="mb-3">
          <label className="form-label">Upload File</label>
          <input
            type="file"
            className="form-control"
            onChange={handleFileChange}
          />
        </div>

        <button className="btn btn-primary mb-3" onClick={handleFileUpload}>
          Upload File
        </button>

        {uploadMessage && (
          <div className="alert alert-info" role="alert">
            {uploadMessage}
          </div>
        )}

        <div className="mt-4">
          <h4>Email Preview</h4>
          <div
            className="border p-3 rounded bg-light"
            dangerouslySetInnerHTML={{ __html: previewHtml }}
          />
        </div>

        <button className="btn btn-success mt-4">Send Email</button>
      </div>
    </div>
  );
}

export default UseTemplatePage;