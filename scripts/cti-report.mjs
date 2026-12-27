#!/usr/bin/env node
// Local CTI report generator: fetches JSON from /api/cti-report and renders Markdown locally
// so dated .md/.json pairs match byte-for-byte semantically and only one HTTP call is needed.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { renderCtiMarkdown } from '../lib/cti/report.mjs';

function parseArgs(argv) {
  const opts = {};
  const boolFlags = new Set(['latest', 'no-dated', 'help', 'exclude-self-test', 'organic']);
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) continue;
    let key = arg.slice(2);
    let val = null;
    const eq = key.indexOf('=');
    if (eq !== -1) { val = key.slice(eq + 1); key = key.slice(0, eq); }
    if (boolFlags.has(key)) { opts[key] = val !== null ? val !== 'false' : true; continue; }
    if (val === null) val = argv[++i];
    opts[key] = val;
  }
  return opts;
}

function tokenFromEnvFile() {
  try {
    const file = path.join(os.homedir(), '.config', 'pizca-honeypot.env');
    const txt = fs.readFileSync(file, 'utf8');
    const m = txt.match(/^\s*(?:export\s+)?HONEYPOT_ADMIN_TOKEN\s*=\s*(.+?)\s*$/m);
    if (!m) return '';
    return m[1].replace(/^(['"])(.*)\1$/, '$2').trim();
  } catch {
    return '';
  }
}

export async function main(argv = process.argv.slice(2)) {
  const opts = parseArgs(argv);
  if (opts.help) {
    console.log('Usage: node scripts/cti-report.mjs [--url https://www.pizca.me] [--token TOKEN] [--hours 168 | --days 7] [--lang es|en] [--format md|json|both] [--out reports] [--latest] [--no-dated] [--exclude-self-test | --organic]');
    return;
  }

  const baseUrl = String(opts.url || process.env.CTI_BASE_URL || 'https://www.pizca.me').replace(/\/+$/, '');
  const token = opts.token || process.env.HONEYPOT_ADMIN_TOKEN || tokenFromEnvFile();
  if (!token) {
    console.error('Error: falta el token de administración. Usa --token, HONEYPOT_ADMIN_TOKEN o ~/.config/pizca-honeypot.env.');
    process.exit(1);
  }

  let hours = 168;
  if (opts.days !== undefined && Number.isFinite(Number(opts.days)) && Number(opts.days) > 0) hours = Number(opts.days) * 24;
  else if (opts.hours !== undefined && Number.isFinite(Number(opts.hours)) && Number(opts.hours) > 0) hours = Number(opts.hours);
  hours = Math.min(720, Math.max(1, Math.round(hours)));

  const lang = opts.lang === 'en' ? 'en' : 'es';
  const format = ['md', 'json', 'both'].includes(opts.format) ? opts.format : 'both';
  const excludeSelfTest = Boolean(opts['exclude-self-test'] || opts.organic);
  const outDir = path.resolve(opts.out || 'reports');

  const endpoint = `${baseUrl}/api/cti-report?format=json&hours=${encodeURIComponent(hours)}&lang=${encodeURIComponent(lang)}${excludeSelfTest ? '&excludeSelfTest=1' : ''}`;
  let res;
  try {
    res = await fetch(endpoint, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } });
  } catch (err) {
    console.error(`Error de red al contactar ${endpoint}: ${err.message}`);
    process.exit(1);
  }

  if (res.status !== 200) {
    let hint = '';
    if (res.status === 401) hint = 'Token incorrecto (401): verifica HONEYPOT_ADMIN_TOKEN en Vercel y en tu fichero local.';
    else if (res.status === 403) hint = 'Acceso denegado (403): un checkpoint/protección de despliegue de Vercel puede estar desafiando la IP de origen; ejecútalo desde una IP que no esté desafiada.';
    else if (res.status === 503) hint = 'Token no configurado en el servidor (503): define HONEYPOT_ADMIN_TOKEN en las variables de entorno de Vercel.';
    else hint = `Respuesta inesperada HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`;
    console.error(hint);
    process.exit(1);
  }

  let data;
  try {
    data = await res.json();
  } catch {
    console.error('Error: la respuesta del servidor no es JSON válido.');
    process.exit(1);
  }
  if (!data || !data.meta || !data.summary) {
    console.error('Error: la respuesta JSON no tiene el formato de informe CTI esperado.');
    process.exit(1);
  }

  const md = renderCtiMarkdown(data);
  const iso = String(data.meta.generatedAt || new Date().toISOString());
  const stamp = `${iso.slice(0, 10)}_${iso.slice(11, 16).replace(':', '')}`;
  const writeLatest = Boolean(opts.latest) || Boolean(opts['no-dated']);
  const writeDated = !opts['no-dated'] || !writeLatest;

  fs.mkdirSync(outDir, { recursive: true });
  const written = [];
  const put = (name, content) => {
    const full = path.join(outDir, name);
    fs.writeFileSync(full, content, 'utf8');
    written.push(full);
  };

  if (format === 'md' || format === 'both') {
    if (writeDated) put(`cti-${stamp}.md`, md);
    if (writeLatest) put('latest.md', md);
  }
  if (format === 'json' || format === 'both') {
    const jsonTxt = JSON.stringify(data, null, 2) + '\n';
    if (writeDated) put(`cti-${stamp}.json`, jsonTxt);
    if (writeLatest) put('latest.json', jsonTxt);
  }

  const s = data.summary;
  console.log(`Informe CTI generado (ventana ${data.meta.windowHours} h, idioma ${data.meta.lang}, TLP:CLEAR)`);
  console.log(`  Capturas: ${s.probes} | Fuentes únicas: ${s.uniqueSources} | Canary: ${s.canaryHits} | ARTEX: ${s.artexPct} %`);
  if (excludeSelfTest) console.log(`  Filtro orgánico activo: ${data.meta.selfTestsExcluded || 0} pruebas propias excluidas.`);
  for (const f of written) console.log(`  Escrito: ${f}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(err => { console.error(err.message || String(err)); process.exit(1); });
}
