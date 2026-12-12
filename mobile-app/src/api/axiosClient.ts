import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Alert } from 'react-native';

const API_BASE_URL = 'https://hrm.monikgroup.lk/api';
let lastNetworkAlert = 0;

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

axiosClient.interceptors.request.use(async (config) => {
  try {
    const token = await SecureStore.getItemAsync('hrm_token');
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }
  } catch (error) {
    console.error('Error fetching token:', error);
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
      message = 'Check your internet connection and try again.';
    } else if (status >= 500) {
      message = 'Server is temporarily unavailable. Please try again later.';
    }

    const now = Date.now();
    if (message && now - lastNetworkAlert > 4000) {
      lastNetworkAlert = now;
      Alert.alert('Connection problem', message);
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
