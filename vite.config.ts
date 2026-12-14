import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { getAggregatedNews } from './api/rssService.mjs';

function rssApiPlugin() {
  return {
    name: 'vidiyal-rss-api',
    configureServer(server) {
      server.middlewares.use('/api/news', async (req, res) => {
        try {
          const url = new URL(req.url || '/', 'http://127.0.0.1');
          const forceRefresh = url.searchParams.get('refresh') === '1';
          const data = await getAggregatedNews({ forceRefresh });
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify(data));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              error: 'Failed to load RSS feeds',
              message: err instanceof Error ? err.message : 'Unknown error',
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), rssApiPlugin()],
});
