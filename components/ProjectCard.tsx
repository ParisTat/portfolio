import React from 'react';
import { caseStudyPath } from '../config/caseStudies';
import type { Project } from '../config/projects';
import { useLang, useStrings } from '../utils/language';
import ProjectPicture from './ProjectPicture';

interface ProjectCardProps {
  project: Project;
}

const ExternalLink: React.FC<{ href: string; label: string; title: string }> = ({
  href,
  label,
  title,
}) => {
  const { projects, newTab } = useStrings();

  return (
    <a className="btn" href={href} target="_blank" rel="noopener noreferrer">
      {label}{' '}
      <span className="sr-only">
        {projects.forProject(title)} ({newTab})
      </span>
    </a>
  );
};

const ProjectCard: React.FC<ProjectCardProps> = ({ project }) => {
  const { slug, title, tech, picture, hasCaseStudy, liveUrl, sourceUrl } = project;
  const lang = useLang();
  const t = useStrings().projects;
  // Coming back from a case study, the diagram stays drawn so the picture lands unchanged.
  const isReturn = window.location.hash === `#project-${slug}`;

  return (
    <article id={`project-${slug}`} className="proj rise">
      <ProjectPicture picture={picture} slug={slug} draw={isReturn ? 'never' : 'seen'} />
      <div>
        <h3>{title}</h3>
        <p className="mt-4 mb-3.5">{t.descriptions[slug]}</p>
        <p className="mb-[22px] text-[15px] text-dim">{tech}</p>
        <div className="btns">
          {hasCaseStudy && (
            <a className="btn btn-main" href={caseStudyPath(slug, lang)}>
              {t.readCaseStudy} <span className="sr-only">{t.forProject(title)}</span>
            </a>
          )}
          {liveUrl && <ExternalLink href={liveUrl} label={t.live} title={title} />}
          {sourceUrl && <ExternalLink href={sourceUrl} label={t.source} title={title} />}
        </div>
      </div>
    </article>
  );
};

export default ProjectCard;
