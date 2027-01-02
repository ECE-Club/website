import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from "react-router-dom";
import ErrorBoundary from './components/ErrorBoundary';
import Main from './Main';
import './index.css';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <BrowserRouter>
    <React.StrictMode>
      <ErrorBoundary>
        <Main />
      </ErrorBoundary>
    </React.StrictMode>
  </BrowserRouter>
);
