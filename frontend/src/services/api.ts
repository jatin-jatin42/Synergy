import axios from 'axios';

// Create an Axios instance
const api = axios.create({
  // FIX: Change port 8000 -> 5000 to match your backend
  baseURL: import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE || 'http://localhost:8000/api', 
  headers: {
    'Content-Type': 'application/json',
  },
  // FIX: Add timeout (10s) so it fails gracefully instead of loading forever
  timeout: 10000, 
});

// Request Interceptor: Attach Token automatically
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('synergy_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle Errors & Token Expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Log helpful error if connection refused
    if (!error.response) {
      console.error('Network Error: Is the backend server running on port 8000?');
    }
    
    // Handle Unauthorized (401)
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('synergy_token');
      localStorage.removeItem('synergy_user');
      if (window.location.pathname !== '/login') {
         window.location.href = '/login'; 
      }
    }
    return Promise.reject(error);
  }
);

export default api;