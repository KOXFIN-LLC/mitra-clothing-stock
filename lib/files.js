// Photos and videos.
// - On Google Cloud: a Cloud Storage bucket (BUCKET=...), files are public-read so the shop can show them.
// - Locally: ./uploads, served by the app at /files/...
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' };
const MAX = { image: 15 * 1024 * 1024, video: 200 * 1024 * 1024 };

function check(type, size) {
  const ext = TYPES[type]; if (!ext) throw Object.assign(new Error('This file type is not supported'), { status: 415 });
  const kind = type.startsWith('video/') ? 'video' : 'image';
  if (size > MAX[kind]) throw Object.assign(new Error(kind === 'video' ? 'Videos can be up to 200 MB' : 'Photos can be up to 15 MB'), { status: 413 });
  return { ext, kind };
}
const name = (code, ext) => `${String(code || 'misc').replace(/[^A-Za-z0-9-]/g, '')}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;

function local(dir) {
  try { fs.mkdirSync(dir, { recursive: true }); fs.accessSync(dir, fs.constants.W_OK); }
  catch (e) { dir = require('path').join(require('os').tmpdir(), 'mitra-uploads'); fs.mkdirSync(dir, { recursive: true }); console.warn('uploads folder not writable, using', dir); }
  return {
    kind: 'local', dir,
    async save(code, type, buf) {
      const { ext, kind } = check(type, buf.length), key = name(code, ext), file = path.join(dir, key);
      fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, buf);
      return { url: '/files/' + key, kind, type, size: buf.length };
    },
    async remove(url) { if (url && url.startsWith('/files/')) { try { fs.unlinkSync(path.join(dir, url.slice(7))); } catch (e) {} } },
    async uploadLink() { return null; }, // locally everything goes through /api/upload
  };
}

function gcs(bucketName) {
  const { Storage } = require('@google-cloud/storage');
  const bucket = new Storage().bucket(bucketName);
  const base = process.env.PUBLIC_FILES_URL || `https://storage.googleapis.com/${bucketName}`;
  return {
    kind: 'gcs',
    async save(code, type, buf) {
      const { ext, kind } = check(type, buf.length), key = name(code, ext);
      await bucket.file(key).save(buf, { contentType: type, resumable: buf.length > 8e6, metadata: { cacheControl: 'public, max-age=31536000, immutable' } });
      return { url: `${base}/${key}`, kind, type, size: buf.length };
    },
    async remove(url) { if (url && url.startsWith(base + '/')) { try { await bucket.file(url.slice(base.length + 1)).delete(); } catch (e) {} } },
    // big files (turn-around videos) go straight from the phone to Cloud Storage: Cloud Run requests are limited to ~32 MB
    async uploadLink(code, type, size) {
      const { ext, kind } = check(type, size), key = name(code, ext);
      const [uploadUrl] = await bucket.file(key).getSignedUrl({ version: 'v4', action: 'write', expires: Date.now() + 30 * 60e3, contentType: type });
      return { uploadUrl, url: `${base}/${key}`, kind, type, size };
    },
  };
}

module.exports = function open() {
  return process.env.BUCKET ? gcs(process.env.BUCKET) : local(process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads'));
};
module.exports.TYPES = TYPES;
