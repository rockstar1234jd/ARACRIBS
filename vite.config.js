import { defineConfig } from 'vite';
import app from './server/app.js';

function mount(server) {
  server.middlewares.use((req, res, next) => {
    if (req.url.startsWith('/api/')) return app(req, res);
    if (req.url === '/admin.html' || req.url === '/admin') req.url = '/';
    next();
  });
}
export default defineConfig({
  plugins: [{ name: 'aracribs-api', configureServer: mount, configurePreviewServer: mount }],
  server: {
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/server/data/**', '**/*.sqlite*'] },
  },
});
