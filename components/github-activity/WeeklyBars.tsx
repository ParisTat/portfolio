import React, { useRef } from 'react';
import { useStrings } from '../../utils/language';
import { useSeen } from '../../utils/useSeen';
import type { WeeklyTotals } from './weeklyTotals';

/** The tallest bar stops here, leaving room for the number above it. */
const MAX_HEIGHT_PERCENT = 84;

const WeeklyBars: React.FC<WeeklyTotals> = ({ totals, from, to }) => {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const t = useStrings().activity;
  const max = Math.max(1, ...totals);

  return (
    <>
      <div
        ref={ref}
        className={`weeks${seen ? ' lit' : ''}`}
        role="img"
        aria-label={t.chartLabel(totals.join(', '))}
      >
        {totals.map((total, week) => (
          <i
            key={week}
            data-n={total}
            style={
              {
                '--i': week,
                height: `${(total / max) * MAX_HEIGHT_PERCENT}%`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[15px] text-dim">
        <span>{from}</span>
        <span>{to}</span>
      </div>
    </>
  );
};

export default WeeklyBars;
