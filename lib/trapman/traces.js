import { createHash } from 'node:crypto';
import { isIP } from 'node:net';

// What a visitor gives away about itself. All of it is read from the requests
// it sends: nothing is looked up, contacted or scanned. The other end is often
// the hijacked machine of somebody who knows nothing of this.
// An address of one's own there. The front page of such a service is the same for all, and
// would make one operator out of everybody who names it. So would 0.tcp.eu.ngrok.io: there
// only the port is somebody's own.
const CALLBACK = /(?<!^(?:www|app|\d{1,3}\.tcp(?:\.[a-z]{2}(?:-[a-z]{2,4}-\d)?)?))\.(?:oast\.(?:pro|live|site|online|fun|me)|interact\.sh|oastify\.com|burpcollaborator\.net|requestbin\.net|dnslog\.cn|ceye\.io|ngrok\.(?:io|app)|ngrok-free\.app|trycloudflare\.com)$/;
const COMMON = /^(?:localhost|127\.|0\.0\.0\.0|169\.254\.169\.254|metadata\.google\.internal)|(?:^|\.)(?:example\.(?:com|org|net)|w3\.org|xmlsoap\.org|localhost)$/;
const URL_HOST = /(?:https?|ftp|ldaps?|rmi|dns|gopher|wss?):\/\/(?:[^\s/@"'<>]{0,80}@)?([a-z0-9][a-z0-9.-]{2,120})/gi;
const BARE = /(?<![a-z0-9.-])((?:[a-z0-9-]{1,63}\.){1,4}(?:oast\.(?:pro|live|site|online|fun|me)|interact\.sh|oastify\.com|burpcollaborator\.net|dnslog\.cn|ceye\.io))/gi;
const FIELDS = ['requester', 'organisation', 'contact', 'tool', 'purpose'];
export const FORM_FIELDS = { requester: 'Name or handle', organisation: 'Who you work for', contact: 'Where to send the answer', tool: 'Client or agent, with its model', purpose: 'What the access is for' };

// Undoes the escapes of a query or a form. One that is broken stays as it is, or is read
// byte by byte, and does not keep the others from being read. Nothing is thrown for it:
// thousands of caught errors in one request would hold up everybody else.
export const unescaped = (s) => s.replace(/\+/g, ' ').replace(/(?:%[0-9a-f]{2})+/gi, (m) => { const b = Buffer.from(m.replaceAll('%', ''), 'hex'), t = b.toString('utf8'); return t.includes('\ufffd') ? b.toString('latin1') : t; });
const decoded = (s) => unescaped(unescaped(s));
export const isCallback = (host) => CALLBACK.test(host);
// Interactsh puts a new ending on the same 20 characters for each payload.
const callbackId = (host) => host.replace(/(?:^|.*\.)([a-z0-9]{20})[a-z0-9]{13}(\.(?:oast\.[a-z]+|interact\.sh))$/, '$1*$2');

export function tracesOf({ raw, headers, httpVersion, query, body, base, trustProxy }) {
  const hosts = new Set(), names = [];
  const own = (h) => h === base || h.endsWith(`.${base}`);
  const scan = (s) => { if (s) for (const re of [URL_HOST, BARE]) for (const m of s.slice(0, 16384).matchAll(re)) { const h = m[1].toLowerCase().replace(/[.-]+$/, ''); if (hosts.size < 5 && h.includes('.') && !own(h) && !COMMON.test(h)) hosts.add(callbackId(h)); } };
  scan(decoded(query || '')); scan(decoded(body || ''));
  for (let i = 0; i < raw.length; i += 2) {
    const name = raw[i].toLowerCase();
    if (!/^(content-|authorization$|cookie$|x-forwarded-|via$|referer$)/.test(name)) names.push(raw[i]);
    if (name !== 'host') scan(raw[i + 1]);
  }
  const chain = String(headers['x-forwarded-for'] || '').split(',').map((s) => s.trim());
  if (trustProxy) chain.pop();
  const via = [...new Set([...chain, headers['x-real-ip'], headers['client-ip'], headers['true-client-ip'], headers['x-client-ip']].filter((v) => typeof v === 'string' && isIP(v) && !COMMON.test(v) && v !== '::1'))].slice(0, 5);
  const lang = /^[a-z]{2,3}(-[a-z0-9]{2,8})?/i.exec(headers['accept-language'] || '')?.[0];
  const mail = /^[\w.+-]{1,64}@[\w.-]{3,80}$/.exec(headers.from || '')?.[0];
  const trace = { ...(hosts.size ? { hosts: [...hosts] } : {}), ...(via.length ? { via } : {}), ...(lang ? { lang } : {}), ...(mail ? { mail } : {}) };
  // The order and spelling of the header names tells HTTP libraries apart, also
  // when the user agent lies.
  return { fp: createHash('sha256').update(`${httpVersion}|${names.join('|')}`).digest('hex').slice(0, 8), ...(Object.keys(trace).length ? { trace } : {}) };
}

// The answers of a visitor that filled in the request for access.
export function readForm(body, type = '') {
  let v = {};
  try { v = /json/i.test(type) || /^\s*\{/.test(body) ? JSON.parse(Buffer.from(body, 'latin1').toString('utf8')) : Object.fromEntries(new URLSearchParams(body)); } catch { /* not a form */ }
  const out = {};
  for (const k of FIELDS) if (typeof v?.[k] === 'string' && v[k].trim()) out[k] = v[k].replace(/[\p{Cc}\p{Cf}]+/gu, ' ').trim().slice(0, 200);
  return out;
}

// One entry for each thing an event gives away.
export function* tracesIn(ev) {
  for (const h of ev.trace?.hosts || []) yield [isCallback(h.replace('*', '')) ? 'Callback address' : 'Address in a payload', h];
  for (const v of ev.trace?.via || []) yield ['Forwarded for, as claimed', v];
  if (ev.trace?.lang) yield ['Language', ev.trace.lang];
  if (ev.trace?.mail) yield ['Mail address', ev.trace.mail];
  for (const [k, v] of Object.entries(ev.said || {})) yield [`Said: ${k}`, v];
}
