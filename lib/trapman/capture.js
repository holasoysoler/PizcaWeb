import { mkdir, open, readdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { makeCookie } from './cookie.js';

async function needsLineBreak(file) {
  const { size } = await file.stat();
  return size > 0 && (await file.read(Buffer.alloc(1), 0, 1, size - 1)).buffer[0] !== 10;
}

// A crash can leave half a line at the end of a log. It gets its line break, or else
// the next line would be stuck to it and lost as well.
export async function endLine(file) {
  const f = await open(file, 'a+', 0o600);
  try {
    if (!(await needsLineBreak(f))) return 0;
    await f.appendFile('\n');
    return 1;
  } finally { await f.close(); }
}

// The full record of each request, for analysis later. One file a day, joined
// with events.jsonl by `rid`. The answers are not in it: they can be computed
// again from the secret. Nothing is ever deleted; at the size limit it stops.
export class Capture {
  constructor({ dir, maxBytes }) {
    this.dir = dir; this.maxBytes = maxBytes;
    this.bytes = 0; this.full = false; this.error = null; this.queue = []; this.waiting = 0; this.dropped = 0; this.writing = null;
    this.partial = new Set();
  }
  async load(about) {
    if (!this.dir) return;
    try {
      await mkdir(this.dir, { recursive: true, mode: 0o700 });
      const files = (await readdir(this.dir)).filter((f) => f.endsWith('.jsonl')).sort();
      for (const f of files) this.bytes += (await stat(join(this.dir, f))).size;
      // Only the latest file is written to again, and the repair also needs space.
      if (files.length && this.bytes + 1 <= this.maxBytes) {
        const latest = files.at(-1), day = latest.slice(0, -'.jsonl'.length);
        this.partial.add(day);
        this.bytes += await endLine(join(this.dir, latest));
        this.partial.delete(day);
      }
    } catch (e) { this.error = e.code || String(e); }
    this.record({ ts: Date.now(), start: about });
  }
  state() { return this.dir ? { bytes: this.bytes, max: this.maxBytes, full: this.full, dropped: this.dropped, error: this.error } : null; }
  record(entry) {
    if (!this.dir) return;
    const line = `${JSON.stringify(entry)}\n`, size = Buffer.byteLength(line);
    // Reserve a newline for each file that ended with a partial record.
    if (this.bytes + this.waiting + this.partial.size + size > this.maxBytes) { this.full = true; return; }
    // What the disk cannot take in time is counted and let go.
    if (this.waiting + size > PENDING) { this.dropped++; return; }
    this.waiting += size;
    this.queue.push([new Date(entry.ts).toISOString().slice(0, 10), line]);
    this.writing ??= this.drain();
  }
  async drain() {
    await null;
    while (this.queue.length) {
      const days = new Map();
      for (const [day, line] of this.queue.splice(0)) days.set(day, (days.get(day) || '') + line);
      let error = null;
      for (const [day, lines] of days) {
        try { await this.writeDay(day, lines); } catch (e) { error ??= e.code || String(e); }
      }
      this.error = error;
    }
    this.writing = null;
  }
  async writeDay(day, lines) {
    let data = Buffer.from(lines), written = 0, file;
    const size = data.length, hadPartial = this.partial.has(day);
    let partial = hadPartial;
    try {
      file = await open(join(this.dir, `${day}.jsonl`), hadPartial ? 'a+' : 'a', 0o600);
      if (hadPartial) {
        partial = await needsLineBreak(file);
        if (partial) data = Buffer.concat([Buffer.from('\n'), data]);
      }
      // Count each successful write. A later write can fail after part of the batch reached disk.
      while (written < data.length) {
        const { bytesWritten } = await file.write(data, written, data.length - written, null);
        if (!bytesWritten) throw new Error('Empty capture write');
        written += bytesWritten;
      }
    } finally {
      if (written) partial = data[written - 1] !== 10;
      if (partial) this.partial.add(day);
      else this.partial.delete(day);
      this.bytes += written;
      this.waiting -= size;
      if (written + Number(partial) < size + Number(hadPartial)) this.full = false;
      await file?.close();
    }
  }
}

const KEEP = 8192, PENDING = 16 * 1024 * 1024;
const SECRET = '(?:pass|pwd|secret|cvv|cvc|card|iban|ssn)';
const FORM = new RegExp(`((?:^|[?&;\\s])[^=&\\s]{0,60}${SECRET}[^=&\\s]{0,60}=)(\\[hidden:\\w+\\]|[^&\\s]+)`, 'gi');
const JSONISH = new RegExp(`("[^"\\n]{0,60}${SECRET}[^"\\n]{0,60}"\\s{0,5}:\\s{0,5})("(?:[^"\\\\]|\\\\.)*"|[\\d.]+)`, 'gi');
const PART = new RegExp(`(name="[^"\\n]{0,60}${SECRET}[^"\\n]{0,60}"[^\\n]{0,200}\\n(?:[^\\r\\n]{1,200}\\r?\\n){0,4}\\r?\\n)([^\\r\\n]+)`, 'gi');

function luhn(digits) {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) { let d = Number(digits[digits.length - 1 - i]); if (i % 2 && (d *= 2) > 9) d -= 9; sum += d; }
  return sum % 10 === 0;
}

