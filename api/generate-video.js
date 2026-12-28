export async function videoHandler(req, res) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Missing GEMINI_API_KEY on server' });
  }

  try {
    if (req.method === 'GET') {
      const { op } = req.query || {};
      if (!op || typeof op !== 'string') {
        return res.status(400).json({ error: 'Missing op query parameter' });
      }

      const pollUrl = `https://generativelanguage.googleapis.com/v1beta/${op}?key=${encodeURIComponent(apiKey)}`;
      const pollRes = await fetch(pollUrl);
      const pollData = await pollRes.json();
      return res.status(pollRes.status).json(pollData);
    }

    if (req.method === 'POST') {
      const startUrl = `https://generativelanguage.googleapis.com/v1beta/models/veo-2.0-generate-001:predictLongRunning?key=${encodeURIComponent(apiKey)}`;
      const startRes = await fetch(startUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req.body || {}),
      });
      const startData = await startRes.json();
      return res.status(startRes.status).json(startData);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Video proxy error' });
  }
}
