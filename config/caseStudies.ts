import { homePath, type Lang } from '../utils/language';
import { greekCaseStudies } from './caseStudies.el';
import { blackHolesStudyPicture, diagramPicture, type Picture } from './pictures';

export interface CaseStudyDecision {
  title: string;
  choice: string;
  tradeoff: string;
}

export interface CaseStudyStackGroup {
  label: string;
  items: string[];
}

export interface CaseStudyLink {
  label: string;
  href: string;
}

export interface CaseStudyFact {
  value: string;
  label: string;
}

export interface CaseStudy {
  /** URL segment: the page lives at `<base>projects/<slug>/`. Must match the HTML entry folder. */
  slug: string;
  title: string;
  /** One or two sentences under the title. */
  summary: string;
  /** `<meta name="description">`; also asserted against the static HTML entry in caseStudyPages.test.ts. */
  metaDescription: string;
  picture: Picture;
  /** Headline numbers under the picture. */
  facts: CaseStudyFact[];
  problem: string[];
  role: string[];
  decisions: CaseStudyDecision[];
  stack: CaseStudyStackGroup[];
  result: string[];
  next: string[];
  links: CaseStudyLink[];
  /** Shown under Links, e.g. why there are no source links. */
  linksNote?: string;
}

export type CaseStudySlug = 'black-holes' | 'ever-after';

/** What differs between the languages; the slug and the picture are shared. */
export type CaseStudyText = Omit<CaseStudy, 'slug' | 'picture'>;

