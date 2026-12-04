// Mitra inventory — one small service for Google Cloud Run (and Koxfin).
//   /                 the admin app (stock.mitra.clothing)
//   /api/...          admin API (signed-in owner or staff)
//   /api/public/...   what the shop (mitra.clothing) uses: catalogue, orders
// No framework: Node's own http module, so it starts fast and has almost nothing to patch.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Core = require('./lib/core');
const channels = require('./lib/channels');
const db = require('./lib/db')();
const files = require('./lib/files')();
const scan = require('./lib/scan');
const mail = require('./lib/mail');
const Emails = require('./lib/emails');
const shopSettings = async () => (await db.get('settings', 'shop')) || {};
const teamEmails = async s => {
  const own = String(process.env.TEAM_EMAILS || s.teamEmails || '').split(/[,;\s]+/).filter(Boolean);
  return own.length ? own : (await db.list('users')).filter(u => u.role === 'owner' && !u.disabled && !u.invited).map(u => u.email);
};
const notify = async (event, order) => { // the buyer's email (Resend), the team's new-order alert, and any outside webhook
  if (process.env.NOTIFY_WEBHOOK) {
    try { await fetch(process.env.NOTIFY_WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event, order }), signal: AbortSignal.timeout(8000) }); } catch (e) { console.error('notify failed', e.message); }
  }
  if (!mail.on()) return;
  try {
    const s = await shopSettings(), kind = Emails.EVENT[event];
    if (kind && s.emailCustomers !== false && order.customer && order.customer.email) {
      const m = Emails.render(kind, order, { settings: s });
      const r = await mail.send({ to: order.customer.email, ...m, tag: kind });
      await db.update('orders', order.no, cur => !cur ? undefined : ({ ...cur, history: [...(cur.history || []), { at: now(), what: r.ok ? `Email sent to the customer: ${m.subject}` : `Email to the customer failed: ${r.error}` }] }));
    }
    if (event === 'order.placed') {
      const to = await teamEmails(s);
      if (to.length) await mail.send({ to, ...Emails.render('newOrder', order, { lang: 'en', settings: s }), tag: 'new_order' });
    }
  } catch (e) { console.error('order email', e); }
};
const core = Core.make({ db, files, channels, notify, mailOn: mail.on, rand: n => crypto.randomBytes(n).toString('hex') });

const PORT = process.env.PORT || 8080;
const PUBLIC = path.join(__dirname, 'public');
const SHOP_ORIGINS = (process.env.SHOP_ORIGINS || '').split(/[,;]/).map(s => s.trim()).filter(Boolean); // e.g. https://mitra.clothing
const SECURE = process.env.NODE_ENV === 'production';

