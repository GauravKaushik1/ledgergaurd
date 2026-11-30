import React from 'react';
const About = () => {
  const modules = [
    {
      badge: 'Security',
      title: 'API Gateway (Express & JWT)',
      description:
        'Intercepts incoming asymmetric JWT signatures to decode organization identities and route requests securely.',
    },
    {
      badge: 'Isolation',
      title: 'Dynamic Database Pool (Mongoose)',
      description:
        'Runtime provisioning that boots, switches, and disconnects completely isolated MongoDB clusters on the fly.',
    },
    {
      badge: 'Reliability',
      title: 'Idempotent Ledger (Redis & MongoDB)',
      description:
        'Strict unique constraints, Redis distributed locks, and ACID transactions to block duplicate calls and guarantee rollbacks.',
    },
    {
      badge: 'Insights',
      title: 'Analytics Dashboard (React & Chart.js)',
      description:
        'Real-time client dashboard mapping active resource expenditures, limits, and usage metrics across historical scopes.',
    },
    {
      badge: 'Cryptography',
      title: 'Cryptographic Layer (RSA-256)',
      description:
        'Asymmetric public/private key pairs locking API entry routes to strictly validate payload authenticity.',
    },
  ];

  const techStack = [
    'React',
    'Node.js & Express',
    'MongoDB (Multi-Cluster)',
    'Redis Distributed Locks',
    'RSA-256 & JWT',
    'Socket.io (Real-Time)',
    'Chart.js',
  ];

  return (
    <div className="about-page">
      {/* Hero Banner */}
      <header className="about-hero">
        <span className="about-pill">Zero-Knowledge Multi-Tenant Architecture</span>
        <h1>About LedgerGuard</h1>
        <p className="about-subtitle">
          A dynamic multi-tenant billing engine engineered for strict tenant data isolation,
          cryptographic payload verification, and fail-proof financial ledgers.
        </p>
        <div className="tech-tags">
          {techStack.map((tech) => (
            <span key={tech} className="tech-tag">
              {tech}
            </span>
          ))}
        </div>
      </header>

      <main className="about-container">
        {/* Problem & Solution Grid */}
        <section className="about-section two-col-grid">
          <div className="info-card">
            <h2>The Problem</h2>
            <p>
              Enterprise SaaS platforms demand strict data boundaries and fault-tolerant billing.
              Traditional shared databases risk catastrophic cross-tenant data leaks, while network
              timeouts mid-transaction can trigger double-charging or corrupted ledger states.
            </p>
          </div>

          <div className="info-card highlight-card">
            <h2>How LedgerGuard Solves It</h2>
            <p>
              When <strong>Company A</strong> and <strong>Company B</strong> transact simultaneously,
              our API Gateway dynamically spins up isolated database connections for each tenant. If a
              network timeout occurs mid-flight, Redis distributed locks and MongoDB ACID
              transactions immediately roll back the state—preventing duplicate billing.
            </p>
          </div>
        </section>

        {/* Core Architecture Modules */}
        <section className="about-section">
          <div className="section-header">
            <h2>Core Architecture Modules</h2>
            <p>Five decoupled layers securing every tenant request from entry to settlement.</p>
          </div>

          <div className="modules-grid">
            {modules.map((mod) => (
              <div key={mod.title} className="module-card">
                <span className="module-badge">{mod.badge}</span>
                <h3>{mod.title}</h3>
                <p>{mod.description}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};

export default About;
