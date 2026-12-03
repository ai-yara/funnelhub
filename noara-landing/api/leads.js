const { list, get } = require('@vercel/blob');

const COLS = ['ts', 'email', 'name', 'price', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'country', 'ref', 'page'];
const esc = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';

async function readText(stream) {
  const chunks = [];
  for await (const c of stream) chunks.push(Buffer.from(c));
  return Buffer.concat(chunks).toString('utf8');
}

module.exports = async (req, res) => {
  const key = (req.query && req.query.key) || '';
  if (!process.env.LEADS_KEY || key !== process.env.LEADS_KEY) { res.status(401).send('Нет доступа'); return; }
  const blobs = [];
  let cursor;
  do {
    const r = await list({ prefix: 'leads/', cursor, limit: 1000 });
    blobs.push(...r.blobs); cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  const rows = [];
  for (const b of blobs) {
    try { const g = await get(b.pathname, { access: 'private' }); if (g && g.stream) rows.push(JSON.parse(await readText(g.stream))); } catch (e) { console.error('read', b.pathname, e && e.message); }
  }
  rows.sort((a, b) => (a.ts < b.ts ? 1 : -1));
  const csv = '﻿' + [COLS.join(','), ...rows.map((r) => COLS.map((c) => esc(r[c])).join(','))].join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="noara-leads.csv"');
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).send(csv);
};
