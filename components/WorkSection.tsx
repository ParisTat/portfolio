import React from 'react';
import { useStrings } from '../utils/language';

/** The day job: internal code, so it is described rather than linked. */
const WorkSection: React.FC = () => {
  const t = useStrings().work;

  return (
    <section id="experience" className="section">
      <div className="wrap">
        <h2>{t.heading}</h2>
        <p className="lede mt-5 text-dim">{t.intro}</p>
        <div className="mt-11 grid gap-[clamp(24px,4vw,56px)] md:grid-cols-2">
          {t.areas.map((area) => (
            <div key={area.title}>
              <h3 className="mb-3 text-2xl">{area.title}</h3>
              <p className="text-dim">{area.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default WorkSection;
