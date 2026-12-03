const { put } = require('@vercel/blob');
const { sendCapi } = require('./_capi');

const clip = (v, n) => String(v == null ? '' : v).slice(0, n);

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).json({ ok: false }); return; }
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  b = b || {};
  const email = clip(b.email, 200).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { res.status(400).json({ ok: false, error: 'email' }); return; }
  const ts = new Date().toISOString();
  const rec = {
    ts, email, name: clip(b.name, 120), price: clip(b.price, 10),
    utm_source: clip(b.utm_source, 200), utm_medium: clip(b.utm_medium, 200), utm_campaign: clip(b.utm_campaign, 200),
    utm_content: clip(b.utm_content, 200), utm_term: clip(b.utm_term, 200), fbclid: clip(b.fbclid, 300),
    fbp: clip(b.fbp, 200), fbc: clip(b.fbc, 300), page: clip(b.page, 500), ref: clip(b.ref, 500),
    country: clip(req.headers['x-vercel-ip-country'], 10), ua: clip(req.headers['user-agent'], 300)
  };
  try {
    await put('leads/' + ts.replace(/[:.]/g, '-') + '-' + Math.random().toString(36).slice(2, 8) + '.json',
      JSON.stringify(rec), { access: 'private', contentType: 'application/json', addRandomSuffix: false });
    if (b.consent === 'yes') {
      await sendCapi(req, { event_name: 'InitiateCheckout', event_id: clip(b.event_id, 80), email, name: rec.name, value: rec.price,
        fbp: rec.fbp, fbc: rec.fbc, fbclid: rec.fbclid, page: rec.page });
    }
    res.status(200).json({ ok: true });
  } catch (e) {
    console.error('lead save failed', e && e.message);
    res.status(500).json({ ok: false });
  }
};