// Account numbers of all countries that have them, by their length. What stands around
// one in a text is left alone.
const LENGTHS = Object.fromEntries('AD24 AE23 AL28 AT20 AZ28 BA20 BE16 BG22 BH22 BR29 BY28 CH21 CR22 CY28 CZ24 DE22 DK18 DO28 EE20 EG29 ES24 FI18 FO18 FR27 GB22 GE22 GI23 GL18 GR27 GT28 HR21 HU28 IE22 IL23 IQ23 IS26 IT27 JO30 KW30 KZ20 LB28 LC32 LI21 LT20 LU20 LV21 LY25 MC27 MD24 ME22 MK19 MR27 MT31 MU30 NL18 NO15 OM23 PK24 PL28 PS29 PT25 QA29 RO24 RS22 SA24 SC31 SD18 SE24 SI19 SK24 SM27 ST25 SV28 TL23 TN24 TR26 UA29 VA22 VG24 XK20'.split(' ').map((x) => [x.slice(0, 2), Number(x.slice(2))]));
function hideAccounts(s, mark) {
  const start = /(?<![A-Za-z0-9])(?:IBAN)?(?=[A-Z]{2}\d{2})|(?<=%[0-9A-F]{2})(?=[A-Z]{2}\d{2})/gi, one = /(?:[ .+\u00a0\u202f-]|%20|%C2%A0){0,2}([A-Za-z0-9])/y;
  let out = '', done = 0;
  for (let m; (m = start.exec(s));) {
    let at = m.index + m[0].length, v = ''; const from = at, size = LENGTHS[s.slice(at, at + 2).toUpperCase()];
    while (size && v.length < size) { one.lastIndex = at; const c = one.exec(s); if (!c) break; v += c[1].toUpperCase(); at = one.lastIndex; }
    if (v.length === size && !/[A-Za-z0-9]/.test(s[at] ?? '')) {
      let rest = 0; for (const c of v.slice(4) + v.slice(0, 4)) for (const d of String(parseInt(c, 36))) rest = (rest * 10 + Number(d)) % 97;
      if (rest === 1) { out += s.slice(done, from) + mark(v); done = start.lastIndex = at; continue; }
    }
    start.lastIndex = from + 1;
  }
  return out + s.slice(done);
}

// What people bring along in free text. A key is known by the form that its maker gave
// it, or by the name in front of it. It may stand behind an escape: %3D, \n or \u0022.
const START = '(?:(?<![A-Za-z0-9_])|(?<=%[0-9A-Fa-f]{2})|(?<=\\\\[nrt])|(?<=\\\\u[0-9A-Fa-f]{4}))';
const KEYS = new RegExp(`${START}(?:${[
  '(?:AKIA|ASIA)[A-Z2-7]{16}\\w*', 'gh[opsur]_[A-Za-z0-9]{30,}', 'github_pat_\\w{20,}', 'glpat-[\\w-]{16,}', '(?:xox[a-z]|xapp)-[A-Za-z0-9-]{10,}',
  'sk-(?=[\\w-]{0,40}\\d)[\\w-]{20,}', '[prs]k_(?:live|test)_[A-Za-z0-9]{10,}', 'AIza[\\w-]{30,}', 'ya29\\.[\\w-]{20,}', 'GOCSPX-[\\w-]{20,}',
  '(?:npm|hf)_[A-Za-z0-9]{30,}', 'pypi-[\\w-]{40,}', 'SG\\.[\\w-]{16,}\\.[\\w-]{16,}', 'do[opr]_v1_[0-9a-f]{40,}'].join('|')})`, 'g');
