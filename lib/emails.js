/* Mitra Clothing — transactional emails (sent from noreply@mitra.clothing through Resend).
   render(kind, data, { lang }) → { subject, html, text }
   Email-safe HTML: tables, inline styles, 600px, works in Gmail, Apple Mail, Outlook and LINE's in-app browser.
   Thai is the default; English when the buyer shopped in English (order.lang === 'en'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MitraEmails = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const C = { brown: '#4a221c', ink: '#2f1d17', muted: '#7a6656', paper: '#fbf8f3', cream: '#f6efe4', sand: '#ece2d4', orange: '#f05a22', ok: '#2f7d5b', line: '#e6dccd' };
  const SHOP = 'https://mitra.clothing', STOCK = 'https://stock.mitra.clothing';
  const LOGO = SHOP + '/brand/mitra-logo-640.png';
  const FONT = "'Prompt','Poppins',-apple-system,'Segoe UI',Tahoma,Arial,sans-serif";
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const baht = n => '฿' + Math.round(Number(n) || 0).toLocaleString('en-US');
  const abs = u => !u ? '' : /^https?:/.test(u) ? u : STOCK + u;
  const first = name => String(name || '').trim().split(/\s+/)[0] || '';

  const CARRIERS = {
    thailandpost: ['Thailand Post', n => `https://track.thailandpost.co.th/?trackNumber=${encodeURIComponent(n)}`],
    kerry: ['KEX Express', n => `https://th.kex-express.com/th/track/?track=${encodeURIComponent(n)}`],
    flash: ['Flash Express', n => `https://www.flashexpress.co.th/fle/tracking?se=${encodeURIComponent(n)}`],
    jt: ['J&T Express', n => `https://www.jtexpress.co.th/service/track?billcode=${encodeURIComponent(n)}`],
  };
  const PAY = {
    th: { promptpay: 'พร้อมเพย์', card: 'บัตรเครดิต/เดบิต', bank: 'โมบายแบงก์กิ้ง', truemoney: 'TrueMoney Wallet', cod: 'เก็บเงินปลายทาง' },
    en: { promptpay: 'PromptPay', card: 'Card', bank: 'Mobile banking', truemoney: 'TrueMoney Wallet', cod: 'Cash on delivery' },
  };

  const T = {
    th: {
      hi: n => n ? `สวัสดีค่ะ คุณ ${esc(n)}` : 'สวัสดีค่ะ', order: 'ออเดอร์', items: 'รายการสินค้า', size: 'ไซซ์', qty: 'จำนวน',
      subtotal: 'ราคาสินค้า', shipping: 'ค่าจัดส่ง', free: 'ฟรี', total: 'ยอดรวม', payBy: 'ชำระด้วย', shipTo: 'จัดส่งถึง',
      express: 'ด่วน (1–2 วันทำการ)', standard: 'ปกติ (2–4 วันทำการ)', delivery: 'การจัดส่ง',
      steps: ['สั่งซื้อ', 'ชำระเงิน', 'แพ็ก', 'จัดส่ง', 'ถึงแล้ว'],
      help: 'มีคำถาม? ตอบกลับทาง LINE หรือ Instagram ได้เลยค่ะ อีเมลนี้ส่งจากระบบอัตโนมัติ ไม่สามารถตอบกลับได้',
      chat: 'ทักแชต LINE', shop: 'เลือกชมคอลเลกชัน', footer: 'ผ้าฝ้าย 100% ปักมือ · ทำในประเทศไทย',
      why: 'คุณได้รับอีเมลนี้เพราะสั่งซื้อที่ mitra.clothing',
    },
    en: {
      hi: n => n ? `Hello ${esc(n)},` : 'Hello,', order: 'Order', items: 'Your pieces', size: 'Size', qty: 'Qty',
      subtotal: 'Subtotal', shipping: 'Shipping', free: 'Free', total: 'Total', payBy: 'Paid with', shipTo: 'Shipping to',
      express: 'Express (1–2 working days)', standard: 'Standard (2–4 working days)', delivery: 'Delivery',
      steps: ['Placed', 'Paid', 'Packed', 'Shipped', 'Delivered'],
      help: 'Questions? Message us on LINE or Instagram. This inbox isn’t monitored.',
      chat: 'Chat on LINE', shop: 'Explore the collection', footer: '100% cotton, hand-embroidered · Made in Thailand',
      why: 'You’re receiving this because you ordered at mitra.clothing.',
    },
  };

  /* ---------- building blocks ---------- */
  const btn = (href, label, solid = true) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto"><tr><td style="border-radius:999px;background:${solid ? C.brown : '#ffffff'};${solid ? '' : `border:1.5px solid ${C.brown};`}">
