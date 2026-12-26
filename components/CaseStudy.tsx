import React from 'react';
import { caseStudies, caseStudyPath, type CaseStudy as CaseStudyData } from '../config/caseStudies';
import { getProject } from '../config/projects';
import { homePath, useLang, useStrings } from '../utils/language';
import Footer from './Footer';
import Header from './Header';
import ProjectPicture from './ProjectPicture';

interface CaseStudyProps {
  study: CaseStudyData;
}

/** A heading beside its content on wide screens. */
const Block: React.FC<{ id: string; title: string; children: React.ReactNode }> = ({
  id,
  title,
  children,
}) => (
  <section aria-labelledby={id} className="split border-t border-line py-10">
    <h2 id={id} className="text-[clamp(26px,3vw,36px)]">
      {title}
    </h2>
    <div>{children}</div>
  </section>
);

const Paragraphs: React.FC<{ items: string[] }> = ({ items }) => (
  <div className="space-y-4">
    {items.map((text) => (
      <p key={text}>{text}</p>
    ))}
  </div>
);

const CaseStudy: React.FC<CaseStudyProps> = ({ study }) => {
  const { slug, title, summary, picture, facts, problem, role } = study;
  const { decisions, stack, result, next, links, linksNote } = study;
  const lang = useLang();
  const { caseStudy: t, projects, newTab } = useStrings();
  const home = homePath(lang);
  const allProjects = `${home}#project-${slug}`;
  const index = caseStudies.findIndex((other) => other.slug === slug);
  const following = caseStudies[(index + 1) % caseStudies.length];
  const titleOf = (projectSlug: string) => getProject(projectSlug)?.title ?? projectSlug;

  return (
    <>
      <Header slug={slug} />

      <nav aria-label={t.bar} className="case-bar">
        <div className="wrap flex min-h-16 items-center gap-[18px]">
          <a className="btn min-h-11 gap-2.5" href={allProjects}>
            <svg
              viewBox="0 0 18 18"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M8 3L2 9l6 6M2 9h14" />
            </svg>
            {t.allProjects}
          </a>
          <span className="text-base text-dim">{titleOf(slug)}</span>
        </div>
      </nav>

      <main className="wrap pt-[clamp(28px,4vw,48px)] pb-[clamp(64px,9vw,128px)]">
        <h1 className="mb-[18px] text-[clamp(40px,5.6vw,68px)]">{title}</h1>
        <p className="text-xl text-dim">{summary}</p>

        {/* shortcut: one picture per case study, add real screenshots here when they exist. */}
        <ProjectPicture picture={picture} slug={slug} draw="now" className="mt-9 max-h-[560px]" />

        <dl className="mb-4 grid grid-cols-2 gap-6 py-[30px] min-[821px]:grid-cols-4">
          {facts.map((fact) => (
            <div key={fact.label} className="flex flex-col">
              <dt className="order-2 text-[15px] text-dim">{fact.label}</dt>
              <dd className="mb-1.5 text-[clamp(24px,2.8vw,36px)] leading-tight font-semibold text-glow">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>

        <Block id="cs-problem" title={t.problem}>
          <Paragraphs items={problem} />
        </Block>

        <Block id="cs-role" title={t.role}>
          <Paragraphs items={role} />
        </Block>

        <section aria-labelledby="cs-decisions" className="pt-10 pb-6">
          <h2 id="cs-decisions" className="mb-9">
            {t.decisions}
          </h2>
          <ol>
            {decisions.map((decision) => (
              <li key={decision.title} className="decision">
                <h3 className="text-[23px] leading-tight">{decision.title}</h3>
                <p>{decision.choice}</p>
                <p className="text-dim">
                  <strong className="block text-ink">{t.tradeoff}</strong>
                  {decision.tradeoff}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <Block id="cs-stack" title={t.stack}>
          <dl>
            {stack.map((group) => (
              <div key={group.label} className="pb-4">
                <dt className="font-semibold">{group.label}</dt>
                <dd className="text-dim">{group.items.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </Block>

        <Block id="cs-result" title={t.result}>
          <Paragraphs items={result} />
        </Block>

        <Block id="cs-next" title={t.next}>
          <ul className="list-disc space-y-2 pl-5 marker:text-glow">
            {next.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Block>

        {(links.length > 0 || linksNote) && (
          <Block id="cs-links" title={t.links}>
            {links.length > 0 && (
              <ul className="space-y-2">
                {links.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} target="_blank" rel="noopener noreferrer">
                      {link.label}
                      <span className="sr-only"> ({newTab})</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {linksNote && <p className="text-dim">{linksNote}</p>}
          </Block>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-5 border-t border-line pt-9">
          <h2 className="text-[clamp(25px,2.6vw,34px)]">
            {t.nextProject(titleOf(following.slug))}
          </h2>
          <div className="btns">
            <a className="btn btn-main" href={caseStudyPath(following.slug, lang)}>
              {projects.readCaseStudy}{' '}
              <span className="sr-only">{projects.forProject(titleOf(following.slug))}</span>
            </a>
            <a className="btn" href={allProjects}>
              {t.allProjects}
            </a>
            <a className="btn" href={`${home}#contact`}>
              {t.contactMe}
            </a>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
};

export default CaseStudy;
