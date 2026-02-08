import Constants from 'expo-constants';

const defaultBaseUrl = 'http://localhost:8080';

const configuredBaseUrl = Constants.expoConfig?.extra?.apiBaseUrl ?? defaultBaseUrl;

export const API_BASE_URL = String(configuredBaseUrl).replace(/\/$/, '');
