import axios from 'axios';

const api = axios.create({
  baseURL:
    process.env.NEXT_PUBLIC_API_URL ||
    'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('accessToken');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      typeof window !== 'undefined' &&
      error.response?.status === 401
    ) {
      const currentPath = window.location.pathname;

      /*
       * Don't redirect repeatedly when already on auth pages.
       */
      if (
        currentPath !== '/login' &&
        currentPath !== '/register'
      ) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
        localStorage.removeItem('organizations');
        localStorage.removeItem('activeOrganizationId');

        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  },
);

export default api;