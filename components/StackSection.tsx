import React from 'react';
import { useStrings } from '../utils/language';

const StackSection: React.FC = () => {
  const t = useStrings().stack;

  return (
    <section id="stack" className="section bg-panel">
      <div className="wrap">
        <h2>{t.heading}</h2>
        <p className="lede mt-5 text-dim">{t.intro}</p>
        <ul className="mt-11">
          {t.rows.map((row) => (
            <li key={row.area} className="row">
              <b>{row.area}</b>
              <span>{row.tools}</span>
              <span className="text-dim">{row.where}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default StackSection;
