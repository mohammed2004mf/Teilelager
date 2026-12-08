import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  // Tests lesen keine .env-Dateien: sie dürfen nie mit der echten Datenbank arbeiten.
  envDir: mode === 'test' ? false : undefined,
  build: {
    target: 'es2022',
    // Die Excel-Bibliothek für die Sicherung ist groß, wird aber nur beim Klick geladen
    chunkSizeWarningLimit: 1200,
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'happy-dom',
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '', TZ: 'Europe/Berlin' },
    setupFiles: ['tests/setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/util.ts', 'src/store.ts', 'src/backend.ts', 'src/ui/buchung.ts'],
      reporter: ['text'],
    },
  },
}));
