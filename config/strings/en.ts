// Every English string a visitor sees or hears, except the case studies (config/caseStudies.ts).
// `el.ts` is typed against this object, so a key missing in Greek is a type error. A missing list
// item is not; strings.test.ts compares the shapes.
import type { AltKey } from '../pictures';
import type { ProjectSlug } from '../projects';

export const en = {
  header: {
    nav: 'Main',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    lightTheme: 'Light theme',
    links: {
      projects: 'Projects',
      stack: 'Stack',
      experience: 'Experience',
      ai: 'AI',
      contact: 'Contact',
    },
  },
  hero: {
    title: 'Full-stack engineer',
    intro:
      "I'm Paris. My thesis was on black holes. Now I'm a full-stack engineer, working on everything from the database to the\u00a0interface.",
    seeWork: 'See my work',
    pause: 'Pause motion',
    play: 'Play motion',
    orbs: ['UI', 'API', 'Database'],
  },
  cv: 'Download CV',
  newTab: 'opens in a new tab',
  projects: {
    heading: 'Some of my personal projects',
    readCaseStudy: 'Read the case study',
    live: 'Live site',
    source: 'Source code',
    forProject: (title: string) => `for ${title}`,
    descriptions: {
      'ever-after':
        'A wedding site that ran a real wedding, then became a product: one codebase, with a separate Firebase project for each customer.',
      'black-holes':
        'An educational site in Greek and English that is also the subject of my diploma thesis. Hand-written, with no framework.',
      talentpool:
        'A hiring app that connects job seekers with employers, with accounts, search filters and job posting and application management. Also available as a PWA.',
    } satisfies Record<ProjectSlug, string> as Record<ProjectSlug, string>,
  },
  alt: {
    quizCard: 'Quiz page asking which black hole lies at the centre of our galaxy',
    quizStudy: 'Quiz page of the black holes site',
    talentPool: 'TalentPool home page with the title Find Your Next Opportunity',
  } satisfies Record<AltKey, string> as Record<AltKey, string>,
  diagram: {
    wideLabel:
      "Guests and the admin area both pass through database security rules before reaching the customer's own database.",
    tallLabel:
      'Guests and the admin area both pass through security rules before reaching the database.',
    guests: 'Guests',
    guestsNote: 'RSVP, wishes, photos',
    guestsNoteShort: 'RSVP, wishes',
    admin: 'Admin area',
    adminNote: 'Signed-in couple',
    adminNoteShort: 'Signed in',
    rules: 'Security rules',
    rulesNote: 'Every write checked',
    database: 'Database',
    databaseNote: 'One per customer',
  },
  // Only list what is evidenced in the projects on this site, the public CV
  // (assets/documents/cv.pdf) or the day job; `where` says which.
  stack: {
    heading: 'What I use, and where',
    intro: 'Every tool points to where I used it.',
    rows: [
      {
        area: 'Interface',
        tools: 'React, TypeScript, Razor, Vite, Tailwind CSS',
        where: 'Day job, Ever After, TalentPool, this site',
      },
      { area: 'Server', tools: 'C#, .NET, REST APIs', where: 'Day job' },
      {
        area: 'Data',
        tools: 'SQL Server, PostgreSQL, Firebase, Supabase',
        where: 'Day job, Ever After, TalentPool',
      },
      {
        area: 'Security',
        tools: 'JWT, Keycloak, database rules, Content Security Policy',
        where: 'Day job, internship, Ever After, this site',
      },
      {
        area: 'Testing',
        tools: 'Vitest, Playwright, Firebase emulator',
        where: 'Day job, Ever After, this site',
      },
      {
        area: 'Delivery',
        tools: 'GitHub Actions, IIS',
        where: 'Day job, Ever After, this site',
      },
    ],
  },
  /** The day job: internal code, so it is described rather than linked. */
  work: {
    heading: "Most of my work isn't on GitHub",
    intro:
      "I'm a full-stack software engineer on a learning platform that large companies use to train their people. Here is what I do there, in general terms.",
    areas: [
      {
        title: 'Product',
        text: 'I moved the student application to a full React app, wrote its unit tests, and work on the .NET and SQL Server side behind it.',
      },
      {
        title: 'Servers and data',
        text: 'I deploy for several clients, harden the servers, and move whole applications and their databases from one server to another.',
      },
      {
        title: 'Reporting',
        text: 'I build the reports each team needs, drawing on the statistics and applied maths I studied.',
      },
      {
        title: 'Clients',
        text: 'I present the platform to HR leaders, train their teams, and write the user manuals.',
      },
    ],
  },
  ai: {
    heading: 'How I work with AI',
    intro:
      'I use AI at almost every step, and I stay responsible for the result. I built the setup myself: a strong model plans and reviews, smaller models do the work, and shared rules and skills keep them consistent. When something goes wrong, the lesson becomes a new rule.',
    steps: [
      { step: 'Plan', what: 'Agree what done means before any code', who: 'I decide' },
      {
        step: 'Build',
        what: 'Tests and code, each task in its own branch',
        who: 'AI agents write, I direct',
      },
      {
        step: 'Review',
        what: 'Code and security review of the changes',
        who: 'AI agents flag, I decide',
      },
      { step: 'Ship', what: 'Automated checks must pass first', who: 'I approve' },
    ],
    certificates: 'Certificates',
    more: 'More on LinkedIn',
  },
  activity: {
    heading: 'Lately on GitHub',
    intro: 'Public contributions per week.',
    chartLabel: (totals: string) => `Contributions per week, oldest first: ${totals}`,
  },
  contact: {
    heading: "Let's talk",
    intro: 'Hiring for a full-stack role? Send me a message, or start with my CV.',
    name: 'Name',
    email: 'Email',
    message: 'Message',
    namePlaceholder: 'Your name',
    emailPlaceholder: 'you@example.com',
    messagePlaceholder: 'How can I help?',
    honeypot: 'Leave this field empty',
    nameRequired: 'Please enter your name.',
    nameTooLong: (max: number) => `Name must be ${max} characters or fewer.`,
    emailTooLong: (max: number) => `Email must be ${max} characters or fewer.`,
    emailRequired: 'Please enter your email address.',
    emailInvalid: 'Please enter a valid email address.',
    messageTooShort: (min: number) => `Message must be at least ${min} characters.`,
    messageTooLong: (max: number) => `Message must be ${max} characters or fewer.`,
    submitError:
      'Something went wrong sending your message. Please try again, or email me directly using the link below.',
    networkError: 'Network error. Please check your connection and try again.',
    send: 'Send message',
    sending: 'Sending...',
    sendingStatus: 'Sending your message…',
    sent: 'Thanks! Your message has been sent.',
    tip: 'Tip: If the form doesn’t work, you can',
    emailMe: 'email me directly',
    mailSubject: 'Website Contact Request',
    mailBody: 'Sent via my website',
  },
  footer: {
    rights: 'All rights reserved.',
    profile: (name: string) => `${name} profile (opens in a new tab)`,
  },
  backToTop: 'Back to top',
  caseStudy: {
    bar: 'Case study',
    allProjects: 'All projects',
    problem: 'Problem',
    role: 'My role',
    decisions: 'Decisions, and what they cost',
    tradeoff: 'Trade-off',
    stack: 'Tech stack',
    result: 'Result',
    next: 'What I would do next',
    links: 'Links',
    nextProject: (title: string) => `Next: ${title}`,
    contactMe: 'Contact me',
  },
};

export type Strings = typeof en;
