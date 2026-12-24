export const MIN_MANUFACTURING_YEAR = 1886;

export function validateCredentials(email, password, registration = false) {
  const errors = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = 'Saisissez une adresse e-mail valide.';
  }
  if (!password) errors.password = 'Saisissez votre mot de passe.';
  else if (registration && password.length < 6) {
    errors.password = 'Utilisez au moins 6 caractères.';
  }
  return errors;
}

export function validateVehicle(form) {
  const errors = {};
  const modelLabel = form.modelLabel.trim();
  const licensePlate = form.licensePlate.trim().replace(/\s+/g, ' ').toUpperCase();
  const year = form.manufacturingYear.trim();
  const mileage = form.currentMileage.trim();
  const manufacturingYear = Number(year);
  const currentMileage = Number(mileage);
  const maxYear = new Date().getUTCFullYear();

  if (modelLabel.length < 2 || modelLabel.length > 80) {
    errors.modelLabel = 'Saisissez un modèle de 2 à 80 caractères.';
  }
  if (licensePlate.length < 3 || licensePlate.length > 24) {
    errors.licensePlate = 'Saisissez une immatriculation de 3 à 24 caractères.';
  }
  if (!/^\d{4}$/.test(year) || manufacturingYear < MIN_MANUFACTURING_YEAR || manufacturingYear > maxYear) {
    errors.manufacturingYear = `Saisissez une année entre ${MIN_MANUFACTURING_YEAR} et ${maxYear}.`;
  }
  if (!/^\d+$/.test(mileage) || !Number.isSafeInteger(currentMileage)) {
    errors.currentMileage = 'Saisissez un kilométrage entier positif ou nul.';
  }

  return {
    errors,
    vehicle: {
      modelId: form.modelId ?? null,
      modelLabel,
      licensePlate,
      manufacturingYear,
      currentMileage,
    },
  };
}
