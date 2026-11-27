// Mitra design codes, e.g. PO-765-11
//   PO  = model (2–3 letters)
//   765 = design number (1–5 digits)
//   11  = colour (1–3 digits)
// The full code is also the inventory number of the pattern paper and of every piece made from it.
'use strict';
const RE = /^([A-Z]{2,3})-(\d{1,5})-(\d{1,3})$/;
// the same pattern found inside free text (what the camera / OCR reads off a pattern paper or label)
const FIND = /\b([A-Z]{2,3})\s*[-–—_. ]\s*(\d{1,5})\s*[-–—_. ]\s*(\d{1,3})\b/g;

function normalise(s) {
  return String(s || '').toUpperCase().trim().replace(/[–—_. ]+/g, '-').replace(/-+/g, '-');
}
function parse(s) {
  const m = normalise(s).match(RE);
  return m ? { code: `${m[1]}-${m[2]}-${m[3]}`, model: m[1], design: m[2], color: m[3] } : null;
}
function findAll(text) {
  const out = new Set(); let m;
  // OCR often confuses O/0 and I/1 in the letter part; letters must be letters
  const t = String(text || '').toUpperCase().replace(/(?<=[A-Z])0|0(?=[A-Z])/g, 'O');
  FIND.lastIndex = 0;
  while ((m = FIND.exec(t))) out.add(`${m[1]}-${m[2]}-${m[3]}`);
  return [...out];
}
// the product lines Mitra sells (client, 26 Nov 2026)
const LINES = [
  { id: 'long_dress', th: 'เดรสยาว', en: 'Long dress' },
  { id: 'short_dress', th: 'เดรสสั้น', en: 'Short dress' },
  { id: 'long_skirt', th: 'กระโปรงยาว', en: 'Long skirt' },
  { id: 'pant', th: 'กางเกง', en: 'Pants' },
  { id: 'jacket', th: 'แจ็กเก็ต', en: 'Jacket' },
  { id: 'top', th: 'เสื้อ', en: 'Top' },
  { id: 'bag', th: 'กระเป๋า', en: 'Bags' },
];
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'Free size', 'One size'];
module.exports = { RE, parse, normalise, findAll, LINES, SIZES };
