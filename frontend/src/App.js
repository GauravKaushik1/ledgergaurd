
import './css/login.css';
import './css/navbar.css';
import './css/about.css';
import './css/contact.css';

import { useState } from 'react';

import {BrowserRouter as Router,
  Routes,
  Route,
  Link,
  useNavigate,
  Outlet,
} from "react-router-dom";

import api from './services/api';
import EnterpriseDashboard from './pages/EnterpriseDashboard';

import LoginPage from "./pages/LoginPage.js";
import RegistrationPage from './pages/RegistrationPage.js';
import LedgerDashboard from './pages/LedgerDashboard';
import Navbar from './components/Navbar.js';
import About from './pages/About.js';
import Contact from './pages/Contact.js';
import AdminPanel from './pages/AdminPanel';
function App() {
  // --- FIXED: Initialize Session State ---
  const [session, setSession] = useState(null);

  const handleLogout = () => {
    sessionStorage.removeItem('lg_jwt');
    setSession(null);
  };

  return (
    <>
    <Router>
      <Navbar />
      
      <Routes>
               <Route 
          path="/" 
          element={
            !session ? (
              // If not logged in, redirect to login page OR show login
              <LoginPage onLogin={setSession} />
            ) : (
              <EnterpriseDashboard
                accountId={session.accountId}
                tenantId={session.tenantId}
                privateKeyPem={session.clientSigningKey}
              />
            )
          } 
        />
        <Route path='/about' element={<About/>} />
        <Route path='/contact' element={<Contact/>} />
        <Route path="/register" element={<RegistrationPage/>} />
        <Route path="/login" element={<LoginPage/>}/>
        <Route path="/admin" element={<AdminPanel />} />
      </Routes>
    </Router>
    </>
  );
}

export default App;
