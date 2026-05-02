import { createContext, useState, useContext } from 'react';
import type { ReactNode } from 'react';
import type { User, AuthState } from '@/types/auth.types';

interface AuthContextType extends AuthState {
  login: (token: string, user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<AuthState>(() => {
    try {
      const storedToken = localStorage.getItem('synergy_token');
      const storedUser = localStorage.getItem('synergy_user');

      if (storedToken && storedUser) {
        return {
          token: storedToken,
          user: JSON.parse(storedUser),
          isAuthenticated: true,
          isLoading: false,
        };
      }
    } catch (error) {
      console.error("Failed to parse user from local storage", error);
      localStorage.removeItem('synergy_user');
      localStorage.removeItem('synergy_token');
    }
    
    return {
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false, // Not loading, just not authenticated
    };
  });

  // Effect only needed to handle updates if external changes happen (optional, 
  // but simpler to just stick to the lazy init for now)

  const login = (token: string, user: User) => {
    localStorage.setItem('synergy_token', token); // not token -> it's synergy_token 
    localStorage.setItem('synergy_user', JSON.stringify(user));
    setState({
      token,
      user,
      isAuthenticated: true,
      isLoading: false,
    });
  };

  const logout = () => {
    localStorage.removeItem('synergy_token');
    localStorage.removeItem('synergy_user');
    setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
    });
    // Optional: Redirect to login is handled by ProtectedRoute or API interceptor
  };

  return (
    <AuthContext.Provider value={{ ...state, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook for easy access
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};