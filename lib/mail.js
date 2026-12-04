// Sends Mitra's emails through Resend (https://resend.com).
// Needs RESEND_API_KEY (keep it in Secret Manager). MAIL_FROM defaults to "Mitra Clothing <noreply@mitra.clothing>".
'use strict';
const KEY = () => process.env.RESEND_API_KEY || '';
const FROM = () => process.env.MAIL_FROM || 'Mitra Clothing <noreply@mitra.clothing>';

function on() { return !!KEY(); }

async function send({ to, subject, html, text, replyTo, tag }) {
  if (!on()) { console.log('email not sent (RESEND_API_KEY not set):', subject, '→', to); return { ok: false, error: 'Email is not set up' }; }
  const list = (Array.isArray(to) ? to : [to]).map(s => String(s || '').trim()).filter(s => /^\S+@\S+\.\S+$/.test(s));
  if (!list.length) return { ok: false, error: 'No email address' };
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${KEY()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM(), to: list, subject, html, text, reply_to: replyTo || process.env.MAIL_REPLY_TO || undefined,
        tags: tag ? [{ name: 'type', value: String(tag).replace(/[^\w-]/g, '_') }] : undefined }),
      signal: AbortSignal.timeout(10000),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { console.error('email failed', r.status, j.message || j); return { ok: false, error: j.message || `Resend answered ${r.status}` }; }
    return { ok: true, id: j.id };
  } catch (e) { console.error('email failed', e.message); return { ok: false, error: e.message }; }
}

module.exports = { on, send };
