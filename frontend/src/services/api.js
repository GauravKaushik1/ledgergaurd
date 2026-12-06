import axios from 'axios';

// 1. Create the Axios Instance
const api = axios.create({
  baseURL: 'http://localhost:5000/api', // Ensure this matches your backend port
});

// 2. Attach Interceptor for JWT
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('lg_jwt'); // Use sessionStorage for multi-tab support
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 3. Keep Named Exports (for Week 2 LedgerDashboard compatibility)
export const executeIdempotentCharge = async (payload, idempotencyKey) => {
  return api.post('/billing/charge', payload, {
    headers: { 'x-idempotency-key': idempotencyKey }
  });
};

export const fetchLedger = () => api.get('/billing/ledger');

// 4. CRITICAL: Add Default Export (for Week 4 App.js & EnterpriseDashboard)
export default api;