<a href="${esc(href)}" style="display:inline-block;padding:14px 30px;font:600 15px/1 ${FONT};color:${solid ? '#ffffff' : C.brown};text-decoration:none;border-radius:999px">${label}</a></td></tr></table>`;
  const h1 = s => `<h1 style="margin:0 0 10px;font:600 26px/1.3 ${FONT};color:${C.ink};letter-spacing:-.2px">${s}</h1>`;
  const p = (s, extra = '') => `<p style="margin:0 0 14px;font:400 15px/1.65 ${FONT};color:${C.ink};${extra}">${s}</p>`;
  const small = s => `<p style="margin:0;font:400 12.5px/1.6 ${FONT};color:${C.muted}">${s}</p>`;
  const label = s => `<p style="margin:0 0 6px;font:600 11px/1.2 ${FONT};color:${C.muted};letter-spacing:1.4px;text-transform:uppercase">${s}</p>`;
  const card = (inner, bg = C.cream) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${bg};border-radius:16px"><tr><td style="padding:20px 22px">${inner}</td></tr></table>`;
  const gap = h => `<div style="height:${h}px;line-height:${h}px;font-size:1px">&nbsp;</div>`;
  const badge = (s, color) => `<span style="display:inline-block;padding:6px 12px;border-radius:999px;background:${color}1a;color:${color};font:600 12px/1 ${FONT};letter-spacing:.3px">${s}</span>`;

  function progress(stepIdx, t) { // five dots joined by lines; reached steps in brown (no positioning, so Gmail and Outlook draw it too)
    const n = t.steps.length, seg = (on, hide) => `<td width="50%" style="font-size:1px;line-height:1px">${hide ? '' : `<div style="height:2px;background:${on ? C.brown : C.sand}"></div>`}</td>`;
    const cells = t.steps.map((s, i) => {
      const done = i <= stepIdx;
      return `<td align="center" valign="top" width="${100 / n}%">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${seg(i <= stepIdx, i === 0)}
<td width="14" style="padding:0"><div style="width:10px;height:10px;border-radius:50%;background:${done ? C.brown : '#ffffff'};border:2px solid ${done ? C.brown : C.sand}"></div></td>
${seg(i < stepIdx, i === n - 1)}</tr></table>
<div style="margin-top:8px;font:${i === stepIdx ? 600 : 400} 11.5px/1.3 ${FONT};color:${done ? C.ink : C.muted}">${s}</div></td>`;
    }).join('');
    return `<!--steps--><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${cells}</tr></table><!--/steps-->`;
  }

  function items(o, t, lang) {
    const rows = (o.lines || []).map(l => {
      const name = lang === 'th' && l.name_th ? l.name_th : l.name;
      const img = l.image ? `<img src="${esc(abs(l.image))}" width="64" height="80" alt="" style="display:block;width:64px;height:80px;object-fit:cover;border-radius:10px;background:${C.sand}">`
        : `<div style="width:64px;height:80px;border-radius:10px;background:${C.sand}"></div>`;
      return `<tr><td width="64" valign="top" style="padding:12px 0">${img}</td>
<td valign="top" style="padding:12px 14px">
<div style="font:600 14.5px/1.4 ${FONT};color:${C.ink}">${esc(name)}</div>
<div style="margin-top:4px;font:400 12.5px/1.5 ${FONT};color:${C.muted}">${t.size} ${esc(l.size)} · ${t.qty} ${l.qty} · ${esc(l.code)}</div></td>
<td valign="top" align="right" style="padding:12px 0;font:600 14.5px/1.4 ${FONT};color:${C.ink};white-space:nowrap">${baht(l.price * l.qty)}</td></tr>`;
    }).join(`<tr><td colspan="3" style="border-top:1px solid ${C.line};font-size:1px;line-height:1px">&nbsp;</td></tr>`);
    const sum = (k, v, bold) => `<tr><td style="padding:5px 0;font:${bold ? 600 : 400} ${bold ? 16 : 14}px/1.4 ${FONT};color:${bold ? C.ink : C.muted}">${k}</td>
<td align="right" style="padding:5px 0;font:${bold ? 700 : 500} ${bold ? 18 : 14}px/1.4 ${FONT};color:${C.ink}">${v}</td></tr>`;
    return `${label(t.items)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${C.line};margin-top:4px;padding-top:8px">
${sum(t.subtotal, baht(o.subtotal))}${sum(t.shipping, o.shipping ? baht(o.shipping) : t.free)}
<tr><td colspan="2" style="border-top:1px solid ${C.line};font-size:1px;line-height:1px;padding-top:6px">&nbsp;</td></tr>${sum(t.total, baht(o.total), true)}</table>`;
  }

  function addressBlock(o, t, lang) {
    const c = o.customer || {};
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td valign="top" width="50%" style="padding-right:10px">${label(t.shipTo)}
<div style="font:400 13.5px/1.6 ${FONT};color:${C.ink}"><b style="font-weight:600">${esc(c.name)}</b><br>${esc(c.address).replace(/\n/g, '<br>')}<br>${esc(c.phone)}</div></td>
<td valign="top" width="50%" style="padding-left:10px">${label(t.delivery)}
<div style="font:400 13.5px/1.6 ${FONT};color:${C.ink}">${o.delivery === 'express' ? t.express : t.standard}</div>
${gap(12)}${label(t.payBy)}<div style="font:400 13.5px/1.6 ${FONT};color:${C.ink}">${PAY[lang][o.method] || esc(o.method)}</div></td></tr></table>`;
  }

  function layout({ lang, preheader, body, lineOA, forStaff }) {
    const t = T[lang];
    const line = lineOA ? (/^https?:/.test(lineOA) ? lineOA : `https://line.me/R/ti/p/${encodeURIComponent(lineOA)}`) : '';
    return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>Mitra Clothing</title>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&family=Prompt:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>body{margin:0;padding:0;background:${C.paper}}a{color:${C.brown}}@media (max-width:620px){.wrap{width:100%!important}.pad{padding-left:22px!important;padding-right:22px!important}}</style></head>
<body style="margin:0;padding:0;background:${C.paper};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.paper}">${esc(preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.paper}"><tr><td align="center" style="padding:28px 12px 40px">
<table role="presentation" class="wrap" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px">
<tr><td align="center" style="padding:6px 0 22px"><a href="${SHOP}" style="text-decoration:none"><img src="${LOGO}" width="150" alt="mitra — Weave of Elegance" style="display:block;width:150px;height:auto;border:0"></a></td></tr>
<tr><td style="background:#ffffff;border-radius:24px;border:1px solid ${C.line}">
<div style="height:6px;border-radius:24px 24px 0 0;background:${C.brown};background-image:linear-gradient(90deg,${C.brown},${C.orange} 55%,${C.brown})"></div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="pad" style="padding:34px 40px 36px">${body}</td></tr></table></td></tr>
<tr><td align="center" class="pad" style="padding:26px 30px 0">
${forStaff ? '' : `${line ? `<p style="margin:0 0 14px"><a href="${esc(line)}" style="font:600 13px/1 ${FONT};color:${C.brown};text-decoration:none">${t.chat}</a> &nbsp;<span style="color:${C.sand}">|</span>&nbsp; <a href="${SHOP}" style="font:600 13px/1 ${FONT};color:${C.brown};text-decoration:none">mitra.clothing</a></p>` : `<p style="margin:0 0 14px"><a href="${SHOP}" style="font:600 13px/1 ${FONT};color:${C.brown};text-decoration:none">mitra.clothing</a></p>`}
<p style="margin:0 0 6px;font:400 12.5px/1.6 ${FONT};color:${C.muted}">${t.help}</p>`}
<p style="margin:0 0 6px;font:500 12px/1.6 ${FONT};color:${C.muted};letter-spacing:.3px">Mitra Clothing · ${t.footer}</p>
${forStaff ? '' : `<p style="margin:0;font:400 11.5px/1.6 ${FONT};color:#a8978a">${t.why}</p>`}
</td></tr></table></td></tr></table></body></html>`;
  }

  /* ---------- the emails ---------- */
  const K = {
    // 1. order placed (customer)
    placed(o, t, lang, s) {
      const waiting = o.payment === 'waiting', cod = o.method === 'cod';
      const subject = lang === 'th' ? `ได้รับออเดอร์ ${o.no} แล้วค่ะ` : `We’ve got your order ${o.no}`;
      const intro = lang === 'th'
        ? `ขอบคุณที่เลือก Mitra ค่ะ เราได้รับออเดอร์ของคุณแล้ว ชุดทุกตัวปักด้วยมือ เราจะแพ็กอย่างตั้งใจและแจ้งทุกขั้นตอนทางอีเมลนี้`
        : `Thank you for choosing Mitra. Every piece is embroidered by hand, and we’ll pack yours with care. We’ll email you at every step.`;
      const payNote = cod ? (lang === 'th' ? 'ชำระเงินกับพนักงานส่งของเมื่อได้รับสินค้า' : 'Pay the courier when your parcel arrives.')
        : waiting ? (lang === 'th' ? `ยังไม่ได้รับการชำระเงิน กรุณาชำระ ${baht(o.total)} ภายใน 24 ชั่วโมง เพื่อยืนยันออเดอร์` : `We haven’t received payment yet. Please pay ${baht(o.total)} within 24 hours to confirm your order.`)
        : (lang === 'th' ? 'ได้รับแจ้งการชำระเงินแล้ว ทีมงานกำลังตรวจสอบ' : 'Thanks for paying. Our team is confirming it now.');
      return { subject, preheader: intro.slice(0, 90), body: `
${badge(`${t.order} ${esc(o.no)}`, C.brown)}${gap(16)}${h1(lang === 'th' ? 'ขอบคุณสำหรับออเดอร์ค่ะ' : 'Thank you for your order')}
${p(`${t.hi(first(o.customer && o.customer.name))}<br>${intro}`)}${gap(8)}${progress(waiting && !cod ? 0 : 1, t)}${gap(26)}
${card(`<p style="margin:0;font:500 14px/1.55 ${FONT};color:${C.ink}">${waiting && !cod ? '⏳ ' : '✓ '}${payNote}</p>`, waiting && !cod ? '#fff4ec' : C.cream)}${gap(26)}
${items(o, t, lang)}${gap(26)}${addressBlock(o, t, lang)}` };
    },
    // 2. payment received
    paid(o, t, lang) {
      return { subject: lang === 'th' ? `ได้รับการชำระเงินออเดอร์ ${o.no} แล้ว` : `Payment received for ${o.no}`,
        preheader: lang === 'th' ? 'ขอบคุณค่ะ ทีมงานกำลังเตรียมแพ็กชุดของคุณ' : 'Thank you. We’re getting your pieces ready.', body: `
${badge(lang === 'th' ? 'ชำระเงินแล้ว' : 'Paid', C.ok)}${gap(16)}${h1(lang === 'th' ? 'ได้รับการชำระเงินแล้วค่ะ' : 'Payment received')}
${p(`${t.hi(first(o.customer && o.customer.name))}<br>${lang === 'th' ? `เราได้รับยอด <b>${baht(o.total)}</b> สำหรับออเดอร์ ${esc(o.no)} เรียบร้อยแล้ว ทีมงานกำลังเตรียมแพ็กให้ค่ะ` : `We’ve received <b>${baht(o.total)}</b> for order ${esc(o.no)}. Our team is getting your pieces ready.`}`)}
${gap(8)}${progress(1, t)}${gap(26)}${items(o, t, lang)}` };
    },
    // 3. packed
    packed(o, t, lang) {
      return { subject: lang === 'th' ? `ออเดอร์ ${o.no} แพ็กเรียบร้อยแล้ว` : `Order ${o.no} is packed`,
        preheader: lang === 'th' ? 'กำลังส่งให้ขนส่ง จะแจ้งเลขพัสดุเร็ว ๆ นี้' : 'It’s heading to the courier. Tracking is on its way.', body: `
${badge(lang === 'th' ? 'แพ็กแล้ว' : 'Packed', C.brown)}${gap(16)}${h1(lang === 'th' ? 'แพ็กด้วยใจ พร้อมส่งแล้วค่ะ' : 'Packed with care')}
${p(lang === 'th' ? `ชุดของคุณถูกตรวจทุกตะเข็บ พับอย่างดีและห่อด้วยกระดาษ พร้อมส่งให้ขนส่งแล้วค่ะ เราจะส่งเลขพัสดุให้ทันทีที่ออกจากร้าน` : `Every seam checked, folded and wrapped in paper. It’s ready for the courier, and we’ll send your tracking number the moment it leaves us.`)}
${gap(8)}${progress(2, t)}${gap(26)}${items(o, t, lang)}` };
    },
    // 4. shipped
    shipped(o, t, lang) {
      const cr = CARRIERS[o.carrier], url = o.trackingUrl || (cr && o.tracking ? cr[1](o.tracking) : '');
      const track = o.tracking ? card(`${label(lang === 'th' ? 'เลขพัสดุ' : 'Tracking number')}
<div style="font:700 22px/1.3 'Poppins',${FONT};color:${C.ink};letter-spacing:1px">${esc(o.tracking)}</div>
${cr ? `<div style="margin-top:4px;font:400 13px/1.5 ${FONT};color:${C.muted}">${cr[0]}</div>` : ''}
${url ? `${gap(16)}${btn(url, lang === 'th' ? 'ติดตามพัสดุ' : 'Track parcel')}` : ''}`) : '';
      return { subject: lang === 'th' ? `ออเดอร์ ${o.no} จัดส่งแล้ว 🚚` : `Your Mitra order is on its way 🚚`,
        preheader: o.tracking ? `${lang === 'th' ? 'เลขพัสดุ' : 'Tracking'}: ${o.tracking}` : (lang === 'th' ? 'ชุดของคุณกำลังเดินทาง' : 'Your pieces are on the way'), body: `
${badge(lang === 'th' ? 'จัดส่งแล้ว' : 'Shipped', C.orange)}${gap(16)}${h1(lang === 'th' ? 'ชุดของคุณกำลังเดินทางค่ะ' : 'Your order is on its way')}
${p(`${t.hi(first(o.customer && o.customer.name))}<br>${lang === 'th' ? `ออเดอร์ ${esc(o.no)} ส่งออกจากร้านแล้ว ${o.delivery === 'express' ? 'คาดว่าจะถึงภายใน 1–2 วันทำการ' : 'คาดว่าจะถึงภายใน 2–4 วันทำการ'}` : `Order ${esc(o.no)} has left our studio and should reach you in ${o.delivery === 'express' ? '1–2' : '2–4'} working days.`}`)}
${gap(8)}${progress(3, t)}${gap(26)}${track}${track ? gap(26) : ''}${addressBlock(o, t, lang)}` };
    },
    // 5. delivered
    delivered(o, t, lang, s) {
      const care = lang === 'th'
        ? ['ซักมือหรือซักเครื่องโหมดถนอมผ้าด้วยน้ำเย็น', 'กลับด้านก่อนซักเพื่อรักษางานปัก', 'ตากในที่ร่ม หลีกเลี่ยงแดดจัด', 'รีดด้านในด้วยไฟอ่อน ไม่รีดทับงานปัก']
        : ['Hand wash or gentle cycle, cold water', 'Turn inside out to protect the embroidery', 'Dry in the shade, away from strong sun', 'Iron inside out on low, never over the embroidery'];
      return { subject: lang === 'th' ? `ออเดอร์ ${o.no} ถึงมือคุณแล้ว 🌸` : `Your Mitra pieces have arrived 🌸`,
        preheader: lang === 'th' ? 'ขอให้มีความสุขกับชุดใหม่ พร้อมวิธีดูแลผ้าฝ้ายปักมือ' : 'Enjoy them, plus how to care for hand-embroidered cotton.', body: `
${badge(lang === 'th' ? 'ส่งถึงแล้ว' : 'Delivered', C.ok)}${gap(16)}${h1(lang === 'th' ? 'ถึงมือคุณแล้วค่ะ' : 'It’s arrived')}
${p(`${t.hi(first(o.customer && o.customer.name))}<br>${lang === 'th' ? 'ขอให้มีความสุขกับชุดใหม่นะคะ ชุดผ้าฝ้ายของเรายิ่งใส่ยิ่งนุ่ม ยิ่งซักยิ่งสวย' : 'We hope you love them. Our cotton softens with every wear and every wash.'}`)}
${gap(8)}${progress(4, t)}${gap(26)}
${card(`${label(lang === 'th' ? 'วิธีดูแลชุดปักมือ' : 'Caring for hand embroidery')}
<table role="presentation" cellpadding="0" cellspacing="0" border="0">${care.map(c => `<tr><td valign="top" style="padding:5px 10px 5px 0;color:${C.orange};font:600 14px/1.5 ${FONT}">✦</td><td style="padding:5px 0;font:400 14px/1.5 ${FONT};color:${C.ink}">${c}</td></tr>`).join('')}</table>`)}
${gap(28)}${p(lang === 'th' ? 'ถ่ายรูปใส่ชุดแล้วแท็ก <b>@mitra.clothing</b> ให้เราเห็นหน่อยนะคะ' : 'Wearing it? Tag <b>@mitra.clothing</b>. We’d love to see.', 'text-align:center')}
${gap(4)}${btn(SHOP, t.shop, false)}` };
    },
    // 6. cancelled
    cancelled(o, t, lang) {
      const paid = o.payment === 'paid' || o.payment === 'refunded';
      return { subject: lang === 'th' ? `ออเดอร์ ${o.no} ถูกยกเลิกแล้ว` : `Order ${o.no} has been cancelled`,
        preheader: lang === 'th' ? 'รายละเอียดการยกเลิกและการคืนเงิน' : 'Details about your cancellation and refund.', body: `
${badge(lang === 'th' ? 'ยกเลิกแล้ว' : 'Cancelled', '#8a5a44')}${gap(16)}${h1(lang === 'th' ? 'ออเดอร์ถูกยกเลิกแล้วค่ะ' : 'Your order has been cancelled')}
${p(`${t.hi(first(o.customer && o.customer.name))}<br>${lang === 'th' ? `ออเดอร์ ${esc(o.no)} ถูกยกเลิกแล้ว` : `Order ${esc(o.no)} has been cancelled.`} ${o.cancelReason ? esc(o.cancelReason) : ''}`)}
${card(`<p style="margin:0;font:500 14px/1.6 ${FONT};color:${C.ink}">${paid
        ? (lang === 'th' ? `เราจะคืนเงิน <b>${baht(o.total)}</b> ไปยังช่องทางที่คุณชำระภายใน 5–7 วันทำการค่ะ` : `We’ll refund <b>${baht(o.total)}</b> to your original payment method within 5–7 working days.`)
        : (lang === 'th' ? 'ออเดอร์นี้ยังไม่มีการชำระเงิน จึงไม่มียอดที่ต้องคืนค่ะ' : 'No payment was taken for this order, so there’s nothing to refund.')}</p>`)}
${gap(26)}${items(o, t, lang)}${gap(26)}${p(lang === 'th' ? 'หากไม่ได้ตั้งใจยกเลิก หรือต้องการสั่งใหม่ ทักแชตหาเราได้เลยค่ะ' : 'Didn’t mean to cancel, or want to order again? Just message us.', 'text-align:center;color:' + C.muted)}
${btn(SHOP, t.shop, false)}` };
    },
    // 7. new order alert (to the Mitra team)
    newOrder(o, t, lang) {
      const c = o.customer || {};
      return { staff: true, subject: `🛍 New order ${o.no} · ${baht(o.total)}`, preheader: `${c.name} · ${(o.lines || []).reduce((a, l) => a + l.qty, 0)} pieces · ${PAY.en[o.method]}`, body: `
${badge(o.delivery === 'express' ? 'Express' : 'Standard', o.delivery === 'express' ? C.orange : C.brown)} ${badge(o.payment === 'paid' || o.payment === 'cod' ? (o.payment === 'cod' ? 'COD' : 'Paid') : o.payment === 'to check' ? 'Check payment' : 'Waiting for payment', o.payment === 'to check' ? C.orange : o.payment === 'waiting' ? '#8a5a44' : C.ok)}
${gap(16)}${h1(`New order · ${baht(o.total)}`)}${p(`<b>${esc(c.name)}</b> · ${esc(c.phone)}${c.email ? ` · ${esc(c.email)}` : ''}`, `color:${C.muted}`)}
${gap(6)}${items(o, Object.assign({}, T.en, { items: 'Items' }), 'en')}${gap(26)}${addressBlock(o, T.en, 'en')}${gap(28)}${btn(`${STOCK}/#/orders/${encodeURIComponent(o.no)}`, 'Open in Mitra Stock')}` };
    },
    // 8. staff invite (Mitra Stock)
    invite(d, t, lang) {
      const th = lang === 'th';
      return { staff: true, subject: th ? `${d.by || 'Mitra'} เชิญคุณเข้าร่วม Mitra Stock` : `${d.by || 'Mitra'} invited you to Mitra Stock`,
        preheader: th ? 'ตั้งรหัสผ่านเพื่อเริ่มจัดการสต็อกและออเดอร์' : 'Set your password to start managing stock and orders.', body: `
${badge('Mitra Stock', C.brown)}${gap(16)}${h1(th ? `ยินดีต้อนรับค่ะ คุณ ${esc(first(d.name))}` : `Welcome, ${esc(first(d.name))}`)}
${p(th ? `<b>${esc(d.by)}</b> เพิ่มคุณเป็น <b>${esc(d.role)}</b> ใน Mitra Stock ระบบจัดการสต็อก ออเดอร์ และแชตลูกค้าของ Mitra` : `<b>${esc(d.by)}</b> added you as <b>${esc(d.role)}</b> in Mitra Stock, where the team manages stock, orders and customer chats.`)}
${gap(10)}${btn(d.link, th ? 'ตั้งรหัสผ่านและเข้าสู่ระบบ' : 'Set password & sign in')}${gap(18)}
${small(th ? `ลิงก์นี้ใช้ได้ 48 ชั่วโมงและใช้ได้ครั้งเดียว อีเมลเข้าสู่ระบบของคุณคือ ${esc(d.email)}` : `This link works once and expires in 48 hours. You’ll sign in with ${esc(d.email)}.`)}
${gap(8)}${small(th ? 'หากคุณไม่รู้จักผู้เชิญ ไม่ต้องทำอะไร บัญชีจะไม่ถูกเปิดใช้' : 'Not expecting this? Ignore it and nothing happens.')}` };
    },
    // 9. password reset (Mitra Stock)
    reset(d, t, lang) {
      const th = lang === 'th';
      return { staff: true, subject: th ? 'ตั้งรหัสผ่าน Mitra Stock ใหม่' : 'Reset your Mitra Stock password',
        preheader: th ? 'ลิงก์ใช้ได้ 1 ชั่วโมง' : 'This link works for 1 hour.', body: `
${h1(th ? 'ตั้งรหัสผ่านใหม่' : 'Reset your password')}
${p(th ? `มีคำขอเปลี่ยนรหัสผ่านสำหรับ <b>${esc(d.email)}</b> กดปุ่มด้านล่างเพื่อตั้งรหัสผ่านใหม่` : `Someone asked to reset the password for <b>${esc(d.email)}</b>. Use the button below to choose a new one.`)}
${gap(10)}${btn(d.link, th ? 'ตั้งรหัสผ่านใหม่' : 'Choose a new password')}${gap(18)}
${small(th ? 'ลิงก์ใช้ได้ 1 ชั่วโมงและใช้ได้ครั้งเดียว หากคุณไม่ได้ขอ ไม่ต้องทำอะไร รหัสผ่านเดิมยังใช้ได้' : 'The link works once, for 1 hour. If this wasn’t you, ignore this email; your password stays the same.')}` };
    },
  };

  function toText(html) {
    return html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--steps-->[\s\S]*?<!--\/steps-->/g, '').replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, '$2 ($1)')
      .replace(/<br\s*\/?>/g, '\n').replace(/<\/(p|tr|h1|div|table)>/g, '\n').replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
      .replace(/&#\d+;/g, '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n\s*\n+/g, '\n\n').trim();
  }

  function render(kind, data, opts = {}) {
    const lang = opts.lang || (data && data.lang === 'en' ? 'en' : 'th');
    const fn = K[kind]; if (!fn) throw new Error('Unknown email: ' + kind);
    const t = T[lang], m = fn(data, t, lang, opts.settings || {});
    const html = layout({ lang: m.staff && kind === 'newOrder' ? 'en' : lang, preheader: m.preheader, body: m.body, lineOA: (opts.settings || {}).lineOA, forStaff: m.staff });
    return { subject: m.subject, html, text: toText(m.body) };
  }
  // which email goes with which order event
  const EVENT = { 'order.placed': 'placed', 'order.paid': 'paid', 'order.packed': 'packed', 'order.shipped': 'shipped', 'order.delivered': 'delivered', 'order.cancelled': 'cancelled' };
  return { render, EVENT, KINDS: Object.keys(K) };
});
