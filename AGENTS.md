# Portfolio: rules for every agent and collaborator

If this repo sits in Paris's `repos/` workspace, `../AGENTS.md` also applies (prompt defense baseline, team workflow,
conventions). This file adds repo specifics and wins if the two conflict.

## Project Overview

Personal developer portfolio of Paris Tataridis. React 19 + TypeScript app built with Vite (a home page plus one static HTML entry per case study, a multi-page build),
deployed to GitHub Pages at `https://paristat.github.io/portfolio/`. Contact form posts to Web3Forms.

## Critical Rules

### 1. Code Organization

- Many small files over few large files; 200-400 lines typical, 800 max
- Sections live in `components/`, one component per file

### 2. Code Style

- Immutability always; no `console.log` in production code. `vite build` also strips every `console.*` and `debugger` (Oxc minifier `dropConsole`/`dropDebugger` under `build.rolldownOptions` in `vite.config.ts`), so debug with `npm run dev`
- Tailwind v4, built at compile time via `@tailwindcss/vite` (`index.css` holds the theme). No CDN
- Custom CSS in `index.css` goes inside `@layer base` or `@layer components`. Unlayered CSS overrides every Tailwind utility; this once un-fixed the header
- Tailwind v4 gotcha: an explicit `leading-*` beats the line height built into `md:text-*`, so set the breakpoint line height too (`leading-tight md:leading-none`)
- ESLint includes `jsx-a11y`; an inline disable needs a `-- reason`

### 3. Testing

- Vitest + Testing Library (jsdom). Coverage thresholds live in `vitest.config.ts` (80/80/80/75)
- Playwright smoke tests in `e2e/` build and serve the site, then check the page, the CV link, the contact form (Web3Forms mocked), and that there are no console errors or CSP violations
- jsdom can't catch layout bugs: check visual changes in a real browser (`npm run preview`)
- `npm run lint && npm run typecheck && npm test && npm run build` must pass before any commit

### 4. Security

- The workspace security rules apply (`../.claude/rules/ecc/*/security.md`, plain Markdown): no secrets in git, validate input, never read `.env*`
- This is a public static site: everything in the bundle is public. Only `VITE_*` values reach the client, and never put a private key in one
- GitHub Pages can't set HTTP headers. The CSP `<meta>` is injected at build time only (`buildContentSecurityPolicy` in `vite.config.ts`), so dev/HMR is unaffected. A new external origin (API, font, image) must be added there, or the browser blocks it
- No `'unsafe-inline'`: use React `style` props (applied via the CSSOM), never inline `<style>`/`<script>`
- `vite.config.ts` must not inject env vars via `define`
- The stats token (`STATS_TOKEN` or `GITHUB_TOKEN`) is scoped to the `fetch:stats` step in `deploy.yml` only; never widen it to the job

## File Structure

```
App.tsx, index.tsx, index.html   # entry
caseStudyEntry.tsx, projects/<slug>/index.html  # case study pages: one HTML entry each, all mounting components/CaseStudy.tsx; copy lives in config/caseStudies.ts
components/                      # page sections (Hero, ProjectsSection, ProjectCard, ContactSection, Footer, ...)
components/github-activity/      # heatmap + language bar, rendered from public/github-stats.json (loaded once in App via useGitHubStats; the Header's Activity link depends on it)
config/                          # project/CV data
hooks/, utils/                   # shared logic
assets/                          # images, favicons; CV is always assets/documents/cv.pdf
public/                          # robots.txt, sitemap.xml, og-image; github-stats.json is generated (gitignored)
scripts/fetch-github-stats.mjs   # build-time GitHub GraphQL fetch; fails soft (no file = section and its nav link hidden)
e2e/                             # Playwright smoke tests
.github/workflows/deploy.yml     # lint, test, e2e, fetch stats, build, deploy to Pages; on push to main + weekly cron
.github/workflows/ci.yml         # same checks on every PR to main, no deploy, no secrets
.github/dependabot.yml           # grouped updates; ignores @types/node majors (keep at CI's Node 24) ESLint majors (jsx-a11y needs 9) and TypeScript 7+ (typescript-eslint)
```

## Environment Variables

```bash
# Required (local: .env.local, CI: GitHub Actions secret of the same name)
VITE_WEB3FORMS_ACCESS_KEY=   # public by design; lock to the domain in the Web3Forms dashboard

# Optional, CI only (repo secret). Used only if the built-in GITHUB_TOKEN can't read contributions
STATS_TOKEN=                 # fine-grained PAT, read-only, no repo access needed
```

## Available Commands

- `npm run dev` / `npm run build` / `npm run preview`
- `npm run lint` / `npm run typecheck` / `npm test` / `npm run coverage`
- `npm run test:e2e` (first time: `npx playwright install chromium`)
- `npm run fetch:stats` (needs `GITHUB_TOKEN` in the shell; without it, it exits 0 and writes nothing)
- Update the CV: overwrite `assets/documents/cv.pdf` and commit (`docs: update CV`); the download name lives in `config/cvConfig.ts`

## Git Workflow

- Conventional commits: `feat:`, `fix:`, `refactor:`, `docs:`, `test:`
- Never commit to main directly. **Pushing to `main` deploys to production.**
- All checks must pass before merge
- A human merges; agents never push to `main`. No AI attribution trailers in commits
- Questions to people in Greek; code, comments, docs, commits and PRs in English
- Never read or print `.env*` files; only a names-only `.env.example` is committed

## Case study pages

- Add one: a `config/caseStudies.ts` entry, a copy of `projects/<slug>/index.html` (own title, description, OG, canonical), an `input` in `vite.config.ts`, a `public/sitemap.xml` URL and `caseStudySlug` on the project card. `caseStudyPages.test.ts` checks all of these.
- Copy is public: the wedding product's repos are private, so no links, code, Firebase IDs, keys, customer names or guest data. `config/caseStudies.test.ts` scans for the obvious ones.
