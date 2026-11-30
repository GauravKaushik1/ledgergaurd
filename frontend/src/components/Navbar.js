import React from 'react'
import { NavLink } from 'react-router-dom'

function Navbar() {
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
        <NavLink to='/login'>Login/SignUp</NavLink>
    </div>
    </nav>
    </>
  )
}

export default Navbar