// Skills grouped for the Skills section. Only list what is evidenced in the projects
// on this site or in the public CV (assets/documents/cv.pdf).
export interface SkillGroup {
  title: string;
  skills: string[];
}

export const skillGroups: SkillGroup[] = [
  {
    title: 'Frontend',
    skills: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'React Router', 'PWA', 'i18n'],
  },
  {
    title: 'Backend',
    skills: ['Python', 'FastAPI', '.NET (MVC/Core)', 'REST APIs'],
  },
  {
    title: 'Data',
    skills: ['SQL / T-SQL', 'SQL Server', 'SQLite', 'Firebase Realtime Database', 'Supabase'],
  },
  {
    title: 'Auth & Security',
    skills: [
      'Firebase Auth',
      'JWT / OAuth',
      'Keycloak (RBAC)',
      'Database security rules',
      'Content Security Policy',
    ],
  },
  {
    title: 'DevOps & CI',
    skills: ['GitHub Actions', 'GitHub Pages', 'Firebase Hosting', 'Docker', 'IIS', 'Git'],
  },
  {
    title: 'Testing',
    skills: ['Vitest', 'Testing Library', 'Playwright', 'pytest', 'Firebase rules emulator'],
  },
];
