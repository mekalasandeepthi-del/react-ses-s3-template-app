import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

function TemplateDashboard() {
  const navigate = useNavigate();

  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [htmlContent, setHtmlContent] = useState("");
  const [textContent, setTextContent] = useState("");
  const [message, setMessage] = useState("");

  const [editId, setEditId] = useState(null);

  const fetchTemplates = () => {
    axios
      .get("http://localhost:5000/templates")
      .then((response) => {
        setTemplates(response.data);
        setLoading(false);
      })
      .catch((error) => {
        console.error("Error fetching templates:", error);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const resetForm = () => {
    setName("");
    setSubject("");
    setHtmlContent("");
    setTextContent("");
    setEditId(null);
  };

  const handleCreateOrUpdateTemplate = async () => {
    try {
      if (editId) {
        const response = await axios.put(
          `http://localhost:5000/templates/${editId}`,
          {
            name,
            subject,
            htmlContent,
            textContent,
          }
        );
        setMessage(response.data.message);
      } else {
        const response = await axios.post("http://localhost:5000/templates", {
          name,
          subject,
          htmlContent,
          textContent,
        });
        setMessage(response.data.message);
      }

      resetForm();
      fetchTemplates();
    } catch (error) {
      console.error("Error saving template:", error);
      setMessage("Failed to save template");
    }
  };

  const handleDeleteTemplate = async (id) => {
    try {
      const response = await axios.delete(
        `http://localhost:5000/templates/${id}`
      );
      setMessage(response.data.message);
      fetchTemplates();
    } catch (error) {
      console.error("Error deleting template:", error);
      setMessage("Failed to delete template");
    }
  };

  const handleEditTemplate = async (id) => {
    try {
      const response = await axios.get(`http://localhost:5000/templates/${id}`);
      const template = response.data;

      setName(template.name);
      setSubject(template.subject);
      setHtmlContent(template.htmlContent);
      setTextContent(template.textContent);
      setEditId(template.id);
    } catch (error) {
      console.error("Error fetching template for edit:", error);
      setMessage("Failed to load template for edit");
    }
  };

  return (
    <div className="container mt-5">
      <h1 className="text-center mb-4">Template Dashboard</h1>

      {message && (
        <div className="alert alert-info text-center" role="alert">
          {message}
        </div>
      )}

      {loading ? (
        <p className="text-center">Loading templates...</p>
      ) : (
        <>
          <div className="card shadow p-3">
            <table className="table table-bordered table-hover text-center align-middle">
              <thead className="table-primary">
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Use</th>
                  <th>Edit</th>
                  <th>Delete</th>
                </tr>
              </thead>
              <tbody>
                {templates.length > 0 ? (
                  templates.map((template) => (
                    <tr key={template.id}>
                      <td>{template.id}</td>
                      <td>{template.name}</td>
                      <td>
                        <button
                          className="btn btn-success btn-sm"
                          onClick={() => navigate(`/use-template/${template.id}`)}
                        >
                          Use
                        </button>
                      </td>
                      <td>
                        <button
                          className="btn btn-warning btn-sm"
                          onClick={() => handleEditTemplate(template.id)}
                        >
                          Edit
                        </button>
                      </td>
                      <td>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteTemplate(template.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5">No templates found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="card shadow p-4 mt-4">
            <h3 className="mb-3">
              {editId ? "Edit Template" : "Create New Template"}
            </h3>

            <div className="mb-3">
              <label className="form-label">Template Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="Enter template name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="mb-3">
              <label className="form-label">Subject</label>
              <input
                type="text"
                className="form-control"
                placeholder="Enter subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>

            <div className="mb-3">
              <label className="form-label">HTML Content</label>
              <textarea
                className="form-control"
                rows="4"
                placeholder="Enter HTML content"
                value={htmlContent}
                onChange={(e) => setHtmlContent(e.target.value)}
              ></textarea>
            </div>

            <div className="mb-3">
              <label className="form-label">Text Content</label>
              <textarea
                className="form-control"
                rows="3"
                placeholder="Enter text content"
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
              ></textarea>
            </div>

            <button
              className={`btn ${editId ? "btn-warning" : "btn-primary"}`}
              onClick={handleCreateOrUpdateTemplate}
            >
              {editId ? "Update Template" : "Create Template"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default TemplateDashboard;