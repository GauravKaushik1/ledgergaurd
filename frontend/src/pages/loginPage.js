import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';

function LoginPage() {
  const [formData, setFormData] = useState({
    companyId: '',
    email: '',
    password: ''
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault(); // Prevents page reload on form submit
    console.log('Login submitted:', formData);
    // Add your login API call here
  };

  return (
    <div className="login-wrapper">
      <form className="login-form" onSubmit={handleSubmit}>
        <h2>LG - LedgerGaurd Login</h2>
        Company ID
        <input
          type="text"
          placeholder="Enter company id"
          name="companyId"
          value={formData.companyId}
          onChange={handleChange}
        />
        Email
        <input
          type="email"
          placeholder="Enter email"
          name="email"
          value={formData.email}
          onChange={handleChange}
        />
        Password
        <input
          type="password"
          placeholder="Enter password"
          name="password"
          value={formData.password}
          onChange={handleChange}
        />
        <button type="submit">Submit</button>
        <NavLink to="/register"> Not registered?Register here</NavLink>
      </form>
    </div>
  );
}

export default LoginPage;
