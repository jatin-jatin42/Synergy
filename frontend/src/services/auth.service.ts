// src/services/authService.ts

// src/services/auth.service.ts

// Handle Google OAuth callback: extract, save token & user info, return status
export const handleGoogleCallback = () => {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('synergy_token');

  if (token) {
    localStorage.setItem('synergy_token', token);

    // Optional: decode JWT payload to get user
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      
      // ✅ Normalize before storing
      const normalizedUser = {
        _id: payload._id || payload.id,
        name: payload.name,
        email: payload.email,
        role: payload.role,
      };
      
      localStorage.setItem('synergy_user', JSON.stringify(normalizedUser));
      return { success: true, synergy_token: token, synergy_user: normalizedUser };
    } catch (err) {
      console.error('Failed to decode token:', err);
      return { success: false, error: 'Token decode failed' };
    }
  }

  return { success: false, error: 'No token found' };
};

// ✅ FIXED: Save auth JWT and user to localStorage with normalization
export const saveAuthTokens = (token: string, user: any) => {
  localStorage.setItem('synergy_token', token);
  
  // Normalize user object to always have _id
  const normalizedUser = user
    ? {
        _id: user._id || user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      }
    : null;

  if (normalizedUser) {
    localStorage.setItem('synergy_user', JSON.stringify(normalizedUser));
  }
};

// Get JWT token (or null if not set)
export const getAuthToken = () => {
  return localStorage.getItem('synergy_token');
};

// Get current user object (or null)
export const getAuthUser = (): any | null => {
  const user = localStorage.getItem('synergy_user');
  return user ? JSON.parse(user) : null;
};

// Logout: clear everything
export const clearAuthTokens = () => {
  localStorage.removeItem('synergy_token');
  localStorage.removeItem('synergy_user');
};

// True if user is signed in (JWT exists)
export const isAuthenticated = () => {
  return !!localStorage.getItem('synergy_token');
};
