import { randomBytes } from 'node:crypto';

// The session cookie, as an ordinary web framework hands it out: another random
// value for every new session, kept when it comes back, replaced when it was
// made up. Nothing is stored: the value holds, disguised, the session it was
// given to. Used from another address it ties the two together, as a token does.
export function makeCookie(world) {
  // With tokens of their own, hosts have cookies of their own too: see tokens.js.
  if (world.tokens) return { issue: (sid, label) => world.tokens.issue(label, sid), read: world.tokens.session, mine: (pair) => !!world.tokens.session(pair) };
  const { hex, same } = world, name = `${world.brand()}_sid`, form = new RegExp(`(?:^|;\\s*)${name}=([0-9a-f]{12})([0-9a-f]{8})([0-9a-f]{20})(?:;|$)`);
  const flip = (value, salt) => ((parseInt(value, 16) ^ parseInt(hex(8, 'cookie-mask', salt), 16)) >>> 0).toString(16).padStart(8, '0');
  return {
    mine: (pair) => pair.startsWith(`${name}=`),
    issue(sid) {
      const salt = randomBytes(6).toString('hex'), body = flip(sid, salt);
      return `${name}=${salt}${body}${hex(20, 'cookie', salt, body)}; Path=/; HttpOnly; SameSite=Lax`;
    },
    // The session it was given to, or null when it is missing or not ours.
    read(header) {
      const m = form.exec(header || '');
      return m && same(m[3], hex(20, 'cookie', m[1], m[2])) ? flip(m[2], m[1]) : null;
    },
  };
}
