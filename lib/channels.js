// LINE Official Account and Facebook Messenger.
// Customers write to Mitra's LINE OA or Facebook Page; the messages arrive at /webhooks/line and /webhooks/meta and appear in the Inbox.
// Staff replies and order updates (packed, shipped, …) go back out through the same accounts.
// Keys come from environment variables (put them in Secret Manager on Cloud Run):
//   LINE_CHANNEL_SECRET, LINE_ACCESS_TOKEN            (LINE Developers console → Messaging API channel)
//   META_APP_SECRET, META_PAGE_TOKEN, META_VERIFY_TOKEN (Meta for Developers → your app → Messenger)
'use strict';
const crypto = require('crypto');

const E = process.env;
const safeEq = (a, b) => { a = Buffer.from(String(a || '')); b = Buffer.from(String(b || '')); return a.length === b.length && crypto.timingSafeEqual(a, b); };

function status() { return { line: !!(E.LINE_CHANNEL_SECRET && E.LINE_ACCESS_TOKEN), facebook: !!(E.META_APP_SECRET && E.META_PAGE_TOKEN) }; }

// is this request really from LINE / Meta?
const lineSigned = (raw, sig) => !!E.LINE_CHANNEL_SECRET && safeEq(crypto.createHmac('sha256', E.LINE_CHANNEL_SECRET).update(raw).digest('base64'), sig);
const metaSigned = (raw, sig) => !!E.META_APP_SECRET && safeEq('sha256=' + crypto.createHmac('sha256', E.META_APP_SECRET).update(raw).digest('hex'), sig);

async function post(url, token, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) });
  if (r.ok) return { ok: true };
  let msg = `${r.status}`; try { const j = await r.json(); msg = (j.message || (j.error && j.error.message) || msg); } catch (e) {}
  return { ok: false, error: String(msg).slice(0, 200) };
}

async function send(chat, text, opts = {}) {
  try {
    if (chat.channel === 'line') {
      if (!status().line) return { ok: false, error: 'LINE is not connected yet' };
      return await post('https://api.line.me/v2/bot/message/push', E.LINE_ACCESS_TOKEN, { to: chat.userId, messages: [{ type: 'text', text: text.slice(0, 5000) }] });
    }
    if (!status().facebook) return { ok: false, error: 'Facebook is not connected yet' };
    // replies within 24 h of the customer's last message are free-form; order updates after that use Meta's post-purchase tag
    const body = { recipient: { id: chat.userId }, message: { text: text.slice(0, 2000) } };
    if (opts.tag) Object.assign(body, { messaging_type: 'MESSAGE_TAG', tag: opts.tag }); else body.messaging_type = 'RESPONSE';
    return await post(`https://graph.facebook.com/v21.0/me/messages?access_token=${encodeURIComponent(E.META_PAGE_TOKEN)}`, E.META_PAGE_TOKEN, body);
  } catch (e) { return { ok: false, error: e.name === 'TimeoutError' ? 'No answer from ' + (chat.channel === 'line' ? 'LINE' : 'Facebook') : 'Could not reach ' + (chat.channel === 'line' ? 'LINE' : 'Facebook') }; }
}

async function lineProfile(userId) {
  if (!E.LINE_ACCESS_TOKEN) return {};
  try { const r = await fetch(`https://api.line.me/v2/bot/profile/${encodeURIComponent(userId)}`, { headers: { Authorization: `Bearer ${E.LINE_ACCESS_TOKEN}` }, signal: AbortSignal.timeout(5000) }); if (!r.ok) return {}; const j = await r.json(); return { name: j.displayName, avatar: j.pictureUrl }; } catch (e) { return {}; }
}
async function metaProfile(psid) {
  if (!E.META_PAGE_TOKEN) return {};
  try { const r = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(psid)}?fields=first_name,last_name,profile_pic&access_token=${encodeURIComponent(E.META_PAGE_TOKEN)}`, { signal: AbortSignal.timeout(5000) }); if (!r.ok) return {}; const j = await r.json(); return { name: [j.first_name, j.last_name].filter(Boolean).join(' '), avatar: j.profile_pic }; } catch (e) { return {}; }
}

// turn a webhook body into simple messages: { channel, userId, text, ref }
function lineEvents(body) {
  return (body.events || []).filter(e => e.source && e.source.userId && (e.type === 'message' || e.type === 'follow'))
    .map(e => ({ channel: 'line', userId: e.source.userId, text: e.type === 'follow' ? '(added Mitra on LINE)' : e.message.type === 'text' ? e.message.text : `(${e.message.type})` }));
}
function metaEvents(body) {
  const out = [];
  for (const en of body.entry || []) for (const ev of en.messaging || []) {
    if (!ev.sender || ev.sender.id === en.id) continue; // our own page's echoes
    const ref = (ev.referral && ev.referral.ref) || (ev.postback && ev.postback.referral && ev.postback.referral.ref) || '';
    if (ev.message && !ev.message.is_echo) out.push({ channel: 'facebook', userId: ev.sender.id, text: ev.message.text || '(attachment)', ref });
    else if (ev.postback || ev.referral) out.push({ channel: 'facebook', userId: ev.sender.id, text: ev.postback ? ev.postback.title || '(started a chat)' : '(started a chat)', ref });
  }
  return out;
}

module.exports = { status, send, lineSigned, metaSigned, lineEvents, metaEvents, lineProfile, metaProfile, verifyToken: () => E.META_VERIFY_TOKEN || '' };
