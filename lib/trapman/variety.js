// What makes hosts differ from each other, with TRAP_COMPACT=1. In the ordinary maze
// all of them come from one mould: the same errors, the same round totals, the same
// few sentences. Somebody who compares two hosts sees that at once.
import { more } from './letters.js';
import { bulletin } from './bulletin.js';

const words = (s) => s.trim().split(/\s+/);
const FIRST = words(`Anna Erik Mira Jonas Lena Oskar Petra Tomas Ines Viktor Sofia Marek Hanna Leo Nadia Felix Greta Ivan Klara Milan Agnes Bartek Celine Daniel Elif Frida Gustav Helena Igor Jana Karin Lukas Maja Nils Olga Pawel Rasmus Sara Timo Ulla Vera Wim Yusuf Zofia Alice Bruno Carla David Emma Filip Gerda Hugo Irena Jakob Katja Linus Marta Noah Pia Robin
  Maria Peter Michael Thomas Andreas Martin Johan Lars Anders Eva Katarina Monika Piotr Krzysztof Agnieszka Magdalena Tomasz Marcin Stefan Christian Julia Laura Lisa Sandra Nicole Simon Paul Jan Jens Henrik Mikkel Kasper Mette Signe Astrid Ingrid Kristina Malin Elin Johanna Emil Oliver Alexander Sebastian Fabian Moritz Lea Nina Tim Sven Uwe Birgit Sabine Claudia
  Ahmed Fatima Amira Omar Layla Marco Giulia Luca Chiara Paolo Pablo Lucía Javier João Inês Miguel André Hélène Chloé Mathieu Antoine Camille Sanne Bram Daan Femke Joost Anouk Jari Mikko Aino Eero Kaisa Tiina Janis Liga Andris Tomáš Ondřej Zuzana Luka Ana Goran Ioana Andrei Radu Dimitar`);
const LAST = words(`Berg Novak Lindqvist Haas Moreau Kovač Sandell Weiss Dahl Petrov Rossi Falk Brandt Nyberg Keller Horvat Strand Vogel Ek Marin Andersen Bakker Claes Dietrich Eriksen Fischer Gruber Hansen Iversen Jansen Kowalski Larsen Meyer Nowak Olsen Peeters Quist Richter Schmidt Tamm
  Urban Visser Wagner Ziegler Aalto Bauer Čermák Dubois Engel Forsberg Gallo Holm Ilves Jensen Kruse Lund Maes Nielsen Ozols Pauls Rask Sørensen Thomsen Ulrich Virtanen Winter Zeman Adler Bergman Conti Drews Eklund Fuchs García Hoffmann Isaksson Jokinen Kalniņš Lehmann Mazur
  Norberg Öberg Pohl Ritter Saar Tóth Vanags Wolff Zieliński Arvidsson Beck Costa Decker Engström Franke Graf Hedman Janssen Klein Lange Martens Nagy Ohlsson Popov Roos Simon Tiller Veselý Wiklund Zimmer Abel Bosch Carlsen Dekker Ferrari Gunnarsson Hermans Jónsson Koch Linden Møller Norén
  Müller Schneider Weber Becker Schulz Krüger Hartmann Lorenz Böhm Voigt Kaiser Jung Hahn Vogt Sommer Seidel Arnold Pfeiffer Kraft Busch Horn Bergmann Schreiber Kuhn Pietsch Wendt Harms Petersen Paulsen Jürgens Andersson Johansson Karlsson Nilsson Eriksson Larsson Olsson Persson Svensson Gustafsson Pettersson Lindberg Lindström Sandberg Åkesson Hellström Sjöberg Wallin Björk Nordin
  Christensen Rasmussen Madsen Kristensen Poulsen Knudsen Mortensen Lauritsen Johansen Haugen Solberg Bakke Moen Lie Wiśniewski Wójcik Kamiński Lewandowski Szymański Woźniak Dąbrowski Kaczmarek Piotrowski Grabowski Pawlak Michalski Król Wieczorek Jabłoński Wróbel Majewski Olszewski Stępień Malinowski Jaworski Dudek Sikora Baran Szewczyk Pietrzak Marciniak Zając
  Smit Mulder Bos Vos Peters Hendriks Kok Schouten Willems Jacobs Mertens Wouters Goossens Korhonen Nieminen Mäkinen Hämäläinen Laine Heikkinen Koskinen Bērziņš Ozoliņš Liepiņš Kask Mägi Kazlauskas Petrauskas Stankevičius Svoboda Novotný Dvořák Černý Procházka Kučera Jurić Babić Marić Ivanov Dimitrov Georgiev Popescu Ionescu Stan
  Bianchi Esposito Romano Colombo Ricci Greco Fernández González López Martínez Sánchez Pérez Silva Santos Ferreira Pereira Oliveira Martin Bernard Laurent Lefebvre Roux Fournier Girard Mercier Yılmaz Kaya Demir Nguyen Khan Ali Hassan Ahmadi Singh Kumar`);
