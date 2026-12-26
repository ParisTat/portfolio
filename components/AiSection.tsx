import React from 'react';
import { useStrings } from '../utils/language';

// Certificate names are not translated.
const CERTIFICATES = [
  'Prompt Engineering & Programming with OpenAI, Columbia University',
  'Get Started with Microsoft Fabric, Microsoft Learn',
  'Claude 101, Anthropic',
];

const AiSection: React.FC = () => {
  const { ai: t, newTab } = useStrings();

  return (
    <section id="ai" className="section">
      <div className="wrap">
        <h2>{t.heading}</h2>
        <div>
          <p className="lede mt-5 text-xl">{t.intro}</p>
          <ol className="my-7">
            {t.steps.map(({ step, what, who }) => (
              <li key={step} className="row">
                <b>{step}</b>
                <span>{what}</span>
                <span className="text-dim">{who}</span>
              </li>
            ))}
          </ol>
          <h3 className="mb-4 text-2xl">{t.certificates}</h3>
          <ul className="mb-4 space-y-2 text-dim">
            {CERTIFICATES.map((certificate) => (
              <li key={certificate}>{certificate}</li>
            ))}
          </ul>
          <a
            href="https://www.linkedin.com/in/paris-rafail-tataridis-494767231/"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t.more}
            <span className="sr-only"> ({newTab})</span>
          </a>
        </div>
      </div>
    </section>
  );
};

export default AiSection;
