export const DAY_MS = 86400000;

export const operationLabels = {
  oilChange: 'Vidange',
  airFilter: 'Filtre à air',
  brakePads: 'Plaquettes de frein',
  timingBelt: 'Courroie de distribution',
};

export const demonstrationRules = {
  oilChange: { intervalKm: 10000, intervalMonths: 12 },
  airFilter: { intervalKm: 20000, intervalMonths: 12 },
  brakePads: { intervalKm: 30000, intervalMonths: null },
};

export function todayDate(now = new Date()) {
  const parts = [now.getFullYear(), now.getMonth() + 1, now.getDate()];
  return parts.map((part) => String(part).padStart(2, '0')).join('-');
}

export function parseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = Date.parse(value + 'T00:00:00.000Z');
  return Number.isFinite(date) && new Date(date).toISOString().slice(0, 10) === value ? date : null;
}

export function formatDate(date) {
  return new Intl.DateTimeFormat('fr-MA', { timeZone: 'UTC', dateStyle: 'medium' }).format(date);
}

export function dailyDistance(logs, weeklyEstimate) {
  const byDay = new Map();
  for (const log of logs) {
    if (!byDay.has(log.date) || log.mileage > byDay.get(log.date).mileage) byDay.set(log.date, log);
  }
  const recent = [...byDay.values()].sort((a, b) => a.date - b.date).slice(-5);
  const first = recent[0];
  const last = recent.at(-1);
  if (first && last.date > first.date && last.mileage >= first.mileage) {
    return { value: (last.mileage - first.mileage) / ((last.date - first.date) / DAY_MS), estimated: false };
  }
  return { value: weeklyEstimate == null ? null : weeklyEstimate / 7, estimated: weeklyEstimate != null };
}

function addMonths(date, months) {
  const target = new Date(date);
  const day = target.getUTCDate();
  target.setUTCDate(1);
  target.setUTCMonth(target.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return target.getTime();
}

export function predictMaintenance(rule, last, mileage, daily, today) {
  if (!last) return { status: 'unknown' };

  const nextMileage = rule.intervalKm == null ? null : last.mileage + rule.intervalKm;
  const remainingKm = nextMileage == null ? null : nextMileage - mileage;
  const calendarDate = rule.intervalMonths == null ? null : addMonths(last.date, rule.intervalMonths);
  const calendarDays = calendarDate == null ? null : (calendarDate - today) / DAY_MS;
  let mileageDate = null;
  if (remainingKm != null) {
    if (remainingKm <= 0) mileageDate = today;
    else if (daily > 0) {
      const projected = today + Math.ceil(remainingKm / daily) * DAY_MS;
      if (Number.isFinite(projected) && projected <= Date.UTC(9999, 11, 31)) mileageDate = projected;
    }
  }
  const dates = [mileageDate, calendarDate].filter((date) => date != null);
  const dueDate = dates.length ? Math.min(...dates) : null;
  const remainingDays = dueDate == null ? null : Math.max(0, Math.ceil((dueDate - today) / DAY_MS));
  const overdue = (remainingKm != null && remainingKm <= 0) || (calendarDays != null && calendarDays <= 0);
  const soon = (remainingKm != null && remainingKm <= 1000)
    || (dueDate != null && dueDate - today <= 30 * DAY_MS);
  const mileageProgress = remainingKm == null ? 0 : 1 - remainingKm / rule.intervalKm;
  const calendarProgress = calendarDate == null ? 0 : (today - last.date) / (calendarDate - last.date);
  return {
    nextMileage, remainingKm, dueDate, remainingDays,
    progress: Math.max(0, Math.min(1, Math.max(mileageProgress, calendarProgress))),
    status: overdue ? 'overdue' : soon ? 'soon' : 'normal',
  };
}

// Les dépenses arrivent de Firestore par date décroissante.
export function maintenancePlan(rules, expenses, mileage, daily, today) {
  const priority = { overdue: 0, soon: 1, normal: 2, unknown: 3 };
  return Object.entries(rules).map(([operation, rule]) => {
    const last = expenses.find((item) => item.operation === operation);
    return { operation, last, ...predictMaintenance(rule, last, mileage, daily, today) };
  }).sort((a, b) => priority[a.status] - priority[b.status]
    || (a.dueDate ?? Infinity) - (b.dueDate ?? Infinity)
    || (a.remainingKm ?? Infinity) - (b.remainingKm ?? Infinity));
}
