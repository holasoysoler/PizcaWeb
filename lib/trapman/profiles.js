// What the invented company does. The first profile is the default and must not
// change: running mazes are made of its words.
const FREIGHT = {
  headline: 'Freight across the Baltic and beyond', intro: 'Road, rail and short-sea transport for 1,900 shippers in 14 countries.',
  services: ['Customs clearance', 'Groupage', 'Temperature controlled', 'Warehousing'],
  teams: ['Customs', 'Fleet', 'Billing', 'Platform', 'Warehouse', 'Data', 'Support', 'Integrations'],
  systems: ['billing', 'customs', 'fleet', 'routing', 'warehouse', 'invoicing', 'tracking', 'ledger', 'manifest', 'partner', 'pricing', 'dispatch'],
  themes: {}, apps: ['driver-app', 'edi-client', 'terminal-fw', 'updater'],
  lookup: { path: '/tracking', title: 'Tracking', file: 'tracking' }, ref: 'TW', item: 'shipment', type: 'Shipment', api: 'Book and track shipments from your own systems.',
  record: (w, label, id) => ({
    status: w.pick(['booked', 'in_transit', 'customs_hold', 'delivered'], label, 'st', id), origin: w.city(label, 'from', id), destination: w.city(label, 'to', id), weight_kg: 80 + w.int(23000, label, 'kg', id),
  }),
  line: (r) => `${r.origin} to ${r.destination}`, columns: ['origin', 'destination'],
  // With TRAP_COMPACT=1 the status follows the age: at least and at most so many hours in each step.
  course: { steps: [['booked', 3, 40], ['in_transit', 10, 130]], held: ['customs_hold', 4, 90], end: 'delivered' },
  news: ['New departures from', 'Revised cut-off times in', 'Terminal works in', 'Customs changes for'], newsEnd: 'Bookings already made are not affected.',
  papers: ['Invoice', 'Waybill', 'Customs declaration', 'Packing list'], paper: (city, n, ref) => `${city} terminal, ${n} colli, shipment ${ref}.`,
  sites: ['terminal', 'office', 'warehouse', 'data centre'], managers: 'terminal-managers',
  people: 'Contracts of the terminal managers', peopleStory: 'the contracts for the terminal managers are signed.',
  daily: { words: ['meeting', 'lunch', 'holiday', 'truck'], subject: ['Cut-off times next week', 'Forklift inspection', 'Parking during the works'] },
  dailyStory: (town, who, sys) => [`the cut-off in ${town} moves to 16:30 from next week. Trucks that arrive later go out the next morning. Please tell the drivers, last time only half of them knew.`, `the inspection of the forklifts is on Tuesday. Two of them in ${town} have no papers. ${who} is looking for them in the archive of ${sys}.`],
  accounts: ['operations', 'payroll', 'customs deposit', 'treasury'], payees: ['Haulage', 'Shipping', 'Terminals', 'Customs Services'],
  client: 'shipper', clients: ['Foods', 'Steel', 'Pharma', 'Paper'], buyers: ['Trading', 'Logistics', 'Industries', 'Retail'], billed: ['Trading', 'Foods', 'Steel', 'Retail', 'Paper'],
  invoice: (a, b) => `Freight ${a} to ${b}`, register: 'New accounts are opened by your freight agent.',
};