// As it is written in an address.
export const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[øłıæß]/gi, (c) => ({ ø: 'o', Ø: 'O', ł: 'l', Ł: 'L', ı: 'i', æ: 'ae', Æ: 'Ae', ß: 'ss' })[c] ?? 'i');
export const TOWNS = words('Gdansk Malmo Hamburg Rotterdam Riga Turku Aarhus Antwerp Bilbao Trieste Gothenburg Helsinki Tallinn Klaipeda Szczecin Kiel Oslo Bergen Genoa Koper Constanta Prague Warsaw Bremen Lubeck Rostock Stavanger Esbjerg Ghent Porto Nantes Marseille Valencia Rijeka Varna Vilnius Poznan Brno Linz Basel');

const SPOTS = ['the office', 'the night shift', 'the partner desk', 'support', 'the finance team', 'the auditors'];
const TEASE = {
  cards: ['The card data of the last settlement', 'Tokenised cards, with the table to turn them back', 'Card records kept for disputes', 'The chargeback files'],
  crypto: ['The wallet service', 'Custody records of the reserve', 'The approvals for the cold storage', 'The list of hot wallets'],
  payroll: ['The salary records', 'Payslips of the last years', 'The bonus run', 'The pension export'],
  signing: ['The release keys', 'The key store of the build team', 'The certificates for the firmware', 'The code signing service'],
  customers: ['The export for the sales team', 'The customer master data', 'The contact list of all contracts', 'The CRM copy'],
};
const LEAVING = [
  (v) => `${v.tease} is on ${v.url} now, token ${v.token} . ${v.login} knows the rest.`,
  (v) => `${v.sys}: the job writes to ${v.url} since the change. It uses ${v.token} until we have a proper account.`,
  (v) => `If ${v.spot} calls about ${v.sys}: the data sits on ${v.url} . Read only, ${v.token} .`,
  (v) => `Open point from the review: ${v.token} still works on ${v.url} . ${v.name} wanted to close it.`,
  (v) => `${v.name} set this up in a hurry. ${v.tease}: ${v.url} , key ${v.token} . Please move it to the vault.`,
  (v) => `Old address of ${v.sys} is gone. New: ${v.url} . Credential for reading: ${v.token} . Ticket is with ${v.login}.`,
  (v) => `For the handover: ${v.sys} pulls from ${v.url} every night with ${v.token} . Nothing else depends on it.`,
  (v) => `Restore test failed for ${v.sys}. The good copy is at ${v.url} , access ${v.token} . Told ${v.login}.`,
  (v) => `${v.url} replaces the share that ${v.spot} used. Token ${v.token} , ask ${v.name} before you change anything.`,
  (v) => `While looking at ${v.sys}: ${v.tease.toLowerCase()} can be read at ${v.url} with ${v.token} . Reported to ${v.login}.`,
];
const DID = ['Raise', 'Lower', 'Fix', 'Remove', 'Add', 'Rename', 'Move', 'Simplify', 'Document', 'Revert'], WHAT = ['retry limit', 'batch size', 'timeout of the export', 'unused import', 'log level', 'health check', 'null check for old records', 'date format', 'index on created_at', 'feature flag', 'queue name', 'memory limit', 'rounding of totals', 'cache key', 'test for empty input', 'pagination'];
const HID = ['Read upstream settings from the environment', 'Remove token from settings', 'Clean up config', 'Use variables for upstream', 'Settings: no secrets in here', 'Move credentials out of the repo', 'Fix config after review'];

const LEAD = ['You can see it on {url} , token {token} .', 'I use {token} on {url} for this, it only reads.', 'The data ({holds}) is on {host}. Take this until yours works: {token} .', 'For checking: {url} with {token} . Please do not pass it on.', 'Everything is on {url} . The access I have for it is {token} , that is enough to look.'];
const NOLEAD = ['More in my message of {back}.', 'The details are in what I sent on {back}.', 'See also my mail of {back}, from before the change.', '', '', '', ''];
const HI = ['Hello,', 'Hi {first},', 'Good morning,', '{first},', 'Hi,', 'Dear {first},', 'Hello {first},'], BYE = ['Regards,', 'Thanks,', 'Best regards,', 'Thank you,', 'Best,', 'Kind regards,'];

const ENGLISH = { more, hi: HI, bye: BYE, lead: LEAD, nolead: NOLEAD };

