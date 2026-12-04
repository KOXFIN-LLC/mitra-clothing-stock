/* Mitra Stock — the shared rules.
   The same code runs on the Cloud Run server (Node) and in the demo page (browser), so they always behave alike.
   It knows nothing about HTTP, passwords or Google: those are passed in.

   deps = {
     db:       { get(col,id), list(col), set(col,id,doc), del(col,id), update(col,id,fn) }   (all async)
     files:    { remove(url) }
     channels: { send(chat, text, { tag }) -> { ok, error? } , status() -> { line:bool, facebook:bool } }
     notify:   (event, order) -> void        // SMS / email webhook
     rand:     n -> random hex string
   }                                                                                         */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MitraCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';

/* ---------------- codes ---------------- */
// PO-765-11  =  model PO · design 765 · colour 11. The same number is on the pattern paper and is the inventory number.
const CODE_RE = /^([A-Z]{2,3})-(\d{1,5})-(\d{1,3})$/;
const normalise = s => String(s || '').toUpperCase().trim().replace(/[–—_. ]+/g, '-').replace(/-+/g, '-');
function parseCode(s) { const m = normalise(s).match(CODE_RE); return m ? { code: `${m[1]}-${m[2]}-${m[3]}`, model: m[1], design: m[2], color: m[3] } : null; }
function findCodes(text) {
  const out = new Set(), t = String(text || '').toUpperCase().replace(/\b([A-Z])0(?=\s*[-–—_. ]\s*\d)/g, '$1O'); // OCR reads PO as P0
  const re = /\b([A-Z]{2,3})\s*[-–—_. ]\s*(\d{1,5})\s*[-–—_. ]\s*(\d{1,3})\b/g; let m;
  while ((m = re.exec(t))) out.add(`${m[1]}-${m[2]}-${m[3]}`);
  return [...out];
}
// what a scanned QR / typed text means: a label link (…/s/PO-765-11/M), "PO-765-11/M", or just the code
function readScan(raw) {
  const s = String(raw || '').trim();
  let m = s.match(/\/s\/([A-Za-z]{2,3}-\d{1,5}-\d{1,3})(?:\/([^?#]+))?/) || s.match(/#\/item\/([A-Za-z]{2,3}-\d{1,5}-\d{1,3})(?:\/([^?#]+))?/);
  if (m) return { code: normalise(m[1]), size: m[2] ? decodeURIComponent(m[2]) : null };
  m = s.match(/^([A-Za-z]{2,3}\s*[-–—_. ]\s*\d{1,5}\s*[-–—_. ]\s*\d{1,3})\s*(?:[/|]\s*(.+))?$/);
  if (m) { const c = parseCode(m[1]); if (c) return { code: c.code, size: m[2] ? m[2].trim() : null }; }
  const f = findCodes(s); return f.length ? { code: f[0], size: null } : null;
}
const LINES = [
  { id: 'long_dress', th: 'เดรสยาว', en: 'Long dress' }, { id: 'short_dress', th: 'เดรสสั้น', en: 'Short dress' },
  { id: 'long_skirt', th: 'กระโปรงยาว', en: 'Long skirt' }, { id: 'pant', th: 'กางเกง', en: 'Pants' },
  { id: 'jacket', th: 'แจ็กเก็ต', en: 'Jacket' }, { id: 'top', th: 'เสื้อ', en: 'Top' }, { id: 'bag', th: 'กระเป๋า', en: 'Bags' },
];
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'Free size', 'One size'];
const STATUSES = ['new', 'packed', 'shipped', 'delivered', 'cancelled'];
const PAYMENTS = ['waiting', 'to check', 'paid', 'cod', 'refunded'];
const ORDER_RE = /MT\d{6}-[A-Z0-9]{4}/i;

// messages to customers on LINE / Messenger (Thai first, English under it)
const TEMPLATES = {
  linked: o => `ขอบคุณค่ะ 🙏 เราจะแจ้งความคืบหน้าออเดอร์ ${o.no} ทางแชตนี้\nThank you! We'll send updates for order ${o.no} here.`,
  paid: o => `ได้รับการชำระเงินออเดอร์ ${o.no} แล้วค่ะ ขอบคุณค่ะ 💛\nPayment received for order ${o.no}. Thank you!`,
  packed: o => `ออเดอร์ ${o.no} แพ็กเรียบร้อยแล้ว กำลังจะจัดส่งค่ะ 📦\nYour order ${o.no} is packed and about to ship.`,
  shipped: o => `ออเดอร์ ${o.no} จัดส่งแล้วค่ะ 🚚${o.tracking ? `\nเลขพัสดุ / Tracking: ${o.tracking}` : ''}\nYour order ${o.no} is on its way.`,
  delivered: o => `ออเดอร์ ${o.no} ถึงมือคุณแล้ว ขอให้มีความสุขกับชุดใหม่นะคะ 🌸\nOrder ${o.no} has been delivered. Enjoy!`,
  cancelled: o => `ออเดอร์ ${o.no} ถูกยกเลิกแล้วค่ะ หากมีคำถามทักมาได้เลยนะคะ\nOrder ${o.no} has been cancelled. Message us with any questions.`,
};

function make(deps) {
  const { db, files, channels, notify = () => {}, rand, mailOn = () => false } = deps;
  const now = () => new Date().toISOString();
  const err = (status, message) => Object.assign(new Error(message), { status });
  const clean = (s, max = 400) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ' ').trim().slice(0, max);
  const money = n => Math.max(0, Math.round(Number(n) || 0));
  const total = p => Object.values(p.sizes || {}).reduce((a, b) => a + b, 0);
  const id = () => Date.now().toString(36) + rand(3);
  const who = u => (u ? { by: u.email, byName: u.name || u.email } : { by: 'system', byName: 'System' });
  const bkkDay = iso => new Date(Date.parse(iso) + 7 * 3600e3).toISOString().slice(0, 10);

  /* ---------- change log: who changed what, from what to what ---------- */
  const FIELDS = { line: 'Product line', name_th: 'Name (Thai)', name_en: 'Name (English)', desc_th: 'Description (Thai)', desc_en: 'Description (English)', fabric: 'Fabric', price: 'Price', cost: 'Cost', lowAt: 'Low-stock warning', published: 'On the website', runway: 'On the runway', images: 'Photos', video: 'Video', sizes: 'Sizes' };
  async function audit(u, action, target, summary, changes) {
    const a = { id: id(), at: now(), ...who(u), action, target: target || '', summary: clean(summary, 300), changes: changes || [] };
    await db.set('audit', a.id, a); return a;
  }
  function diff(before, after) {
    const out = [];
    for (const k of Object.keys(FIELDS)) {
      let a = before[k], b = after[k];
      if (k === 'sizes') { a = Object.keys(a || {}).join(', '); b = Object.keys(b || {}).join(', '); }
      if (k === 'images') { a = (a || []).length; b = (b || []).length; }
      if (JSON.stringify(a ?? null) !== JSON.stringify(b ?? null)) out.push({ field: FIELDS[k], from: a ?? null, to: b ?? null });
    }
    return out;
  }

  /* ---------- products ---------- */
  function productIn(body, existing) {
    const p = existing ? JSON.parse(JSON.stringify(existing)) : {};
    if (!existing) {
      const c = parseCode(body.code); if (!c) throw err(400, 'The code should look like PO-765-11 (model-design-colour)');
      Object.assign(p, c, { sizes: {}, images: [], video: null, published: false, runway: false, lowAt: 2, createdAt: now() });
    }
    if (body.line !== undefined) { if (!LINES.some(l => l.id === body.line)) throw err(400, 'Choose a product line'); p.line = body.line; }
    for (const k of ['name_th', 'name_en']) if (body[k] !== undefined) p[k] = clean(body[k], 120);
    for (const k of ['desc_th', 'desc_en', 'fabric']) if (body[k] !== undefined) p[k] = clean(body[k], 2000);
    if (body.price !== undefined && body.price !== '') p.price = money(body.price);
    if (body.cost !== undefined && body.cost !== '') p.cost = money(body.cost);
    if (body.lowAt !== undefined) p.lowAt = Math.max(0, Math.min(99, parseInt(body.lowAt, 10) || 0));
    if (body.published !== undefined) p.published = !!body.published;
    if (body.runway !== undefined) p.runway = !!body.runway;
    if (Array.isArray(body.images)) p.images = body.images.filter(u => typeof u === 'string').slice(0, 12);
    if (body.video !== undefined) p.video = typeof body.video === 'string' ? body.video : null;
    if (Array.isArray(body.sizeList)) { const keep = {}; body.sizeList.map(s => clean(s, 20)).filter(Boolean).slice(0, 10).forEach(s => { keep[s] = (p.sizes || {})[s] || 0; }); p.sizes = keep; }
    if (p.published && !p.line) throw err(400, 'Choose a product line before publishing');
    if (p.published && !(p.price > 0)) throw err(400, 'Add a price before publishing');
    p.updatedAt = now();
    return p;
  }
  async function resolve(code) { // old codes keep working after a rename
    code = normalise(code); let p = await db.get('products', code), from = null;
    if (!p) { const a = await db.get('aliases', code); if (a) { from = code; code = a.to; p = await db.get('products', code); } }
    return { code, product: p, renamedFrom: from };
  }
  async function moveStock(code, size, delta, reason, u, note, ref) {
    delta = parseInt(delta, 10); if (!delta) throw err(400, 'Nothing to change');
    let before = 0;
    const p = await db.update('products', code, cur => {
      if (!cur) throw err(404, 'No product with that code');
      if (!(size in (cur.sizes || {}))) throw err(400, `Size ${size} is not set up for ${code}`);
      before = cur.sizes[size];
      if (before + delta < 0) throw err(409, before === 0 ? `${code} size ${size} is sold out` : `Only ${before} left in ${code} size ${size}`);
      cur.sizes[size] = before + delta; cur.updatedAt = now(); return cur;
    });
    const m = { id: id(), code, size, delta, before, after: before + delta, reason: clean(reason, 40) || 'adjust', note: clean(note, 300), ...who(u), ref: ref || null, at: now() };
    await db.set('moves', m.id, m);
    return p;
  }

  /* ---------- orders ---------- */
  function orderNo() { const d = new Date(Date.now() + 7 * 3600e3); return 'MT' + d.toISOString().slice(2, 10).replace(/-/g, '') + '-' + rand(3).toUpperCase().slice(0, 4); }
  async function placeOrder(body, settings) {
    const items = Array.isArray(body.items) ? body.items.slice(0, 40) : [];
    if (!items.length) throw err(400, 'The bag is empty');
    const c = body.customer || {};
    const customer = { name: clean(c.name, 120), phone: clean(c.phone, 20).replace(/[^\d+]/g, ''), email: clean(c.email, 160), address: clean(c.address, 400) };
    if (!customer.name || !/^0\d{8,9}$|^\+66\d{8,9}$/.test(customer.phone) || !customer.address) throw err(400, 'Name, Thai mobile number and address are needed');
    const no = body.no && ORDER_RE.test(body.no) && !(await db.get('orders', String(body.no).toUpperCase())) ? String(body.no).toUpperCase() : orderNo();
    const lines = [], taken = [];
    try {
      for (const it of items) {
        const r = await resolve(it.code), size = clean(it.size, 20), qty = Math.max(1, Math.min(20, parseInt(it.qty, 10) || 1));
        if (!r.product || !r.product.published) throw err(409, `${normalise(it.code)} is no longer available`);
        await moveStock(r.code, size, -qty, 'web order', null, '', no); taken.push([r.code, size, qty]);
        lines.push({ code: r.code, size, qty, price: r.product.price, name: r.product.name_en || r.product.name_th || r.code, name_th: r.product.name_th || '', image: (r.product.images || [])[0] || null, packed: 0 });
      }
    } catch (e) { for (const [code, size, qty] of taken) await moveStock(code, size, qty, 'released', null, 'order failed', no); throw e; }
    const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
    const express = body.shipping === 'exp', shipping = express ? money((settings || {}).expressFee ?? 80) : 0;
    const method = ['promptpay', 'card', 'bank', 'truemoney', 'cod'].includes(body.method) ? body.method : 'promptpay';
    const order = { no, at: now(), lang: body.lang === 'en' ? 'en' : 'th', lines, subtotal, shipping, total: subtotal + shipping, delivery: express ? 'express' : 'standard', method,
      payment: method === 'cod' ? 'cod' : body.buyerSaysPaid ? 'to check' : 'waiting', status: 'new', customer, chats: [], history: [{ at: now(), what: 'Order placed on the website' }] };
    await db.set('orders', no, order);
    notify('order.placed', order);
    return order;
  }
  async function tellCustomer(order, kind, u, text) {
    // sends on every chat linked to the order (LINE / Messenger); each result is written to the order and the chat, so everything stays in sync
    const results = [];
    for (const chatId of order.chats || []) {
      const chat = await db.get('chats', chatId); if (!chat) continue;
      const body = text || (TEMPLATES[kind] ? TEMPLATES[kind](order) : '');
      if (!body) continue;
      const r = await channels.send(chat, body, { tag: 'POST_PURCHASE_UPDATE' });
      await saveMessage(chat, 'out', body, u, r.ok ? 'sent' : 'not sent', r.error);
      results.push({ chat: chatId, channel: chat.channel, ok: !!r.ok, error: r.error || null });
      order.history.push({ at: now(), what: r.ok ? `Sent “${kind}” update on ${chat.channel === 'line' ? 'LINE' : 'Messenger'}` : `Could not send on ${chat.channel === 'line' ? 'LINE' : 'Messenger'}: ${r.error}`, by: u ? u.email : 'system' });
    }
    if (results.length) await db.set('orders', order.no, order);
    return results;
  }

  /* ---------- chats: LINE Official Account and Facebook Messenger ---------- */
  async function saveMessage(chat, dir, text, u, status, error) {
    const m = { id: id(), chat: chat.id, at: now(), dir, text: clean(text, 4000), ...(dir === 'out' ? who(u) : {}), status: status || (dir === 'in' ? 'received' : 'sent'), error: error || null };
    await db.set('messages', m.id, m);
    await db.update('chats', chat.id, c => { c = c || chat; c.lastAt = m.at; c.lastText = m.text.slice(0, 140); c.lastDir = dir; if (dir === 'in') c.unread = (c.unread || 0) + 1; return c; });
    return m;
  }
  // a customer wrote to Mitra on LINE / Messenger (called by the signed webhooks)
  async function ingest({ channel, userId, name, avatar, text, ref }) {
    const chatId = `${channel === 'line' ? 'line' : 'fb'}:${userId}`;
    let chat = await db.update('chats', chatId, c => c ? { ...c, name: name || c.name, avatar: avatar || c.avatar } : { id: chatId, channel, userId, name: name || (channel === 'line' ? 'LINE customer' : 'Messenger customer'), avatar: avatar || null, orders: [], unread: 0, createdAt: now() });
    if (text) await saveMessage(chat, 'in', text);
    // "ORDER MT261126-A7K2" from the shop's "Get updates on LINE / Messenger" button links the chat to the order
    const m = String(text || '').toUpperCase().match(ORDER_RE) || String(ref || '').toUpperCase().match(ORDER_RE);
    if (m) {
      const o = await db.get('orders', m[0]);
      if (o && !(o.chats || []).includes(chatId)) {
        o.chats = [...(o.chats || []), chatId]; o.history.push({ at: now(), what: `Customer connected on ${channel === 'line' ? 'LINE' : 'Messenger'}` });
        await db.set('orders', o.no, o);
        chat = await db.update('chats', chatId, c => ({ ...c, orders: [...new Set([...(c.orders || []), o.no])] }));
        await tellCustomer(o, 'linked', null);
      }
    }
    return chat;
  }

  /* ---------- the admin API (user is already signed in) ---------- */
  async function api(method, path, body, u, query) {
    const seg = path.split('/').filter(Boolean).map(decodeURIComponent), owner = u.role === 'owner';
    const R = (m, pat) => { if (m !== method) return null; const ps = pat.split('/').filter(Boolean); if (ps.length !== seg.length) return null; const out = {}; for (let i = 0; i < ps.length; i++) { if (ps[i][0] === ':') out[ps[i].slice(1)] = seg[i]; else if (ps[i] !== seg[i]) return null; } return out; };
    const needOwner = () => { if (!owner) throw err(403, 'Only the owner can do this'); };
    const q = query || new URLSearchParams();
    let m;

    if (R('GET', 'meta')) return { lines: LINES, sizes: SIZES, statuses: STATUSES, channels: channels.status(), mail: mailOn() };
    if (R('GET', 'dashboard')) {
      const ps = await db.list('products'), os = await db.list('orders'), chats = await db.list('chats'), today = bkkDay(now());
      const alerts = [];
      for (const p of ps) { const sz = Object.entries(p.sizes || {}).filter(([, n]) => n <= (p.lowAt || 2)); if (sz.length) alerts.push({ code: p.code, name: p.name_th || p.name_en || '', image: (p.images || [])[0] || null, sizes: sz.map(([s, n]) => ({ s, n })) }); }
      alerts.sort((a, b) => Math.min(...a.sizes.map(x => x.n)) - Math.min(...b.sizes.map(x => x.n)));
      return { designs: ps.length, published: ps.filter(p => p.published).length, pieces: ps.reduce((a, p) => a + total(p), 0), value: ps.reduce((a, p) => a + total(p) * (p.price || 0), 0), alerts,
        soldOut: alerts.reduce((a, x) => a + x.sizes.filter(s => !s.n).length, 0), low: alerts.reduce((a, x) => a + x.sizes.filter(s => s.n).length, 0),
        ordersToday: os.filter(o => bkkDay(o.at) === today).length, toPack: os.filter(o => o.status === 'new').length, toCheck: os.filter(o => o.payment === 'to check').length,
        unread: chats.reduce((a, c) => a + (c.unread || 0), 0), salesToday: os.filter(o => o.status !== 'cancelled' && bkkDay(o.at) === today).reduce((a, o) => a + o.total, 0) };
    }

    // products
    if (R('GET', 'products')) return (await db.list('products')).map(p => ({ ...p, total: total(p) })).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    if ((m = R('GET', 'products/:code'))) { const r = await resolve(m.code); if (!r.product) throw err(404, 'No product with that code'); return { ...r.product, total: total(r.product), renamedFrom: r.renamedFrom }; }
    if (R('POST', 'products')) {
      const p = productIn(body); if (await db.get('products', p.code)) throw err(409, `${p.code} already exists`);
      if (await db.get('aliases', p.code)) throw err(409, `${p.code} was renamed earlier; use a new code`);
      if (!owner) p.published = false;
      await db.set('products', p.code, p);
      await audit(u, 'product.create', p.code, `Created ${p.code}${p.name_th || p.name_en ? ' · ' + (p.name_th || p.name_en) : ''}`);
      for (const [s, n] of Object.entries(body.stock || {})) if (n > 0 && s in p.sizes) await moveStock(p.code, s, n, 'received', u, 'first stock');
      return db.get('products', p.code);
    }
    if ((m = R('PUT', 'products/:code'))) {
      const code = normalise(m.code), before = await db.get('products', code); if (!before) throw err(404, 'No product with that code');
      if (!owner) { delete body.price; delete body.published; delete body.cost; }
      const after = productIn(body, before); await db.set('products', code, after);
      const ch = diff(before, after); if (ch.length) await audit(u, 'product.update', code, `Edited ${code}: ${ch.map(c => c.field).join(', ')}`, ch);
      return { ...after, total: total(after) };
    }
    // change a design's code: the old code becomes an alias, so printed labels and old orders still find it
    if ((m = R('POST', 'products/:code/rename'))) {
      needOwner();
      const from = normalise(m.code), c = parseCode(body.code); if (!c) throw err(400, 'The code should look like PO-765-11');
      if (c.code === from) return db.get('products', from);
      const p = await db.get('products', from); if (!p) throw err(404, 'No product with that code');
      if (await db.get('products', c.code)) throw err(409, `${c.code} already exists`);
      const np = { ...p, ...c, updatedAt: now() };
      await db.set('products', c.code, np); await db.del('products', from);
      await db.set('aliases', from, { old: from, to: c.code, at: now(), by: u.email });
      for (const a of await db.list('aliases')) if (a.to === from) await db.set('aliases', a.old, { ...a, to: c.code }); // keep chains short
      for (const o of (await db.list('orders')).filter(o => o.lines.some(l => l.code === from))) { o.lines.forEach(l => { if (l.code === from) l.code = c.code; }); await db.set('orders', o.no, o); }
      for (const mv of (await db.list('moves')).filter(x => x.code === from)) await db.set('moves', mv.id, { ...mv, code: c.code, oldCode: from });
      await audit(u, 'product.rename', c.code, `Code changed ${from} → ${c.code}`, [{ field: 'Code', from, to: c.code }]);
      return np;
    }
    if ((m = R('DELETE', 'products/:code'))) {
      needOwner(); const code = normalise(m.code), p = await db.get('products', code); if (!p) throw err(404, 'No product with that code');
      for (const url of [...(p.images || []), p.video].filter(Boolean)) await files.remove(url);
      await db.del('products', code); await audit(u, 'product.delete', code, `Deleted ${code} (${total(p)} pieces in stock)`);
      return { ok: true };
    }
    if ((m = R('POST', 'products/:code/stock'))) {
      const r = await resolve(m.code), size = clean(body.size, 20);
      const p = await moveStock(r.code, size, body.delta, body.reason, u, body.note);
      const d = parseInt(body.delta, 10);
      await audit(u, 'stock.move', r.code, `${r.code} · ${size} ${d > 0 ? '+' : ''}${d} (${clean(body.reason, 40) || 'adjust'})`, [{ field: `Stock ${size}`, from: p.sizes[size] - d, to: p.sizes[size] }]);
      return { ...p, total: total(p) };
    }
    if (R('GET', 'moves')) { const code = q.get('code'); let ms = await db.list('moves'); if (code) ms = ms.filter(x => x.code === normalise(code)); return ms.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 300); }

    // scanning: what is this, how many are left, and which orders are waiting for it
    if (R('GET', 'lookup')) {
      const s = readScan(q.get('q')); if (!s) throw err(404, 'No Mitra code found');
      const r = await resolve(s.code);
      const open = (await db.list('orders')).filter(o => o.status === 'new' || o.status === 'packed').flatMap(o => o.lines.map((l, i) => ({ no: o.no, i, code: l.code, size: l.size, qty: l.qty, packed: l.packed || 0, customer: o.customer.name, at: o.at }))).filter(x => x.code === r.code && (!s.size || x.size === s.size) && x.packed < x.qty).sort((a, b) => a.at.localeCompare(b.at));
      return { code: r.code, size: s.size, renamedFrom: r.renamedFrom, product: r.product ? { ...r.product, total: total(r.product) } : null, waiting: open };
    }

    // orders
    if (R('GET', 'orders')) return (await db.list('orders')).sort((a, b) => b.at.localeCompare(a.at));
    if ((m = R('PUT', 'orders/:no'))) {
      const no = m.no, before = await db.get('orders', no); if (!before) throw err(404, 'Order not found');
      if (body.status && !STATUSES.includes(body.status)) throw err(400, 'Unknown status');
      if (body.status === 'cancelled' && before.status !== 'cancelled') for (const l of before.lines) await moveStock(l.code, l.size, l.qty, 'returned to stock', u, 'order cancelled', no);
      const o = JSON.parse(JSON.stringify(before)); const changes = [];
      if (body.tracking !== undefined) { o.tracking = clean(body.tracking, 80); if (o.tracking !== (before.tracking || '')) changes.push({ field: 'Tracking', from: before.tracking || null, to: o.tracking }); }
      if (body.status && body.status !== o.status) { changes.push({ field: 'Status', from: o.status, to: body.status }); o.history.push({ at: now(), what: `Status: ${body.status}`, by: u.email }); o.status = body.status; if (body.status === 'packed') o.lines.forEach(l => { l.packed = l.qty; }); }
      if (body.payment && PAYMENTS.includes(body.payment) && body.payment !== o.payment) { changes.push({ field: 'Payment', from: o.payment, to: body.payment }); o.history.push({ at: now(), what: `Payment: ${body.payment}`, by: u.email }); o.payment = body.payment; }
      if (body.note !== undefined) o.note = clean(body.note, 1000);
      await db.set('orders', no, o);
      if (changes.length) await audit(u, 'order.update', no, `${no}: ${changes.map(c => `${c.field} ${c.to}`).join(', ')}`, changes);
      const settings = (await db.get('settings', 'shop')) || {};
      let sent = [];
      const kind = body.status && body.status !== before.status ? body.status : body.payment === 'paid' && before.payment !== 'paid' ? 'paid' : null;
      if (kind) { notify('order.' + kind, o); if (body.notify !== false && settings.autoNotify !== false) sent = await tellCustomer(o, kind, u); }
      return { ...(await db.get('orders', no)), sent };
    }
    // packing by scanning: each scan ticks one piece off the order
    if ((m = R('POST', 'orders/:no/pack'))) {
      const s = readScan(body.scan || `${body.code}/${body.size || ''}`) || {}, r = await resolve(s.code || body.code);
      const size = s.size || body.size;
      const o = await db.update('orders', m.no, o => {
        if (!o) throw err(404, 'Order not found');
        const l = o.lines.find(x => x.code === r.code && (!size || x.size === size) && (x.packed || 0) < x.qty);
        if (!l) throw err(409, o.lines.some(x => x.code === r.code) ? `All ${r.code} pieces for this order are already packed` : `${r.code}${size ? ' · ' + size : ''} is not in this order`);
        l.packed = (l.packed || 0) + 1; return o;
      });
      const left = o.lines.reduce((a, l) => a + l.qty - (l.packed || 0), 0);
      if (left === 0 && o.status === 'new') { // last piece scanned: the order is packed, and the customer hears about it
        const done = await api('PUT', `orders/${encodeURIComponent(o.no)}`, { status: 'packed' }, u, q);
        return { order: done, left, packed: true, sent: done.sent };
      }
      return { order: o, left };
    }
    if ((m = R('POST', 'orders/:no/send'))) { // a message to the customer from the order page
      const o = await db.get('orders', m.no); if (!o) throw err(404, 'Order not found');
      if (!(o.chats || []).length) throw err(409, 'This customer has not connected LINE or Messenger yet');
      const r = await tellCustomer(o, body.kind || 'custom', u, body.text ? clean(body.text, 2000) : null);
      await audit(u, 'order.message', o.no, `Message sent to ${o.customer.name} (${r.map(x => x.channel + (x.ok ? ' ✓' : ' ✗')).join(', ')})`);
      return { sent: r, order: await db.get('orders', m.no) };
    }

    // chats
    if (R('GET', 'chats')) return (await db.list('chats')).sort((a, b) => (b.lastAt || '').localeCompare(a.lastAt || ''));
    if ((m = R('GET', 'chats/:id'))) {
      const c = await db.get('chats', m.id); if (!c) throw err(404, 'Chat not found');
      if (c.unread) await db.update('chats', c.id, x => ({ ...x, unread: 0 }));
      const msgs = (await db.list('messages')).filter(x => x.chat === c.id).sort((a, b) => a.at.localeCompare(b.at)).slice(-200);
      const orders = []; for (const no of c.orders || []) { const o = await db.get('orders', no); if (o) orders.push(o); }
      return { chat: { ...c, unread: 0 }, messages: msgs, orders };
    }
    if ((m = R('POST', 'chats/:id/send'))) {
      const c = await db.get('chats', m.id); if (!c) throw err(404, 'Chat not found');
      const text = clean(body.text, 2000); if (!text) throw err(400, 'Write a message');
      const r = await channels.send(c, text, {});
      const msg = await saveMessage(c, 'out', text, u, r.ok ? 'sent' : 'not sent', r.error);
      return { message: msg, ok: !!r.ok, error: r.error || null };
    }
    if ((m = R('POST', 'chats/:id/link'))) { // staff links a chat to an order by hand
      const c = await db.get('chats', m.id), o = await db.get('orders', String(body.no || '').toUpperCase());
      if (!c || !o) throw err(404, 'Chat or order not found');
      if (!(o.chats || []).includes(c.id)) { o.chats = [...(o.chats || []), c.id]; o.history.push({ at: now(), what: `Linked to ${c.channel === 'line' ? 'LINE' : 'Messenger'} chat by ${u.email}` }); await db.set('orders', o.no, o); }
      await db.update('chats', c.id, x => ({ ...x, orders: [...new Set([...(x.orders || []), o.no])] }));
      await audit(u, 'chat.link', o.no, `Linked ${c.name} (${c.channel}) to ${o.no}`);
      return { ok: true };
    }

    // change log (owner)
    if (R('GET', 'audit')) {
      needOwner(); let a = await db.list('audit');
      const t = q.get('target'), who2 = q.get('by'), kind = q.get('kind');
      if (t) a = a.filter(x => x.target === normalise(t) || x.target === t);
      if (who2) a = a.filter(x => x.by === who2);
      if (kind) a = a.filter(x => x.action.startsWith(kind));
      return a.sort((x, y) => y.at.localeCompare(x.at)).slice(0, 500);
    }

    // settings
    if (R('GET', 'settings')) return Object.assign({ expressFee: 80, promptpayName: '', lineOA: '', facebookPage: '', instagram: '', tiktok: '', autoNotify: true }, await db.get('settings', 'shop'));
    if (R('PUT', 'settings')) {
      needOwner(); const before = (await db.get('settings', 'shop')) || {};
      const s = { expressFee: money(body.expressFee), promptpayName: clean(body.promptpayName, 80), lineOA: clean(body.lineOA, 60), facebookPage: clean(body.facebookPage, 120), instagram: clean(body.instagram, 200), tiktok: clean(body.tiktok, 200), autoNotify: body.autoNotify !== false && body.autoNotify !== 'false', updatedAt: now() };
      await db.set('settings', 'shop', s);
      const ch = Object.keys(s).filter(k => k !== 'updatedAt' && String(before[k] ?? '') !== String(s[k])).map(k => ({ field: k, from: before[k] ?? null, to: s[k] }));
      if (ch.length) await audit(u, 'settings.update', 'settings', `Settings: ${ch.map(c => c.field).join(', ')}`, ch);
      return s;
    }
    return undefined; // not handled here
  }

  /* ---------- for the shop ---------- */
  async function catalog() {
    const list = (await db.list('products')).filter(p => p.published);
    return { updatedAt: now(), lines: LINES, products: list.map(p => ({
      code: p.code, model: p.model, design: p.design, color: p.color, line: p.line,
      name: { th: p.name_th || '', en: p.name_en || '' }, desc: { th: p.desc_th || '', en: p.desc_en || '' }, fabric: p.fabric || '',
      price: p.price, images: p.images || [], video: p.video || null, runway: !!p.runway,
      sizes: Object.entries(p.sizes || {}).map(([s, n]) => ({ s, available: n > 0, few: n > 0 && n <= (p.lowAt || 2) })),
    })) };
  }

  return { api, audit, ingest, catalog, placeOrder, moveStock, resolve };
}

return { make, parseCode, normalise, findCodes, readScan, LINES, SIZES, STATUSES, TEMPLATES, ORDER_RE };
});
