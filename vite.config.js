import { defineConfig } from 'vite';
import app from './server/app.js';

function mount(server) {
  server.middlewares.use((req, res, next) => {
    if (req.url.startsWith('/api/')) return app(req, res);
    if (/^\/admin\/?(?:\?|$)/.test(req.url)) req.url = '/admin.html';
    next();
  });
}
export default defineConfig({
  build: { rolldownOptions: { input: ['index.html', 'admin.html'] } },
  plugins: [{ name: 'aracribs-api', configureServer: mount, configurePreviewServer: mount }],
  server: {
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/server/data/**', '**/*.sqlite*'] },
  },
});
