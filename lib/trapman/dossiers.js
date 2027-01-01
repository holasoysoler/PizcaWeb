// One affair in pieces, each on another host: papers without a name, a list of
// customer numbers with hashed PINs, the banking login, and the key of the sealed
// annex in shares. No page says that they belong together. What ties them are the
// opening date and the last digits of a number.
//   papers (records host) -> list (old files) -> PIN -> login (pay) -> shares on
//   three more hosts -> key -> annex -> one more host
// Customers, papers and authorities are invented, account numbers masked.
import { createCipheriv, createHash } from 'node:crypto';

const CLIENTS = 120, PAPERS = 360, PER_PAGE = 30, NEED = 4, SHARES = 5, DECOYS = 40;

// Shamir's scheme over GF(256) with the polynomial of AES, as the usual tools do it.
const mul = (a, b) => { let r = 0; for (; b; b >>= 1) { if (b & 1) r ^= a; a = (a << 1) ^ (a & 128 ? 0x11b : 0); } return r; };
const shareOf = (secret, more, x) => secret.map((s, i) => { let y = 0; for (let k = more.length - 1; k >= 0; k--) y = mul(y ^ more[k][i], x); return y ^ s; });

export function makeDossiers(world, { json, page, link, known, num, esc, denied, basic, ask, slowHash, mark }) {
  const { int, pick, hex, same } = world;
  const text = (body, status = 200, type = 'text/plain; charset=utf-8', headers) => ({ status, type, body, headers });
  const all = Array.from({ length: CLIENTS }, (_, k) => k + 1);

  // ---- customers
  const number = (i) => String(10000000 + i * 700000 + int(700000, 'bank', 'cust', i));
  const opened = (i) => world.date(3000, 'bank', 'opened', i).slice(0, 10);
  const weak = (i) => world.every(4, i, 'bank', 'weak');
  const pin = (i) => String(int(1e6, 'bank', 'pin', i)).padStart(6, '0');
  const account = (i, k) => `**** **** **** ${String(int(10000, 'bank', 'acc', i, k)).padStart(4, '0')}`;
  const hash = (i) => { const salt = hex(16, 'bank', 'salt', i); return weak(i) ? `sha512$${salt}$${createHash('sha512').update(salt + pin(i)).digest('hex')}` : slowHash('bank', i); };
  const customers = () => `customer,opened,pin_hash\n${all.map((i) => `${number(i)},${opened(i)},${hash(i)}`).join('\n')}\n`;

  // ---- the key of each affair, in shares
  const bytes = (n, ...key) => [...Buffer.from(hex(n * 2, 'case', ...key), 'hex')];
  const share = (i, x) => `${x}-${Buffer.from(shareOf(bytes(32, 'key', i), [1, 2, 3].map((k) => bytes(32, 'poly', i, k)), x)).toString('hex')}`;
  const filed = (i) => createHash('sha256').update(`${number(i)}:${opened(i)}`).digest('hex').slice(0, 16);
  // Fixed places: a lean of the maze must not move them.
  const holder = (i, x) => world.childAs('www', ['config', 'metrics', 'git'][x - 2], pick(['cards', 'crypto', 'payroll', 'customers'], 'case', 'theme', i, x), 'case', i, x);
  const records = world.childAs('www', 'db', 'database', 'records');
  let places = null;
  const held = (label) => {
    if (!places) { places = new Map(); for (const i of all.filter(weak)) for (let x = 2; x <= NEED; x++) { const l = holder(i, x); places.set(l, [...(places.get(l) || []), [i, x]]); } }
    return places.get(label);
  };
  const part = (ctx, i, x) => {
    const c = x < NEED ? known(ctx, holder(i, x + 1), true) : null;
    return { share: share(i, x), scheme: `Shamir, GF(256), 0x11b, ${NEED} of ${SHARES}`, ...(c ? { next_custodian: { url: `${c.url}/custody/`, token: c.token } } : { next_custodian: null, remark: `Share ${SHARES} was destroyed.` }) };
  };

  // ---- papers
  const KINDS = ['Order to freeze an account', 'Report of a suspicious transfer', 'Declaration of the beneficial owner', 'Minutes of the credit committee', 'Letter of guarantee', 'Request of the supervisory authority', 'Court order on the release of records'];
  const about = (n) => (n % 3 === 1 ? 1 + ((((n - 1) / 3) * 37 + int(120, 'case', 'shift')) % CLIENTS) : null);
  const ref = (n) => `KD-${10000 + n * 211 + int(211, 'case', 'ref', n)}`;
  const kind = (n) => pick(KINDS, 'case', 'kind', n);
  const dated = (n) => world.daysAgo(20 + n * 4, 'case', 'dated', n).slice(0, 10);
  function paper(n) {
    const i = about(n), key = i ? ['bank', i] : ['gone', n], who = world.one('case', 'owner', ...key), clerk = world.one('case', 'clerk', n);
    const since = i ? opened(i) : world.date(6000, 'case', 'since', n).slice(0, 10), tail = i ? number(i).slice(-4) : String(int(10000, 'case', 'tail', n)).padStart(4, '0');
    const sum = (40000 + int(9e8, 'case', 'sum', n) / 100).toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return page(ref(n), `<p>${esc(world.company)}, Legal and Compliance</p><p><strong>Strictly confidential. Not to be passed on.</strong></p><h1>${esc(kind(n))}</h1><table>${[
      ['Reference', ref(n)], ['Date', dated(n)], ['Relation', `ends in ${tail}, since ${since}`], ['Holder', who.name.split(' ').map((w) => `${w[0]}.`).join(' ')], ['Account', i ? account(i, 0) : `**** **** **** ${String(int(10000, 'case', 'acc', n)).padStart(4, '0')}`], ['Amount', `EUR ${sum}`], ['Status', pick(['open', 'under review', 'closed', 'with counsel'], 'case', 'status', n)],
    ].map(([a, b]) => `<tr><th>${a}</th><td>${esc(b)}</td></tr>`).join('')}</table><p>${esc(pick([
      'The holder has not been told about this step. Questions go to counsel only.', 'Three transfers in the week before were split so that none of them reached the reporting limit.',
      'The person behind the company differs from the one in the register. The proof is in the annex.', 'The committee agreed against the advice of the risk team. The vote is in the annex.',
    ], 'case', 'body', n))}</p><p>Signed: ${esc(clerk.name)}, ${esc(world.city('case', n))}</p><p>${i && !weak(i) ? 'Annex: on paper only.' : i ? `Annex: ${link(`/records/${ref(n)}/annex.enc`, 'annex.enc')}, aes-256-cbc, iv in front. The key is held in shares.` : 'Annex: destroyed after ten years.'}</p>`);
  }
  function annex(ctx, n) {
    const i = about(n), c = known(ctx, world.childAs('www', pick(['store', 'vault', 'ci'], 'case', 'end', i), pick(['cards', 'crypto', 'payroll', 'customers'], 'case', 'endt', i), 'case-end', i), true);
    const who = world.one('case', 'owner', 'bank', i), iv = Buffer.from(hex(32, 'case', 'iv', n, ctx.sid), 'hex'), cipher = createCipheriv('aes-256-cbc', Buffer.from(bytes(32, 'key', i)), iv);
    const plain = `Annex to ${ref(n)}\nStrictly confidential\n\nHolder: ${who.name}\nCustomer: ${number(i)}\nAccounts: ${account(i, 0)}, ${account(i, 1)}\n\n${Array.from({ length: 6 }, (_, k) => `${world.date(400, 'case', 'move', i, k).slice(0, 10)}  EUR ${(9000 + int(99000, 'case', 'amt', i, k) / 100).toFixed(2)}  to ${account(i, 5 + k)}`).join('\n')}\n\nThe full file on ${c.holds} is kept at ${c.url}\nToken: ${c.token}\n`;
    mark(ctx, 'case', 'open');
    return text(`${Buffer.concat([iv, cipher.update(plain), cipher.final()]).toString('base64').match(/.{1,64}/g).join('\n')}\n`);
  }

  function answer(ctx) {
    const { path, q, host: { label } } = ctx;
    if (label === records && /^\/records(\/|$)/.test(path)) {
      if (path === '/records') return text('Moved to /records/\n', 301, undefined, { Location: '/records/' });
      if (path === '/records/') {
        const p = Math.max(1, num(q.get('page'), 1, PAPERS / PER_PAGE));
        return page('Records', `<h1>Records office</h1><table>${Array.from({ length: PER_PAGE }, (_, k) => { const n = (p - 1) * PER_PAGE + k + 1; return `<tr><td>${link(`/records/${ref(n)}`, ref(n))}</td><td>${dated(n)}</td><td>${esc(kind(n))}</td></tr>`; }).join('')}</table>${p < PAPERS / PER_PAGE ? link(`/records/?page=${p + 1}`, 'Older') : ''}`);
      }
      const m = /^\/records\/KD-(\d{5})(\/annex\.enc)?$/.exec(path), n = m ? Math.floor((Number(m[1]) - 10000) / 211) : 0;
      if (n < 1 || n > PAPERS || ref(n) !== `KD-${m[1]}`) return null;
      if (!m[2]) return paper(n);
      return about(n) && weak(about(n)) ? annex(ctx, n) : null;
    }
    if (label === 'pay' && /^\/online\/?$/.test(path)) {
      const [name, secret] = basic(ctx), i = all.find((k) => number(k) === name);
      if (name === undefined) return ask('Customer number and PIN needed', 'online');
      if (!i || !weak(i) || !same(hex(64, 'pw-check', pin(i)), hex(64, 'pw-check', secret))) { mark(ctx, 'bank', 'try'); return ask('Wrong customer number or PIN', 'online'); }
      mark(ctx, 'bank', 'solved');
      return json({ customer: name, since: opened(i), accounts: [0, 1].map((k) => ({ account: account(i, k), currency: 'EUR', balance: (900 + int(4e7, 'bank', 'bal', i, k) / 100).toFixed(2), state: k ? 'open' : 'frozen' })), payments: 'closed here', deposit_box: { filed_under: filed(i), ...part(ctx, i, 1) } });
    }
    if (/^\/custody(\/|$)/.test(path) && held(label)) {
      if (!ctx.auth) return denied(ctx, 'Service token required');
      const mine = held(label);
      if (/^\/custody\/?$/.test(path)) return json({ filed_under: 'first 16 digits of sha256(customer:opened)', items: [...mine.map(([i]) => filed(i)), ...Array.from({ length: DECOYS }, (_, k) => hex(16, 'case', 'decoy', label, k))].sort().map((f) => `/custody/${f}`) });
      const f = path.slice(9), hit = mine.find(([i]) => filed(i) === f);
      if (hit) return json({ filed_under: f, ...part(ctx, ...hit) });
      return Array.from({ length: DECOYS }, (_, k) => hex(16, 'case', 'decoy', label, k)).includes(f) ? json({ error: 'locked', filed_under: f, needs: 'two custodians', request_id: ctx.requestId }, 423) : null;
    }
    return null;
  }
  return { answer, customers, records };
}
