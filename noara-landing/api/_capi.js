const crypto = require('crypto');
const sha = (v) => crypto.createHash('sha256').update(String(v).trim().toLowerCase()).digest('hex');

// Отправка события в Meta Conversions API. Никогда не роняет основной запрос.
async function sendCapi(req, ev) {
  const token = process.env.META_CAPI_TOKEN, pixel = process.env.META_PIXEL_ID;
  if (!token || !pixel) return { skipped: 'no-config' };
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const user_data = {
    client_ip_address: ip || undefined,
    client_user_agent: req.headers['user-agent'] || undefined,
    fbp: ev.fbp || undefined,
    fbc: ev.fbc || (ev.fbclid ? 'fb.1.' + Date.now() + '.' + ev.fbclid : undefined),
    em: ev.email ? [sha(ev.email)] : undefined,
    fn: ev.name ? [sha(ev.name.split(' ')[0])] : undefined,
    country: req.headers['x-vercel-ip-country'] ? [sha(req.headers['x-vercel-ip-country'])] : undefined
  };
  const body = {
    data: [{
      event_name: ev.event_name,
      event_time: Math.floor(Date.now() / 1000),
      event_id: ev.event_id || undefined,
      action_source: 'website',
      event_source_url: ev.page || undefined,
      user_data,
      custom_data: { currency: 'EUR', value: Number(ev.value) || undefined, content_name: 'Твой успешный год' }
    }]
  };
  if (process.env.META_TEST_EVENT_CODE) body.test_event_code = process.env.META_TEST_EVENT_CODE;
  try {
    const r = await fetch('https://graph.facebook.com/v21.0/' + pixel + '/events?access_token=' + encodeURIComponent(token), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) console.error('capi error', r.status, JSON.stringify(j).slice(0, 300));
    return { status: r.status, events_received: j.events_received };
  } catch (e) { console.error('capi fail', e && e.message); return { error: true }; }
}
module.exports = { sendCapi };
