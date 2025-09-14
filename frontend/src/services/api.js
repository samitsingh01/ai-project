// frontend/src/services/api.js
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8002';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30 second timeout
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    console.log(`Making ${config.method?.toUpperCase()} request to ${config.url}`);
    return config;
  },
  (error) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => {
    console.log(`Received response from ${response.config.url}:`, response.status);
    return response;
  },
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    
    // Handle different error scenarios
    if (error.response) {
      // Server responded with error status
      const { status, data } = error.response;
      const errorMessage = data?.detail || data?.message || `HTTP ${status} Error`;
      throw new Error(errorMessage);
    } else if (error.request) {
      // Request was made but no response received
      throw new Error('Network error - please check your connection');
    } else {
      // Something else happened
      throw new Error(error.message || 'An unexpected error occurred');
    }
  }
);

export const apiService = {
  // Health check
  async getHealth() {
    try {
      const response = await apiClient.get('/health');
      return response.data;
    } catch (error) {
      console.error('Health check failed:', error);
      throw error;
    }
  },

  // Upload document
  async uploadDocument(file, collectionName = 'default') {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('collection_name', collectionName);

      const response = await apiClient.post('/api/documents/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 60000, // 60 seconds for file upload
      });

      return response.data;
    } catch (error) {
      console.error('Document upload failed:', error);
      throw error;
    }
  },

  // Query documents
  async queryDocuments(question, collectionName = 'default') {
    try {
      const response = await apiClient.post('/api/query', {
        question,
        collection_name: collectionName,
      });

      return response.data;
    } catch (error) {
      console.error('Document query failed:', error);
      throw error;
    }
  },

  // Get collections
  async getCollections() {
    try {
      const response = await apiClient.get('/api/collections');
      return response.data;
    } catch (error) {
      console.error('Failed to get collections:', error);
      throw error;
    }
  },

  // Delete collection
  async deleteCollection(collectionName) {
    try {
      const response = await apiClient.delete(`/api/collections/${collectionName}`);
      return response.data;
    } catch (error) {
      console.error('Failed to delete collection:', error);
      throw error;
    }
  },

  // Test connection
  async testConnection() {
    try {
      const response = await apiClient.get('/');
      return response.data;
    } catch (error) {
      console.error('Connection test failed:', error);
      throw error;
    }
  }
};
