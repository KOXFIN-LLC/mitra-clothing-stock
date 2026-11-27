/* Mitra Stock — demo mode.
   Stands in for the real server so the admin app can be tried without Google Cloud.
   It runs the very same rules as the server (core.js); only the storage (this browser) and the LINE / Messenger sending are pretend. */
(() => {
'use strict';
const KEY = 'mitraStockDemo2';
const now = () => new Date().toISOString();
const ago = h => new Date(Date.now() - h * 3600e3).toISOString();
const rand = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');

function seed() {
  const P = (code, line, th, en, price, sizes, img, pub, run) => { const [model, design, color] = code.split('-'); return { code, model, design, color, line, name_th: th, name_en: en, price, cost: Math.round(price * 0.38), sizes, images: img ? [img] : [], video: null, published: pub, runway: run, lowAt: 2, fabric: 'Cotton, hand embroidery', createdAt: ago(200), updatedAt: ago(Math.random() * 48) }; };
  const products = [
    P('PO-765-11', 'long_dress', 'แม็กซี่ลายกระเบื้อง สีม่วงไลแลค', 'Lilac Tile Maxi', 1690, { S: 3, M: 5, L: 1 }, 'demo/p12.webp', true, true),
    P('PO-766-04', 'long_dress', 'แม็กซี่ดอกบัว', 'Lotus Garden Maxi', 1690, { S: 2, M: 0, L: 4 }, 'demo/p14.webp', true, true),
    P('PO-771-02', 'long_dress', 'แม็กซี่พิมพ์บล็อก สีทับทิม', 'Ruby Block-Print Maxi', 1690, { S: 4, M: 6, L: 2 }, 'demo/p15.webp', true, true),
    P('KM-210-07', 'jacket', 'กิโมโนดอกกุหลาบ', 'Rosewood Bloom Kimono', 1490, { 'Free size': 6 }, 'demo/p16.webp', true, false),
    P('WP-088-03', 'pant', 'กางเกงขากว้างแพตช์เวิร์ก', 'Patchwork Paisley Wide Pants', 1190, { 'Free size': 1 }, 'demo/p18.webp', true, false),
    P('SD-130-09', 'short_dress', 'เดรสสั้นลายดอก', 'Noir Meadow Mini', 1290, { S: 0, M: 2, L: 3 }, 'demo/p08.webp', false, false),
    P('BG-015-01', 'bag', 'กระเป๋าหวายทรงพระจันทร์', 'Round Rattan Shoulder Bag', 690, { 'One size': 8 }, null, true, false),
  ];
  const O = (no, h, name, phone, lines, payment, status, method, chats) => ({ no, at: ago(h), lines: lines.map(([code, size, qty]) => { const p = products.find(x => x.code === code); return { code, size, qty, price: p.price, name: p.name_en, name_th: p.name_th, image: p.images[0] || null, packed: status === 'new' ? 0 : qty }; }), subtotal: 0, shipping: 0, total: 0, delivery: 'standard', method, payment, status, customer: { name, phone, email: '', address: '12 Nimmanhaemin Rd, Su Thep, Chiang Mai 50200' }, chats: chats || [], history: [{ at: ago(h), what: 'Order placed on the website' }] });
  const orders = [
    O('MT261126-A7K2', 1.2, 'Nok Siriwan', '0812345678', [['PO-765-11', 'M', 1], ['BG-015-01', 'One size', 1]], 'to check', 'new', 'promptpay', ['line:Udemo1']),
    O('MT261126-Q3PZ', 3.5, 'Ploy Chanya', '0898765432', [['PO-771-02', 'S', 1]], 'paid', 'packed', 'promptpay', ['fb:demo2']),
    O('MT261125-M9XD', 26, 'Fah Kanokwan', '0861112233', [['KM-210-07', 'Free size', 1]], 'cod', 'shipped', 'cod'),
  ];
  orders.forEach(o => { o.subtotal = o.total = o.lines.reduce((a, l) => a + l.price * l.qty, 0); });
  orders[0].history.push({ at: ago(1.1), what: 'Customer connected on LINE' });
  orders[2].tracking = 'TH0123456789';
  const owner = { by: 'owner@mitra.clothing', byName: 'Owner (demo)' }, staff = { by: 'staff@mitra.clothing', byName: 'Staff (demo)' };
  const moves = [
    { id: 'm1', code: 'PO-765-11', size: 'M', delta: 6, before: 0, after: 6, reason: 'received', note: 'first stock', ...owner, at: ago(200) },
    { id: 'm2', code: 'PO-765-11', size: 'M', delta: -1, before: 6, after: 5, reason: 'web order', note: '', by: 'system', byName: 'System', ref: 'MT261126-A7K2', at: ago(1.2) },
  ];
  const audit = [
    { id: 'a1', at: ago(30), ...owner, action: 'product.create', target: 'WP-088-03', summary: 'Created WP-088-03 · กางเกงขากว้างแพตช์เวิร์ก', changes: [] },
    { id: 'a2', at: ago(20), ...owner, action: 'product.update', target: 'PO-765-11', summary: 'Edited PO-765-11: Price', changes: [{ field: 'Price', from: 1590, to: 1690 }] },
    { id: 'a3', at: ago(5), ...staff, action: 'stock.move', target: 'KM-210-07', summary: 'KM-210-07 · Free size +4 (received)', changes: [{ field: 'Stock Free size', from: 3, to: 7 }] },
    { id: 'a4', at: ago(3.4), ...staff, action: 'order.update', target: 'MT261126-Q3PZ', summary: 'MT261126-Q3PZ: Status packed', changes: [{ field: 'Status', from: 'new', to: 'packed' }] },
  ];
  const chats = [
    { id: 'line:Udemo1', channel: 'line', userId: 'Udemo1', name: 'Nok Siriwan', avatar: null, orders: ['MT261126-A7K2'], unread: 1, createdAt: ago(1.1), lastAt: ago(0.4), lastText: 'โอนแล้วนะคะ ส่งสลิปให้แล้วค่ะ', lastDir: 'in' },
    { id: 'fb:demo2', channel: 'facebook', userId: 'demo2', name: 'Ploy Chanya', avatar: null, orders: ['MT261126-Q3PZ'], unread: 0, createdAt: ago(3.4), lastAt: ago(3.3), lastText: 'ออเดอร์ MT261126-Q3PZ แพ็กเรียบร้อยแล้ว กำลังจะจัดส่งค่ะ 📦', lastDir: 'out' },
    { id: 'line:Udemo3', channel: 'line', userId: 'Udemo3', name: 'Mint Pimchanok', avatar: null, orders: [], unread: 1, createdAt: ago(0.2), lastAt: ago(0.2), lastText: 'ชุด Lilac Tile ไซซ์ L ยังมีไหมคะ', lastDir: 'in' },
  ];
  const M = (chat, h, dir, text, who) => ({ id: rand(4), chat, at: ago(h), dir, text, ...(dir === 'out' ? who : {}), status: dir === 'in' ? 'received' : 'sent', error: null });
  const messages = [
    M('line:Udemo1', 1.1, 'in', 'ORDER MT261126-A7K2'),
    M('line:Udemo1', 1.1, 'out', 'ขอบคุณค่ะ 🙏 เราจะแจ้งความคืบหน้าออเดอร์ MT261126-A7K2 ทางแชตนี้\nThank you! We\'ll send updates for order MT261126-A7K2 here.', { by: 'system', byName: 'System' }),
    M('line:Udemo1', 0.4, 'in', 'โอนแล้วนะคะ ส่งสลิปให้แล้วค่ะ'),
    M('fb:demo2', 3.5, 'in', 'สวัสดีค่ะ สั่งชุดไปแล้วนะคะ'),
    M('fb:demo2', 3.45, 'out', 'ได้รับออเดอร์แล้วค่ะ ขอบคุณมากนะคะ 💛', staff),
    M('fb:demo2', 3.3, 'out', 'ออเดอร์ MT261126-Q3PZ แพ็กเรียบร้อยแล้ว กำลังจะจัดส่งค่ะ 📦\nYour order MT261126-Q3PZ is packed and about to ship.', staff),
    M('line:Udemo3', 0.2, 'in', 'ชุด Lilac Tile ไซซ์ L ยังมีไหมคะ'),
  ];
  const by = (arr, k) => Object.fromEntries(arr.map(x => [x[k], x]));
  return { cols: { products: by(products, 'code'), orders: by(orders, 'no'), moves: by(moves, 'id'), audit: by(audit, 'id'), chats: by(chats, 'id'), messages: by(messages, 'id'), aliases: {},
    settings: { shop: { expressFee: 80, promptpayName: 'MR. KANCHHA GURUNG', lineOA: '@mitra', facebookPage: 'mitra.clothing', instagram: '', tiktok: '', autoNotify: true } } },
    users: [{ email: 'owner@mitra.clothing', name: 'Owner (demo)', role: 'owner' }, { email: 'staff@mitra.clothing', name: 'Staff (demo)', role: 'staff' }], me: 'owner@mitra.clothing' };
}
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch (e) { S = seed(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.warn('demo storage full'); } };
save();
const clone = v => (v == null ? null : JSON.parse(JSON.stringify(v)));
const col = c => (S.cols[c] = S.cols[c] || {});
const db = {
  async get(c, id) { return clone(col(c)[id]); },
  async list(c) { return Object.values(col(c)).map(clone); },
  async set(c, id, doc) { col(c)[id] = clone(doc); save(); return clone(doc); },
  async del(c, id) { delete col(c)[id]; save(); },
  async update(c, id, fn) { const next = fn(clone(col(c)[id])); if (next === null) delete col(c)[id]; else if (next !== undefined) col(c)[id] = clone(next); save(); return clone(col(c)[id]); },
};
let core;
// pretend LINE / Messenger: messages "send", and the customer sometimes answers
const channels = {
  status: () => ({ line: true, facebook: true }),
  async send(chat) {
    setTimeout(() => { if (Math.random() < 0.6) core.ingest({ channel: chat.channel, userId: chat.userId, text: ['ขอบคุณค่ะ 🙏', 'รับทราบค่ะ', 'ตื่นเต้นมากเลยค่ะ 💛', 'Thank you!'][Math.floor(Math.random() * 4)] }); }, 5000);
    return { ok: true };
  },
};
core = window.MitraCore.make({ db, files: { remove: async () => {} }, channels, notify: () => {}, rand });

const err = (status, message) => Object.assign(new Error(message), { status });
async function handle(method, path, body) {
  const [p, qs] = path.split('?'), q = new URLSearchParams(qs || ''), seg = p.split('/').filter(Boolean).map(decodeURIComponent);
  const u = S.users.find(x => x.email === S.me), owner = u && u.role === 'owner', is = (m, s) => method === m && seg.join('/') === s;
  if (is('GET', 'setup')) return { needsOwner: false };
  if (is('POST', 'login')) { const x = S.users.find(v => v.email === String(body.email || '').toLowerCase()); if (!x) throw err(401, 'Demo: use owner@mitra.clothing or staff@mitra.clothing (any password)'); S.me = x.email; save(); return x; }
  if (is('POST', 'logout')) { S.me = null; save(); return { ok: true }; }
  if (!u) throw err(401, 'Please sign in');
  if (is('GET', 'me')) return u;
  if (is('POST', 'upload-link')) return { uploadUrl: null };
  if (is('POST', 'scan')) throw err(501, LANG() ? 'เดโม: การอ่านรหัสจากรูปถ่ายใช้ Google Cloud Vision หลังติดตั้งจริง พิมพ์รหัสด้านล่างได้เลย' : 'Demo: reading codes from photos runs on Google Cloud Vision once deployed. Type the code below.');
  if (is('GET', 'users')) { if (!owner) throw err(403, 'Only the owner can do this'); return S.users; }
  if (is('POST', 'users')) { if (!owner) throw err(403, 'Only the owner can do this'); const e = String(body.email || '').toLowerCase(); if (S.users.some(x => x.email === e)) throw err(409, 'That person is already on the team'); const x = { email: e, name: body.name, role: body.role === 'owner' ? 'owner' : 'staff' }; S.users.push(x); save(); await core.audit(u, 'user.add', e, `Added ${x.name || e} as ${x.role}`); return x; }
  if (method === 'DELETE' && seg[0] === 'users') { if (!owner) throw err(403, 'Only the owner can do this'); S.users = S.users.filter(x => x.email !== seg[1]); save(); await core.audit(u, 'user.remove', seg[1], `Removed ${seg[1]} from the team`); return { ok: true }; }
  if (is('POST', 'password')) { await core.audit(u, 'user.password', u.email, 'Changed own password'); return { ok: true }; }
  const out = await core.api(method, p, body, u, q);
  if (out === undefined) throw err(404, 'Not found');
  return out;
}
const LANG = () => (localStorage.getItem('mitraStockLang') || 'th') === 'th';

function toDataURL(file, max = 700) { // photos are kept small in demo mode (browser storage is limited)
  return new Promise((res, rej) => {
    if (!file.type.startsWith('image/')) return rej(err(415, 'Demo: videos upload to Google Cloud Storage once deployed'));
    const img = new Image(); img.onload = () => { const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.78)); };
    img.onerror = () => rej(err(415, 'Could not read that photo')); img.src = URL.createObjectURL(file);
  });
}
const realFetch = window.fetch.bind(window);
window.fetch = async (url, opt = {}) => {
  const u = typeof url === 'string' ? url : url.url;
  if (!u.startsWith('/api/')) return realFetch(url, opt);
  let body = {}; if (opt.body && typeof opt.body === 'string') { try { body = JSON.parse(opt.body); } catch (e) {} }
  try { const out = await handle(opt.method || 'GET', u.slice(5), body); return new Response(JSON.stringify(out), { status: 200, headers: { 'Content-Type': 'application/json' } }); }
  catch (e) { if (!e.status) console.error(e); return new Response(JSON.stringify({ error: e.message }), { status: e.status || 500, headers: { 'Content-Type': 'application/json' } }); }
};
const names = ['Mint Pimchanok', 'Bee Supaporn', 'Pang Natcha', 'Joy Ratchanee', 'Fern Arisa'];
const pick = a => a[Math.floor(Math.random() * a.length)];
window.MitraDemo = {
  async upload(path, file) { const url = await toDataURL(file); return { url, kind: 'image', type: 'image/jpeg' }; },
  reset() { try { localStorage.removeItem(KEY); } catch (e) {} location.hash = ''; location.reload(); },
  // a shopper orders on the website
  async shopOrder() {
    const ps = (await db.list('products')).filter(p => p.published && Object.values(p.sizes).some(n => n > 0)); if (!ps.length) return null;
    const p = pick(ps), [size] = pick(Object.entries(p.sizes).filter(([, n]) => n > 0));
    const o = await core.placeOrder({ items: [{ code: p.code, size, qty: 1 }], customer: { name: pick(names), phone: '08' + Math.floor(10000000 + Math.random() * 89999999), address: '99 Sukhumvit 31, Khlong Toei, Bangkok 10110' }, method: 'promptpay', buyerSaysPaid: true }, S.cols.settings.shop);
    return o.no;
  },
  // a customer taps "Get updates on LINE / Messenger" on the shop's thank-you page: the chat links to their order by itself
  async shopChat() {
    const os = (await db.list('orders')).filter(o => o.status === 'new' && !(o.chats || []).length).sort((a, b) => b.at.localeCompare(a.at));
    const channel = Math.random() < 0.6 ? 'line' : 'facebook', userId = 'demo' + rand(3);
    if (os[0]) await core.ingest({ channel, userId, name: os[0].customer.name, text: `ORDER ${os[0].no}` });
    else await core.ingest({ channel, userId, name: pick(names), text: pick(['สวัสดีค่ะ ชุดนี้มีไซซ์ M ไหมคะ', 'ส่งต่างประเทศได้ไหมคะ', 'Hi! Is the rattan bag still available?']) });
    return channel + ':' + userId;
  },
};
addEventListener('DOMContentLoaded', () => {
  // demo controls: a drawer that hides at the top of the screen. Hover (or tap) the small DEMO tab and it slides down.
  const th = LANG(), st = document.createElement('style');
  st.textContent = `
  #demoDock{position:fixed;z-index:60;top:0;left:50%;transform:translate(-50%,calc(-100% + 22px + env(safe-area-inset-top)));transition:transform .35s cubic-bezier(.2,.8,.2,1);display:flex;flex-direction:column;align-items:center;font:500 13px/1 Poppins,Prompt,sans-serif;color:var(--ink)}
  #demoDock.open{transform:translate(-50%,0)}
  #demoDock .dp{display:flex;align-items:center;gap:6px;padding:calc(8px + env(safe-area-inset-top)) 8px 8px 8px;border-radius:0 0 18px 18px;background:rgba(251,248,243,.94);backdrop-filter:blur(18px) saturate(160%);-webkit-backdrop-filter:blur(18px) saturate(160%);box-shadow:inset 0 0 0 1px var(--line),0 16px 36px -18px rgba(40,20,8,.35);white-space:nowrap}
  #demoDock:not(.open) .dp{box-shadow:none}
  #demoDock .dl{display:flex;flex-direction:column;gap:2px;padding:0 10px 0 8px;margin-right:2px;border-right:1px solid var(--line)}
  #demoDock .dl b{font:600 10px/1 Poppins,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:var(--brown)}
  #demoDock .dl small{font-size:10.5px;color:var(--muted);line-height:1.2}
  #demoDock .db{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 13px 0 10px;border:0;border-radius:999px;font:500 12.5px/1 Poppins,Prompt,sans-serif;cursor:pointer;transition:background .2s,box-shadow .2s,transform .15s}
  #demoDock .db svg{width:15px;height:15px;flex:0 0 15px}
  #demoDock .db:active{transform:scale(.96)}
  #demoDock .db.fill{background:var(--brown);color:#fff}
  #demoDock .db.fill:hover{background:#5c2c24}
  #demoDock .db.line{background:#fff;color:var(--brown);box-shadow:inset 0 0 0 1px var(--line)}
  #demoDock .db.line:hover{box-shadow:inset 0 0 0 1px rgba(74,34,28,.35)}
  #demoDock .db.soft{background:transparent;color:var(--muted);padding:0 10px}
  #demoDock .db.soft:hover{background:rgba(74,34,28,.06);color:var(--brown)}
  #demoDock .dt{height:22px;padding:0 12px;margin-top:-1px;border:0;border-radius:0 0 11px 11px;background:rgba(251,248,243,.94);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:inset 0 -1px 0 var(--line),inset 1px 0 0 var(--line),inset -1px 0 0 var(--line),0 6px 14px -8px rgba(40,20,8,.25);color:var(--brown);font:600 9.5px/22px Poppins,sans-serif;letter-spacing:.2em;cursor:pointer;display:flex;align-items:center;gap:5px}
  #demoDock .dt i{width:6px;height:6px;border-radius:50%;background:var(--orange)}
  #demoDock .dt svg{width:10px;height:10px;transition:transform .3s}
  #demoDock.open .dt svg{transform:rotate(180deg)}
  @media (max-width:420px){#demoDock .dl small{display:none}#demoDock .db{padding:0 11px 0 9px}}`;
  document.head.appendChild(st);
  const I = {
    order: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8M12 12v5M9.5 14.5h5"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 5h16v11H9l-5 4z"/><circle cx="17.5" cy="6" r="3" fill="#06c755" stroke="#fff" stroke-width="1.5"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/></svg>',
  };
  const dock = document.createElement('div'); dock.id = 'demoDock';
  dock.innerHTML = `<div class="dp"><span class="dl"><b>${th ? 'เดโม' : 'Demo'}</b><small>${th ? 'ทดลองแบบลูกค้า' : 'Try as a shopper'}</small></span>
      <button class="db fill" id="dOrder">${I.order}${th ? 'ออเดอร์ใหม่' : 'New order'}</button>
      <button class="db line" id="dChat">${I.chat}${th ? 'แชตใหม่' : 'New chat'}</button>
      <button class="db soft" id="dReset" title="${th ? 'เริ่มเดโมใหม่' : 'Start the demo again'}">${I.reset}${th ? 'รีเซ็ต' : 'Reset'}</button></div>
    <button class="dt" aria-expanded="false" aria-label="${th ? 'แสดงปุ่มเดโม' : 'Show demo controls'}"><i></i>${th ? 'เดโม' : 'DEMO'}<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m2.5 4.5 3.5 3.5 3.5-3.5"/></svg></button>`;
  document.body.appendChild(dock);
  let t = 0;
  const open = on => { clearTimeout(t); dock.classList.toggle('open', on); dock.querySelector('.dt').setAttribute('aria-expanded', on); };
  const hover = matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (hover) { dock.addEventListener('mouseenter', () => open(true)); dock.addEventListener('mouseleave', () => { t = setTimeout(() => open(false), 450); }); }
  dock.querySelector('.dt').onclick = () => open(!dock.classList.contains('open'));
  document.addEventListener('pointerdown', e => { if (!dock.contains(e.target)) open(false); });
  const goTo = h => { if (location.hash === h) dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = h; };
  dock.querySelector('#dOrder').onclick = async () => { open(false); const no = await window.MitraDemo.shopOrder(); if (no) goTo('#/orders/new/' + encodeURIComponent(no)); };
  dock.querySelector('#dChat').onclick = async () => { open(false); const id = await window.MitraDemo.shopChat(); goTo('#/inbox/' + encodeURIComponent(id)); };
  dock.querySelector('#dReset').onclick = () => window.MitraDemo.reset();
});
})();
