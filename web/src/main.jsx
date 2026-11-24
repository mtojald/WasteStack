import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './estilos/fontes.css';
import './estilos/base.css';
import './estilos/blocos.css';
import App from './App.jsx';

createRoot(document.getElementById('raiz')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
import './estilos/caderno.css';
import './estilos/entrar.css';
