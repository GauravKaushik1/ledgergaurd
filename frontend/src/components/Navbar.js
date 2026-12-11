import React from 'react'
import { NavLink,useNavigate } from 'react-router-dom'

function Navbar() {

  const navigate = useNavigate();
let token = sessionStorage.getItem('lg_jwt');
  const handleLogout = () => {

    sessionStorage.removeItem('lg_jwt');

    navigate('/login');
  };
  

  return (
    <>
    <nav className='navbar'>
        <NavLink to="/" className="navbar-brand">
    <span className="logo-badge">LG</span>
    <span className="logo-text">LedgerGuard</span>
  </NavLink>

  <div className="navbar-links">
        <NavLink to='/about'>About</NavLink>
        <NavLink to='/contact'>Contact Us</NavLink>
        {!token ? (
  <NavLink to="/login">Login/SignUp</NavLink>
) : (
  <button onClick={handleLogout}>Logout</button>
)}
    </div>
    </nav>
    </>
  )
}

export default Navbar