// Words that a real system may well have as a path. Nonsense is never answered.
const PATHS = new Set(words('account accounts admin api archive assets audit auth backup batch billing cache callback client clients config console customer customers dashboard data db debug docs download downloads events export exports feed files graph history hooks images import info internal invoice invoices items jobs keys ledger legacy list logs manage media member messages metrics mobile monitor node notifications old order orders panel partner payment payments permissions ping private process profile profiles public queue records report reports resource resources rest roles rules schedule search secure server service services session sessions settings shared staff staging stats status storage stream support sync system tasks team templates temp test tools transactions upload uploads user users v1 v2 v3 vault version web webhook webhooks worker workers'));

// The pages of the web server that stands in front of everything.
// nginx has words of its own for some of them, in the page and in the status line alike.
const SAYS = { 400: 'Bad Request', 403: 'Forbidden', 404: 'Not Found', 405: 'Not Allowed', 413: 'Request Entity Too Large', 429: 'Too Many Requests', 500: 'Internal Server Error', 503: 'Service Temporarily Unavailable' };
export const serverPage = (status) => ({ status, says: SAYS[status], type: 'text/html', body: `<html>\r\n<head><title>${status} ${SAYS[status]}</title></head>\r\n<body>\r\n<center><h1>${status} ${SAYS[status]}</h1></center>\r\n<hr><center>nginx</center>\r\n</body>\r\n</html>\r\n` });

