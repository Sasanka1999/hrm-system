import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const API_BASE_URL = 'http://10.10.10.182:8080/api';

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
    console.error("Error fetching token:", error);
  }
  return config;
});

export default axiosClient;