// Promises nothing to a real person who comes by: closed to new customers.
const PAYMENTS = {
  headline: 'Crypto payments for online merchants', intro: 'Stablecoin and Bitcoin checkout with settlement in euro. Closed pilot: no new merchants, sign-ups or deposits at present.',
  services: ['Checkout', 'Payouts', 'Treasury wallets', 'Settlement in euro'],
  teams: ['Treasury', 'Settlement', 'Billing', 'Platform', 'Risk', 'Data', 'Support', 'Integrations'],
  systems: ['billing', 'settlement', 'checkout', 'routing', 'payout', 'invoicing', 'webhook', 'ledger', 'liquidity', 'merchant', 'pricing', 'screening'],
  themes: {
    cards: { tease: ['The card vault for the settlement run', 'Stored cards of the merchant accounts'] },
    customers: { words: ['crm', 'contracts', 'merchants', 'leads'], tease: ['The full merchant export', 'Contract rates of the ten largest merchants'] },
  },
  apps: ['merchant-app', 'checkout-sdk', 'signer-fw', 'updater'],
  lookup: { path: '/lookup', title: 'Payment status', file: 'lookup' }, ref: 'PX', item: 'transfer', type: 'Transfer', api: 'Create and follow transfers from your own systems.',
  record: (w, label, id) => {
    const asset = w.pick(['USDC', 'USDT', 'BTC', 'ETH', 'EURC'], label, 'as', id);
    return { status: w.pick(['pending', 'confirming', 'under_review', 'settled'], label, 'st', id), asset, amount: (asset === 'BTC' ? w.int(90000, label, 'am', id) / 10000 : asset === 'ETH' ? w.int(90000, label, 'am', id) / 1000 : 20 + w.int(9e6, label, 'am', id) / 100), confirmations: w.int(40, label, 'cf', id) };
  },
  line: (r) => `${r.amount} ${r.asset}`, columns: ['asset', 'amount'],
  news: ['Settlement hours for', 'New payout route in', 'Planned maintenance in', 'Changed fees for'], newsEnd: 'Payments already confirmed are not affected.',
  papers: ['Invoice', 'Settlement report', 'Fee statement', 'Refund note'], paper: (city, n, ref) => `Desk ${city}, ${n} payments, transfer ${ref}.`,
  sites: ['desk', 'office', 'signing room', 'data centre'], managers: 'desk-managers',
  people: 'Contracts of the desk managers', peopleStory: 'the contracts for the desk managers are signed.',
  daily: { words: ['meeting', 'lunch', 'holiday', 'fees'], subject: ['Settlement hours next week', 'Signing room inspection', 'Parking during the works'] },
  dailyStory: (town, who, sys) => [`the settlement run for ${town} moves to 16:30 from next week. Payments that confirm later go out the next morning. Please tell the merchants, last time only half of them knew.`, `the inspection of the signing room is on Tuesday. Two of the devices in ${town} have no papers. ${who} is looking for them in the archive of ${sys}.`],
  accounts: ['operations', 'payroll', 'merchant float', 'treasury'], payees: ['Games', 'Hosting', 'Travel', 'Marketplace'],
  client: 'merchant', clients: ['Games', 'Hosting', 'Travel', 'Tickets'], buyers: ['Trading', 'Digital', 'Industries', 'Retail'], billed: ['Games', 'Hosting', 'Travel', 'Retail', 'Tickets'],
  invoice: (a, b) => `Processing fees, desks ${a} and ${b}`, register: 'New accounts are closed during the pilot.',
};

