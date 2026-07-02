/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// El motor (cocomo-engine) no usa el DOM, por eso las pruebas corren en
// entorno 'node': son más rápidas y refuerzan que la lógica es TS puro.
export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
  },
});
