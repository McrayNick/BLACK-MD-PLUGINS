'use strict';

const PN = '@s.whatsapp.net';
const LID = '@lid';
const TTL = 10 * 60 * 1000;
const MISS_TTL = 60 * 1000;
const cache = new Map();

const digits = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '');

const kind = (jid) => {
  const s = String(jid || '');
  if (s.endsWith(LID)) return 'lid';
  if (s.endsWith(PN)) return 'pn';
  if (s.endsWith('@g.us')) return 'group';
  return 'other';
};

const clean = (jid) => {
  if (!jid) return '';
  const s = String(jid).toLowerCase();
  if (s.endsWith('@g.us')) return s;
  const d = digits(s);
  if (!d) return '';
  return d + (s.endsWith(LID) ? LID : PN);
};

const remember = (key, value) => {
  cache.set(key, { value, at: Date.now(), ttl: value ? TTL : MISS_TTL });
  return value;
};

const recall = (key) => {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (Date.now() - hit.at > hit.ttl) {
    cache.delete(key);
    return undefined;
  }
  return hit.value;
};

const mapping = (client) => client && client.signalRepository && client.signalRepository.lidMapping;

const findParticipant = (meta, jid) => {
  const target = clean(jid);
  if (!target || !meta || !Array.isArray(meta.participants)) return null;
  return meta.participants.find((p) => clean(p.id) === target || clean(p.lid) === target || clean(p.phoneNumber) === target) || null;
};

async function toPn(client, jid, meta) {
  const j = clean(jid);
  if (!j) return '';
  if (kind(j) !== 'lid') return j;
  const hit = findParticipant(meta, j);
  if (hit) {
    const fromGroup = clean(hit.phoneNumber) || (kind(clean(hit.id)) === 'pn' ? clean(hit.id) : '');
    if (fromGroup) return remember('pn:' + j, fromGroup);
  }
  const known = recall('pn:' + j);
  if (known !== undefined) return known;
  try {
    const repo = mapping(client);
    const pn = repo ? clean(await repo.getPNForLID(j)) : '';
    return remember('pn:' + j, kind(pn) === 'pn' ? pn : '');
  } catch (_) {
    return remember('pn:' + j, '');
  }
}

async function toLid(client, jid, meta) {
  const j = clean(jid);
  if (!j) return '';
  if (kind(j) === 'lid') return j;
  const hit = findParticipant(meta, j);
  if (hit) {
    const fromGroup = clean(hit.lid) || (kind(clean(hit.id)) === 'lid' ? clean(hit.id) : '');
    if (fromGroup) return remember('lid:' + j, fromGroup);
  }
  const known = recall('lid:' + j);
  if (known !== undefined) return known;
  try {
    const repo = mapping(client);
    const lid = repo ? clean(await repo.getLIDForPN(j)) : '';
    return remember('lid:' + j, kind(lid) === 'lid' ? lid : '');
  } catch (_) {
    return remember('lid:' + j, '');
  }
}

async function forms(client, jid, meta, extra = []) {
  const seeds = [jid, ...extra].map(clean).filter(Boolean);
  const out = new Set(seeds);
  for (const seed of seeds) {
    const pn = await toPn(client, seed, meta);
    const lid = await toLid(client, seed, meta);
    if (pn) out.add(pn);
    if (lid) out.add(lid);
  }
  return [...out];
}

function groupSets(meta) {
  const everyone = new Set();
  const admins = new Set();
  for (const p of (meta && meta.participants) || []) {
    const ids = [p.id, p.lid, p.phoneNumber].map(clean).filter(Boolean);
    ids.forEach((id) => everyone.add(id));
    if (p.admin) ids.forEach((id) => admins.add(id));
  }
  return { everyone, admins };
}

function nativeId(meta, list) {
  for (const jid of [].concat(list)) {
    const hit = findParticipant(meta, jid);
    if (hit && hit.id) return hit.id;
  }
  return '';
}

function overlap(a, b) {
  const set = b instanceof Set ? b : new Set([].concat(b).map(clean));
  return [].concat([...(a || [])]).some((x) => set.has(clean(x)));
}

module.exports = { PN, LID, digits, kind, clean, toPn, toLid, forms, groupSets, nativeId, findParticipant, overlap };
