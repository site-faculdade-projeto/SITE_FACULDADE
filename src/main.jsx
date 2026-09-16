import React from 'react';
import ReactDOM from 'react-dom/client';
import App from '@/App';
import '@/index.css';
import axios from 'axios';
import { getApiBaseUrl } from '@/lib/mediaUrl';

// Configuração global da URL base da API
axios.defaults.baseURL = getApiBaseUrl();

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
);