import { useAuth } from '../context/AuthContext';
import { useCallback } from 'react';

export function useApi() {
  const { token, logout } = useAuth();

  const apiFetch = useCallback(async (endpoint, options = {}) => {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(`http://localhost:3000${endpoint}`, {
        ...options,
        headers,
      });

      if (response.status === 401) {
        logout(); // Auto-logout on token expiration
        throw new Error('Session expired');
      }

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP Error ${response.status}`);
      }

      // If expecting a blob (like CSV export)
      if (options.isBlob) {
        return response.blob();
      }

      return response.json();
    } catch (err) {
      throw err;
    }
  }, [token, logout]);

  return apiFetch;
}
