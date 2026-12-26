import { blackHolesCardPicture, diagramPicture, talentPoolPicture, type Picture } from './pictures';

export type ProjectSlug = 'ever-after' | 'black-holes' | 'talentpool';

export interface Project {
  /** Card anchor (`#project-<slug>`) and, with a case study, the page under `projects/<slug>/`. */
  slug: ProjectSlug;
  /** Product name, the same in both languages. Descriptions are in config/strings/. */
  title: string;
  tech: string;
  picture: Picture;
  hasCaseStudy: boolean;
  liveUrl?: string;
  sourceUrl?: string;
}

export const projects: Project[] = [
  {
    slug: 'ever-after',
    title: 'Ever After',
    tech: 'React, TypeScript, Firebase, Cloudinary',
    picture: diagramPicture,
    hasCaseStudy: true,
  },
  {
    slug: 'black-holes',
    title: 'Black Holes',
    tech: 'HTML, CSS, JavaScript',
    picture: blackHolesCardPicture,
    hasCaseStudy: true,
    liveUrl: 'https://paristat.github.io/thesis/',
  },
  {
    slug: 'talentpool',
    title: 'TalentPool',
    tech: 'React, TypeScript, Supabase, Capacitor',
    picture: talentPoolPicture,
    hasCaseStudy: false,
    // No liveUrl for now.
    sourceUrl: 'https://github.com/ParisTat/TalentPool-HirringApp',
  },
];

export const getProject = (slug: string): Project | undefined =>
  projects.find((project) => project.slug === slug);
