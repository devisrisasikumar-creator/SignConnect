import { defineConfig } from 'vite';

// The app waits for the VRM to load at start-up, which needs a modern build target.
export default defineConfig({
  build: { target: 'esnext' },
  server: { host: true },
});
