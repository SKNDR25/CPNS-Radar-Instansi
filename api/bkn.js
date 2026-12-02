export default async function handler(req, res) {
  const EVENT_ID = '01a1f6d0-b9de-7098-8ffc-ea929f5ad285';
  const API_URL = `https://api-rekrutmen.bkn.go.id/portal/api/spf/${EVENT_ID}`;

  try {
    const response = await fetch(API_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Origin': 'https://sscasn.bkn.go.id',
        'Referer': 'https://sscasn.bkn.go.id/'
      }
    });

    if (!response.ok) {
      return res.status(response.status).json({ error: true, message: `Upstream HTTP ${response.status}` });
    }

    const data = await response.json();
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ error: true, message: err.message || 'Gagal menghubungi API BKN' });
  }
}
