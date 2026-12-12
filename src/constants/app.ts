/** Per-app identity. Every storage key and the database name derive from this. */
export const APP_CONFIG = {
  name: 'Habitual',
  storagePrefix: 'habit-tracker',
  databaseName: 'habit-tracker.db',
  accent: {
    light: '#D97706',
    lightSoft: '#FEF3C7',
    dark: '#FCD34D',
    darkSoft: '#3A2A0B',
  },
} as const;
