// Un plein et son relevé partagent le même identifiant Firestore.
export function vehicleActivities(logs, expenses, filter = 'all') {
  const fills = new Set(expenses.filter((item) => item.type === 'fuel').map((item) => item.id));
  const readings = logs.filter((item) => !fills.has(item.id));
  return [...readings, ...expenses]
    .filter((item) => filter === 'all' || (item.type ?? 'mileage') === filter)
    .sort((a, b) => b.date - a.date || b.createdAt - a.createdAt);
}
