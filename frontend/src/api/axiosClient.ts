import axios from 'axios';

const axiosClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosClient.interceptors.response.use(
  response => response,
  error => {
    const status = error.response?.status;
    let message: string | null = null;

    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      message = 'Request timed out. Please try again.';
    } else if (!error.response) {
      message = navigator.onLine === false
        ? 'Check your internet connection.'
        : 'Unable to connect. Check your internet connection or try again later.';
    } else if (status >= 500) {
      message = 'Server is temporarily unavailable. Please try again later.';
    }

    if (message) {
      window.dispatchEvent(new CustomEvent('hrm:network-error', {
        detail: { message },
      }));
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
