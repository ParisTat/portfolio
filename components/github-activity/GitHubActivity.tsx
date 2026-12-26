import React from 'react';
import { useLang, useStrings } from '../../utils/language';
import { useGitHubStats } from './useGitHubStats';
import WeeklyBars from './WeeklyBars';
import { weeklyTotals } from './weeklyTotals';

/**
 * Weekly public contributions from the build-time github-stats.json snapshot. Renders nothing when
 * the file is missing, still loading or fails validation, e.g. local dev without a GITHUB_TOKEN.
 */
const GitHubActivity: React.FC = () => {
  const state = useGitHubStats();
  const lang = useLang();
  const t = useStrings().activity;
  if (state.status !== 'success') return null;
  const weeks = weeklyTotals(state.data.weeks, lang);
  if (!weeks) return null;

  return (
    <section id="activity" className="section bg-panel">
      <div className="wrap">
        <h2>{t.heading}</h2>
        <p className="lede mt-4 text-dim">{t.intro}</p>
        <WeeklyBars {...weeks} />
      </div>
    </section>
  );
};

export default GitHubActivity;
