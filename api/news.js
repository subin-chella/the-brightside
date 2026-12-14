import { getAggregatedNews } from './rssService.mjs';

export default async function handler(req, res) {
  try {
    const forceRefresh = req.query?.refresh === '1';
    const data = await getAggregatedNews({ forceRefresh });
    // Cache at CDN/edge for 30 minutes (1800s)
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=300');
    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({
      error: 'Failed to load positive news RSS feeds',
      message: err instanceof Error ? err.message : 'Unknown error',
    });
  }
}
