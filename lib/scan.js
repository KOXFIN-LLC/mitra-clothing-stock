// Reading a design code from a camera photo (pattern paper, hang tag or label).
// On Google Cloud this uses the Cloud Vision API (text detection) when VISION=1.
// The admin app also reads printed QR labels on the phone itself, so Vision is only needed for handwritten / printed codes.
'use strict';
const { findAll } = require('./codes');
let client = null;
async function readText(buf) {
  if (process.env.VISION !== '1') throw Object.assign(new Error('Photo reading is not switched on yet. Type the code, or scan a printed Mitra QR label.'), { status: 501 });
  if (!client) { const vision = require('@google-cloud/vision'); client = new vision.ImageAnnotatorClient(); }
  const [res] = await client.textDetection({ image: { content: buf } });
  return (res.fullTextAnnotation && res.fullTextAnnotation.text) || '';
}
module.exports = async function scan(buf) {
  const text = await readText(buf);
  return { text, codes: findAll(text) };
};
