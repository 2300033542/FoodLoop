import axios from 'axios';

let cachedCsrfToken = '';

export function setCsrfToken(token) {
  if (token) {
    cachedCsrfToken = token;
  }
}

function readCookie(name) {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : '';
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toLowerCase();
  if (['post', 'put', 'patch', 'delete'].includes(method)) {
    const token = readCookie('foodloop_csrf') || cachedCsrfToken;
    if (token) {
      config.headers['x-csrf-token'] = token;
    }
  }
  return config;
});
