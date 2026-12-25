import { DAY_MS } from './maintenance.js';

export const deadlineLabels = {
  insurance: 'Assurance', inspection: 'Contrôle technique', vignette: 'Vignette', custom: 'Personnalisée',
};

export function deadlineStatus(date, today) {
  const days = Math.round((date - today) / DAY_MS);
  if (days < 0) return { days, label: 'Expirée' };
  if (days === 0) return { days, label: 'Aujourd’hui' };
  return { days, label: `Dans ${days} j` };
}

export function reminderDates(date, leadDays, now) {
  const day = new Date(date - leadDays * DAY_MS);
  const reminder = new Date(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), 9);
  if (reminder.getTime() > now) return reminder.getTime();
  const end = new Date(date);
  const final = new Date(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate(), 9);
  return final.getTime() > now ? final.getTime() : null;
}
