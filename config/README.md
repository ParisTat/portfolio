# Configuration

The site content lives here: `projects.ts` (project cards), `pictures.ts` (their screenshots),
`caseStudies.ts` (case study pages) and `cvConfig.ts` (below).

## Languages

All other visible text, including the Stack table and project descriptions, is in `strings/en.ts`
and `strings/el.ts`. Greek case studies are in `caseStudies.el.ts`. Change both languages together:
the type checker reports a missing Greek key, but not a missing list item or `linksNote`
(`strings/strings.test.ts` does), and nothing reports an outdated translation.

## CV Configuration

This folder contains the configuration for your CV download button.

## How to change the CV

The file is always `assets/documents/cv.pdf`: overwrite it and commit. `downloadName` in
`cvConfig.ts` is the name the visitor's browser saves it as.
