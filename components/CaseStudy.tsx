import React from 'react';
import type { CaseStudy as CaseStudyData } from '../config/caseStudies';
import Footer from './Footer';

interface CaseStudyProps {
  study: CaseStudyData;
}

const HOME_PROJECTS = `${import.meta.env.BASE_URL}#projects`;
const HOME = import.meta.env.BASE_URL;

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400 rounded-xs';
const linkClass = `text-sky-300 underline underline-offset-4 hover:text-sky-200 motion-safe:transition-colors ${focusRing}`;

const SectionHeading: React.FC<{ id: string; children: React.ReactNode }> = ({ id, children }) => (
  <h2
    id={id}
    className="text-2xl md:text-3xl font-black text-white font-mono mb-6 before:content-['//'] before:text-sky-400 before:mr-3"
  >
    {children}
  </h2>
);

const Paragraphs: React.FC<{ items: string[] }> = ({ items }) => (
  <div className="space-y-4 text-lg leading-relaxed text-slate-300">
    {items.map((text) => (
      <p key={text}>{text}</p>
    ))}
  </div>
);

const CaseStudy: React.FC<CaseStudyProps> = ({ study }) => {
  const { title, summary, imageUrl, imageAlt, problem, role, decisions, stack, result, next } =
    study;
  const { links, linksNote } = study;

  return (
    <div className="bg-slate-900 text-slate-300 font-sans min-h-screen animated-grid flex flex-col">
      <header className="border-b border-slate-800 bg-slate-900/90">
        <div className="container mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <a
            href={HOME}
            className={`text-xl font-bold text-white tracking-wider font-mono hover:text-sky-400 ${focusRing}`}
          >
            &gt; DevFolio
          </a>
          <nav aria-label="Case study">
            <a href={HOME_PROJECTS} className={`font-medium ${linkClass}`}>
              <span aria-hidden="true">&larr;</span> Back to projects
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <div className="container mx-auto px-6 py-12 md:py-20 max-w-4xl">
          <p className="font-mono text-sm text-sky-400 mb-3">Case study</p>
          <h1 className="text-4xl md:text-6xl font-black text-white leading-tight md:leading-tight">
            {title}
          </h1>
          <p className="text-xl text-slate-400 mt-6">{summary}</p>

          <figure className="mt-10">
            <img
              src={imageUrl}
              alt={imageAlt}
              width={800}
              height={256}
              className="w-full h-48 md:h-72 object-cover rounded-lg border border-slate-700/50"
            />
            {/* Marked spot: replace with real screenshots (with alt text) when they exist. */}
            <figcaption
              data-testid="screenshots-placeholder"
              className="mt-3 rounded-lg border border-dashed border-slate-600 px-4 py-6 text-center text-sm text-slate-400"
            >
              Screenshots coming soon.
            </figcaption>
          </figure>

          <div className="mt-16 space-y-16">
            <section aria-labelledby="cs-problem">
              <SectionHeading id="cs-problem">Problem</SectionHeading>
              <Paragraphs items={problem} />
            </section>

            <section aria-labelledby="cs-role">
              <SectionHeading id="cs-role">My role</SectionHeading>
              <Paragraphs items={role} />
            </section>

            <section aria-labelledby="cs-decisions">
              <SectionHeading id="cs-decisions">Approach and key decisions</SectionHeading>
              <ol className="space-y-6">
                {decisions.map((decision) => (
                  <li
                    key={decision.title}
                    className="rounded-lg border border-slate-700/50 bg-slate-800/50 p-6"
                  >
                    <h3 className="text-xl font-bold text-white mb-3">{decision.title}</h3>
                    <p className="text-slate-300 leading-relaxed">{decision.choice}</p>
                    <p className="mt-4 text-slate-400 leading-relaxed">
                      <strong className="font-mono text-sm text-sky-300">Trade-off: </strong>
                      <span>{decision.tradeoff}</span>
                    </p>
                  </li>
                ))}
              </ol>
            </section>

            <section aria-labelledby="cs-stack">
              <SectionHeading id="cs-stack">Tech stack</SectionHeading>
              <dl className="space-y-4">
                {stack.map((group) => (
                  <div key={group.label}>
                    <dt className="font-mono text-sm text-slate-400 mb-2">{group.label}</dt>
                    <dd>
                      <ul className="flex flex-wrap gap-2">
                        {group.items.map((item) => (
                          <li
                            key={item}
                            className="bg-sky-900/50 text-sky-300 text-xs font-semibold px-3 py-1 rounded-full font-mono"
                          >
                            {item}
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            <section aria-labelledby="cs-result">
              <SectionHeading id="cs-result">Result and what I would do next</SectionHeading>
              <Paragraphs items={result} />
              <h3 className="text-xl font-bold text-white mt-8 mb-3">Next</h3>
              <ul className="list-disc pl-6 space-y-2 text-lg text-slate-300 marker:text-sky-400">
                {next.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

            {(links.length > 0 || linksNote) && (
              <section aria-labelledby="cs-links">
                <SectionHeading id="cs-links">Links</SectionHeading>
                {links.length > 0 && (
                  <ul className="space-y-2 text-lg">
                    {links.map((link) => (
                      <li key={link.href}>
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={linkClass}
                        >
                          {link.label}
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
                {linksNote && <p className="mt-4 text-slate-400">{linksNote}</p>}
              </section>
            )}
          </div>

          <p className="mt-16">
            <a href={HOME_PROJECTS} className={`font-medium ${linkClass}`}>
              <span aria-hidden="true">&larr;</span> Back to projects
            </a>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CaseStudy;
