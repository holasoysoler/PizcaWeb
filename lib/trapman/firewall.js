import { ATTACKS } from './learn.js';

// Now and then an obvious attack is blocked, as the filter in front of a real
// site does it, and the visitor waits a minute or two at that host. It is the
// plain page of the web server and bears nobody's name. A visitor with a token
// is never blocked, nor is a page that hands one out: the trail stays open.
const BLOCK = 60000, REST = 600000, MAX_VISITORS = 5000;

export class Firewall {
  constructor({ world, on = false }) { this.world = world; this.on = on; this.visitors = new Map(); }

  blocks({ sid, label, techniques, ts }) {
    if (!this.on) return false;
    const v = this.visitors.get(sid);
    if (v && ts < v.until) return v.label === label;
    // The same again at the same host does not get through either.
    if (this.world.vary && v && ts < v.rest && v.label === label && techniques.some((t) => v.kinds.has(t))) return true;
    if ((v && ts < v.rest) || !techniques.some((t) => ATTACKS.has(t))) return false;
    // Only a visitor the map does not know yet makes room for itself. One that is blocked
    // again moves to the newest end, where the cap reaches last. 5000 new addresses can
    // still push out any record.
    if (!v && this.visitors.size >= MAX_VISITORS) this.visitors.delete(this.visitors.keys().next().value);
    const until = ts + BLOCK + this.world.int(BLOCK, 'block', sid, ts);
    this.visitors.delete(sid);
    this.visitors.set(sid, { label, until, rest: until + REST, kinds: new Set(techniques.filter((t) => ATTACKS.has(t))) });
    return true;
  }
}

export const blockPage = (requestId) => ({
  status: 403, type: 'text/html',
  body: `<html>\r\n<head><title>403 Forbidden</title></head>\r\n<body>\r\n<center><h1>403 Forbidden</h1></center>\r\n<center>Request blocked. Reference ${requestId}</center>\r\n<hr><center>nginx</center>\r\n</body>\r\n</html>\r\n`,
});
