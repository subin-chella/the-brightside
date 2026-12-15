import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { getAggregatedNews } from './api/rssService.mjs';
import { fetchFullArticle, InvalidUrlError } from './api/articleService.mjs';

function rssApiPlugin() {
  return {
    name: 'brightside-rss-api',
    configureServer(server) {
      server.middlewares.use('/api/news', async (req, res) => {
        try {
          const url = new URL(req.url || '/', 'http://127.0.0.1');
          const forceRefresh = url.searchParams.get('refresh') === '1';
          const topic = url.searchParams.get('topic')?.trim() || null;
          const data = await getAggregatedNews({ forceRefresh, topic });

          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          if (forceRefresh) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
            res.setHeader('Pragma', 'no-cache');
          } else {
            res.setHeader('Cache-Control', 'no-cache');
          }
          res.end(JSON.stringify(data));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(
            JSON.stringify({
              error: 'Failed to load RSS feeds',
              message: err instanceof Error ? err.message : 'Unknown error',
            })
          );
        }
      });

      server.middlewares.use('/api/article', async (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        try {
          const parsedReq = new URL(req.url || '/', 'http://127.0.0.1');
          const articleUrl = parsedReq.searchParams.get('url')?.trim() || '';
          const title = parsedReq.searchParams.get('title')?.trim() || '';
          const forceRefresh = parsedReq.searchParams.get('refresh') === '1';

          if (!articleUrl) {
            res.statusCode = 400;
            res.setHeader('Cache-Control', 'no-store');
            res.end(
              JSON.stringify({
                ok: false,
                reason: 'invalid_url',
                error: 'Missing required "url" query parameter.',
                blocks: [],
                paragraphs: [],
              })
            );
            return;
          }

          const data = await fetchFullArticle({ url: articleUrl, title, forceRefresh });
          res.statusCode = 200;
          if (data.ok && !forceRefresh) {
            res.setHeader('Cache-Control', 'private, max-age=300');
          } else {
            res.setHeader('Cache-Control', 'no-store');
          }
          res.end(JSON.stringify(data));
        } catch (err) {
          res.setHeader('Cache-Control', 'no-store');
          if (err instanceof InvalidUrlError || err?.statusCode === 400) {
            res.statusCode = 400;
            res.end(
              JSON.stringify({
                ok: false,
                reason: 'invalid_url',
                error: err.message,
                blocks: [],
                paragraphs: [],
              })
            );
            return;
          }

          res.statusCode = 200;
          res.end(
            JSON.stringify({
              ok: false,
              reason: 'unavailable',
              blocks: [],
              paragraphs: [],
              cached: false,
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
