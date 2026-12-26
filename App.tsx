import React from 'react';
import AiSection from './components/AiSection';
import BackToTop from './components/BackToTop';
import ContactSection from './components/ContactSection';
import Footer from './components/Footer';
import GitHubActivity from './components/github-activity/GitHubActivity';
import Header from './components/Header';
import Hero from './components/Hero';
import ProjectsSection from './components/ProjectsSection';
import StackSection from './components/StackSection';
import WorkSection from './components/WorkSection';

const App: React.FC = () => (
  <>
    <Header />
    <main>
      <Hero />
      <ProjectsSection />
      <StackSection />
      <WorkSection />
      <AiSection />
      <GitHubActivity />
      <ContactSection />
    </main>
    <Footer />
    <BackToTop />
  </>
);

export default App;
