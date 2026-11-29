import React from 'react';
import { skillGroups } from '../config/skills';

const SkillsSection: React.FC = () => (
  <section id="skills" className="py-20 md:py-28">
    <div className="container mx-auto px-6">
      <div className="text-center mb-16">
        <h2 className="text-4xl md:text-5xl font-black text-white font-mono">
          <span className="text-sky-400">//</span> What I Work On
        </h2>
        <p className="text-lg text-slate-400 mt-4">
          From the database to the interface, with tests and CI around it.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {skillGroups.map((group) => (
          <div
            key={group.title}
            className="bg-slate-800/50 rounded-lg p-6 border border-slate-700/50 backdrop-blur-xs"
          >
            <h3 className="text-xl font-bold text-white mb-4">{group.title}</h3>
            <ul className="flex flex-wrap gap-2">
              {group.skills.map((skill) => (
                <li
                  key={skill}
                  className="bg-sky-900/50 text-sky-300 text-xs font-semibold px-3 py-1 rounded-full font-mono"
                >
                  {skill}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default SkillsSection;