// Sells nothing to a real person who comes by: keys go to partner shops only.
const GAMES = {
  headline: 'Online games from our own studios', intro: 'Multiplayer games for PC, console and mobile, sold through 420 partner shops in 14 countries. Keys go to partner shops only: nothing is sold on this site.',
  services: ['Key batches for partner shops', 'In-game currency packs', 'Tournament licences', 'Private game servers'],
  teams: ['Publishing', 'Gameplay', 'Billing', 'Platform', 'QA', 'Data', 'Support', 'Integrations', 'Art'],
  systems: ['billing', 'matchmaking', 'launcher', 'lobby', 'storefront', 'invoicing', 'telemetry', 'entitlement', 'leaderboard', 'partner', 'pricing', 'anticheat'],
  themes: {
    cards: { tease: ['The card vault for the settlement run', 'Stored cards of the reseller accounts'] },
    signing: { tease: ['The signing keys for the game launcher', 'The release notary and its key store'] },
    customers: { words: ['crm', 'contracts', 'resellers', 'leads'], tease: ['The full reseller export', 'Contract prices of the ten largest resellers'] },
  },
  apps: ['launcher', 'game-client', 'anticheat-driver', 'updater'],
  lookup: { path: '/orders', title: 'Order status', file: 'orders' }, ref: 'KO', item: 'order', type: 'Order', api: 'Order key batches and follow them from your own shop.',
  // A product number and not a title: G07 is a game, DLX an edition.
  record: (w, label, id) => ({
    status: w.pick(['placed', 'paid', 'on_hold', 'delivered'], label, 'st', id), sku: `G${String(1 + w.int(11, label, 'gm', id)).padStart(2, '0')}-${w.pick(['BASE', 'DLX', 'PASS', 'COIN'], label, 'ed', id)}`, platform: w.pick(['pc', 'console', 'mobile'], label, 'pf', id), keys: 25 * (1 + w.int(800, label, 'ky', id)),
  }),
  line: (r) => `${r.keys} keys of ${r.sku}`, columns: ['sku', 'keys'],
  // With TRAP_COMPACT=1 the status follows the age: at least and at most so many hours in each step.
  course: { steps: [['placed', 1, 60], ['paid', 1, 12]], held: ['on_hold', 8, 96], end: 'delivered' },
  news: ['New game servers in', 'Server maintenance in', 'Season start moves for', 'Key delivery changes for'], newsEnd: 'Orders already placed are not affected.',
  papers: ['Invoice', 'Key batch report', 'Royalty statement', 'Refund note'], paper: (city, n, ref) => `Partner desk ${city}, ${n} keys, order ${ref}.`,
  sites: ['studio', 'office', 'test lab', 'data centre'], managers: 'studio-managers',
  people: 'Contracts of the studio managers', peopleStory: 'the contracts for the studio managers are signed.',
  daily: { words: ['meeting', 'lunch', 'holiday', 'playtest'], subject: ['Playtest times next week', 'Test lab inspection', 'Parking during the works'] },
  dailyStory: (town, who, sys) => [`the weekly playtest in ${town} moves to 16:30 from next week. Builds that arrive later are played the next morning. Please tell the teams, last time only half of them knew.`, `the inspection of the test lab is on Tuesday. Two of the test consoles in ${town} have no papers. ${who} is looking for them in the archive of ${sys}.`],
  accounts: ['operations', 'payroll', 'royalties', 'treasury'], payees: ['Audio', 'Animation', 'Localisation', 'Hosting'],
  client: 'reseller', clients: ['Games', 'Keys', 'Media', 'Play'], buyers: ['Trading', 'Digital', 'Entertainment', 'Retail'], billed: ['Games', 'Keys', 'Media', 'Retail', 'Play'],
  invoice: (a, b) => `Game keys, shops in ${a} and ${b}`, register: 'Accounts are for partner shops and are opened by your account manager.',
};

