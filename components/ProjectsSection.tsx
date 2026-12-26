import React from 'react';
import { projects } from '../config/projects';
import { useStrings } from '../utils/language';
import ProjectCard from './ProjectCard';

const ProjectsSection: React.FC = () => {
  const t = useStrings().projects;

  return (
    <section id="projects" className="section">
      <div className="wrap">
        <h2>{t.heading}</h2>
        {projects.map((project) => (
          <ProjectCard key={project.slug} project={project} />
        ))}
      </div>
    </section>
  );
};

export default ProjectsSection;