// Copy rules: everything here is public. The wedding product lives in private repos, so no repo
// links, code, Firebase project IDs, keys, customer names, guest data or live wedding URLs.
export const caseStudies: (CaseStudy & { slug: CaseStudySlug })[] = [
  {
    slug: 'black-holes',
    title: 'A black holes website',
    summary:
      'An educational site on black holes, in Greek with an English version, that is also the subject of my diploma thesis.',
    metaDescription:
      'Case study: an educational black holes website built with plain HTML, CSS and JavaScript, with a Greek/English switch, a 50-question quiz and a thesis that documents the code.',
    picture: blackHolesStudyPicture,
    facts: [
      { value: '50', label: 'quiz questions' },
      { value: '2', label: 'languages' },
      { value: '6', label: 'pages' },
      { value: '0', label: 'frameworks' },
    ],
    problem: [
      'My diploma thesis (School of Applied Mathematical and Physical Sciences, National Technical University of Athens, 2025) explains black holes and documents the design and implementation of a real website in its chapters 4 to 6. So the site had to be a finished product, not a demo, and the text and the code had to stay consistent.',
      'The site explains what black holes are, how they form, their types and structure, and what they do to their surroundings. It has to work on a phone as well as on a desktop.',
    ],
    role: [
      'Sole developer and author. I structured the content, designed the pages, wrote the HTML, CSS and JavaScript (quiz, sliders, image gallery, contact form, language switch), deployed it, and wrote the thesis chapters that document it.',
    ],
    decisions: [
      {
        title: 'Plain HTML, CSS and JavaScript, no build step',
        choice:
          'No framework, bundler or package.json. Each behaviour (burger menu, hero video, sliders, lightbox, quiz, contact form) is one small script in helpers/, with one shared stylesheet. File and page names stay stable because the thesis text refers to them.',
        tradeoff:
          'There is no type checking, no bundling and no automated tests, and the navigation markup is repeated on every page, so every change is checked by hand in a browser.',
      },
      {
        title: 'Greek as the source of truth, English from a dictionary',
        choice:
          'The Greek text stays in the HTML and the English lives in one JavaScript object that a small script swaps in. The choice is stored in localStorage, or set with ?lang=en in the URL. Page titles and meta descriptions are translated the same way.',
        tradeoff:
          'A missing English key silently falls back to Greek, so I check every page in English mode after adding text. In return there is no dictionary to fetch, so switching is immediate and it works even when opened from disk.',
      },
      {
        title: 'One answer per quiz question, shared by both languages',
        choice:
          'Each round draws 10 questions at random from a pool of 50, with a running score. Every question has an English version next to the Greek one, but the correct answer is stored once, so the two languages cannot disagree.',
        tradeoff:
          'The options must stay in the same order in both languages, which limits how freely the English text can be reworded.',
      },
      {
        title: 'Embed the thesis PDF only where it works',
        choice:
          'The PDF is embedded inline only on wide desktop screens whose browser can show PDFs. Everywhere else, for example phones that render an empty black frame, the page shows a card with a download button instead.',
        tradeoff:
          'Two code paths to keep working, and mobile readers get a download instead of an inline view.',
      },
      {
        title: 'A contact form with explicit limits and a fallback',
        choice:
          'The form is validated in the browser (name, email format and message length limits) and sent through Web3Forms. The access key is public by design, so it is restricted to the site domain in the Web3Forms dashboard. If sending fails, the page shows a LinkedIn link instead.',
        tradeoff:
          'Client-side validation is only a convenience for the visitor, and I depend on a third-party service for delivery.',
      },
    ],
    stack: [
      { label: 'Front end', items: ['HTML', 'CSS', 'JavaScript (no framework)'] },
      {
        label: 'Content',
        items: ['WebP images', 'Looping hero video (mp4 and webm)', 'Greek and English'],
      },
      { label: 'Services', items: ['Web3Forms (contact form)'] },
      { label: 'Hosting', items: ['GitHub Pages, deployed on every push to main'] },
    ],
    result: [
      'The site is live with a home page and five pages: Theory, Quiz, Thesis, About and Contact. It has a Greek/English switch, a responsive layout with a burger menu, an image gallery with a lightbox and a back-to-top button.',
      'The version that was graded is kept as the git tag v1.0-thesis, so it stays reachable. Since then the site has a new design, an English version and a new quiz.',
    ],
    next: [
      'Add three depth levels per topic (plain explanation, high-school physics, first-year university), so the site bridges the gap between popular science and the thesis PDF.',
      'Show the working for every number: the formula, the values plugged in and the units, with sources cited.',
      'Review the physics content for correctness before adding anything new, and add a small automated check for broken links and missing images, because today everything is checked by hand.',
    ],
    links: [
      { label: 'Live site', href: 'https://paristat.github.io/thesis/' },
      { label: 'Source code on GitHub', href: 'https://github.com/ParisTat/thesis' },
      {
        label: 'Graded version (tag v1.0-thesis)',
        href: 'https://github.com/ParisTat/thesis/tree/v1.0-thesis',
      },
    ],
  },
  {
    slug: 'ever-after',
    title: 'Ever After: a wedding site that became a product',
    summary:
      'A bilingual wedding website with RSVP, guestbook, guest photo gallery and an admin editor, turned into a white-label product: one codebase, one Firebase project per customer.',
    metaDescription:
      'Case study: a wedding website rebuilt as a white-label product, with Firebase security rules tested in the emulator, checked per-customer deploys and a typed content model.',
    picture: diagramPicture,
    facts: [
      { value: '28', label: 'database rule tests' },
      { value: '1', label: 'codebase for all customers' },
      { value: '1', label: 'Firebase project per customer' },
      { value: '2', label: 'languages' },
    ],
    problem: [
      'I built a bilingual (English and Greek) wedding website for a real wedding in 2026. Guests RSVP, leave wishes and upload photos without logging in, and the couple manages everything from a password-protected admin area.',
      'Anonymous visitors writing to a public database make the interesting problem: what may a stranger write, read and delete? Once the site worked, I turned it into a product that can be sold more than once: the same code, deployed once per customer, with nothing customer-specific in the repository.',
    ],
    role: [
      'Sole developer and operator: data model, database security rules, authentication, the admin editor, tests, CI, and the release and deploy process.',
    ],
    decisions: [
      {
        title: 'Security rules are the real security',
        choice:
          'Public writes are create-only per entry, every field is checked for type and length, unknown fields are rejected, and RSVPs can only be read by an admin. An admin is a user ID listed under a database node that no client can write; checks in the UI are only cosmetic.',
        tradeoff:
          'Guests cannot edit or delete their own entry after sending it, only an admin can, and every new field needs both a rule and a test.',
      },
      {
        title: 'Test the rules in the Firebase emulator',
        choice:
          '28 test cases with the Firebase rules testing library cover anonymous creates, overwrites and deletes, field validation, admin-only reads, the admin node and the image-URL check. A separate CI job runs them on every pull request, and tests never touch a real project.',
        tradeoff:
          'The job is heavier than the unit tests (it needs Java and the Firebase tools), and a rule change only takes effect after a deliberate deploy of the database rules.',
      },
      {
        title: 'One Firebase project per customer, deploys that check first',
        choice:
          'Each customer has their own Firebase project, image account and gitignored configuration file, so one customer cannot affect another. A deploy script checks that the configuration is complete, that the build and the Firebase target are the same project, and that the working tree is clean and on a release tag, then type-checks, builds and deploys. The release process is documented, from tagging a version to rolling back.',
        tradeoff:
          'More projects to run and upgrade by hand, instead of one multi-tenant system. I chose isolation and reproducible builds over less operational work.',
      },
      {
        title: 'A typed, bilingual content model edited from the admin area',
        choice:
          'Everything couple-specific (names, date and times, venues, map links, bank details, contact email) lives in a typed content model stored in the database, with defaults in code and an editor tab in the admin area. One wedding date now drives the countdown, the calendar files and the gallery opening, replacing three hardcoded copies.',
        tradeoff:
          'Changing the shape of stored data is a breaking release that needs a migration step for each customer.',
      },
      {
        title: 'Guest photos go straight to image hosting, with tight checks',
        choice:
          'Guests upload from the browser with an unsigned preset, so no secret is shipped to the client. The database rules accept a photo URL only if it starts with that customer’s own cloud name, stored where clients cannot write, and contains no "..". The gallery shows resized, auto-format thumbnails; originals are never compressed.',
        tradeoff:
          'Limits on formats, file size and folder are set at the image host for each customer, outside the code, and every new thumbnail size costs transformation credits.',
      },
    ],
    stack: [
      {
        label: 'Front end',
        items: [
          'React 19',
          'TypeScript',
          'Vite',
          'React Router',
          'Tailwind CSS',
          'English and Greek',
        ],
      },
      {
        label: 'Back end',
        items: [
          'Firebase Realtime Database',
          'Firebase Authentication (email and password)',
          'Firebase Hosting with CSP, HSTS and other security headers',
        ],
      },
      { label: 'Images', items: ['Cloudinary (unsigned uploads, transformed thumbnails)'] },
      {
        label: 'Quality and delivery',
        items: [
          'Vitest and Testing Library',
          'Firebase emulator rules tests',
          'GitHub Actions CI',
          'Dependabot',
          'Per-customer deploy script',
        ],
      },
    ],
    result: [
      'The site ran a real wedding, and the code is now a product with a runbook for each new customer, a documented release process and a deploy script that checks the settings, the target and a release tag before deploying.',
    ],
    next: [
      'Write end-to-end tests for the main journeys (RSVP, wish, guest upload, admin login); today the rules, utilities and some components are covered, the journeys are not.',
      'Make linting a blocking CI check once the remaining errors are fixed, and split the largest admin component, which is over my own 800-line limit.',
      'Build the backup path and a download-all export for the couple into the product, so no single provider holds the only copy of the photos.',
    ],
    links: [],
    linksNote:
      "The code is private because it is a commercial product. I don't link live sites, to protect the couples and their guests. I am happy to walk through the code in an interview.",
  },
];

export const getCaseStudies = (lang: Lang): CaseStudy[] =>
  lang === 'en'
    ? caseStudies
    : caseStudies.map((study) => ({ ...study, ...greekCaseStudies[study.slug] }));

export const getCaseStudy = (slug: string, lang: Lang = 'en'): CaseStudy | undefined =>
  getCaseStudies(lang).find((study) => study.slug === slug);

/** Path of a case-study page, honouring the Vite base (`/portfolio/` in production). */
export const caseStudyPath = (slug: string, lang: Lang = 'en'): string =>
  `${homePath(lang)}projects/${slug}/`;
