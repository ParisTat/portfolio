// Experience entries. EMPTY ON PURPOSE: ExperienceSection renders nothing until Paris
// adds entries here, so no unapproved content is published.
export interface ExperienceEntry {
  role: string;
  company: string;
  period: string;
  highlights: string[];
}

export const experience: ExperienceEntry[] = [];
