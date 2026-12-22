import { defineConfig } from 'vite';
import { sharePages } from './share-pages';

export default defineConfig({
  base: './',
  plugins: [sharePages()],
  server: {
    port: 3000
  }
});