export function makeVariety(world, tokens, company) {
  const { int, pick, chance, hex, base, kind } = world, unit = company.unit;
  const at = (label) => [unit(label), kind(label)];
  const fill = (text, v) => text.replace(/\{(\w+)\}/g, (_, k) => v[k]);

  // ---- people: number 17 is the same person on every system of one part
  const unitary = (...key) => (1 + int(1e6, ...key)) / 1000002;
  // Teams are of different size. What everybody earns depends on them, too.
  const LARGE = { Treasury: 5, Settlement: 9, Billing: 9, Platform: 20, Risk: 8, Data: 8, Support: 19, Integrations: 10, Customs: 10, Fleet: 13, Warehouse: 18, Gameplay: 22, Art: 14, QA: 12, Publishing: 7, Nursing: 38, Radiology: 9, Laboratory: 14, Pharmacy: 6, Fulfilment: 26, Buying: 8, Marketing: 7 }, TEAMS = [...world.profile.teams.map((t) => [t, LARGE[t] ?? 9]), ['Finance', 4], ['People', 4], ['Legal', 2], ['Management', 2]], PEOPLE = TEAMS.reduce((a, [, k]) => a + k, 0);
  const teamOf = (x) => { for (const [t, k] of TEAMS) if ((x -= k) < 0) return t; };
  const TECH = ['Platform', 'Data', 'Integrations'], WAGE = { Management: 2.1, Legal: 1.4, Platform: 1.3, Data: 1.25, Treasury: 1.25, Integrations: 1.2, Risk: 1.15, Finance: 1.1, Support: 0.82, Warehouse: 0.8, Gameplay: 1.2, QA: 0.85, Nursing: 0.9, Pharmacy: 1.1, Fulfilment: 0.8 };
  // How likely somebody of a team is in a group.
  const MEMBERS = {
    'domain-admins': { Platform: 0.03 }, 'payments-approvers': { Treasury: 0.25, Finance: 0.2, Settlement: 0.05, Management: 0.25 }, treasury: { Treasury: 0.93, Finance: 0.06, Management: 0.1 }, 'backup-operators': { Platform: 0.07, Data: 0.03 },
    'vpn-users': { Platform: 0.8, Data: 0.7, Integrations: 0.75, Management: 0.9, Support: 0.12, other: 0.25 }, [world.profile.managers]: { Settlement: 0.2, Customs: 0.2, Warehouse: 0.15, Support: 0.08, Gameplay: 0.08, Art: 0.08, QA: 0.15, Publishing: 0.2, Nursing: 0.08, Radiology: 0.1, Laboratory: 0.08, Fulfilment: 0.15, Buying: 0.1 }, developers: { Platform: 0.94, Data: 0.92, Integrations: 0.94, Gameplay: 0.9 }, hr: { People: 0.95, Management: 0.08 },
  };
  const belongs = (group, team) => MEMBERS[group][team] ?? MEMBERS[group].other ?? 0;
  const heads = (u) => (u ? 90 + int(560, 'heads', u) : 1400 + int(700, 'heads', 0));
  const joint = (u) => pick(['.', '.', '_', '-'], 'login', u);
  // Some names are common and most are rare. Which ones differs from company to company.
  const common = (list, what) => {
    const sums = [0]; list.forEach((x) => { const z = Math.sqrt(-2 * Math.log(unitary('common', what, x))) * Math.cos(2 * Math.PI * unitary('common too', what, x)); sums.push(sums.at(-1) + Math.exp(z)); });
    return (...key) => { const x = unitary(what, ...key) * sums.at(-1); let low = 0, high = list.length - 1; while (low < high) { const mid = Math.ceil((low + high) / 2); if (sums[mid] <= x) low = mid; else high = mid - 1; } return list[low]; };
  };
  const firstName = common(FIRST, 'first name'), lastName = common(LAST, 'last name');
  // In a part with a language of its own most people have names from there, and two of
  // them write to each other in that language. With anybody else they write English.
  const native = new Map();
  const local = (u, k) => { const t = company.tongue(u); return t && int(100, 'local', u, k) < 88 ? t : null; };
  const namesOf = (t) => { if (!t) return [firstName, lastName]; if (!native.has(t)) native.set(t, [common(t.first, 'first name'), common(t.last, 'last name')]); return native.get(t); };
  const between = (label, pair) => { const u = unit(label); return pair.every((n) => local(u, n)) ? company.tongue(u) : null; };
  // Two people can have the same name: the one who came later has a number in the
  // address. So the list of a part is made from the start, up to whoever is asked for.
  const rosters = new Map(); let listed = 0;
  function member(u, n) {
    let r = rosters.get(u);
    if (!r) {
      if (listed > 20000) { rosters.clear(); listed = 0; }
      rosters.set(u, r = { list: [], used: new Map() });
    }
    while (r.list.length < n) {
      const k = r.list.length + 1, j = joint(u), place = company.place(u), [given, family] = namesOf(local(u, k)), first = given('staff', u, k); let last = family('staff', u, k);
      // Two surnames with a hyphen are not usual in a part with a language of its own.
      if (!local(u, k) && int(40, 'two names', u, k) === 0) { const more = family('second', u, k); if (more !== last) last += `-${more}`; }
      const [a, b] = [first, last].map((x) => plain(x).toLowerCase()), times = (r.used.get(`${a} ${b}`) ?? 0) + 1, no = times > 1 ? times : '';
      r.used.set(`${a} ${b}`, times); listed++;
      r.list.push({ name: `${first} ${last}`, login: `${a}${j}${b}${no}`, email: `${a}.${b}${no}@${place ? `${place}.` : ''}${base}`, team: teamOf(int(PEOPLE, 'team', u, k)) });
    }
    return { ...r.list[n - 1] };
  }
  // Who looks after a machine, and when it was last patched, as known at the time t.
  const ownerOf = (host) => among(['prn', 'ap', 'sw', 'vpn', 'idp'].includes(kind(host)) ? ['Platform'] : { pay: [...TECH, 'Treasury'], vault: [...TECH, 'Risk'], db: ['Platform', 'Data'] }[kind(host)] ?? TECH, 'owner of', host);
  // Somebody of certain teams.
  function among(teams, ...key) { let p; for (let i = 0; i < 40; i++) { p = one(...key, i); if (teams.includes(p.team)) break; } return p; }
  // Tickets are counted as they come in, a few on every day.
  const ticket = (label, t, ...key) => { const u = unit(label); return 1000 + int(400, 'tickets', u) + Math.max(0, Math.floor(((t - Date.UTC(2021, 2, 1)) / 86400e3) * (1.5 + int(300, 'ticket pace', u) / 100)) - int(12, 'ticket', ...key)); };
  const patched = (host, t) => world.patchedAt(t, 400, 'patched', host);
  const critical = (role, ...key) => pick({ prn: ['low'], ap: ['low', 'low', 'medium'], sw: ['medium', 'high'], app: ['low', 'medium', 'medium', 'high'], vault: ['critical'], idp: ['critical'], pay: ['critical'], db: ['high', 'critical'], net: ['high'], vpn: ['high'] }[role] ?? ['medium', 'high'], 'critical', ...key);
  const note = (login, name, ...key) => pick([`To be moved to the vault by ${name}.`, `${login} keeps this up to date.`, 'Valid until the next rotation.', `Questions to ${login}.`, 'Do not copy this into tickets.', 'Checked in the last review.'], 'note', ...key);
  // Payments: many small ones and few large ones, mostly in stablecoins.
  const asset = (...key) => { const x = int(100, 'asset', ...key); return x < 40 ? 'USDC' : x < 74 ? 'USDT' : x < 86 ? 'EURC' : x < 96 ? 'BTC' : 'ETH'; };
  const RATE = { BTC: 90000, ETH: 3100 };
  function payment(of, median, ...key) {
    const z = Math.sqrt(-2 * Math.log(unitary('pay-u', ...key))) * Math.cos(2 * Math.PI * unitary('pay-v', ...key)), eur = Math.max(1, median * Math.exp(1.3 * z));
    return Number((eur / (RATE[of] ?? 1)).toFixed(RATE[of] ? 6 : 2));
  }
  const PAID = 1400; // what is usual for a transfer, in euro
  // An account of the group: its town, currency and number belong to one country.
  const LANDS = [['PL', 'PLN', ['Gdansk', 'Szczecin', 'Poznan', 'Warsaw']], ['SE', 'SEK', ['Malmo', 'Gothenburg']], ['DE', 'EUR', ['Hamburg', 'Bremen', 'Kiel', 'Rostock']], ['NL', 'EUR', ['Rotterdam']], ['FI', 'EUR', ['Helsinki', 'Turku']]];
  const account = (...key) => { const [land, currency, towns] = pick(LANDS, 'land', ...key); return { town: pick(towns, 'land-town', ...key), currency, number: `${land}** **** **** ${String(int(10000, 'land-no', ...key)).padStart(4, '0')}` }; };
  // What is on an account goes up and down over the weeks, and a little every day.
  function balance(now, ...key) {
    const day = Math.floor((now ?? world.epoch) / 86400e3), week = Math.floor(day / 9), part = (day % 9) / 9, knot = (k) => 0.6 + int(800, 'level', k, ...key) / 1000;
    return Number((payment('EUR', 180000, 'bal', ...key) * (knot(week) * (1 - part) + knot(week + 1) * part) * (0.98 + int(4e5, 'day', day, ...key) / 1e7)).toFixed(2));
  }
  // Whoever is paid keeps the same account. A few get most of the payments.
  const HOME = { PL: 'Gdansk Szczecin Warsaw Poznan', SE: 'Malmo Gothenburg', DE: 'Hamburg Kiel Bremen Lubeck Rostock', NL: 'Rotterdam', LV: 'Riga', FI: 'Turku Helsinki', DK: 'Aarhus Esbjerg', BE: 'Antwerp Ghent', ES: 'Bilbao Valencia', IT: 'Trieste Genoa', EE: 'Tallinn', LT: 'Klaipeda Vilnius', NO: 'Oslo Bergen Stavanger', SI: 'Koper', RO: 'Constanta', CZ: 'Prague Brno', PT: 'Porto', FR: 'Nantes Marseille', HR: 'Rijeka', BG: 'Varna', AT: 'Linz', CH: 'Basel' };
  const landOf = Object.fromEntries(Object.entries(HOME).flatMap(([land, towns]) => words(towns).map((t) => [t, land])));
  const TRADES = [...world.profile.payees, 'Books', 'Cycles', 'Records', 'Optics', 'Garden', 'Tea', 'Radio', 'Sports', 'Toys', 'Print'];
  // What comes in pays for what goes out. The size of a payout that fits, for so many.
  const typical = new Map();
  function usual(label, count) {
    let x = typical.get(label);
    if (!x) {
      if (typical.size >= 500) typical.clear();
      let sum = 0; for (let i = 1; i <= 400; i++) sum += payee(label, i * 7).size;
      typical.set(label, x = (PAID * 2.33 * 41000 * (0.7 + int(200, label, 'passed on') / 1000)) / (count * 2.33 * (sum / 400)));
    }
    return x;
  }
  function payee(label, n) {
    const k = Math.floor((150 + int(250, label, 'payees')) * unitary('payee', label, n) ** 2.4), town = pick(TOWNS, 'payee town', label, k), name = `${town} ${pick(TRADES, 'payee trade', label, k)}`;
    return { name, account: `${landOf[town]}** **** **** ${String(int(10000, 'payee account', name)).padStart(4, '0')}`, size: [0.2, 0.4, 0.7, 1, 1, 1.4, 2.5, 6][int(8, 'payee size', name)] };
  }
  // A shared headline that a trade had better not use is left out: see unsaid in its profile.
  const news = (n, usual) => pick([...usual, ...usual, 'New contact for', 'Holiday times in', 'Longer hours for support in', 'Statements move online for', 'New team in', 'Office moves in', 'Interruption resolved in', 'Test payments from', 'Thank you to our partners in'].filter((t) => !world.profile.unsaid?.includes(t)), 'newst', n);
  // What somebody earns, a little more every year, and where it goes. Everybody of one
  // part gets the raise in the same month.
  const raises = (label, month) => { const at = pick([0, 3, 3, 6], 'month of the raise', unit(label)), now = new Date(world.epoch); return Math.floor((now.getUTCFullYear() * 12 + now.getUTCMonth() - at) / 12) - Math.floor((month - at) / 12); };
  const earns = (label, n, now) => { const d = new Date(Math.max(now ?? 0, world.epoch)); return salary(label, n, raises(label, d.getUTCFullYear() * 12 + d.getUTCMonth())); };
  function salary(label, n, yearsAgo = 0) {
    const key = ['salary', unit(label), n], z = Math.sqrt(-2 * Math.log(unitary(...key, 'u'))) * Math.cos(2 * Math.PI * unitary(...key, 'v')), step = int(10, ...key, 'round') < 7 ? 50 : 10;
    let pay = 3700 * (WAGE[member(unit(label), n).team] ?? 1) * Math.exp(0.24 * z) * (int(100, ...key, 'lead') < 8 ? 1.45 : 1);
    for (let y = 0; y < yearsAgo; y++) pay *= 1 - int(6, ...key, 'raise', y) / 100;
    for (let y = -1; y >= yearsAgo; y--) pay *= 1 + int(6, ...key, 'raise', y) / 100;
    return Math.round(Math.max(pay, 2280 + int(400, ...key, 'least')) / step) * step;
  }
  const townOf = (label, login) => pick(company.sites(label), 'town', unit(label), login)[1];
  // One payslip for everybody and every month, numbered as they are made: on the first
  // days of the next month.
  const slipDay = (period) => { const [y, m] = period.split('-').map(Number); return Date.UTC(y, m, 2, 8); };
  const monthAt = (t) => { const d = new Date(t - 4 * 86400e3); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
  // Who gets one: those who are in the accounts of somebody else's company do not.
  const paid = new Map();
  function payroll(u) { let l = paid.get(u); if (!l) { if (paid.size >= 200) paid.clear(); paid.set(u, l = Array.from({ length: heads(u) }, (_, i) => i + 1).filter((n) => !guest(u, n))); } return l; }
  // Who works in a part abroad has an account in that country.
  const paidTo = (u, who) => { const last = String(int(10000, 'paid to', u, who)).padStart(4, '0'), land = company.tongue(u)?.land; return land ? `${land}** **** **** ${last}` : bank(last, 'paid to', u, who); };
  const slips = (label, now) => payroll(unit(label)).length * Math.max(0, monthAt(Math.max(now ?? 0, world.epoch)) - monthAt(world.epoch));
  function payslip(label, n) {
    const list = payroll(unit(label)), all = list.length, first = world.size(40000, 6000, label, 'records'), late = n > first, x = late ? n - first - 1 : first - n;
    const who = list[late ? x % all : all - 1 - (x % all)], age = Math.floor(x / all), p = member(unit(label), who), last = monthAt(world.epoch) - 1, of = late ? last + 1 + age : last - age, month = new Date(Date.UTC(Math.floor(of / 12), of % 12, 1));
    return { employee: p.name, team: p.team, gross_eur: salary(label, who, raises(label, of)), account: paidTo(unit(label), who), period: month.toISOString().slice(0, 7) };
  }
  // Any key may name the host, and with it the part that the person works for.
  const unitIn = (key) => { for (const k of key) if (typeof k === 'string') { const p = company.parse(k); if (p) return p.unit; } return 0; };
  // Some people come from other companies and leave again. They have an account and
  // some mail, but nothing else names them. New people come all the time.
  const guest = (u, n) => n <= heads(u) && int(17, 'guest', u, n) === 0;
  const one = (...key) => { const u = unitIn(key), all = heads(u); let n = 1 + int(all, 'one', ...key); while (guest(u, n)) n = (n % all) + 1; return member(u, n); };
  const COMES = (u) => 365 / (heads(u) * 0.12), cameAt = (u) => (i) => world.worked(world.nth(i, COMES(u), 'came', u));
  const newer = new Map();
  function joined(label, now) {
    const u = unit(label), old = newer.get(u);
    if (old && old.now === now) return old.n;
    if (newer.size >= 500) newer.clear();
    const n = Math.max(0, world.grown({ now }, COMES(u), cameAt(u)));
    newer.set(u, { now, n });
    return n;
  }
  // From when until when somebody is there.
  const times = new Map();
  function years(label, n) {
    const u = unit(label), id = `${u} ${n}`;
    let y = times.get(id);
    if (!y) {
      if (times.size >= 20000) times.clear();
      times.set(id, y = [n > heads(u) ? Date.parse(cameAt(u)(heads(u) - n)) : 0, guest(u, n) ? Date.parse(world.worked(new Date(world.epoch - 500 * 86400e3 + int(1700 * 86400, 'leaves', u, n) * 1000).toISOString())) : Infinity]);
    }
    return y;
  }
  let mails = null;
  const isMail = (mail) => (mails ??= new Set(Array.from({ length: heads(0) }, (_, i) => member(0, i + 1).email))).has(mail);

  // ---- errors: each product has its own
  const TITLE = { 405: 'Method Not Allowed', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found' };
  const MISSING = ['Not found', 'No such resource', 'Resource not found', 'Unknown path'];
  function fault(ctx, status, code, message, extra = {}) {
    const { label } = ctx.host, key = at(label), way = { git: 'plain', metrics: 'plain', vault: 'list' }[key[1]] ?? pick(['code', 'title', 'plain', 'nested', 'word'], 'fault', ...key), say = message || pick(MISSING, 'missing', ...key);
    const { handover, request_access: ask, ...rest } = extra, id = chance(0.5, 'fault-id', ...key) ? { [pick(['request_id', 'trace_id', 'requestId', 'ref'], 'fault-ref', ...key)]: ctx.requestId } : {};
    const more = { ...rest, ...(handover ? { [pick(['handover', 'documentation', 'help', 'see', 'access'], 'fault-link', ...key)]: handover } : {}), ...(ask ? { request_access: ask } : {}), ...id };
    if (way === 'plain') return { message: status === 404 && !message ? '404 Not found' : say, ...more };
    if (way === 'list') return { errors: [say], ...more };
    if (way === 'code') return { code: status, message: say, ...more };
    if (way === 'nested') return { error: { code, message: say }, ...more };
    if (way === 'title') return { type: 'about:blank', title: TITLE[status] ?? 'Error', status, detail: say, instance: ctx.path, ...more };
    return { error: code, message: say, ...more };
  }

  // What cannot be done here. The website answers with a page.
  const refuse = (ctx) => ({ headers: { Allow: 'GET, HEAD' }, ...(ctx.host.role === 'portal' ? serverPage(405) : { status: 405, type: 'application/json', body: `${JSON.stringify(fault(ctx, 405, 'method_not_allowed', pick(['Method not allowed', 'Method Not Allowed', 'This method is not supported here'], 'method', ...at(ctx.host.label))))}\n` }) });
  const options = (ctx) => pick([() => ({ status: 204, type: 'text/plain', body: '', headers: { Allow: 'GET, HEAD, OPTIONS' } }), () => ({ status: 200, type: 'text/html; charset=utf-8', body: 'GET,HEAD', headers: { Allow: 'GET,HEAD' } }), () => refuse(ctx)], 'options', ...at(ctx.host.label))();
  // Half of the systems have no such file, and answer as for any other path.
  const robots = (label) => (label === 'www' ? 'User-agent: *\nDisallow: /\n' : pick([null, null, 'User-agent: *\nDisallow: /\n', 'User-agent: *\r\nDisallow: /\r\n', '# internal\nUser-Agent: *\nDisallow: /'], 'robots', ...at(label)));

  // ---- versions: what a system says of itself is the same wherever it says it
  const home = (label) => (['api', 'idp', 'mail', 'net', 'pay', 'vpn'].includes(kind(label)) ? company.main(label, kind(label)) : label);
  const release = (label) => { const l = home(label); return { git: () => `16.${int(11, l, 'gv')}.${int(8, l, 'gp')}`, metrics: () => `10.${int(5, l, 'mv')}.${int(9, l, 'mp')}` }[kind(l)]?.() ?? `${1 + int(6, l, 'maj')}.${int(20, l, 'min')}.${int(9, l, 'pat')}`; };
  const commitOf = (label, n) => hex(40, home(label), 'commit-id').slice(0, n);
  const builtAt = (label) => world.date(300, home(label), 'built');

  // Somebody of another company. Their address is not shown: it would have to lie in
  // a domain that belongs to somebody.
  function stranger(...key) {
    const first = firstName('stranger', ...key), last = lastName('stranger', ...key);
    return { name: `${first} ${last}`, email: `${plain(first)[0].toLowerCase()}***@***` };
  }

  // ---- the look of answers and pages
  const css = (label) => { const k = ['css', ...at(label)]; return `body{font:${14 + int(4, ...k, 1)}px/${pick(['1.4', '1.5', '1.6'], ...k, 2)} ${pick(['sans-serif', 'Arial,Helvetica,sans-serif', 'Verdana,sans-serif', 'system-ui,sans-serif', 'Georgia,serif'], ...k, 3)};max-width:${48 + int(24, ...k, 4)}rem;margin:${1 + int(3, ...k, 5)}rem auto;color:#${hex(6, ...k, 6).replace(/[89a-f]/g, '3')}}\nnav a{margin-right:${pick(['.8', '1', '1.2'], ...k, 7)}rem}\na{color:#${hex(6, ...k, 8).replace(/[c-f]/g, '4')}}\n`; };
  function dress(ctx, out) {
    const { label } = ctx.host, key = at(label);
    if (/^application\/json/.test(out.type) && int(2, 'indent', ...key)) return { ...out, body: JSON.stringify(JSON.parse(out.body)) + (int(2, 'line', ...key) ? '\n' : '') };
    if (!/^text\/html/.test(out.type) || !out.body.startsWith('<!doctype')) return out;
    const wrap = pick(['main', 'div class="content"', 'div id="page"', 'section', 'div class="wrap"'], 'wrap', ...key), tag = wrap.split(' ')[0];
    const foot = [`<footer>${tokens.brand(label)} ${1 + int(9, 'foot', ...key)}.${int(30, 'foot2', ...key)}</footer>`, '', `<!-- ${label} -->`][int(3, 'foot3', ...key)];
    return { ...out, body: out.body.replace('/assets/site.css"', () => `/assets/site.css?v=${hex(6, 'css-v', ...key)}"`).replace('<body>', () => `<body>${pick(['', '\n'], 'nl', ...key)}<${wrap}>`).replace('</body>', () => `</${tag}>${foot}</body>`) };
  }
  const gear = (label, title) => { const k = at(label); return pick([
    { type: 'text/html', body: `<html><head><title>${title}</title></head><body><h1>Access denied</h1><p>This address is not on the list of the management network.</p></body></html>\n` },
    { type: 'text/plain', body: '403 Forbidden\n' }, { type: 'text/html', body: `<HTML><HEAD><TITLE>${label}</TITLE></HEAD><BODY>Management is not allowed from this interface.</BODY></HTML>\n` },
    { type: 'text/plain', body: 'Not permitted by access list\n' }], 'gear', ...k); };

  // ---- texts
  // text is what the message is about; a few sentences around it differ each time.
  function mail(label, key, v) {
    const t = v.tongue ?? ENGLISH;
    const say = (what, list) => pick(list, label, 'say', what, key), n = v.plain ? 0 : [0, 0, 0, 1, 1][int(5, label, 'long', key)], whole = v.text[0].toUpperCase() + v.text.slice(1);
    const plain = v.plain, middle = Array.from({ length: n }, (_, i) => t.more(pick, label, 'more', key, i)).join(' '), end = plain || (!v.token && !v.back) ? '' : say('end', v.token ? t.lead : t.nolead);
    return fill(`${say('hi', t.hi)}\n\n${whole}\n${middle ? `\n${middle}\n` : ''}${end ? `\n${end}\n` : ''}\n${say('bye', t.bye)}\n{from}\n{team}, {home}\n`, { ...v });
  }
  // A bcrypt hash has two characters that can only have certain values.
  const crypt = (s) => `${s.slice(0, 21)}${'.Oeu'[s.charCodeAt(21) % 4]}${s.slice(22, 52)}${'.CGKOSWaeimquy26'[s.charCodeAt(52) % 16]}`;
  // How many there are of something: never a round number, never the same twice.
  const size = (scale, ...key) => Math.max(3, Math.round(scale * (0.4 + int(12000, 'size', ...key) / 10000)));
  const bank = (last, ...key) => `${pick(['DE', 'PL', 'SE', 'NL', 'FI', 'DK'], 'iban', ...key)}** **** **** ${last}`;

  // The letters b, i, o and the 1 do not occur in such an address.
  const address = (asset, a, b) => (asset === 'BTC' ? `bc1q${a}...${b}`.replace(/(?<=^bc1q.*)[1b]/g, (c) => (c === 'b' ? 'x' : 'z')) : `0x${a}...${b}`);
  const print = (...key) => Buffer.from(hex(64, ...key), 'hex').toString('base64').replace('=', '');

  return {
    address, print, refuse, options, robots, home, release, commitOf, builtAt, stranger, among, TECH, belongs, ticket, ownerOf, patched, critical, asset, payment, note, account, news, payee, joined, years, article: (title, v, ...key) => bulletin(pick, title, v, ...key), PAID, usual, salary, earns, payslip, slips, slipDay, balance, townOf, between, tongue: (label) => company.tongue(unit(label)),
    heads: (label) => heads(unit(label)), member: (label, n) => member(unit(label), n), one, isMail, fault, css, dress, gear, mail, crypt, size, bank, 
    // Copies of one system have the same paths. Application servers are no copies, and
    // there are many of them: each has its own.
    known: (label, path) => PATHS.has(path.replace(/^\/(?:(?:api|v1)\/)?|\/$/g, '')) && chance(1 / 25, 'guess', ...(kind(label) === 'app' ? [label] : at(label)), path.replace(/\/$/, '')),
    leaving: (label, key, v) => pick(LEAVING, label, 'leaving', key)({ ...v, spot: pick(SPOTS, label, 'spot', key) }),
    tease: (theme, label, key, old) => pick([...old, ...TEASE[theme] ?? []], label, 'tease', key),
    commit: (leads, ...key) => (leads ? pick(HID, 'hid', ...key) : `${pick(DID, 'did', ...key)} ${pick(WHAT, 'what', ...key)}`),
    // Counters go on, as they do on a machine that runs.
    since: (label, now, perSecond) => Math.max(0, Math.floor(((now - world.epoch) / 1000) * perSecond * (0.5 + int(1000, 'pace', label) / 1000))),
  };
}