// The first part of a JWT names only the method, and that is where attacks on it show.
const JWT = new RegExp(`${START}(eyJ[\\w-]{8,1000}\\.)([\\w-]{8,}(?:\\.[\\w-]*)?)`, 'g');
const TOKEN = '(?:token|api[_-]?key|access[_-]?key|private[_-]?key)', QUOTE = '(?:\\\\{0,3}["\']|%2[27]|\\\\u002[27])';
const NAME = new RegExp(`(?<!\\/etc\\/|%2Fetc%2F)(?:(?:passw|passphrase|pwd|secret)[\\w-]{0,40}|(?<![A-Za-z])pass|(${TOKEN})[\\w-]{0,20})${QUOTE}?(?:[ \\t]{0,3}(?:=>|:(?!-)|=)|(?:%20|\\+)?%3[AD])(?:[ \\t]|%20|\\+){0,3}`, 'gi');
const OPEN = new RegExp(QUOTE, 'iy'), VALUE = /(?:(?!%2[0267]|%0[AD]|\\["'nrtu])[^\s"'&,;<>]){1,4096}/iy, REST = /(?:[\w+/=.~-]|\\\/|%2[BF]|%3D)*/iy;
// Where a value after `password: ` ends: at a space, a double quote or an escape like \n,
// before commas or semicolons that end the word, or after 4096 characters. -1 if there is
// none, or a tag. Each run of commas or semicolons is read once: the regex used before
// read it again at every character.
function wideEnd(s, from) {
  if (/^<[a-z!/?]/i.test(s.slice(from, from + 2))) return -1;
  const limit = Math.min(s.length, from + 4096);
  let at = from;
  while (at < limit) {
    const c = s[at];
    if (/\s/.test(c) || c === '"') break;
    if (c === '\\' && at + 1 < s.length && /["'nrtu]/i.test(s[at + 1])) break;
    if (c === ',' || c === ';') {
      let run = at;
      while (run < s.length && (s[run] === ',' || s[run] === ';')) run++;
      if (run >= s.length || /\s/.test(s[run])) break;
      at = Math.min(run, limit);
      continue;
    }
    at++;
  }
  return at > from ? at : -1;
}
const TAG = /(<(?:[\w-]{1,20}:)?(?:passw|pwd|secret)[\w-]{0,40}(?:\s[^<>]{0,300})?>(?:<!\[CDATA\[)?)((?:(?!\]\]>)[^<]){1,300})(?=\]\]>|<\/)/gi, BEARER = /(\bbearer(?: |%20|\+))((?:[\w+/=.~-]|%2[BF]|%3D){16,})/gi, BASIC = /(\bbasic(?: |%20|\+))([\w+/=-]{6,})/gi;
// WordPress and its like take a name and then a password, both without a label.
const RPC = /<(?:value|string)>\s{0,9}(?:wp|metaWeblog|blogger|mt)\.\w|<methodName>\s{0,9}(?:wp|metaWeblog|blogger|mt)\./, RPC_PASS = /(?<=<string>[^<]{1,200}<\/string>\s{0,20}<\/value>\s{0,20}(?:<\/param>\s{0,20}<param>\s{0,20})?<value>\s{0,20}<string>)[^<]{1,200}/g;
const PART_KEY = new RegExp(`(name="[^"\\n]{0,60}${TOKEN}[^"\\n]{0,60}"[^\\n]{0,200}\\n(?:[^\\r\\n]{1,200}\\r?\\n){0,4}\\r?\\n)([^\\r\\n]+)`, 'gi');
// Long enough, and neither a path nor a piece of SQL.
const isKey = (v) => v.length >= 16 && /^(?:[\w+/=.~-]|\\\/|%2[BF]|%3D)+$/i.test(v) && !/\.\.|\+(?:union|select|and|or|order|from|sleep|where)\+/i.test(v);
function hideNamed(s, hide) {
  let out = '', done = 0;
  NAME.lastIndex = 0;
  for (let m; (m = NAME.exec(s));) {
    let from = NAME.lastIndex, to = -1; const key = !!m[1];
    OPEN.lastIndex = from; const q = OPEN.exec(s)?.[0];
    if (q) { from += q.length; const part = s.slice(from, from + 4096).toLowerCase(), last = q.toLowerCase(); let end = part.indexOf(last); while (q.length === 1 && end > 0 && part[end - 1] === '\\') end = part.indexOf(last, end + 1); if (end >= 0) to = from + end; }
    // In "password: a;b" the value goes on to the next space, in a query it does not.
    if (to < 0) {
      if (!q && !key && /[ \t]$/.test(m[0])) { to = wideEnd(s, from); if (to < 0) continue; }
      else { VALUE.lastIndex = from; if (!VALUE.exec(s)) continue; to = VALUE.lastIndex; }
      if (!q && !key && to - from < 3) continue;
    }
    const v = s.slice(from, to);
    // Something else may follow a key: a pipe, a bracket, the rest of an address.
    if (key && !isKey(v)) {
      const run = /^(?:\d{6,12}:)?((?:[\w+/=.~-]|\\\/|%2[BF]|%3D){16,})/i.exec(v);
      if (!run || !isKey(run[1])) continue;
      to = from + (q ? /^(?:(?!\$\{)[^\s'"`<>;|])+/.exec(v)[0] : run[0]).length;
    }
    if (key ? s.startsWith('[hidden:', to) : !v || /^(?:\$[_{(]|[{[]|%7B|%5B)/i.test(v)) continue;
    // Whatever a limit cut off belongs to it.
    if (to - from === 4096) { REST.lastIndex = to; REST.exec(s); to = REST.lastIndex; }
    out += s.slice(done, from) + hide(s.slice(from, to)); done = NAME.lastIndex = to;
  }
  return out + s.slice(done);
}
// https://name:password@host. In http://known.example:80@other it is a port, and a trick to keep.
const PORT = /^\d{1,5}(?:$|[\\/?#&+]|%2[036BF])/i;
const IN_URL = /((?::|%3A)(?:\/\/|%2F%2F)([^\s:@/\\"'<>%[]{0,100})(?::|%3A))((?:(?!%2F)[^\s@/\\"'<>]){1,200}?)(?=@|%40)/gi;
// Written plainly, the name and the password may have escapes in them.
const IN_PLAIN_URL = /(:\/\/([^\s:@/\\"'<>[]{0,100}):)(?!\[hidden:)([^\s@/\\"<>]{1,200})(?=@)/g;
const MAILBOX = /(?:(?<=%[0-9A-F]{2})|(?<=\\[nrt])|(?<![\w.+%-]))(?<!%[0-9A-F])([\w.+-]{1,200})(@|%40)((?:[\w-]{1,63}\.){1,6}[a-z]{2,24})(?![\w-])/gi;
const MAIL_PASS = /((@|%40)(?:[\w-]{1,63}\.){1,6}[a-z]{2,24}(?:[:;|]|%3A|%3B|%7C))(?!\[hidden:|[/~])([^\s"<]{1,200})/gi;
function hideMailPasswords(s, hide) {
  return s.replace(MAIL_PASS, (all, k, at, v, i) => {
    const before = s.slice(Math.max(0, i - 300), i);
    // The host of an address, or a file on another machine.
    if (/^\d{1,5}(?:[/?]|%2F)/i.test(v) || /(?:\/\/|%2F%2F)[^\s"'<>/@&?]*$/i.test(before) || /(?:^|[^\w.+-])git$/.test(before) || (v.includes('/') && /(?:^|[^\w.+-])root$/.test(before))) return all;
    const end = at === '@' ? -1 : v.indexOf('&'), cut = end < 0 ? v.length : end;
    return k + hide(v.slice(0, cut)) + v.slice(cut);
  });
}

function hidePrivateKeys(s, mark) {
  const gap = '(?:[ +]|%20)', start = new RegExp(`-----BEGIN${gap}(?:[A-Z0-9]{1,12}${gap}){0,4}PRIVATE${gap}KEY(?:${gap}BLOCK)?-----`, 'g'), run = /[\w+/=\s\\%:,.()-]*/y;
  let out = '', done = 0;
  for (let m; (m = start.exec(s));) {
    const from = start.lastIndex, end = s.slice(from, from + 16384).indexOf('-----END');
    let to;
    // One that was cut off goes on as far as it looks like a key.
    if (end < 0) { run.lastIndex = from; run.exec(s); to = Math.max(from, run.lastIndex); } else to = from + end;
    out += s.slice(done, from) + (to > from ? mark(s.slice(from, to).replace(/\\[rn]|%0[AD]|\s/gi, '')) : ''); done = start.lastIndex = to;
  }
  return out + s.slice(done);
}

// Lines of name:password, at least three close together: one alone could be anything. The
// list may stand inside a form or JSON, so its first and last line may have more around it.
const BREAK = /(\r?\n|(?:\\r)?\\n|(?:%0D)?%0A|"[ \t]{0,3},\s{0,9}")/i;
const PAIR = '([\\p{L}\\p{N}_.@+%-]{1,100}?)([:;|]|%3A|%3B|%7C|(?<=(?:@|%40)[\\w.-]{3,100})(?:,|\\t|%2C|%09))';
const LINES = ['\\S', '[^\\s"]', '[^\\s&]'].map((c) => [new RegExp(`^([ \\t]*)${PAIR}(${c}{1,128})[ \\t]*$`, 'iu'), new RegExp(`^(.*[=":,\\s])${PAIR}(${c}{1,128})$`, 'isu'), new RegExp(`^()${PAIR}(${c}{1,128})`, 'iu')]);
const NOT_A_PAIR = /^(?:host|user-agent|accept|accept-[\w-]+|connection|content-[\w-]+|cache-control|x-[\w-]+|referer|origin|location|refresh|set-cookie|cookie|server|date|version|service|image|https?|file|localhost|transfer-encoding|upgrade|expect|te|authorization)$/i;
function hideLists(s, hide) {
  const parts = s.split(BREAK);
  if (parts.length < 5) return s;
  const kind = (b) => (!b || /\n/.test(b) && b[0] !== '"' ? 0 : b[0] === '%' ? 2 : 1), near = (i) => parts[i - 1] ?? parts[i + 1];
  const read = (i, text, which, b) => {
    const m = LINES[kind(b)][which].exec(text);
    if (!m || NOT_A_PAIR.test(m[2]) || /^\/\/|^[x*!]{0,2}:\d+:\d+:|^\[hidden:\w+\]$/.test(m[4]) || (m[2].includes('.') && !/@|%40/.test(m[2]) && /^\d{1,5}$/.test(m[4])) || (b[0] === '"' && /^[\d.]+$/.test(m[4]))) return null;
    const at = m[1].length + m[2].length + m[3].length;
    return [i, at, at + m[4].length];
  };
  const whole = [], filled = [];
  for (let i = 0; i < parts.length; i += 2) if (parts[i].trim()) { filled.push(i); whole.push(parts[i].length <= 260 ? read(i, parts[i], 0, near(i)) : null); }
  let group = [], last = -9;
  const close = () => { if (group.length >= 3) for (const [i, from, to] of group) parts[i] = parts[i].slice(0, from) + hide(parts[i].slice(from, to)) + parts[i].slice(to); group = []; };
  for (let n = 0; n < filled.length; n++) {
    const i = filled[n];
    let found = whole[n];
    // The line before may begin with something else, the line after may end with it.
    if (!found && n && whole[n - 1]) found = read(i, parts[i].slice(0, 260), 2, parts[i - 1]);
    if (!found && whole[n + 1]) { const cut = Math.max(0, parts[i].length - 260), f = read(i, parts[i].slice(cut), 1, parts[i + 1]); if (f) found = [i, f[1] + cut, f[2] + cut]; }
    if (!found) continue;
    if (n - last > 3) close();
    group.push(found); last = n;
  }
  close();
  return parts.join('');
}

// Attackers try passwords, cards and mailboxes stolen from other people. Such a
// value is replaced by a keyed mark: the same value gives the same mark, so that
// reuse shows, and it cannot be turned back without the secret.
export function makeCensor(world) {
  const mark = (v) => `[hidden:${world.hex(10, 'censor', v)}]`;
  const own = { test: world.isToken }, cookie = makeCookie(world);
  // A token of ours stays, and what is hidden already is not hidden twice.
  const hide = (v) => (own.test(v) || /^(?:eyJ[\w-]+\.)?\[hidden:\w+\]$/.test(v) ? v : mark(v));
  const base = `.${String(world.base).replace(/:\d+$/, '').toLowerCase()}`, ours = (host) => `.${host.toLowerCase()}`.endsWith(base);
  const free = (s) => {
    let out = s.replace(JWT, (_, head, rest) => head + mark(rest)).replace(KEYS, mark).replace(PART_KEY, (all, k, v) => (isKey(v) ? k + hide(v) : all)).replace(TAG, (_, k, v) => k + hide(v));
    if (RPC.test(out)) out = out.replace(RPC_PASS, hide);
    out = hideNamed(out, hide).replace(BEARER, (all, k, v, i, s) => (s.startsWith('[hidden:', i + all.length) ? all : k + hide(v))).replace(BASIC, (all, k, v) => (Buffer.from(v, 'base64').includes(58) ? k + mark(v) : all));
    out = out.replace(IN_PLAIN_URL, (all, k, host, v) => (/^[^%]*\.|^localhost$|^$/i.test(host) && PORT.test(v) || /^\d{1,5}[?&]/.test(v) ? all : k + hide(v)));
    out = out.replace(IN_URL, (all, k, host, v) => (/\.|^localhost$|^$/i.test(host) && PORT.test(v) || /^\d{1,5}[?&]/.test(v) ? all : k + hide(v)));
    return hideMailPasswords(hideLists(out, hide), hide);
  };
  // The part behind the @ stays. So do the people of the maze, and http://known.example@other.
  const mailboxes = (s) => s.replace(MAILBOX, (all, v, at, host, i) => (ours(host) || /^(?:git|root|\d{1,5}|\W+)$/i.test(v) || own.test(v) || /(?:\/\/|%2F%2F)$/i.test(s.slice(Math.max(0, i - 6), i)) ? all : mark(v.toLowerCase()) + at + host));
  const text = (s, login = false, named = false) => {
    let out = hidePrivateKeys(String(s), mark).replace(FORM, (_, k, v) => k + hide(v)).replace(JSONISH, (_, k, v) => `${k}"${hide(v.replace(/^"|"$/g, ''))}"`).replace(PART, (_, k, v) => k + hide(v))
      .replace(/(?<![\w-])\d(?:[ -]?\d){12,18}(?![\w-])/g, (n) => (luhn(n.replace(/\D/g, '')) ? mark(n.replace(/\D/g, '')) : n));
    // Accounts for payments that visitors bring along belong to somebody.
    out = free(hideAccounts(out, mark));
    if (login) out = out.replace(/[\w.+-]{1,64}(?=(?:@|%40)[\w-])/gi, (v) => mark(v.toLowerCase()));
    return named ? out : mailboxes(out);
  };
  const header = (name, value) => {
    if (/^(proxy-)?authorization$/.test(name)) {
      const [scheme, ...rest] = value.split(/\s+/), v = rest.join(' ');
      return rest.length ? `${scheme} ${own.test(v) ? v : mark(v)}` : mark(value);
    }
    if (name === 'cookie') return value.split(/;\s*/).map((c) => { const i = c.indexOf('='); return i < 0 ? mark(c) : cookie.mine(c) ? c : `${c.slice(0, i)}=${mark(c.slice(i + 1))}`; }).join('; ');
    if (/token|api-?key|(?:auth|functions)-key|secret|password/.test(name)) return own.test(value) ? value : mark(value);
    // Honest crawlers say here whom to write to.
    return text(value, false, name === 'user-agent' || name === 'from');
  };
  return {
    text, header,
    // Input that was no request, yet may have headers in it.
    raw: (s) => text(String(s).replace(/^([\w-]{1,60})(:[ \t]{0,9})([^\r\n]+)/gm, (_, k, gap, v) => k + gap + header(k.toLowerCase(), v))),
    body(raw, login) {
      // Control characters would take six times their place in the file.
      const clean = text(Buffer.from(raw, 'latin1').toString('utf8'), login).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '?');
      return { size: raw.length, sha256: createHash('sha256').update(raw, 'latin1').digest('hex'), text: clean.slice(0, KEEP), ...(clean.length > KEEP ? { cut: true } : {}) };
    },
  };
}
