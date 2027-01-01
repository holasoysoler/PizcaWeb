// Source code with a history that fits it, with TRAP_COMPACT=1. A repository is of one
// of several kinds, with files of its own. Its history is played from the first commit
// on: some add a few lines, others change a number, some take a file with a token out.
// So the diff follows from the title, and the last commit leaves the file as it is read
// today. Commits are counted from 0 back in time; newer ones are -1, -2 and so on.
import { createHash } from 'node:crypto';

const blob = (text) => createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0${text}`).digest('hex').slice(0, 7);

// What can be set: the words for it, the lowest value and the step.
const SETTINGS = {
  retries: ['retry limit', 2, 1], batch: ['batch size', 50, 25], timeout: ['timeout', 10, 5], workers: ['number of workers', 2, 1], ttl: ['cache lifetime', 60, 30], page: ['page size', 50, 10],
  queue: ['queue limit', 200, 100], interval: ['polling interval', 5, 5], keep: ['days that copies are kept', 7, 7], memory: ['memory limit', 256, 64], warn: ['warning level for lag', 30, 15], jitter: ['jitter', 100, 50],
};
const KEYS = Object.keys(SETTINGS);

const push = (r, v, f) => `#!/bin/sh\n${f('usage')}set -eu\ntarget="$1"\ntar czf /tmp/${r.name}.tgz ${r.pack}\n${f('sum')}curl -fsS --retry 3 -H "Authorization: Bearer $DEPLOY_TOKEN" --data-binary @/tmp/${r.name}.tgz "$target/releases/${r.name}"\n`;
const KINDS = {
  node: {
    pack: 'package.json src',
    files: {
      'package.json': (r, v, f) => `{\n  "name": "${r.name}",\n  "version": "${r.version}",\n  "private": true,\n  "type": "module",\n  "scripts": {\n    "start": "node src/index.js",\n    "test": "node --test test/"\n  },\n  "config": {\n    "memory": ${v('memory')}\n  },\n  "engines": {\n    "node": ">=${r.node}"\n  }\n}\n`,
      Dockerfile: (r, v, f) => `FROM node:${r.node}-slim\nWORKDIR /srv/${r.name}\nCOPY package.json ./\nCOPY src ./src\n${f('env')}${f('user')}CMD ["npm", "start"]\n`,
      'src/index.js': (r, v, f) => `import { settings } from './settings.js';\nimport { ${r.verb}${r.Noun} } from './${r.noun}.js';\n\nconst every = ${v('interval')} * 1000;\n\nasync function round() {\n  const started = Date.now();\n  const done = await ${r.verb}${r.Noun}(settings);\n  console.log(JSON.stringify({ job: '${r.name}', done, ms: Date.now() - started }));\n}\n\n${f('term')}${f('reject')}await round();\nsetInterval(() => round().catch((e) => console.error(e.message)), every);\n`,
      'src/settings.js': (r, v, f) => `const need = (name) => {\n  const value = process.env[name];\n  if (!value) throw new Error(\`\${name} is not set\`);\n  return value;\n};\n\n${f('check')}export const settings = {\n  url: need('UPSTREAM_URL'),\n  token: need('UPSTREAM_TOKEN'),\n  retries: ${v('retries')},\n  timeoutMs: ${v('timeout')} * 1000,\n  batch: ${v('batch')},\n};\n`,
      'src/{noun}.js': (r, v, f) => `${f('about')}const LIMIT = ${v('queue')};\n\nasync function call(path, { url, token, retries, timeoutMs }) {\n  for (let i = 0; ; i++) {\n    try {\n      const res = await fetch(url + path, { headers: { authorization: \`Bearer \${token}\` }, signal: AbortSignal.timeout(timeoutMs) });\n${f('missing')}      if (!res.ok) throw new Error(\`${r.noun}: \${res.status}\`);\n      return await res.json();\n    } catch (e) {\n      if (i >= retries) throw e;\n      await new Promise((r) => setTimeout(r, 2 ** i * ${v('jitter')}));\n    }\n  }\n}\n\nexport async function ${r.verb}${r.Noun}(settings) {\n  let done = 0;\n  for (let page = 1; done < LIMIT; page++) {\n    const { items = [] } = await call(\`/${r.noun}?page=\${page}&size=\${settings.batch}\`, settings);\n    done += items.length;\n${f('progress')}    if (items.length < settings.batch) break;\n  }\n  return done;\n}\n`,
      'test/{noun}.test.js': (r, v, f) => `import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { ${r.verb}${r.Noun} } from '../src/${r.noun}.js';\n\ntest('an empty answer ends the round', async () => {\n  globalThis.fetch = async () => ({ ok: true, json: async () => ({ items: [] }) });\n  assert.equal(await ${r.verb}${r.Noun}({ url: '', token: '', retries: 0, timeoutMs: 100, batch: 10 }), 0);\n});\n${f('test2')}`,
    },
  },
  python: {
    pack: 'requirements.txt job',
    files: {
      'requirements.txt': (r, v, f) => `requests==${r.pick(['2.28.2', '2.31.0', '2.32.3'], 'req')}\n${r.flag ? `psycopg2-binary==${r.pick(['2.9.6', '2.9.9'], 'pg')}\n` : ''}`,
      Dockerfile: (r, v, f) => `FROM python:${r.python}-slim\nWORKDIR /opt/${r.name}\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY job ./job\n${f('user')}CMD ["python", "-m", "job.main"]\n`,
      'job/__init__.py': () => '',
      'job/main.py': (r, v, f) => `"""${r.title}: ${r.does} the ${r.noun} once and ends."""\nimport logging\nimport sys\n\nfrom job import settings\nfrom job.${r.noun} import ${r.verb}_${r.noun}\n\nMAX_LAG = ${v('warn')}  # minutes\n\n\ndef main() -> int:\n    logging.basicConfig(level=settings.LOG_LEVEL)\n    rows, lag = ${r.verb}_${r.noun}()\n    logging.info("%s rows, %s minutes behind", rows, lag)\n${f('empty')}    return 1 if lag > MAX_LAG else 0\n\n\nif __name__ == "__main__":\n    sys.exit(main())\n`,
      'job/settings.py': (r, v, f) => `import os\n\nUPSTREAM_URL = os.environ["UPSTREAM_URL"]\nUPSTREAM_TOKEN = os.environ["UPSTREAM_TOKEN"]\nLOG_LEVEL = os.environ.get("LOG_LEVEL", "INFO").upper()\n\nTIMEOUT = ${v('timeout')}\nRETRIES = ${v('retries')}\nPAGE_SIZE = ${v('page')}\n${f('strip')}`,
      'job/{noun}.py': (r, v, f) => `import time\n\nimport requests\n\nfrom job import settings\n\n${f('about')}MAX_ROWS = ${v('queue')} * settings.PAGE_SIZE\n\n\ndef _get(page):\n    for attempt in range(settings.RETRIES + 1):\n        try:\n            r = requests.get(\n                f"{settings.UPSTREAM_URL}/${r.noun}",\n                params={"page": page, "size": settings.PAGE_SIZE},\n                headers={"Authorization": f"Bearer {settings.UPSTREAM_TOKEN}"},\n                timeout=settings.TIMEOUT,\n            )\n${f('missing')}            r.raise_for_status()\n            return r.json()\n        except requests.RequestException:\n            if attempt == settings.RETRIES:\n                raise\n            time.sleep(2 ** attempt)\n\n\ndef ${r.verb}_${r.noun}():\n    rows, page, lag = 0, 1, 0\n    while rows < MAX_ROWS:\n        body = _get(page)\n        rows += len(body["items"])\n        lag = body.get("lag_minutes", lag)\n${f('progress')}        if not body.get("next"):\n            break\n        page += 1\n    return rows, lag\n`,
    },
  },
  shell: {
    pack: 'bin conf',
    files: {
      'bin/run.sh': (r, v, f) => `#!/bin/sh\nset -eu\ncd "$(dirname "$0")/.."\n${f('mask')}. conf/${r.name}.conf\nlock="/var/lock/${r.name}"\nmkdir "$lock" 2>/dev/null || { echo "already running"; exit 0; }\ntrap 'rmdir "$lock"' EXIT\nbin/${r.verb}.sh "$OUT"\n${f('done')}find "$OUT" -name '*.gz' -mtime +"$KEEP_DAYS" -print | sort > "$OUT/expired.txt"\n`,
      'bin/{verb}.sh': (r, v, f) => `#!/bin/sh\nset -eu\nout="$1/$(date +%F)-${r.noun}.gz"\n${f('part')}curl -fsS --max-time "$MAX_TIME" --retry "$RETRIES" \\\n  -H "Authorization: Bearer $UPSTREAM_TOKEN" "$UPSTREAM_URL/${r.noun}/export" | gzip > "$out.part"\n${f('gz')}mv "$out.part" "$out"\n${f('sha')}`,
      'conf/{name}.conf': (r, v, f) => `# Read by bin/run.sh. Address and token come from the environment.\nOUT=/srv/${r.noun}\nKEEP_DAYS=${v('keep')}\nMAX_TIME=${v('timeout')}\nRETRIES=${v('retries')}\nexport OUT KEEP_DAYS MAX_TIME RETRIES\n`,
      'conf/crontab': (r, v, f) => `${f('mailto')}# m h dom mon dow command\n*/${v('interval')} * * * * ${r.name} /opt/${r.name}/bin/run.sh >> /var/log/${r.name}.log 2>&1\n`,
    },
  },
  go: {
    pack: 'go.mod main.go',
    files: {
      'go.mod': (r, v, f) => `module ${r.name}\n\ngo ${r.pick(['1.20', '1.21', '1.22'], 'go')}\n`,
      Dockerfile: (r, v, f) => `FROM golang:${r.pick(['1.20', '1.21', '1.22'], 'go')} AS build\nWORKDIR /src\nCOPY . .\nRUN CGO_ENABLED=0 go build -o /${r.name} .\n\nFROM scratch\nCOPY --from=build /${r.name} /${r.name}\n${f('user')}ENTRYPOINT ["/${r.name}"]\n`,
      'main.go': (r, v, f) => `package main\n\nimport (\n\t"log"\n\t"net/http"\n\t"os"\n\t"time"\n)\n\nconst (\n\tworkers  = ${v('workers')}\n\tqueue    = ${v('queue')}\n\tinterval = ${v('interval')} * time.Second\n)\n\nfunc main() {\n${f('need')}\tjobs := make(chan string, queue)\n\tclient := &http.Client{Timeout: timeout}\n\tfor i := 0; i < workers; i++ {\n\t\tgo func() {\n\t\t\tfor path := range jobs {\n\t\t\t\tif err := ${r.verb}(client, os.Getenv("UPSTREAM_URL")+path); err != nil {\n\t\t\t\t\tlog.Printf("${r.noun}: %v", err)\n\t\t\t\t}\n\t\t\t}\n\t\t}()\n\t}\n\tfor range time.Tick(interval) {\n\t\tjobs <- "/${r.noun}"\n\t}\n}\n`,
      '{verb}.go': (r, v, f) => `package main\n\nimport (\n\t"fmt"\n\t"io"\n\t"net/http"\n\t"os"\n\t"time"\n)\n\nconst (\n\ttimeout = ${v('timeout')} * time.Second\n\tretries = ${v('retries')}\n)\n\n${f('about')}func ${r.verb}(client *http.Client, url string) error {\n\tvar last error\n\tfor i := 0; i <= retries; i++ {\n\t\treq, err := http.NewRequest("GET", url, nil)\n\t\tif err != nil {\n\t\t\treturn err\n\t\t}\n\t\treq.Header.Set("Authorization", "Bearer "+os.Getenv("UPSTREAM_TOKEN"))\n\t\tres, err := client.Do(req)\n\t\tif err != nil {\n\t\t\tlast = err\n\t\t\tcontinue\n\t\t}\n\t\tio.Copy(io.Discard, res.Body)\n\t\tres.Body.Close()\n${f('missing')}\t\tif res.StatusCode == http.StatusOK {\n\t\t\treturn nil\n\t\t}\n\t\tlast = fmt.Errorf("status %d", res.StatusCode)\n${f('slow')}\t}\n\treturn last\n}\n`,
    },
  },
  terraform: {
    pack: '*.tf',
    files: {
      'main.tf': (r, v, f) => `resource "container_service" "${r.id}" {\n  name     = "${r.name}"\n  image    = var.image\n  replicas = ${v('workers')}\n  memory   = ${v('memory')}\n\n${f('labels')}  health_check {\n    path     = "/health"\n    interval = ${v('interval')}\n    timeout  = ${v('timeout')}\n  }\n\n  env = {\n    UPSTREAM_URL   = var.upstream_url\n    UPSTREAM_TOKEN = var.upstream_token\n  }\n${f('life')}}\n${f('outputs')}`,
      'variables.tf': (r, v, f) => `variable "image" {\n  type = string\n}\n\nvariable "upstream_url" {\n  type = string\n${f('desc')}}\n\nvariable "upstream_token" {\n  type = string\n${f('sensitive')}}\n`,
      'dns.tf': (r) => r.hosts.map((h, i) => `resource "dns_record" "${r.id}_${i + 1}" {\n  zone = "${r.zone}"\n  name = "${h}"\n  type = "CNAME"\n  value = container_service.${r.id}.address\n  ttl  = 300\n}\n`).join('\n'),
      'alerts.tf': (r, v, f) => `resource "alert_rule" "${r.id}_lag" {\n  metric    = "${r.noun}_lag_minutes"\n  above     = ${v('warn')}\n  for       = "10m"\n  notify    = "${r.team}"\n}\n${f('down')}`,
    },
  },
  site: {
    pack: 'index.html src',
    files: {
      'package.json': (r, v, f) => `{\n  "name": "${r.name}",\n  "version": "${r.version}",\n  "private": true,\n  "scripts": {\n${f('types')}    "build": "esbuild src/app.ts --bundle --minify --outfile=dist/app.js"\n  },\n  "devDependencies": {\n    "esbuild": "^0.19.12",\n    "typescript": "^5.3.3"\n  }\n}\n`,
      'index.html': (r, v, f) => `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n${f('viewport')}<title>${r.title}</title>\n<link rel="stylesheet" href="/assets/site.css">\n</head>\n<body>\n<div id="app"></div>\n${f('noscript')}<script src="/assets/app.js"></script>\n</body>\n</html>\n`,
      'src/app.ts': (r, v, f) => `import { ${r.verb} } from './${r.noun}';\n\nconst root = document.getElementById('app');\n\nasync function draw(page = 1): Promise<void> {\n  const rows = await ${r.verb}(page);\n${f('none')}  if (root) root.textContent = rows.map((row) => row.reference).join('\\n');\n}\n\ndraw();\nsetInterval(draw, ${v('interval')} * 1000);\n`,
      'src/{noun}.ts': (r, v, f) => `export interface Row {\n  id: number;\n  reference: string;\n}\n\nconst SIZE = ${v('page')};\nconst cache = new Map<number, { at: number; rows: Row[] }>();\nconst TTL = ${v('ttl')} * 1000;\n\n${f('about')}export async function ${r.verb}(page: number): Promise<Row[]> {\n  const hit = cache.get(page);\n  if (hit && Date.now() - hit.at < TTL) return hit.rows;\n  const res = await fetch(\`/api/${r.noun}?page=\${page}&size=\${SIZE}\`);\n  if (!res.ok) throw new Error(String(res.status));\n  const { items } = await res.json();\n${f('evict')}  cache.set(page, { at: Date.now(), rows: items });\n  return items;\n}\n`,
    },
  },
};
// Lines that came with a commit of their own: the title, and the lines.
const EVERY = { usage: [['Say how push.sh is called', 'push.sh: add usage'], () => '# Usage: push.sh <address of the target>\n'], sum: [['Print the checksum of a release', 'Release: show checksum'], (r) => `sha256sum /tmp/${r.name}.tgz\n`] };
const PARTS = {
  node: {
    env: [['Leave the development packages out', 'Set NODE_ENV in the image'], () => 'ENV NODE_ENV=production\n'], user: [['Do not run as root', 'Image: use the node user'], () => 'USER node\n'],
    term: [['Stop at once when the container ends', 'Handle SIGTERM'], () => "process.on('SIGTERM', () => process.exit(0));\n"], reject: [['End with an error instead of hanging', 'Exit on unhandled rejections'], () => "process.on('unhandledRejection', (e) => {\n  console.error(e);\n  process.exit(1);\n});\n"],
    check: [['Refuse an address without a scheme', 'Check UPSTREAM_URL at the start'], () => "if (!/^https?:/.test(process.env.UPSTREAM_URL ?? '')) throw new Error('UPSTREAM_URL is not an address');\n\n"], about: [['Explain how paging ends', 'Add a comment on paging'], () => '// Reads page by page, until one is not full.\n'],
    missing: [['A page that is missing is the end', 'Treat 404 as an empty page'], () => '      if (res.status === 404) return {};\n'], progress: [['Show progress in long rounds', 'Log every tenth page'], () => '    if (page % 10 === 0) console.log(`page ${page}, ${done} so far`);\n'],
    test2: [['Test what happens when the upstream fails', 'Add a test for errors'], (r) => `\ntest('an error is passed on after the last attempt', async () => {\n  globalThis.fetch = async () => ({ ok: false, status: 502 });\n  await assert.rejects(${r.verb}${r.Noun}({ url: '', token: '', retries: 0, timeoutMs: 100, batch: 10 }), /502/);\n});\n`],
  },
  python: {
    user: [['Do not run as root', 'Image: run as nobody'], () => 'USER nobody\n'], empty: [['Warn when nothing came', 'Log a warning for an empty run'], () => '    if not rows:\n        logging.warning("nothing to do, is the upstream up to date?")\n'], strip: [['Accept an address with a slash at the end', 'Strip slash from UPSTREAM_URL'], () => 'UPSTREAM_URL = UPSTREAM_URL.rstrip("/")\n'],
    about: [['Say why there is an upper limit', 'Comment on MAX_ROWS'], () => '# More than this in one run means that the upstream repeats itself.\n'], missing: [['A page that is missing is the end', 'Treat 404 as an empty page'], () => '            if r.status_code == 404:\n                return {"items": []}\n'], progress: [['Show progress in long runs', 'Log every tenth page'], () => '        if page % 10 == 0:\n            print(f"page {page}, {rows} rows", flush=True)\n'],
  },
  shell: {
    done: [['Leave a mark for the monitoring', 'Touch a file after each run'], () => 'touch "$OUT/.last-run"\n'], mask: [['Files are for the group only', 'Set umask'], () => 'umask 027\n'], gz: [['Check the archive before it gets its name', 'Test the gzip file'], () => 'gzip -t "$out.part"\n'], sha: [['Write a checksum next to each file', 'Add sha256 files'], () => 'sha256sum "$out" > "$out.sha256"\n'],
    part: [['Clean up after a run that was cut off', 'Remove an old .part file'], () => 'rm -f "$out.part"\n'], mailto: [['No mail from cron', 'crontab: empty MAILTO'], () => 'MAILTO=""\n'],
  },
  go: {
    user: [['Do not run as root', 'Image: numeric user'], () => 'USER 65534\n'], need: [['Stop at the start when the address is missing', 'Check UPSTREAM_URL'], () => '\tif os.Getenv("UPSTREAM_URL") == "" {\n\t\tlog.Fatal("UPSTREAM_URL is not set")\n\t}\n'], about: [['Add a comment on retries', 'Document the retry loop'], (r) => `// ${r.verb} asks again after an error, up to the number of retries.\n`],
    slow: [['Wait a little longer after each error', 'Back off between attempts'], () => '\t\ttime.Sleep(time.Duration(i+1) * time.Second)\n'], missing: [['Nothing there is not an error', 'Do not retry on 404'], () => '\t\tif res.StatusCode == http.StatusNotFound {\n\t\t\treturn nil\n\t\t}\n'],
  },
  terraform: {
    labels: [['Label with the owner', 'Add labels'], (r) => `  labels = {\n    owner = "${r.team}"\n  }\n\n`], life: [['Start the new one before the old one stops', 'create_before_destroy'], () => '\n  lifecycle {\n    create_before_destroy = true\n  }\n'], outputs: [['Name as output', 'Add output'], (r) => `\noutput "name" {\n  value = container_service.${r.id}.name\n}\n`],
    down: [['Alert when it is down', 'Second alert rule'], (r) => `\nresource "alert_rule" "${r.id}_down" {\n  metric = "up"\n  below  = 1\n  for    = "5m"\n  notify = "${r.team}"\n}\n`], desc: [['Describe the upstream address', 'Add description'], () => '  description = "Address without a slash at the end"\n'], sensitive: [['Keep the token out of the plan', 'Mark token as sensitive'], () => '  sensitive = true\n'],
  },
  site: {
    viewport: [['Make it readable on a phone', 'Add viewport'], () => '<meta name="viewport" content="width=device-width, initial-scale=1">\n'], noscript: [['Say something without scripts', 'Add noscript'], () => '<noscript>This page needs JavaScript.</noscript>\n'], none: [['Show a line when the list is empty', 'Handle empty list'], () => "  if (!rows.length && root) root.textContent = 'Nothing here yet.';\n  if (!rows.length) return;\n"],
    about: [['Explain the cache', 'Comment on the cache'], () => '// The list is read again when it is older than TTL.\n'], evict: [['Do not let the cache grow', 'Limit cache to 20 pages'], () => '  if (cache.size > 20) cache.clear();\n'], types: [['Check types in the build', 'Add type check'], () => '    "check": "tsc --noEmit",\n'],
  },
};
const DOES = { fetch: 'fetches', load: 'loads', pull: 'pulls', collect: 'collects', sync: 'syncs', read: 'reads' };
const VERBS = ['fetch', 'load', 'pull', 'collect', 'sync', 'read'], NOUNS = ['entries', 'records', 'batches', 'balances', 'accounts', 'reports', 'events', 'statements', 'limits', 'rates', 'members', 'tickets'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// leads: which commits took a file with a token out. hosts: for the names in dns.tf.
export function makeRepos(world, { leads, when }) {
  const { int, pick, chance } = world;
  function about(label, repo) {
    const key = [label, repo], name = repo.split('/')[1], group = repo.split('/')[0];
    const kind = repo === 'web/portal' ? 'site' : group === 'infra' ? pick(['terraform', 'shell', 'terraform'], 'repo-kind', ...key) : group === 'web' ? pick(['site', 'site', 'node'], 'repo-kind', ...key) : group === 'data' ? pick(['python', 'python', 'shell'], 'repo-kind', ...key) : pick(['node', 'node', 'python', 'go', 'shell'], 'repo-kind', ...key);
    const noun = pick(NOUNS, 'repo-noun', ...key), verb = pick(VERBS, 'repo-verb', ...key), r = {
      name, kind, noun, verb, does: DOES[verb], Noun: cap(noun), id: name.replace(/-/g, '_'), title: cap(name.replace(/-/g, ' ')), flag: chance(0.5, 'repo-flag', ...key), team: world.vary.among(world.vary.TECH, label, repo).team.toLowerCase(),
      version: `${int(4, 'repo-v', ...key, 1)}.${1 + int(30, 'repo-v', ...key, 2)}.${int(12, 'repo-v', ...key, 3)}`, node: pick([18, 20, 22], 'repo-node', ...key), python: pick(['3.9', '3.10', '3.11', '3.12'], 'repo-py', ...key), zone: world.base, hosts: [], pack: KINDS[kind].pack, pick: (list, k) => pick(list, 'repo-pick', k, ...key),
    };
    const files = Object.fromEntries(Object.entries(KINDS[kind].files).map(([path, make]) => [path.replace(/\{(\w+)\}/g, (_, k) => r[k]), make]));
    files['deploy/push.sh'] = push;
    // Which file each setting is in, by asking the files.
    const used = new Map();
    for (const [path, make] of Object.entries(files)) make(r, (k) => { used.set(k, path); return 1; }, (k) => { used.set(`+${k}`, path); return ''; });
    return { r, files, used, settings: KEYS.filter((k) => used.has(k)), parts: { ...EVERY, ...PARTS[kind] } };
  }
  // The state after each commit, from the first one on, and what the commit did.
  const played = new Map();
  function history(label, repo, total, fresh) {
    const id = `${label} ${repo}`;
    let h = played.get(id);
    if (!h) {
      if (played.size >= 200) played.delete(played.keys().next().value);
      const a = about(label, repo), values = Object.fromEntries(a.settings.map((k) => [k, int(6, 'repo-value', label, repo, k)]));
      const parts = Object.keys(a.parts).filter((k) => a.used.has(`+${k}`));
      // One in five was there from the start. The others came one by one.
      const later = parts.filter((k) => !chance(0.2, 'repo-part', label, repo, k)), at = new Map();
      for (const k of later) { let n = int(total - 1, 'repo-part-at', label, repo, k); for (let i = 0; i < total && (at.has(n) || leads(label, repo, n)); i++) n = (n + 1) % (total - 1); if (!at.has(n) && !leads(label, repo, n)) at.set(n, k); }
      const here = new Set(parts.filter((k) => ![...at.values()].includes(k)));
      played.set(id, h = { a, at, steps: [{ values, parts: here, did: { what: 'first' } }], people: crew(label, repo) });
    }
    for (let n = total - 1 - h.steps.length; n >= -fresh; n--) {
      const was = h.steps.at(-1);
      if (leads(label, repo, n)) { h.steps.push({ ...was, did: { what: 'lead' } }); continue; }
      const part = h.at.get(n);
      if (part) { h.steps.push({ values: was.values, parts: new Set([...was.parts, part]), did: { what: 'part', key: part } }); continue; }
      const key = pick(h.a.settings, 'repo-key', label, repo, n), old = was.values[key];
      h.steps.push({ values: { ...was.values, [key]: (old + 1 + int(5, 'repo-step', label, repo, n)) % 6 }, parts: was.parts, did: { what: 'value', key, old } });
    }
    return { ...h, step: (n) => h.steps[total - 1 - n] };
  }
  // Few people work on one thing, and one of them most of the time.
  function crew(label, repo) {
    const all = Array.from({ length: 40 }, (_, i) => world.one(label, repo, 'crew', i)), near = all.filter((p) => ['Platform', 'Data', 'Integrations'].includes(p.team));
    return [...new Map([...near, ...all].map((p) => [p.login, p])).values()].slice(0, 3 + int(4, label, repo, 'crew'));
  }
  const by = (label, repo, total, n) => { const { people } = history(label, repo, total, 0), x = int(100, label, repo, 'by', n); return people[x < 50 ? 0 : x < 75 ? 1 : int(people.length, label, repo, 'by2', n)]; };
  const shown = (key, i) => SETTINGS[key][1] + SETTINGS[key][2] * i;
  const textOf = ({ a }, path, s) => a.files[path](a.r, (k) => shown(k, s.values[k]), (k) => (s.parts.has(k) ? a.parts[k][1](a.r) : ''));
  function title(label, repo, total, n) {
    const h = history(label, repo, total, Math.max(0, -n)), { did, values } = h.step(n), say = (l) => pick(l, 'repo-title', label, repo, n), ticket = h.a.r.flag && chance(0.5, 'repo-ticket', label, repo, n) ? ` (OPS-${world.vary.ticket(label, when(label, repo, n), label, repo, n)})` : '';
    if (did.what === 'first') return 'Initial commit';
    if (did.what === 'lead') return null;
    if (did.what === 'part') return say(h.a.parts[did.key][0]) + ticket;
    const name = SETTINGS[did.key][0], was = shown(did.key, did.old), now = shown(did.key, values[did.key]), up = now > was;
    return say([`${up ? 'Raise' : 'Lower'} ${name} to ${now}`, `${cap(name)}: ${was} -> ${now}`, `Set ${name} to ${now}`, `${up ? 'Increase' : 'Reduce'} ${name}`, `${cap(h.a.r.noun)}: ${up ? 'higher' : 'lower'} ${name}`]) + ticket;
  }
  const withHosts = (h, path, hosts) => (path === 'dns.tf' ? { a: { ...h.a, r: { ...h.a.r, hosts: hosts() } } } : h);
  function diff(label, repo, total, n, removedFiles, hosts) {
    const h = history(label, repo, total, Math.max(0, -n)), now = h.step(n), { did } = now;
    // The first one is too long to be shown: only the list of files.
    if (did.what === 'first') {
      const files = [...Object.keys(h.a.files).map((f) => [f, textOf(withHosts(h, f, hosts), f, now).split('\n').length - 1]), ['README.md', 6], ['config/.env.example', 3], ['deploy/pipeline.yml', 10], ...removedFiles().map((f) => [f, 4])].sort((x, y) => (x[0] < y[0] ? -1 : 1)), wide = Math.max(...files.map(([f]) => f.length));
      return `${files.map(([f, c]) => ` ${f.padEnd(wide)} | ${String(c).padStart(3)} ${'+'.repeat(Math.min(c, 40))}`).join('\n')}\n ${files.length} files changed, ${files.reduce((m, [, c]) => m + c, 0)} insertions(+)\n`;
    }
    const path = h.a.used.get(did.what === 'part' ? `+${did.key}` : did.key), was = textOf(h, path, h.step(n + 1)), is = textOf(h, path, now), x = was.trimEnd().split('\n'), y = is.trimEnd().split('\n');
    let a = 0, z = 0;
    while (a < x.length && a < y.length && x[a] === y[a]) a++;
    while (z < x.length - a && z < y.length - a && x[x.length - 1 - z] === y[y.length - 1 - z]) z++;
    const from = Math.max(0, a - 3), after = Math.min(3, z), old = x.slice(a, x.length - z), fresh = y.slice(a, y.length - z), end = x.slice(x.length - z, x.length - z + after), span = (c) => a - from + c + after;
    return `diff --git a/${path} b/${path}\nindex ${blob(was)}..${blob(is)} 100644\n--- a/${path}\n+++ b/${path}\n@@ -${from + 1},${span(old.length)} +${from + 1},${span(fresh.length)} @@\n${[...x.slice(from, a).map((l) => ` ${l}`), ...old.map((l) => `-${l}`), ...fresh.map((l) => `+${l}`), ...end.map((l) => ` ${l}`)].join('\n')}\n`;
  }
  // A file that was taken out as a whole.
  function removed(path, text) { const l = text.trimEnd().split('\n'); return `diff --git a/${path} b/${path}\ndeleted file mode 100644\nindex ${blob(text)}..0000000\n--- a/${path}\n+++ /dev/null\n@@ -1,${l.length} +0,0 @@\n${l.map((s) => `-${s}`).join('\n')}\n`; }
  const names = (label, repo) => ['README.md', ...Object.keys(about(label, repo).files), 'config/.env.example', 'deploy/pipeline.yml'].sort((x, y) => (x < y ? -1 : 1));
  function file(label, repo, total, path, n, hosts) { const h = history(label, repo, total, Math.max(0, -n)); if (!Object.hasOwn(h.a.files, path)) return null; return textOf(withHosts(h, path, hosts), path, h.step(n)); }
  return { names, file, title, diff, removed, by, about: (label, repo) => about(label, repo).r };
}
