// Toutes les clés de stockage au même endroit.
export const KEYS = {
  users: 'mizane:users',
  attempts: 'mizane:attempts',
  introSeen: 'mizane:introSeen',
  lastEmail: 'mizane:lastEmail',
  theme: 'mizane:themeMode',
  // SecureStore n'accepte que lettres, chiffres, « . », « - » et « _ ».
  session: 'mizane.session',
  userData: (userId) => `mizane:data:${userId}`,
};