/* ---------------- helpers ---------------- */
const now = () => new Date().toISOString();
const err = (status, message) => Object.assign(new Error(message), { status });
function send(res, status, body, headers = {}) {
  const isBuf = Buffer.isBuffer(body), payload = isBuf || typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': isBuf || typeof body === 'string' ? (headers['Content-Type'] || 'text/plain; charset=utf-8') : 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff', ...headers });
  res.end(payload);
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let n = 0;
    req.on('data', c => { n += c.length; if (n > limit) { reject(err(413, 'That file is too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
async function json(req) { const b = await readBody(req, 1e6); if (!b.length) return {}; try { return JSON.parse(b.toString('utf8')); } catch (e) { throw err(400, 'Bad request'); } }
const clean = (s, max = 400) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
const money = n => Math.max(0, Math.round(Number(n) || 0));

/* ---------------- auth: owner and staff ---------------- */
let SECRET = process.env.SESSION_SECRET || null;
async function secret() {
  if (SECRET) return SECRET;
  const s = await db.update('settings', 'secret', cur => cur || { value: crypto.randomBytes(32).toString('hex') });
  return (SECRET = s.value);
}
function hashPw(pw, salt = crypto.randomBytes(16).toString('hex')) { return { salt, hash: crypto.scryptSync(pw, salt, 64).toString('hex') }; }
function checkPw(pw, u) { if (!u.salt || !u.hash) return false; const h = crypto.scryptSync(pw, u.salt, 64); return crypto.timingSafeEqual(h, Buffer.from(u.hash, 'hex')); }
async function signSession(email) {
  const body = Buffer.from(JSON.stringify({ e: email, x: Date.now() + 1000 * 60 * 60 * 24 * 30 })).toString('base64url');
  const sig = crypto.createHmac('sha256', await secret()).update(body).digest('base64url');
  return body + '.' + sig;
}
async function readSession(req) {
  const m = (req.headers.cookie || '').match(/(?:^|;\s*)mitra_s=([^;]+)/); if (!m) return null;
  const [body, sig] = m[1].split('.'); if (!body || !sig) return null;
  const good = crypto.createHmac('sha256', await secret()).update(body).digest('base64url');
  if (good.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(sig))) return null;
  let p; try { p = JSON.parse(Buffer.from(body, 'base64url').toString()); } catch (e) { return null; }
  if (!p.e || p.x < Date.now()) return null;
  const u = await db.get('users', p.e); if (!u || u.disabled) return null;
  return u;
}
const cookie = (v, maxAge) => `mitra_s=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${SECURE ? '; Secure' : ''}`;
const publicUser = u => ({ email: u.email, name: u.name, role: u.role, invited: !!u.invited });
const tries = new Map(); // login attempts per IP
function slowDown(ip) { const t = tries.get(ip) || { n: 0, at: Date.now() }; if (Date.now() - t.at > 15 * 60e3) { t.n = 0; t.at = Date.now(); } t.n++; tries.set(ip, t); if (t.n > 10) throw err(429, 'Too many tries. Wait 15 minutes.'); }

/* ---------------- routes ---------------- */
const routes = [];
const on = (method, pattern, role, fn) => routes.push({ method, re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), role, fn });

// public: the shop
on('GET', '/api/public/catalog', null, () => core.catalog());
on('POST', '/api/public/orders', null, async req => { const o = await core.placeOrder(await json(req), await db.get('settings', 'shop')); return { no: o.no, total: o.total, status: o.status }; });
on('GET', '/api/public/orders/:no', null, async (req, m, u, url) => { // buyer checks an order: needs the order number and the phone number
  const o = await db.get('orders', decodeURIComponent(m.no)); const phone = (url.searchParams.get('phone') || '').replace(/\D/g, '');
  if (!o || !phone || o.customer.phone.replace(/\D/g, '') !== phone) throw err(404, 'Order not found');
  return { no: o.no, at: o.at, status: o.status, payment: o.payment, total: o.total, lines: o.lines.map(({ name, name_th, size, qty, price, image }) => ({ name, name_th, size, qty, price, image })), tracking: o.tracking || null };
});
on('GET', '/api/public/contact', null, async () => { const s = (await db.get('settings', 'shop')) || {}; return { lineOA: s.lineOA || '', facebookPage: s.facebookPage || '' }; });

// sign in
on('GET', '/api/setup', null, async () => {
  try { return { needsOwner: !(await db.list('users')).length, db: db.kind }; }
  catch (e) { // usually: Firestore has not been created in this Google Cloud project yet
    console.error('database not reachable:', e.message);
    throw Object.assign(new Error('DATABASE: ' + String(e.message || e).slice(0, 200)), { status: 503 });
  }
});
on('POST', '/api/setup', null, async (req, m, u, url, res) => {
  if ((await db.list('users')).length) throw err(403, 'Already set up');
  const b = await json(req), email = clean(b.email, 160).toLowerCase();
  if (process.env.OWNER_EMAIL && email !== process.env.OWNER_EMAIL.toLowerCase()) throw err(403, 'Use the owner email this app was set up for');
  if (!/^\S+@\S+\.\S+$/.test(email) || String(b.password || '').length < 8) throw err(400, 'Enter an email and a password of at least 8 characters');
  const user = { email, name: clean(b.name, 80) || 'Owner', role: 'owner', ...hashPw(String(b.password)), createdAt: now() };
  await db.set('users', email, user);
  res.setHeader('Set-Cookie', cookie(await signSession(email), 60 * 60 * 24 * 30));
  return publicUser(user);
});
on('POST', '/api/login', null, async (req, m, u, url, res) => {
  slowDown(String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0].trim());
  const b = await json(req), user = await db.get('users', clean(b.email, 160).toLowerCase());
  if (!user || user.disabled || !checkPw(String(b.password || ''), user)) throw err(401, 'Email or password is not right');
  res.setHeader('Set-Cookie', cookie(await signSession(user.email), 60 * 60 * 24 * 30));
  return publicUser(user);
});
// one-time links for invites (48 h) and password resets (1 h); only a hash of the link is stored
const STOCK_URL = () => (process.env.APP_URL || 'https://stock.mitra.clothing').replace(/\/$/, '');
const tokenId = t => crypto.createHash('sha256').update(String(t)).digest('hex');
async function makeLink(email, kind) {
  const t = crypto.randomBytes(24).toString('base64url');
  await db.set('tokens', tokenId(t), { email, kind, exp: Date.now() + (kind === 'invite' ? 48 : 1) * 3600e3 });
  return `${STOCK_URL()}/#/${kind === 'invite' ? 'welcome' : 'reset'}/${t}`;
}
async function readToken(t) {
  const rec = t && (await db.get('tokens', tokenId(t)));
  if (!rec || rec.exp < Date.now()) throw err(410, 'This link has expired or was already used. Ask for a new one.');
  const user = await db.get('users', rec.email); if (!user || user.disabled) throw err(410, 'This account is no longer active');
  return { rec, user };
}
async function sendInvite(user, by, lang) {
  const link = await makeLink(user.email, 'invite');
  const role = lang === 'en' ? (user.role === 'owner' ? 'Owner' : 'Staff') : (user.role === 'owner' ? 'เจ้าของร้าน' : 'พนักงาน');
  return mail.send({ to: user.email, ...Emails.render('invite', { name: user.name || user.email, email: user.email, role, by: by.name || by.email, link }, { lang }), tag: 'invite' });
}
on('POST', '/api/forgot', null, async req => {
  slowDown(String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0].trim());
  const b = await json(req), user = await db.get('users', clean(b.email, 160).toLowerCase());
  if (!mail.on()) throw err(503, 'Email is not set up yet. Ask the shop owner to reset your password.');
  if (user && !user.disabled) { // same answer either way, so nobody can test which emails are on the team
    const link = await makeLink(user.email, user.invited ? 'invite' : 'reset');
    await mail.send({ to: user.email, ...Emails.render('reset', { email: user.email, link }, { lang: b.lang === 'en' ? 'en' : 'th' }), tag: 'reset' });
  }
  return { ok: true };
});
on('GET', '/api/token/:t', null, async (req, m) => { const { rec, user } = await readToken(m.t); return { kind: rec.kind, email: user.email, name: user.name }; });
on('POST', '/api/token/:t', null, async (req, m, u, url, res) => {
  slowDown(String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0].trim());
  const { rec, user } = await readToken(m.t), b = await json(req);
  if (String(b.password || '').length < 8) throw err(400, 'Use at least 8 characters');
  await db.update('users', user.email, cur => ({ ...cur, ...hashPw(String(b.password)), invited: false }));
  await db.del('tokens', tokenId(m.t));
  await core.audit({ email: user.email, name: user.name }, rec.kind === 'invite' ? 'user.joined' : 'user.password', user.email, rec.kind === 'invite' ? 'Accepted the invite and set a password' : 'Reset password by email');
  res.setHeader('Set-Cookie', cookie(await signSession(user.email), 60 * 60 * 24 * 30));
  return publicUser({ ...user, invited: false });
});
on('POST', '/api/logout', null, async (req, m, u, url, res) => { res.setHeader('Set-Cookie', cookie('', 0)); return { ok: true }; });
on('GET', '/api/me', 'staff', async (req, m, u) => publicUser(u));

