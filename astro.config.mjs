import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://rantau-uk.vercel.app',
  build: { inlineStylesheets: 'always' },
  server: { host: '127.0.0.1' },
});
