import React from 'react';
import App from './App';
import { mountPage } from './utils/mountPage';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

mountPage(rootElement, <App />);
