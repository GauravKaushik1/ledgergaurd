
import './css/login.css';
import './css/navbar.css';
import './css/about.css';
import './css/contact.css';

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

function App() {
  return (
    <>
    <Router>
      <Navbar />
      
      <Routes>
        <Route path="/" element={<LoginPage/>} />
        <Route path='/about' element={<About/>} />
        <Route path='/contact' element={<Contact/>} />
        <Route path="/register" element={<RegistrationPage/>} />
        <Route path="/login" element={<LoginPage/>}/>
      </Routes>
    </Router>
    </>
  );
}

export default App;
