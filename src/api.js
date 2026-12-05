import axios from 'axios';

export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

// Photos are either absolute URLs (seed data) or /uploads/... paths served by the API.
export const imgUrl = (p) => (!p ? '' : /^https?:\/\//.test(p) ? p : `${API_URL}${p}`);

export const errMsg = (e) => e?.response?.data?.message || e?.message || 'Something went wrong';

const api = axios.create({ baseURL: `${API_URL}/api` });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isLogin = err.config?.url?.startsWith('/auth/login');
    if (err.response?.status === 401 && !isLogin) onUnauthorized();
    return Promise.reject(err);
  }
);

export default api;
