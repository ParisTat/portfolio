export interface Project {
  id: number;
  title: string;
  description: string;
  imageUrl: string;
  tags: string[];
  liveUrl?: string;
  sourceUrl?: string;
  apkUrl?: string;
  /** Slug of the project's case study page (see config/caseStudies.ts). */
  caseStudySlug?: string;
}
