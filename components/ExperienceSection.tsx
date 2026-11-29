import React from 'react';
import { experience, type ExperienceEntry } from '../config/experience';

interface ExperienceSectionProps {
  entries?: ExperienceEntry[];
}

// Renders nothing while there are no entries (placeholder until Paris supplies the content).
const ExperienceSection: React.FC<ExperienceSectionProps> = ({ entries = experience }) => {
  if (entries.length === 0) return null;

  return (
    <section id="experience" className="py-20 md:py-28">
      <div className="container mx-auto px-6">
        <h2 className="text-4xl md:text-5xl font-black text-white font-mono text-center mb-16">
          <span className="text-sky-400">//</span> Experience
        </h2>
        <ol className="max-w-3xl mx-auto space-y-8">
          {entries.map((entry) => (
            <li
              key={`${entry.company}-${entry.period}`}
              className="bg-slate-800/50 rounded-lg p-6 border border-slate-700/50"
            >
              <h3 className="text-xl font-bold text-white">
                {entry.role}, {entry.company}
              </h3>
              <p className="text-sm text-sky-300 font-mono mb-3">{entry.period}</p>
              <ul className="list-disc pl-5 space-y-1 text-slate-400">
                {entry.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

export default ExperienceSection;
