// Storage for Mitra inventory.
// - On Google Cloud (Cloud Run / Koxfin): Firestore, chosen automatically when FIRESTORE=1 or GOOGLE_CLOUD_PROJECT is set.
// - Locally: a single JSON file (DATA_FILE, default ./data/db.json), so the app runs with no setup.
// Every adapter offers the same small set of calls: get, list, set, del, update (atomic read-modify-write).
'use strict';
const fs = require('fs');
const path = require('path');

function fileStore(file) {
  try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.accessSync(path.dirname(file), fs.constants.W_OK); }
  catch (e) { file = path.join(require('os').tmpdir(), 'mitra-db.json'); console.warn('data folder not writable, using', file); }
  let data = {};
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { data = {}; }
  let chain = Promise.resolve();
  const save = () => { const tmp = file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(data)); fs.renameSync(tmp, file); };
  const col = c => (data[c] = data[c] || {});
  const clone = v => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
  // all writes go through one queue, so read-modify-write is atomic within this process
  const queue = fn => (chain = chain.then(fn, fn));
  return {
    kind: 'file',
    async get(c, id) { return clone(col(c)[id]); },
    async list(c) { return Object.values(col(c)).map(clone); },
    set(c, id, doc) { return queue(() => { col(c)[id] = clone(doc); save(); return clone(doc); }); },
    del(c, id) { return queue(() => { delete col(c)[id]; save(); }); },
    update(c, id, fn) {
      return queue(() => {
        const next = fn(clone(col(c)[id]));
        if (next === null) delete col(c)[id]; else if (next !== undefined) col(c)[id] = clone(next);
        save(); return clone(col(c)[id]);
      });
    },
  };
}

function firestore() {
  const { Firestore } = require('@google-cloud/firestore');
  const db = new Firestore({ ignoreUndefinedProperties: true });
  const pre = process.env.FIRESTORE_PREFIX || 'mitra_';
  const C = c => db.collection(pre + c);
  return {
    kind: 'firestore',
    async get(c, id) { const s = await C(c).doc(String(id)).get(); return s.exists ? s.data() : null; },
    async list(c) { const s = await C(c).get(); return s.docs.map(d => d.data()); },
    async set(c, id, doc) { await C(c).doc(String(id)).set(doc); return doc; },
    async del(c, id) { await C(c).doc(String(id)).delete(); },
    async update(c, id, fn) {
      const ref = C(c).doc(String(id));
      return db.runTransaction(async t => {
        const s = await t.get(ref); const next = fn(s.exists ? s.data() : null);
        if (next === null) t.delete(ref); else if (next !== undefined) t.set(ref, next);
        return next === undefined ? (s.exists ? s.data() : null) : next;
      });
    },
  };
}

module.exports = function open() {
  // on Cloud Run (K_SERVICE is set there) Firestore is used unless FIRESTORE=0, so data never sits in the container
  if (process.env.FIRESTORE === '1' || ((process.env.GOOGLE_CLOUD_PROJECT || process.env.K_SERVICE) && process.env.FIRESTORE !== '0')) return firestore();
  return fileStore(process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'db.json'));
};
