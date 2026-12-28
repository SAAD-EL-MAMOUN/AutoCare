export const expenseLabels = { fuel: 'Carburant', maintenance: 'Entretien' };
export const money = new Intl.NumberFormat('fr-MA', { maximumFractionDigits: 2 });

export function fuelConsumption(expenses) {
  const fills = expenses.filter((entry) => entry.type === 'fuel')
    .sort((a, b) => a.date - b.date || a.mileage - b.mileage || a.createdAt - b.createdAt);
  let start = null;
  let liters = 0;
  let latest = null;
  for (const fill of fills) {
    if (start) liters += fill.liters;
    if (!fill.fullTank) continue;
    if (start && fill.mileage > start.mileage) {
      const distance = fill.mileage - start.mileage;
      latest = { value: liters * 100 / distance, distance, liters, date: fill.date };
    }
    start = fill;
    liters = 0;
  }
  return latest;
}

export function monthlyExpenses(expenses, now = new Date(), count = 6) {
  const monthFormatter = new Intl.DateTimeFormat('fr-MA', { month: 'short', year: '2-digit', timeZone: 'UTC' });
  const months = Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(now.getFullYear(), now.getMonth() - count + index + 1, 1));
    return { key: date.toISOString().slice(0, 7), label: monthFormatter.format(date), fuel: 0, maintenance: 0 };
  });
  const byMonth = new Map(months.map((month) => [month.key, month]));
  for (const entry of expenses) {
    const month = byMonth.get(new Date(entry.date).toISOString().slice(0, 7));
    if (month && Object.hasOwn(expenseLabels, entry.type)) month[entry.type] += Math.round(entry.cost * 100);
  }
  return months.map((month) => ({ ...month, fuel: month.fuel / 100, maintenance: month.maintenance / 100 }));
}

export function filterExpenses(expenses, { vehicleId, type, month }) {
  return expenses.filter((item) => (!vehicleId || item.vehicleId === vehicleId)
    && (!type || item.type === type)
    && (!month || new Date(item.date).toISOString().slice(0, 7) === month));
}
