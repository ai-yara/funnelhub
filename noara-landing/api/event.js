const { sendCapi } = require('./_capi');
const clip = (v, n) => String(v == null ? '' : v).slice(0, n);
const ALLOWED = ['Purchase'];
module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).json({ ok: false }); return; }
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } } b = b || {};
  if (!ALLOWED.includes(b.event_name) || b.consent !== 'yes') { res.status(200).json({ ok: true, skipped: true }); return; }
  const r = await sendCapi(req, { event_name: b.event_name, event_id: clip(b.event_id, 80), email: clip(b.email, 200), name: clip(b.name, 120),
    value: clip(b.value, 10), fbp: clip(b.fbp, 200), fbc: clip(b.fbc, 300), fbclid: clip(b.fbclid, 300), page: clip(b.page, 500) });
  res.status(200).json({ ok: true, capi: r.status || r.skipped || 'err' });
};
