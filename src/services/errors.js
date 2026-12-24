const messages = {
  'auth/email-already-in-use': 'Un compte utilise déjà cette adresse e-mail.',
  'auth/invalid-email': 'Cette adresse e-mail est invalide.',
  'auth/invalid-credential': 'L’adresse e-mail ou le mot de passe est incorrect.',
  'auth/invalid-login-credentials': 'L’adresse e-mail ou le mot de passe est incorrect.',
  'auth/user-not-found': 'L’adresse e-mail ou le mot de passe est incorrect.',
  'auth/wrong-password': 'L’adresse e-mail ou le mot de passe est incorrect.',
  'auth/user-disabled': 'Ce compte est désactivé.',
  'auth/weak-password': 'Utilisez au moins 6 caractères pour le mot de passe.',
  'auth/password-does-not-meet-requirements': 'Le mot de passe ne respecte pas les exigences de sécurité.',
  'auth/network-request-failed': 'La connexion a échoué. Vérifiez votre accès à Internet.',
  'auth/operation-not-allowed': 'La connexion par e-mail et mot de passe doit être activée dans Firebase.',
  'auth/too-many-requests': 'Trop de tentatives. Réessayez dans quelques instants.',
  'permission-denied': 'Accès refusé. Vérifiez votre session et les règles Firestore.',
  'unauthenticated': 'Reconnectez-vous pour accéder à vos données.',
  unavailable: 'Le service est indisponible. Vérifiez votre connexion et réessayez.',
  'deadline-exceeded': 'Le délai de connexion est dépassé. Réessayez.',
  'not-found': 'Cette donnée est introuvable.',
};

export function errorMessage(error, fallback = 'Une erreur est survenue. Réessayez.') {
  const code = error?.code?.replace(/^firestore\//, '');
  if (messages[code]) return messages[code];
  if (error?.response?.status === 401) return messages.unauthenticated;
  if (error?.response?.status === 403) return messages['permission-denied'];
  if (error?.response?.status === 404) return 'Le catalogue Firestore est introuvable.';
  if (code === 'ERR_NETWORK') return messages.unavailable;
  if (code === 'ECONNABORTED' || code === 'ETIMEDOUT') return messages['deadline-exceeded'];
  return fallback;
}
