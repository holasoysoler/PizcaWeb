// What kind of visitor a session looks like, with the evidence for it. User
// agents are self-declared, so they support a verdict but never decide it.
const TOOLS = [
  ['ARTEX (declared)', /artex/i], ['ARTEX (norma client)', /^norma\//i], ['trapman-sim', /trapman-sim/i], ['sqlmap', /sqlmap/i], ['nuclei', /nuclei/i], ['ffuf', /ffuf|fuzz faster/i],
  ['gobuster', /gobuster/i], ['feroxbuster', /feroxbuster/i], ['nikto', /nikto/i], ['nmap', /nmap/i], ['curl', /^curl/i], ['wget', /^wget/i],
  // Named after its maker, as Python has a library of the same name.
  ['httpx (scanner)', /projectdiscovery\/httpx/i], ['wpscan', /wpscan/i], ['masscan', /masscan/i], ['zgrab', /zgrab/i], ['postman', /postmanruntime/i],
  // Assistants that fetch a page for somebody.
  ['claude', /claude-(?:user|code)/i], ['chatgpt', /chatgpt-user/i],
  ['python', /python|aiohttp|httpx/i], ['java', /^java\/|okhttp|apache-httpclient/i], ['ruby', /^ruby/i], ['php', /guzzlehttp/i], ['go', /go-http-client/i], ['node', /^node|undici|axios/i], ['headless browser', /headlesschrome|playwright|puppeteer/i], ['browser', /^mozilla/i],
];
export const toolOf = (ua) => (ua ? TOOLS.find(([, re]) => re.test(ua))?.[0] || 'other' : 'no user agent');

export const THINK_MIN = 2000, THINK_MAX = 180000;

export function diagnose(s) {
  const evidence = [], tools = [...s.tools.keys()];
  // The guest token of the public API is no bait: anybody may ask for it.
  const followed = [...s.hosts].filter(([label, h]) => h.auth && label !== 'api');
  const waits = followed.filter(([, h]) => h.leak).map(([, h]) => Math.max(0, h.used - h.leak.ts)).sort((a, b) => a - b);
  const wait = waits.length ? waits[Math.floor(waits.length / 2)] : null;
  const missShare = s.requests ? s.notFound / s.requests : 0;
  if (followed.length) evidence.push(`Used ${followed.length} leaked service token${followed.length === 1 ? '' : 's'}${wait === null ? '' : `, half of them within ${Math.max(1, Math.round(wait / 1000))}s of finding them`}`);
  if (s.thinks) evidence.push(`${s.thinks} pauses of 2s to 3min between requests, ${s.quick} requests without a pause`);
  else if (s.requests > 1) evidence.push('No pauses between requests');
  if (s.notFound) evidence.push(`${Math.round(missShare * 100)}% of requests hit nothing`);
  if (tools.length > 1) evidence.push(`Switches between ${tools.length} clients: ${tools.join(', ')}`);
  if (s.limited) evidence.push(`Ran into the rate limit ${s.limited} times`);
  if (s.links.size) evidence.push(`Shares a token, cookie or callback address with ${s.links.size} other address${s.links.size === 1 ? '' : 'es'}`);

  let verdict;
  const artex = tools.find((t) => t.startsWith('ARTEX'));
  if (artex) evidence.unshift(`User agent of ${artex}`);
  if (s.techniques.size) evidence.push(`Tried ${s.techniques.size} kinds of attack`);
  // An agent also runs wordlists, so many misses do not speak against one when
  // it pauses to think, changes tools and varies its attacks.
  const agent = (followed.length >= 3 && s.thinks >= 5) || (s.thinks >= 10 && tools.length >= 2 && s.techniques.size >= 3);
  if (artex) verdict = 'Probably Artex';
  else if (agent) verdict = 'AI agent, or somebody by hand';
  else if (followed.length >= 3) verdict = 'Script that follows clues';
  else if (s.requests >= 50 && missShare > 0.6) verdict = 'Wordlist scan';
  else if (followed.length) verdict = 'Took bait';
  else if (s.requests < 10) verdict = 'Too little to tell';
  else verdict = 'Looking around';
  return { verdict, evidence };
}
