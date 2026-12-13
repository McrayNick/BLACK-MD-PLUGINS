'use strict';

const SOURCE = process.env.KEITH_API_SOURCE ||
  'https://raw.githubusercontent.com/kkeizzahB/RAW/main/Apiurl/keithapi.json';
const EVERY_MS = Number(process.env.KEITH_API_TTL_MS) || 10 * 60 * 1000;
const RETRY_MS = 30 * 1000;

let current = null;
let lastTry = 0;
let inflight = null;

function clean(value) {
  try {
    const u = new URL(String(value || '').trim());
    return u.protocol === 'https:' ? u.origin : null;
  } catch (_) {
    return null;
  }
}

function refreshKeithApi() {
  if (inflight) return inflight;
  lastTry = Date.now();
  inflight = (async () => {
    try {
      const res = await fetch(SOURCE, { signal: AbortSignal.timeout(10000), headers: { 'cache-control': 'no-cache' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const next = clean(data && (data.url || data.api || data.base));
      if (!next) throw new Error('no valid url in the file');
      if (next !== current) console.log('[keith-api] url is now ' + next);
      current = next;
    } catch (e) {
      console.log('[keith-api] refresh failed' + (current ? ', keeping ' + current : ', no url yet') + ': ' + e.message);
    }
    return current;
  })().finally(() => { inflight = null; });
  return inflight;
}

async function ensureKeithApi() {
  if (current) return current;
  if (inflight) return inflight;
  if (Date.now() - lastTry >= RETRY_MS) return refreshKeithApi();
  return current;
}

function keithApi() {
  return current;
}

refreshKeithApi();
setInterval(refreshKeithApi, EVERY_MS).unref();

module.exports = { keithApi, ensureKeithApi, refreshKeithApi };
