# Portfolio: rules for every agent and collaborator

If this repo sits in Paris's `repos/` workspace, `../AGENTS.md` also applies (prompt defense baseline, team workflow,
conventions). This file adds repo specifics and wins if the two conflict.

## Project Overview

Personal developer portfolio of Paris Tataridis. React 19 + TypeScript app built with Vite (a home page plus one static HTML entry per case study, a multi-page build),
deployed to GitHub Pages at `https://paristat.github.io/portfolio/`. English at the root, Greek under `el/`. Contact form posts to Web3Forms.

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
index.tsx, index.html, App.tsx   # home page entry
caseStudyEntry.tsx, projects/<slug>/index.html  # case study pages: one HTML entry each, all mounting components/CaseStudy.tsx; copy lives in config/caseStudies.ts
el/                              # the same HTML entries in Greek (lang="el", Greek head text)
components/                      # header and page sections (Hero, ProjectsSection, StackSection, WorkSection, AiSection, ContactSection, ...)
components/black-hole/           # hero WebGL: black hole and sun shaders, renderer, frame budget (plain TS)
components/github-activity/      # weekly contribution bars from public/github-stats.json
config/                          # projects, pictures, case studies, CV; UI strings per language in config/strings/
utils/                           # mountPage (shared by the entries), language, pageTransitions, scrollToHash, useSeen
assets/                          # images, favicons; CV is always assets/documents/cv.pdf
public/                          # robots.txt, sitemap.xml, og-image; github-stats.json is generated (gitignored)
scripts/fetch-github-stats.mjs   # build-time GitHub GraphQL fetch; fails soft (no file = section hidden)
e2e/                             # Playwright smoke tests
.github/workflows/deploy.yml     # lint, test, e2e, fetch stats, build, deploy to Pages; on push to main + weekly cron
.github/workflows/ci.yml         # same checks on every PR to main, no deploy, no secrets
.github/dependabot.yml           # grouped updates; ignores @types/node majors (keep at CI's Node 24) ESLint majors (jsx-a11y needs 9) and TypeScript 7+ (typescript-eslint)
```

## Languages

- The URL is the choice: `/portfolio/` is English (the default), `/portfolio/el/` is Greek. No browser-language redirect and nothing stored. `components/LanguageSwitch.tsx` links to the same page in the other language and keeps the hash.
- `mountPage` reads `<html lang>` into `LanguageContext` (`utils/language.ts`). Components take text from `useStrings()` and build internal links with `homePath(lang)` / `caseStudyPath(slug, lang)`; never hard-code visible text or a root link.
- UI strings: `config/strings/en.ts`, and `el.ts` typed against it. Case studies: `config/caseStudies.ts`, Greek in `config/caseStudies.el.ts`. A missing Greek key or case study is a type error, but a missing list item or `linksNote` is not: the shape tests in `strings.test.ts` catch those, and `greek.test.tsx` catches English left behind.
- Greek copy: plain first person, no gendered wording about Paris; names, products, certificates and tech names stay in English.
- Font: Instrument Sans has no Greek, so `index.css` declares only the Greek subset of Commissioner and uses it under `html:lang(el)`. English pages never download it.

## Design and page transitions

- "Event Horizon": colour tokens in `index.css` `@theme`, Instrument Sans self-hosted through `@fontsource-variable/instrument-sans`. No third-party font request, and fonts are never inlined (`assetsInlineLimit`), because `font-src` is `'self'`.
- Cross-document view transitions need the new page complete in its first frame: the built entry script is `blocking="render"` (post step in `vite.config.ts`) and `utils/mountPage.tsx` renders with `flushSync`, then scrolls to the hash.
- The shared picture is any element with `data-shot="<slug>"`; `utils/pageTransitions.ts` names it only while it is on screen.
- Switching language never carries the picture (`pageTransitions.ts` compares the `el/` prefix).
- The header is one 65px row at every width (the case bar sticks under it). The phone menu (below `md`) is an overlay; opening it must not move anything.
- The star and its labels keep clear of the hero text (`layout()` in `components/black-hole/renderer.ts`, checked over a full orbit by `e2e/layout.spec.ts`). On phones Pause lives in the menu; the hero publishes it through `utils/heroMotion.ts`.
- Reveal effects may move or draw things but must never hide content.
- In-page links glide (`utils/smoothScroll.ts`, one delegated click handler). Do not add CSS `scroll-behavior: smooth`: arriving on a page must jump, or the shared picture breaks.
- Never hard-code `/portfolio/`; use `import.meta.env.BASE_URL`.
- Light and dark: dark is the default, the visitor's choice is `localStorage.theme`. `utils/theme.ts` sets `data-theme` on `<html>` (`useTheme` reads it); `public/theme-init.js` does the same before first paint, so each HTML entry loads it. Colours in `index.css` must be tokens with a light value under `:root[data-theme='light']`; `utils/themeContrast.test.ts` checks the ratios.
- Hero scene follows the theme: black hole in dark, sun in light (`createHeroScene`). At the hero a switch is carried by the star's ring: `components/heroSweep.ts` keeps each element in its old colours (`data-look`) until the ring reaches it, and `claimThemeSwitch` turns off the page-wide reveal. Elsewhere the normal reveal runs. A device too slow to animate gets a still frame and no pause button.
- A shader takes over a second to compile on Direct3D (the sun most). The scene on screen compiles at once; the other one in the background (`stage.poll` in `gl.ts`, started by `HeroScene.warm()` when idle or on reaching for the theme switch). Never query a program before the poll says it is done, and keep shader call sites few: each one is inlined.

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

- Add one: a `config/caseStudies.ts` entry (with its `picture` and `facts`) and its Greek in `config/caseStudies.el.ts`, a copy of `projects/<slug>/index.html` and `el/projects/<slug>/index.html` (own title, description, OG, canonical, hreflang), two `input`s in `vite.config.ts`, two `public/sitemap.xml` URLs and `hasCaseStudy` on its `config/projects.ts` entry. `caseStudyPages.test.ts` checks all of these.
- Copy is public: the wedding product's repos are private, so no links, code, Firebase IDs, keys, customer names or guest data. `config/caseStudies.test.ts` scans for the obvious ones.
