import React from 'react';
import { Project } from '../types';
import ProjectCard from './ProjectCard';

import imgBlackhole from '../assets/images/bg-blackhole-website-section.webp';
import imgWedding from '../assets/images/bg-wedding-site-section.webp';
import imgTalentpool from '../assets/images/bg-talentpool-section.webp';

const projects: Project[] = [
  {
    id: 1,
    title: 'A Black holes website',
    description:
      'An interactive educational site on black-hole physics (theory, equations, visualisations) and the subject of my diploma thesis. Hand-written HTML, CSS and JavaScript with no build step, deployed to GitHub Pages automatically on every push to main.',
    imageUrl: imgBlackhole,
    tags: ['HTML', 'CSS', 'JavaScript', 'Swup', 'GitHub Pages'],
    liveUrl: 'https://paristat.github.io/thesis/',
    sourceUrl: 'https://github.com/ParisTat/thesis',
    caseStudySlug: 'black-holes',
  },
  {
    id: 2,
    title: 'A wedding website',
    description:
      'A bilingual (EN/GR) wedding site with RSVP handling, a Cloudinary photo gallery and an authenticated admin area, on Firebase Realtime Database, Auth and Hosting. Access is enforced by database security rules, not just the UI. It has since grown into a white-label product with one Firebase project per customer, rules tests and CI.',
    imageUrl: imgWedding,
    tags: ['React', 'TypeScript', 'Vite', 'Firebase', 'Cloudinary', 'Tailwind CSS'],
    liveUrl: 'https://wedding-site-d3677.web.app/',
    //sourceUrl: '#',
    caseStudySlug: 'ever-after',
  },
  {
    id: 3,
    title: 'In house hiring app',
    description:
      'A full-stack hiring app that connects job seekers with employers: user authentication, search filters and employee management on a Supabase back end, packaged as an Android APK with Capacitor.',
    imageUrl: imgTalentpool,
    tags: ['React', 'TypeScript', 'Vite', 'Supabase', 'Capacitor', 'Tailwind CSS'],
    liveUrl: 'https://talent-pool-hirring-app.vercel.app/',
    sourceUrl: 'https://github.com/ParisTat/TalentPool-HirringApp',
    apkUrl: 'https://github.com/ParisTat/TalentPool-HirringApp',
  },
];

const ProjectsSection: React.FC = () => {
  return (
    <section id="projects" className="py-20 md:py-28 bg-slate-950/50">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-black text-white font-mono">
            <span className="text-sky-400">//</span> Featured Projects
          </h2>
          <p className="text-lg text-slate-400 mt-4">
            Selected projects, with the engineering behind each one.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8 lg:gap-12">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProjectsSection;
