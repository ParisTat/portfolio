// Shared entry for every projects/<slug>/index.html page. The slug comes from the root element,
// so a new case study needs a config entry plus a copy of an existing HTML page.
import React from 'react';
import CaseStudy from './components/CaseStudy';
import { getCaseStudy } from './config/caseStudies';
import { toLang } from './utils/language';
import { mountPage } from './utils/mountPage';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}
const study = getCaseStudy(
  rootElement.dataset.caseStudy ?? '',
  toLang(document.documentElement.lang),
);
if (!study) {
  throw new Error(`Unknown case study "${rootElement.dataset.caseStudy}"`);
}

mountPage(rootElement, <CaseStudy study={study} />);
