import React, { useState } from 'react';

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    companyId: '',
    email: '',
    subject: 'Technical Support',
    message: '',
  });

  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="contact-page">
      {/* Header Banner */}
      <header className="contact-hero">
        <span className="contact-pill">Enterprise Support & Inquiries</span>
        <h1>Contact Us</h1>
        <p className="contact-subtitle">
          Have questions about multi-tenant isolation, billing ledgers, or onboarding your
          organization? Reach out directly.
        </p>
      </header>

      {/* Main Content */}
      <main className="contact-container">
        <div className="contact-grid">
          {/* Left Column: Direct Contact Info */}
          <aside className="contact-info-card">
            <h2>Get in Touch</h2>
            <p className="info-intro">
              Connect with our engineering and support lead for LedgerGuard deployment, API access,
              or enterprise queries.
            </p>

            <div className="info-list">
              <div className="info-item">
                <span className="info-label">Contact Person</span>
                <p className="info-value">Gaurav Kaushik</p>
              </div>

              <div className="info-item">
                <span className="info-label">Email</span>
                <a href="mailto:gauravkaushik1999gko@gmail.com" className="info-link">
                  gauravkaushik1999gko@gmail.com
                </a>
              </div>

              <div className="info-item">
                <span className="info-label">Location</span>
                <p className="info-value">Rohtak, Haryana, India</p>
              </div>
            </div>

            <div className="security-note">
              <strong>Security Notice:</strong> Never share private RSA-256 keys or database
              credentials in support messages.
            </div>
          </aside>

          {/* Right Column: Contact Form */}
          <section className="contact-form-card">
            {submitted ? (
              <div className="success-box">
                <div className="success-icon">✓</div>
                <h3>Message Sent</h3>
                <p>
                  Thank you, <strong>{formData.name || 'there'}</strong>. Your inquiry has been
                  logged and Gaurav Kaushik will respond to{' '}
                  <strong>{formData.email}</strong> shortly.
                </p>
                <button
                  type="button"
                  className="reset-btn"
                  onClick={() => {
                    setSubmitted(false);
                    setFormData({
                      name: '',
                      companyId: '',
                      email: '',
                      subject: 'Technical Support',
                      message: '',
                    });
                  }}
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form className="contact-form" onSubmit={handleSubmit}>
                <h2>Send a Message</h2>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="name">Full Name</label>
                    <input
                      id="name"
                      type="text"
                      name="name"
                      placeholder="Enter your name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="companyId">Company ID (Optional)</label>
                    <input
                      id="companyId"
                      type="text"
                      name="companyId"
                      placeholder="e.g., ORG-1042"
                      value={formData.companyId}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="email">Work Email</label>
                    <input
                      id="email"
                      type="email"
                      name="email"
                      placeholder="you@company.com"
                      value={formData.email}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="subject">Inquiry Type</label>
                    <select
                      id="subject"
                      name="subject"
                      value={formData.subject}
                      onChange={handleChange}
                    >
                      <option value="Technical Support">Technical Support</option>
                      <option value="Tenant Onboarding">Tenant Onboarding</option>
                      <option value="Billing & Ledger Inquiry">Billing & Ledger Inquiry</option>
                      <option value="Security & RSA-256 Setup">Security & RSA-256 Setup</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="message">Message</label>
                  <textarea
                    id="message"
                    name="message"
                    rows="5"
                    placeholder="Describe your question or issue..."
                    value={formData.message}
                    onChange={handleChange}
                    required
                  />
                </div>

                <button type="submit" className="submit-btn">
                  Submit Inquiry
                </button>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};

export default Contact;