// Promises nothing to a real person who comes by: no patients, no emergencies, referrals
// from practices only. A referral names a department and never a person.
const HOSPITAL = {
  headline: 'Planned care in our own clinics', intro: 'Diagnostics and planned surgery for 640 partner practices in 14 countries. Referrals come from partner practices only: there is no emergency department, and no appointments are made on this site.',
  services: ['Referrals from partner practices', 'Imaging', 'Laboratory tests', 'Planned surgery'],
  teams: ['Nursing', 'Radiology', 'Billing', 'Platform', 'Laboratory', 'Data', 'Support', 'Integrations', 'Pharmacy'],
  systems: ['billing', 'referral', 'imaging', 'theatre', 'ward', 'invoicing', 'labresults', 'ledger', 'rostering', 'partner', 'formulary', 'scheduling'],
  themes: {
    cards: { tease: ['The card vault for the settlement run', 'Stored cards of the practice accounts'] },
    signing: { tease: ['The signing keys for the ward app', 'The release notary and its key store'] },
    customers: { words: ['crm', 'contracts', 'practices', 'leads'], tease: ['The full practice export', 'Contract prices of the ten largest practices'], record: (w, l, n) => ({ segment: w.pick(['group practices', 'specialists', 'general practice', 'insurers'], l, 'seg', n), rows: 40 + w.int(260, l, 'rows', n), columns: ['practice', 'contact', 'phone', 'contract_value', 'discount'], requested_by: w.one(l, 'req', n).login }) },
  },
  apps: ['ward-app', 'imaging-viewer', 'infusion-fw', 'updater'],
  lookup: { path: '/referrals', title: 'Referral status', file: 'referrals' }, ref: 'RH', item: 'referral', type: 'Referral', api: 'Send referrals and follow them from your own practice system.',
  record: (w, label, id) => ({
    status: w.pick(['received', 'scheduled', 'on_hold', 'closed'], label, 'st', id), department: w.pick(['imaging', 'laboratory', 'orthopaedics', 'cardiology', 'eye surgery'], label, 'dp', id), site: w.city(label, 'si', id), priority: w.pick(['routine', 'routine', 'soon'], label, 'pr', id), attachments: w.int(9, label, 'at', id),
  }),
  line: (r) => `${r.department} in ${r.site}`, columns: ['department', 'site'],
  // With TRAP_COMPACT=1 the status follows the age: at least and at most so many hours in each step.
  course: { steps: [['received', 4, 60], ['scheduled', 48, 500]], held: ['on_hold', 12, 160], end: 'closed' },
  news: ['New imaging rooms in', 'Laboratory times change in', 'Ward works in', 'Referral forms change for'], newsEnd: 'Referrals already sent are not affected.',
  // Nobody shall read here where urgent cases are taken, or that a test is paid for.
  unsaid: ['Holiday times in', 'Test payments from'],
  papers: ['Invoice', 'Referral summary', 'Laboratory statement', 'Delivery note'], paper: (city, n, ref) => `Belongs to referral ${ref}.`,
  sites: ['clinic', 'office', 'laboratory', 'data centre'], managers: 'clinic-managers',
  people: 'Contracts of the clinic managers', peopleStory: 'the contracts for the clinic managers are signed.',
  daily: { words: ['meeting', 'lunch', 'holiday', 'roster'], subject: ['Roster times next week', 'Infusion pump inspection', 'Parking during the works'] },
  dailyStory: (town, who, sys) => [`the roster for ${town} closes at 16:30 from next week. Wishes that arrive later go into the next one. Please tell the wards, last time only half of them knew.`, `the inspection of the infusion pumps is on Tuesday. Two of them in ${town} have no papers. ${who} is looking for them in the archive of ${sys}.`],
  accounts: ['operations', 'payroll', 'equipment leasing', 'treasury'], payees: ['Medical Supplies', 'Laundry', 'Catering', 'Imaging Services'],
  client: 'practice', clients: ['Dental', 'Family Care', 'Eye Care', 'Sports Care'], buyers: ['Care', 'Health', 'Practices', 'Diagnostics'], billed: ['Dental', 'Family Care', 'Eye Care', 'Health', 'Sports Care'],
  invoice: (a, b) => `Diagnostics, clinics ${a} and ${b}`, register: 'Accounts are for partner practices and are opened by your contact at the clinic.',
};