// photos, videos, reading codes from a photo
on('POST', '/api/upload', 'staff', async (req, m, u, url) => {
  const type = (req.headers['content-type'] || '').split(';')[0];
  const buf = await readBody(req, 200 * 1024 * 1024);
  return files.save(url.searchParams.get('code'), type, buf);
});
on('POST', '/api/upload-link', 'staff', async req => { const b = await json(req); return (await files.uploadLink(b.code, String(b.type || ''), Number(b.size) || 0)) || { uploadUrl: null }; });
on('POST', '/api/scan', 'staff', async req => {
  const buf = await readBody(req, 15 * 1024 * 1024), r = await scan(buf);
  const found = []; for (const c of r.codes) { const x = await core.resolve(c); found.push({ code: x.code, exists: !!x.product, name: x.product ? (x.product.name_th || x.product.name_en) : null }); }
  return { text: r.text.slice(0, 2000), found };
});

// team & settings (owner)
on('GET', '/api/users', 'owner', async () => (await db.list('users')).map(publicUser));
on('POST', '/api/users', 'owner', async (req, m, me) => {
  const b = await json(req), email = clean(b.email, 160).toLowerCase(), pw = String(b.password || '');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw err(400, 'Enter a valid email');
  if (pw && pw.length < 8) throw err(400, 'Use a password of at least 8 characters, or leave it empty to send an email invite');
  if (!pw && !mail.on()) throw err(400, 'Email is not set up yet, so give this person a password');
  if (await db.get('users', email)) throw err(409, 'That person is already on the team');
  const user = { email, name: clean(b.name, 80), role: b.role === 'owner' ? 'owner' : 'staff', ...(pw ? hashPw(pw) : { invited: true }), createdAt: now() };
  await db.set('users', email, user);
  let sent = null; if (!pw) sent = await sendInvite(user, me, b.lang === 'en' ? 'en' : 'th');
  await core.audit(me, 'user.add', email, `Added ${user.name || email} as ${user.role}${pw ? '' : ' (email invite)'}`);
  return { ...publicUser(user), emailed: sent ? sent.ok : undefined, emailError: sent && !sent.ok ? sent.error : undefined };
});
on('POST', '/api/users/:email/invite', 'owner', async (req, m, me) => {
  const user = await db.get('users', decodeURIComponent(m.email)); if (!user) throw err(404, 'Not on the team');
  const b = await json(req), r = await sendInvite(user, me, b.lang === 'en' ? 'en' : 'th');
  if (!r.ok) throw err(502, r.error); return { ok: true };
});
on('POST', '/api/test-email', 'owner', async (req, m, me) => { // sends sample order emails to the owner, to check Resend works
  if (!mail.on()) throw err(400, 'Add RESEND_API_KEY to the Cloud Run service first');
  const b = await json(req), lang = b.lang === 'en' ? 'en' : 'th', s = await shopSettings();
  const sample = { no: 'MT000000-TEST', lang, lines: [{ code: 'PO-000-00', size: 'M', qty: 1, price: 2490, name: 'Sample hand-embroidered dress', name_th: 'เดรสปักมือ (ตัวอย่าง)', image: null }], subtotal: 2490, shipping: 0, total: 2490,
    delivery: 'standard', method: 'promptpay', payment: 'paid', status: 'shipped', tracking: 'TEST123456TH', carrier: 'thailandpost', customer: { name: me.name || 'Mitra', phone: '0800000000', email: me.email, address: 'Sample address, Bangkok 10110' } };
  const to = /^\S+@\S+\.\S+$/.test(clean(b.to, 160)) ? clean(b.to, 160) : me.email; // the owner can send a sample to any address
  const r = await mail.send({ to, ...Emails.render(b.kind && Emails.KINDS.includes(b.kind) && !['invite', 'reset'].includes(b.kind) ? b.kind : 'shipped', sample, { lang, settings: s }), tag: 'test' });
  if (!r.ok) throw err(502, r.error); return { ok: true, to };
});
on('DELETE', '/api/users/:email', 'owner', async (req, m, u) => {
  const email = decodeURIComponent(m.email); if (email === u.email) throw err(400, "You can't remove yourself");
  await db.del('users', email); await core.audit(u, 'user.remove', email, `Removed ${email} from the team`); return { ok: true };
});
on('POST', '/api/password', 'staff', async (req, m, u) => {
  const b = await json(req); if (!checkPw(String(b.current || ''), u)) throw err(401, 'Current password is not right');
  if (String(b.password || '').length < 8) throw err(400, 'Use at least 8 characters');
  await db.update('users', u.email, cur => ({ ...cur, ...hashPw(String(b.password)) })); await core.audit(u, 'user.password', u.email, 'Changed own password'); return { ok: true };
});

