// src/App.tsx

import { BrowserRouter as Router, useRoutes } from 'react-router-dom';
import routes from '@/router';
import { AuthProvider } from '@/context/AuthContext';
import '@/index.css';

function AppRoutes() {
  const routing = useRoutes(routes);
  return routing;
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
}

export default App;
