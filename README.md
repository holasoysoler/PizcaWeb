# Archivo CTI — Honeypot pizca.me

Rama **auto-generada** por GitHub Actions (`.github/workflows/cti-report.yml`).
No forma parte de la landing ni se despliega en producción (`main`).

- `latest.md` / `latest.json`: último informe generado (7 días por defecto).
- `archive/<YYYY>/`: histórico diario en Markdown y JSON (`TLP:CLEAR`).

**Privacidad:** las IPs van enmascaradas (`/24`) y los identificadores son hashes
salados (`source_id`) para correlación interna. Nunca uses los rangos `/24` como
bloqueos de firewall.
