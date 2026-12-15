import { getAggregatedNews } from './rssService.mjs';

export default async function handler(req, res) {
  try {
    const forceRefresh = req.query?.refresh === '1';
    const topic = typeof req.query?.topic === 'string' ? req.query.topic.trim() : null;
    const data = await getAggregatedNews({ forceRefresh, topic });

    if (forceRefresh) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      res.setHeader('Pragma', 'no-cache');
    } else {
      const sMaxAge = Math.max(60, (data.refreshIntervalMinutes || 30) * 60);
      res.setHeader('Cache-Control', `s-maxage=${sMaxAge}, stale-while-revalidate=300`);
    }

    res.status(200).json(data);
  } catch (err) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(500).json({
      error: 'Failed to load positive news RSS feeds',
      message: err instanceof Error ? err.message : 'Unknown error',
    });
  }
}
