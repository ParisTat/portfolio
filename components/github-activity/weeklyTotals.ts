import type { Lang } from '../../utils/language';
import type { ContributionDay } from './types';

export const WEEKS_SHOWN = 17;

export interface WeeklyTotals {
  totals: number[];
  from: string;
  to: string;
}

const LOCALES: Record<Lang, string> = { en: 'en-GB', el: 'el-GR' };

const formatDate = (isoDate: string, lang: Lang): string =>
  new Date(`${isoDate}T00:00:00Z`).toLocaleDateString(LOCALES[lang], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

/** One total per week for the most recent weeks, or null when there are no days to show. */
export function weeklyTotals(weeks: ContributionDay[][], lang: Lang = 'en'): WeeklyTotals | null {
  const recent = weeks.filter((week) => week.length > 0).slice(-WEEKS_SHOWN);
  if (recent.length === 0) return null;
  const lastWeek = recent[recent.length - 1];
  return {
    totals: recent.map((week) => week.reduce((sum, day) => sum + day.count, 0)),
    from: formatDate(recent[0][0].date, lang),
    to: formatDate(lastWeek[lastWeek.length - 1].date, lang),
  };
}
