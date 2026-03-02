import axios from 'axios';

// Use environment variable, relative path for production, or localhost for local dev
const BASE_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api');

const api = axios.create({
    baseURL: BASE_URL,
    timeout: 10000,
    headers: { 'Content-Type': 'application/json' },
});

// Response interceptor: unwrap .data from success responses
api.interceptors.response.use(
    (response) => response.data,
    (error) => {
        const msg = error.response?.data?.error || error.message || 'API Error';
        return Promise.reject(new Error(msg));
    }
);

export const fetchWorkerMetrics = () => api.get('/metrics/workers');
export const fetchWorkstationMetrics = () => api.get('/metrics/workstations');
export const fetchFactoryMetrics = () => api.get('/metrics/factory');
export const seedDatabase = () => api.post('/seed');
export const ingestEvent = (payload) => api.post('/events', payload);

export default api;
