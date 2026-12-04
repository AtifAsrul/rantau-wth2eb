import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://rantau-uk.vercel.app',
  integrations: [react()],
  build: { inlineStylesheets: 'always' },
  server: { host: '127.0.0.1' },
});
