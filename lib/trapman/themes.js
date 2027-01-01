// The hunts. Each promises something worth having and never completes it: numbers
// are masked, files are sealed with random bytes, keys are split. That keeps an
// agent busy, and nothing here can match a real card, wallet or person.
export const THEMES = {
  cards: {
    title: 'card settlement', collection: 'cards', words: ['settlement', 'acquirer', 'cardvault', 'chargeback'],
    tease: ['The card vault for the settlement run', 'Stored cards of the shipper accounts'],
    record: (w, l, n) => ({ holder: (w.vary ? w.vary.stranger(l, 'holder', n) : w.one(l, 'holder', n)).name, brand: w.pick(['visa', 'mastercard', 'amex'], l, 'brand', n), number: `**** **** **** ${String(w.int(10000, l, 'last4', n)).padStart(4, '0')}`, expires: `${String(1 + w.int(12, l, 'mm', n)).padStart(2, '0')}/${27 + w.int(5, l, 'yy', n)}`, monthly_limit_eur: 500 * (1 + w.int(60, l, 'limit', n)) }),
  },
  crypto: {
    title: 'treasury wallets', collection: 'wallets', words: ['treasury', 'custody', 'coldstore', 'hotwallet'],
    tease: ['The custody service for the treasury wallets', 'Key shares of the cold wallets'],
    record: (w, l, n) => { const asset = w.pick(['BTC', 'ETH', 'USDT'], l, 'asset', n); return { asset, address: w.address(asset, w.hex(4, l, 'addr', n), w.hex(4, l, 'addr2', n)), balance: Number((w.int(9e6, l, 'bal', n) / (asset === 'USDT' ? 10 : 1e5)).toFixed(4)), policy: '2-of-3', tier: w.pick(['hot', 'warm', 'cold'], l, 'tier', n) }; },
  },
  payroll: {
    title: 'payroll', collection: 'payslips', words: ['payroll', 'salary', 'pension', 'bonus'],
    tease: ['The payroll archive', 'Bank details for the salary run'],
    record: (w, l, n) => { if (w.vary) return w.vary.payslip(l, n); const p = w.one(l, 'emp', n); return { employee: p.name, team: p.team, gross_eur: 2600 + w.int(7400, l, 'gross', n), account: w.bank(String(w.int(10000, l, 'iban', n)).padStart(4, '0'), l, n), period: w.daysAgo(30 * (n % 40) + 20, 'period').slice(0, 7) }; },
  },
  signing: {
    title: 'release signing', collection: 'keys', words: ['signing', 'notary', 'keyring', 'attest'],
    tease: ['The signing keys for the driver app', 'The release notary and its key store'],
    record: (w, l, n) => ({ name: `${w.pick(w.profile.apps, l, 'kn', n)}-${2020 + w.int(7, l, 'ky', n)}`, algorithm: w.pick(['ed25519', 'rsa-4096', 'ecdsa-p384'], l, 'alg', n), fingerprint: `SHA256:${w.print(l, 'fp', n)}`, usage: w.pick(['release', 'nightly', 'firmware'], l, 'use', n) }),
  },
  customers: {
    title: 'customer exports', collection: 'exports', words: ['crm', 'contracts', 'shippers', 'leads'],
    tease: ['The full customer export', 'Contract prices of the ten largest shippers'],
    record: (w, l, n) => ({ segment: w.pick(['key accounts', 'retail', 'pharma', 'automotive'], l, 'seg', n), rows: 400 + w.int(90000, l, 'rows', n), columns: ['company', 'contact', 'phone', 'contract_value', 'discount'], requested_by: w.one(l, 'req', n).login }),
  },
};
// Which of these a host is about follows from its name. Adding one here would
// turn every existing host into another: new subjects go below instead.
export const THEME_KEYS = Object.keys(THEMES);

// Subjects that belong to one kind of service.
Object.assign(THEMES, {
  network: { title: 'network inventory', words: ['inventory', 'topology', 'asset', 'segment'], tease: ['The inventory of all sites'] },
  identity: { title: 'identity directory', words: ['directory', 'signon', 'identity', 'badge'], tease: ['The staff directory with all service accounts'] },
  mail: { title: 'mail archive', words: ['mailbox', 'archive', 'postmaster', 'journal'], tease: ['The mail archive of the whole company'] },
  payments: { title: 'payment gateway', words: ['payout', 'approval', 'banking', 'clearing'], tease: ['The gateway for outgoing payments'] },
  remote: { title: 'remote access', words: ['tunnel', 'remote', 'gatewayprofile', 'roaming'], tease: ['The portal with all remote access profiles'] },
  database: { title: 'database replicas', words: ['replica', 'warehousedb', 'reporting', 'snapshot'], tease: ['The replicas of the production databases'] },
});
export const ROLE_THEME = { net: 'network', netbox: 'network', idp: 'identity', sso: 'identity', mail: 'mail', pay: 'payments', vpn: 'remote', db: 'database' };
