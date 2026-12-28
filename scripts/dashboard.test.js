import assert from 'node:assert/strict';
import test from 'node:test';
import { maintenancePlan, parseDate } from '../src/utils/maintenance.js';
import { filterExpenses, monthlyExpenses } from '../src/utils/expenses.js';

test('Priorité aux entretiens à faire, puis proches, puis sans historique', () => {
  const today = parseDate('2026-05-10');
  const rules = {
    timingBelt: { intervalMonths: 12 },
    airFilter: { intervalKm: 3000 },
    brakePads: { intervalKm: 2500 },
    oilChange: { intervalMonths: 3 },
  };
  const expenses = ['airFilter', 'brakePads', 'oilChange'].map((operation) =>
    ({ operation, date: parseDate('2026-01-01'), mileage: 1000 }));
  const plan = maintenancePlan(rules, expenses, 3100, 10, today);
  assert.deepEqual(plan.map((item) => item.operation), ['oilChange', 'brakePads', 'airFilter', 'timingBelt']);
  assert.deepEqual(plan.map((item) => item.status), ['overdue', 'soon', 'soon', 'unknown']);
});

test('Un entretien récent remplace le précédent même sans moyenne de trajet', () => {
  const today = parseDate('2026-05-10');
  const expenses = [21000, 10000].map((mileage) => ({ operation: 'oilChange', mileage, date: today }));
  const [next] = maintenancePlan({ oilChange: { intervalKm: 10000 } }, expenses, 21500, null, today);
  assert.equal(next.remainingKm, 9500);
  assert.equal(next.status, 'normal');
  assert.equal(next.dueDate, null);
});

test('Le détail du mois correspond au total de la voiture et conserve les centimes', () => {
  const expenses = [
    { vehicleId: 'a', type: 'fuel', cost: 100.1, date: parseDate('2026-01-01') },
    { vehicleId: 'a', type: 'maintenance', cost: 220.2, date: parseDate('2026-01-31') },
    { vehicleId: 'b', type: 'fuel', cost: 300, date: parseDate('2026-01-05') },
    { vehicleId: 'a', type: 'fuel', cost: 450, date: parseDate('2025-12-31') },
  ];
  const [month] = monthlyExpenses(filterExpenses(expenses, { vehicleId: 'a' }), new Date(2026, 0, 15), 1);
  const filters = { vehicleId: 'a', month: month.key };
  const rows = filterExpenses(expenses, filters);
  assert.equal(rows.reduce((sum, row) => sum + Math.round(row.cost * 100), 0), 32030);
  assert.equal(month.fuel, 100.1);
  assert.equal(month.maintenance, 220.2);
  assert.deepEqual(filterExpenses(expenses, { ...filters, type: 'fuel' }), [expenses[0]]);
  assert.equal(filterExpenses(expenses, {}).length, 4);
});