/* ---------------- LINE and Facebook webhooks ---------------- */
async function webhook(kind, req, res) {
  if (kind === 'meta' && req.method === 'GET') { // Meta checks the URL once when you connect it
    const u = new URL(req.url, 'http://x');
    if (u.searchParams.get('hub.mode') === 'subscribe' && channels.verifyToken() && u.searchParams.get('hub.verify_token') === channels.verifyToken()) return send(res, 200, u.searchParams.get('hub.challenge') || '');
    return send(res, 403, 'Forbidden');
  }
  if (req.method !== 'POST') return send(res, 405, '');
  const raw = await readBody(req, 1e6);
  const ok = kind === 'line' ? channels.lineSigned(raw, req.headers['x-line-signature']) : channels.metaSigned(raw, req.headers['x-hub-signature-256']);
  if (!ok) return send(res, 401, 'Bad signature');
  let body; try { body = JSON.parse(raw.toString('utf8')); } catch (e) { return send(res, 400, ''); }
  send(res, 200, 'ok'); // answer fast; LINE and Meta retry slow webhooks
  const events = kind === 'line' ? channels.lineEvents(body) : channels.metaEvents(body);
  for (const ev of events) {
    try {
      const known = await db.get('chats', `${ev.channel === 'line' ? 'line' : 'fb'}:${ev.userId}`);
      const prof = known && known.name && !/customer$/.test(known.name) ? {} : await (ev.channel === 'line' ? channels.lineProfile(ev.userId) : channels.metaProfile(ev.userId));
      await core.ingest({ ...ev, ...prof });
    } catch (e) { console.error('webhook', e); }
  }
}

