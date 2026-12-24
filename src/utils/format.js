const numberFormat = new Intl.NumberFormat('fr-MA');

export function formatMileage(kilometers) {
  return `${numberFormat.format(kilometers)} km`;
}

export function normalizeSearch(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export function compareVehicles(first, second) {
  return first.modelLabel.localeCompare(second.modelLabel, 'fr')
    || first.licensePlate.localeCompare(second.licensePlate, 'fr')
    || first.id.localeCompare(second.id);
}
