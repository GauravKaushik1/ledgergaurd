import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';

function RegistrationPage() {
  const [formData, setFormData] = useState({
    email: '',
    companyId:'',
    password:'',
    confirmPassword:''
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault(); // Prevents page reload on form submit
    console.log('Registration submitted:', formData);
    // Add your registration API call here
    if(formData.password!==formData.confirmPassword)
    {
      return;
    }

  };

  return (
    <div className="login-wrapper">
      <form className="login-form" onSubmit={handleSubmit}>
      <h2>LG - LedgerGaurd Register</h2>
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
        Confirm Password
        <input
          type="password"
          placeholder="Enter password"
          name="confirm password"
          value={formData.confirmPassword}
          onChange={handleChange}
        />
      <button type="submit">Submit</button>
      <NavLink to="/login">Already Registered? Login here </NavLink>
    </form>
    </div>
  );
}

export default RegistrationPage;
