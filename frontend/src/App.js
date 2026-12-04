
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
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false);

const loginAsTenant = async (tenantId) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { tenantId });
      sessionStorage.setItem('lg_jwt', data.token);
      setSession(data);
    } catch (err) {
      alert(err.response?.data?.error || 'Gateway login failed');
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    sessionStorage.removeItem('lg_jwt');
    setSession(null);
  };
if (!session) {
    return (
      <div style={{ maxWidth: '460px', margin: '6rem auto', padding: '2rem', border: '1px solid #d1d5db', borderRadius: '8px', fontFamily: 'system-ui' }}>
        <h2>LedgerGuard Enterprise Portal</h2>
        <p style={{ color: '#4b5563' }}>
          Select an organization to dynamically provision its isolated MongoDB cluster and initialize RSA-256 session keys.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '1.5rem' }}>
          <button disabled={loading} onClick={() => loginAsTenant('company_alpha')} style={{ padding: '12px', cursor: 'pointer' }}>
            Authenticate as Company Alpha
          </button>
          <button disabled={loading} onClick={() => loginAsTenant('company_beta')} style={{ padding: '12px', cursor: 'pointer' }}>
            Authenticate as Company Beta
          </button>
        </div>
      </div>
    );
  }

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