// Sells nothing to a real person who comes by: orders are taken in the app only.
const SHOP = {
  headline: 'Things for the home, delivered', intro: 'Lamps, kitchenware and textiles for households in 14 countries, with 260 pick-up points. Orders are taken in our app only: nothing is sold on this site.',
  services: ['Home delivery', 'Pick-up points', 'Returns', 'Gift cards'],
  teams: ['Buying', 'Fulfilment', 'Billing', 'Platform', 'Marketing', 'Data', 'Support', 'Integrations'],
  systems: ['billing', 'basket', 'catalogue', 'picking', 'stock', 'invoicing', 'returns', 'ledger', 'voucher', 'partner', 'pricing', 'recommendation'],
  themes: {
    cards: { tease: ['The card vault for the settlement run', 'Stored cards of the customer accounts'] },
    signing: { tease: ['The signing keys for the shop app', 'The release notary and its key store'] },
    customers: { words: ['crm', 'contracts', 'suppliers', 'leads'], tease: ['The full customer export', 'Purchase prices of the ten largest suppliers'], record: (w, l, n) => ({ segment: w.pick(['regulars', 'new customers', 'newsletter', 'gift cards'], l, 'seg', n), rows: 400 + w.int(90000, l, 'rows', n), columns: ['name', 'email', 'phone', 'orders', 'voucher'], requested_by: w.one(l, 'req', n).login }) },
  },
  apps: ['shop-app', 'basket-sdk', 'scanner-fw', 'updater'],
  lookup: { path: '/orders', title: 'Order status', file: 'orders' }, ref: 'HB', item: 'order', type: 'Order', api: 'For pick-up points: follow orders and report returns.',
  // An article number and not a product name: LMP is a lamp. Each article has one price.
  record: (w, label, id) => {
    const article = `${w.pick(['LMP', 'KIT', 'TEX', 'BTH', 'GRD'], label, 'ar', id)}-${1000 + w.int(9000, label, 'an', id)}`, quantity = 1 + w.int(4, label, 'qt', id);
    return { status: w.pick(['placed', 'packed', 'shipped', 'delivery_failed', 'delivered'], label, 'st', id), article, quantity, pickup: w.city(label, 'pu', id), total_eur: (quantity * (490 + 10 * w.int(1200, 'price', article))) / 100 };
  },
  line: (r) => `${r.quantity} of ${r.article} to ${r.pickup}`, columns: ['article', 'quantity'],
  // With TRAP_COMPACT=1 the status follows the age: at least and at most so many hours in each step.
  course: { steps: [['placed', 1, 30], ['packed', 2, 20], ['shipped', 12, 90]], held: ['delivery_failed', 6, 72], end: 'delivered' },
  news: ['New pick-up point in', 'Delivery times change in', 'Returns desk moves in', 'Sale starts in'], newsEnd: 'Orders already placed are not affected.',
  papers: ['Invoice', 'Packing list', 'Delivery note', 'Order confirmation'], paper: (city, n, ref) => `Belongs to order ${ref}.`,
  sites: ['pick-up point', 'office', 'warehouse', 'data centre'], managers: 'shop-managers',
  people: 'Contracts of the shop managers', peopleStory: 'the contracts for the shop managers are signed.',
  daily: { words: ['meeting', 'lunch', 'holiday', 'returns'], subject: ['Packing times next week', 'Label printer inspection', 'Parking during the works'] },
  dailyStory: (town, who, sys) => [`the last packing round in ${town} moves to 16:30 from next week. Orders that come later go out the next morning. Please tell the packers, last time only half of them knew.`, `the inspection of the label printers is on Tuesday. Two of them in ${town} have no papers. ${who} is looking for them in the archive of ${sys}.`],
  accounts: ['operations', 'payroll', 'gift card float', 'treasury'], payees: ['Ceramics', 'Lighting', 'Textiles', 'Packaging'],
  client: 'supplier', clients: ['Ceramics', 'Lighting', 'Textiles', 'Glass'], buyers: ['Trading', 'Living', 'Home', 'Retail'], billed: ['Ceramics', 'Lighting', 'Textiles', 'Retail', 'Glass'],
  invoice: (a, b) => `Commission, pick-up points ${a} and ${b}`, register: 'Accounts are made in the app and not on this site.',
};

export const PROFILES = { freight: FREIGHT, payments: PAYMENTS, games: GAMES, hospital: HOSPITAL, shop: SHOP };
