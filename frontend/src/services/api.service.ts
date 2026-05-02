// src/services/api.service.ts

/**
 * Generic API call utility with built-in error handling
 * Assumes auth token is stored in localStorage
 */
export const apiCall = async <T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> => {
  // Get base URL from environment variable or use default
  const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  const url = `${baseUrl}${endpoint}`;

  // Get auth token from localStorage
  const token = localStorage.getItem('authToken');

  // Prepare headers
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  // Add custom headers from options
  if (options.headers) {
    const optionHeaders = options.headers as Record<string, string>;
    Object.assign(headers, optionHeaders);
  }

  // Add authorization header if token exists
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    // Parse response body
    let data: any;
    const contentType = response.headers.get('content-type');

    if (contentType?.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    // Handle error responses
    if (!response.ok) {
      throw new Error(
        data?.message ||
          data?.error ||
          `Request failed with status ${response.status}`
      );
    }

    return data as T;
  } catch (error: any) {
    // Handle network errors
    if (error instanceof TypeError) {
      throw new Error('Network error. Please check your connection.');
    }

    // Re-throw API errors
    throw error;
  }
};

/**
 * Retry wrapper for API calls with exponential backoff
 */
export const apiCallWithRetry = async <T = any>(
  endpoint: string,
  options: RequestInit = {},
  maxRetries: number = 3,
  initialDelay: number = 1000
): Promise<T> => {
  let lastError: Error | null = null;

  for (let i = 0; i < maxRetries; i++) {
    try {
      return await apiCall<T>(endpoint, options);
    } catch (error: any) {
      lastError = error;

      // Don't retry on 4xx client errors (except 429 - rate limit)
      if (error.message?.includes('status 4') && !error.message?.includes('429')) {
        throw error;
      }

      // Wait before retrying with exponential backoff
      if (i < maxRetries - 1) {
        const delay = initialDelay * Math.pow(2, i);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError || new Error('Request failed after retries');
};
