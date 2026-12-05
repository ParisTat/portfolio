// Shared entry for every projects/<slug>/index.html page. The slug comes from the root element,
// so a new case study needs a config entry plus a copy of an existing HTML page.
import React from 'react';
import ReactDOM from 'react-dom/client';
import CaseStudy from './components/CaseStudy';
import './index.css';
import { getCaseStudy } from './config/caseStudies';
import { registerHeadLinks } from './utils/headLinks';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}
const study = getCaseStudy(rootElement.dataset.caseStudy ?? '');
if (!study) {
  throw new Error(`Unknown case study "${rootElement.dataset.caseStudy}"`);
}

registerHeadLinks();
ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <CaseStudy study={study} />
  </React.StrictMode>,
);
