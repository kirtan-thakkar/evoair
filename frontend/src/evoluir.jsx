import React from 'react';
import ReactDOM from 'react-dom/client';
import EvoluirLanding from './components/EvoluirLanding.jsx';
import { AuthProvider } from './context/AuthContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <EvoluirLanding />
    </AuthProvider>
  </React.StrictMode>,
);
