import { fetchFullArticle, InvalidUrlError } from './articleService.mjs';

export default async function handler(req, res) {
  const url = typeof req.query?.url === 'string' ? req.query.url.trim() : '';
  const title = typeof req.query?.title === 'string' ? req.query.title.trim() : '';
  const forceRefresh = req.query?.refresh === '1';

  if (!url) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(400).json({
      ok: false,
      reason: 'invalid_url',
      error: 'Missing required "url" query parameter.',
      blocks: [],
      paragraphs: [],
    });
    return;
  }

  try {
    const data = await fetchFullArticle({ url, title, forceRefresh });
    if (data.ok && !forceRefresh) {
      res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=600');
    } else {
      res.setHeader('Cache-Control', 'no-store');
    }
    res.status(200).json(data);
  } catch (err) {
    res.setHeader('Cache-Control', 'no-store');
    if (err instanceof InvalidUrlError || err?.statusCode === 400) {
      res.status(400).json({
        ok: false,
        reason: 'invalid_url',
        error: err.message,
        blocks: [],
        paragraphs: [],
      });
      return;
    }

    res.status(200).json({
      ok: false,
      reason: 'unavailable',
      resolvedUrl: url,
      blocks: [],
      paragraphs: [],
      cached: false,
    });
  }
}
