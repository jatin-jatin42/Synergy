import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { saveAuthTokens } from '../services/auth.service';

const GoogleSuccess = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('synergy_token');

    if (token) {
      // Backend didn’t send user object; you can fetch /auth/me or /users/me if needed.
      saveAuthTokens(token, null as any);
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <p className="text-sm text-gray-600">Signing you in with Google...</p>
    </div>
  );
};

export default GoogleSuccess;
