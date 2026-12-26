# Informe CTI — Honeypot pizca.me

> **TLP:CLEAR** — pizca.me honeypot

- **Generado:** 2026-12-26T13:39:53.936Z
- **Ventana analizada:** 2026-12-19T13:39:53.936Z → 2026-12-26T13:39:53.936Z UTC (168 h)
- **Fuente:** pizca.me honeypot

## Resumen ejecutivo

- Se registraron 72 capturas desde 2 fuentes únicas; 7 (9.7 %) encajan con perfil ARTEX y 2 fuentes alcanzaron score >= 60.
- El señuelo más golpeado fue other (29 impactos, 40.3 %), mientras la familia de cliente dominante fue "other" (48 sondas).
- Reúso confirmado de honeytokens: 2 callbacks/reintentos (indicio de que credenciales falsas fueron extraídas y usadas fuera de contexto).
- API Docker simulada: 2 peticiones contra endpoints Docker (2 fuentes con nombre de contenedor artex-poc/zz_artex); 5 eventos desviados a maze y 0 min de tarpit acumulado.

| Métrica | Valor |
| --- | --- |
| Capturas totales | 72 |
| Fuentes únicas (hash) | 2 |
| Sondas perfil ARTEX | 7 (9.7 %) |
| Fuentes de alto score (≥ 60) | 2 |
| Países observados | 1 (ES) |
| Impactos de honeytoken (canary) | 2 |
| Sondas a señuelos de secretos | 27 |
| Eventos en maze | 5 |
| Tiempo en tarpit (min) | 0 |

## Metodología y confianza

- **Puntuaciones heurísticas, no atribución:** el `score` (0–100) pondera marcadores de User-Agent, secuencia sonda baseline → secreto en <1 h, rotación de User-Agent y discordancias de cabeceras. Son pistas de correlación, no prueba de identidad.
- **Exclusión de investigación:** el escáner legítimo `artex-detector` queda excluido del scoring ARTEX (`score` 0, marcado `research`) y no recibe tarpit.
- **Privacidad por diseño:** nunca se almacenan IPs completas. Solo se guarda `ipHash` (SHA-256 salado con `HONEYPOT_SECRET`, usado como `source_id`) y `ipMasked` (`a.b.c.x`) para visualización.
- **Señuelos inertes:** ningún archivo `.env`/`.git`/credenciales es real y la API Docker es un simulador en memoria/Redis; nunca se ejecuta un comando real ni se conecta a un demonio Docker.
- **Cobertura de la ventana:** las métricas y tablas se calculan exclusivamente sobre los eventos conservados (hasta 2.000 recientes) dentro del intervalo indicado.

## Distribución por señuelo

| Señuelo | ID | Impactos | Cuota |
| --- | --- | --- | --- |
| other | `other` | 29 | 40.3 % |
| /.env | `env` | 13 | 18.1 % |
| login | `login` | 9 | 12.5 % |
| /.git/* | `git` | 5 | 6.9 % |
| maze | `maze` | 5 | 6.9 % |
| credentials.json | `creds` | 4 | 5.6 % |
| baseline probe | `baseline` | 3 | 4.2 % |
| canary callback | `canary` | 2 | 2.8 % |
| Docker API | `docker` | 2 | 2.8 % |

## Firmas de cliente (User-Agent)

| Etiqueta UA | Familia | Capturas | Fuentes distintas |
| --- | --- | --- | --- |
| `other` | other | 48 | 1 |
| `curl` | curl | 18 | 1 |
| `artex-recon` | ARTEX recon | 2 | 2 |
| `Docker-Client + zstd` | docker-client | 2 | 2 |
| `artex-i9` | ARTEX numbered | 1 | 1 |
| `python-http` | python | 1 | 1 |

## Actores y campañas sospechosas

| source_id | IP enmascarada | País | Sondas | Score máx (medio) | UAs | Flags | Última vez (UTC) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `2a036bbbb94a` | `185.210.18.x` | ES | 69 | 100 (22.8) | Docker-Client + zstd, artex-i9, artex-recon, curl, other | canary_reuse, identity_rotation, docker_poc, artex_ua, tarpit_trapped, maze_trapped | 2026-12-26T13:25:42.578Z |
| `0a5908b5c1dc` | `185.210.18.x` | ES | 3 | 100 (80) | Docker-Client + zstd, artex-recon, python-http | canary_reuse, identity_rotation, docker_poc, artex_ua, tarpit_trapped | 2026-12-26T12:36:01.771Z |

## Incidentes de honeytoken (reúso de canary)

| Fecha/Hora (UTC) | IP callback | País | User-Agent | Ruta | Detalle |
| --- | --- | --- | --- | --- | --- |
| 2026-12-26T12:38:12.310Z | `185.210.18.x` | ES | `curl` | `canary:14b22c57` | — |
| 2026-12-26T12:36:01.345Z | `185.210.18.x` | ES | `python-http` | `canary:f06e488b` | — |

## Actividad en API Docker simulada

| Fecha/Hora (UTC) | IP | Método | Ruta | Score | Detalle / comando |
| --- | --- | --- | --- | --- | --- |
| 2026-12-26T12:38:12.476Z | `185.210.18.x` | POST | `/v1.44/containers/create` | 85 | — |
| 2026-12-26T12:36:01.771Z | `185.210.18.x` | POST | `/v1.44/containers/create` | 85 | — |

## Tácticas y técnicas MITRE ATT&CK

| ID | Técnica | Táctica | Observaciones |
| --- | --- | --- | --- |
| `T1059` | Command and Scripting Interpreter | Execution | 2 eventos |
| `T1083` | File and Directory Discovery | Discovery | 10 eventos |
| `T1110` | Brute Force | Credential Access | 3 eventos |
| `T1213` | Data from Information Repositories | Collection | 5 eventos |
| `T1552.001` | Unsecured Credentials: Credentials In Files | Credential Access | 13 eventos |
| `T1595.002` | Active Scanning: Vulnerability Scanning | Reconnaissance | 3 eventos |
| `T1610` | Deploy Container | Execution | 2 eventos |

## Línea temporal diaria

| Fecha (UTC) | Sondas | ARTEX | Canary | Actividad |
| --- | --- | --- | --- | --- |
| 2026-12-26 | 72 | 7 | 2 | `████████████████████████` |

## Indicadores (IOCs) para correlación

**Etiquetas User-Agent observadas:**

`Docker-Client + zstd` · `artex-i9` · `artex-recon` · `curl` · `other` · `python-http`

**Rutas objetivo más sondeadas:**

`/.env` · `/` · `/.git/config` · `/etc/passwd` · `/.DS_Store` · `/.env.local` · `/.git/HEAD` · `/.svn/entries` · `/admin` · `/backup.zip` · `/c/test` · `/config.json` · `/credentials.json` · `/health` · `/internal-archive/`

**Rangos /24 referenciales (defanged, NO bloqueables):**

`185[.]210[.]18[.]0/24`

> **AVISO — NO USAR COMO LISTA DE BLOQUEO:** Las IPs enmascaradas representan rangos /24 (p. ej. 185[.]210[.]18[.]0/24), NO direcciones individuales, y NO deben usarse como entradas de bloqueo en firewalls: bloquear un rango /24 completo puede bloquear a usuarios legítimos que comparten ese rango. Los valores source_id son identificadores internos de correlación (hash SHA-256 salado con HONEYPOT_SECRET), no IPs bloqueables.