/* ---------------- static files ---------------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.heic': 'image/heic', '.ico': 'image/x-icon' };
function serveFile(res, base, rel, cache) {
  const file = path.normalize(path.join(base, rel));
  if (!file.startsWith(base)) return send(res, 404, 'Not found');
  fs.stat(file, (e, st) => {
    if (e || !st.isFile()) { if (base === PUBLIC) return serveFile(res, PUBLIC, 'index.html', 'no-cache'); return send(res, 404, 'Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff' });
    fs.createReadStream(file).pipe(res);
  });
}

/* ---------------- server ---------------- */
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  if (p.startsWith('/api/public/')) { // the shop on another domain
    const origin = req.headers.origin;
    const ok = !origin || !SHOP_ORIGINS.length || SHOP_ORIGINS.includes(origin);
    if (origin && ok) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); res.setHeader('Access-Control-Allow-Methods', 'GET, POST'); }
    if (req.method === 'OPTIONS') return send(res, ok ? 204 : 403, '');
    if (!ok && req.method !== 'GET') return send(res, 403, { error: 'Not allowed' });
  }
  if (p === '/webhooks/line' || p === '/webhooks/meta') { try { return await webhook(p.slice(10), req, res); } catch (e) { console.error(e); if (!res.headersSent) return send(res, 500, ''); return; } }
  // label QR codes: …/s/PO-765-11/M — a phone camera opens this and lands on the item in the app
  { const s = p.match(/^\/s\/([A-Za-z]{2,3}-\d{1,5}-\d{1,3})(?:\/([^/]+))?\/?$/); if (s) return send(res, 302, '', { Location: `/#/item/${encodeURIComponent(Core.normalise(s[1]))}${s[2] ? '/' + encodeURIComponent(decodeURIComponent(s[2])) : ''}`, 'Cache-Control': 'no-store' }); }
  if (p === '/core.js') return serveFile(res, path.join(__dirname, 'lib'), 'core.js', 'no-cache'); // the same rules, in the browser
  if (p === '/vendor/jsQR.js') { const f = path.join(__dirname, 'node_modules', 'jsqr', 'dist', 'jsQR.js'); if (fs.existsSync(f)) return serveFile(res, path.dirname(f), 'jsQR.js', 'public, max-age=86400'); return send(res, 404, ''); }
  if (p.startsWith('/api/')) {
    try {
      for (const r of routes) {
        if (r.method !== req.method) continue; const m = p.match(r.re); if (!m) continue;
        let user = null;
        if (r.role) {
          user = await readSession(req); if (!user) throw err(401, 'Please sign in');
          if (r.role === 'owner' && user.role !== 'owner') throw err(403, 'Only the owner can do this');
          if (req.method !== 'GET' && req.headers['x-mitra'] !== '1') throw err(403, 'Bad request'); // blocks cross-site form posts
        }
        const out = await r.fn(req, m.groups || {}, user, url, res);
        return send(res, 200, out, { 'Cache-Control': 'no-store' });
      }
      if (p !== '/api/public' && !p.startsWith('/api/public/')) { // everything else is the shared core
        const user = await readSession(req); if (!user) throw err(401, 'Please sign in');
        if (req.method !== 'GET' && req.headers['x-mitra'] !== '1') throw err(403, 'Bad request');
        const out = await core.api(req.method, p.slice(5), req.method === 'GET' || req.method === 'DELETE' ? {} : await json(req), publicUser(user), url.searchParams);
        if (out !== undefined) return send(res, 200, out, { 'Cache-Control': 'no-store' });
      }
      return send(res, 404, { error: 'Not found' });
    } catch (e) {
      if (!e.status) console.error(e);
      return send(res, e.status || 500, { error: e.status ? e.message : 'Something went wrong. Please try again.' });
    }
  }
  if (p.startsWith('/files/') && files.kind === 'local') return serveFile(res, files.dir, decodeURIComponent(p.slice(7)), 'public, max-age=31536000');
  if (p === '/healthz') return send(res, 200, 'ok');
  return serveFile(res, PUBLIC, p === '/' ? 'index.html' : decodeURIComponent(p.slice(1)), p === '/' || p.endsWith('.html') ? 'no-cache' : 'public, max-age=3600');
});
server.listen(PORT, () => console.log(`Mitra inventory on :${PORT} (data: ${db.kind}, files: ${files.kind})`));
module.exports = server;
