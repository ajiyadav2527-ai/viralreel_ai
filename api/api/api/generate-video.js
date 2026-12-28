export default async function handler(req, res) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Missing GEMINI_API_KEY on server' });
  }

  try {
    if (req.method === 'GET') {
      const { op } = req.query;
      if (!op) {
        return res.status(400).json({ error: 'Missing op query parameter' });
      }
      const pollRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/${op}?key=${apiKey}`
      );
      const pollData = await pollRes.json();
      return res.status(pollRes.status).json(pollData);
    }

    if (req.method === 'POST') {
      const startRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/veo-2.0-generate-001:predictLongRunning?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(req.body),
        }
      );
      const data = await startRes.json();
      return res.status(startRes.status).json(data);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Video proxy error' });
  }
}
