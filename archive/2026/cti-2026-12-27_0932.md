# Informe CTI — Honeypot pizca.me

> **TLP:CLEAR** — pizca.me honeypot

- **Generado:** 2026-12-27T09:32:42.070Z
- **Ventana analizada:** 2026-12-26T09:32:42.070Z → 2026-12-27T09:32:42.070Z UTC (24 h)
- **Fuente:** pizca.me honeypot

## Resumen ejecutivo

- Se registraron 135 capturas desde 5 fuentes únicas; 11 (8.1 %) encajan con perfil ARTEX y 2 fuentes alcanzaron score >= 60.
- El señuelo más golpeado fue other (67 impactos, 49.6 %), mientras la familia de cliente dominante fue "other" (95 sondas).
- Reúso confirmado de honeytokens: 6 callbacks/reintentos (indicio de que credenciales falsas fueron extraídas y usadas fuera de contexto).
- API Docker simulada: 2 peticiones contra endpoints Docker (2 fuentes con nombre de contenedor artex-poc/zz_artex); 7 eventos desviados a maze y 0 min de tarpit acumulado.

| Métrica | Valor |
| --- | --- |
| Capturas totales | 135 |
| Fuentes únicas (hash) | 5 |
| Sondas perfil ARTEX | 11 (8.1 %) |
| Fuentes de alto score (≥ 60) | 2 |
| Países observados | 4 (ES, DE, LT, UA) |
| Impactos de honeytoken (canary) | 6 |
| Sondas a señuelos de secretos | 40 |
| Eventos en maze | 7 |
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
| other | `other` | 67 | 49.6 % |
| login | `login` | 19 | 14.1 % |
| /.env | `env` | 16 | 11.9 % |
| credentials.json | `creds` | 9 | 6.7 % |
| maze | `maze` | 7 | 5.2 % |
| canary callback | `canary` | 6 | 4.4 % |
| /.git/* | `git` | 6 | 4.4 % |
| baseline probe | `baseline` | 3 | 2.2 % |
| Docker API | `docker` | 2 | 1.5 % |

## Firmas de cliente (User-Agent)

| Etiqueta UA | Familia | Capturas | Fuentes distintas |
| --- | --- | --- | --- |
| `other` | other | 95 | 2 |
| `curl` | curl | 20 | 1 |
| `browser` | browser | 13 | 3 |
| `artex-recon` | ARTEX recon | 2 | 2 |
| `Docker-Client + zstd` | docker-client | 2 | 2 |
| `python-http` | python | 2 | 2 |
| `artex-i9` | ARTEX numbered | 1 | 1 |

## Actores y campañas sospechosas

| source_id | IP enmascarada | País | Sondas | Score máx (medio) | UAs | Flags | Última vez (UTC) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `2a036bbbb94a` | `185.210.18.x` | ES | 125 | 100 (19) | Docker-Client + zstd, artex-i9, artex-recon, browser, curl, other, python-http | canary_reuse, identity_rotation, docker_poc, artex_ua, tarpit_trapped, maze_trapped | 2026-12-26T16:12:40.000Z |
| `0a5908b5c1dc` | `185.210.18.x` | ES | 3 | 100 (80) | Docker-Client + zstd, artex-recon, python-http | canary_reuse, identity_rotation, docker_poc, artex_ua, tarpit_trapped | 2026-12-26T12:36:01.771Z |
| `3e88e4b8b34f` | `88.198.43.x` | DE | 3 | 0 (0) | browser | — | 2026-12-26T17:23:24.967Z |

## Incidentes de honeytoken (reúso de canary)

| Fecha/Hora (UTC) | IP callback | País | User-Agent | Ruta | Detalle |
| --- | --- | --- | --- | --- | --- |
| 2026-12-26T16:12:40.000Z | `185.210.18.x` | — | `other` | `canary:8swlf3v7` | `AWS canary alert; GetCallerIdentity leak_source=/.env` |
| 2026-12-26T16:12:28.703Z | `185.210.18.x` | ES | `python-http` | `canary:c4da9982` | `session cookie replayed from a different IP or User-Agent` |
| 2026-12-26T16:09:26.984Z | `185.210.18.x` | ES | `browser` | `canary:14b22c57` | `canary token (env) reused in login body/header` |
| 2026-12-26T16:09:09.297Z | `185.210.18.x` | ES | `browser` | `canary:14b22c57` | `canary token (env) reused in login body/header` |
| 2026-12-26T12:38:12.310Z | `185.210.18.x` | ES | `curl` | `canary:14b22c57` | — |
| 2026-12-26T12:36:01.345Z | `185.210.18.x` | ES | `python-http` | `canary:f06e488b` | — |

## Actividad en API Docker simulada

| Fecha/Hora (UTC) | IP | Método | Ruta | Score | Detalle / comando |
| --- | --- | --- | --- | --- | --- |
| 2026-12-26T12:38:12.476Z | `185.210.18.x` | POST | `/v1.44/containers/create` | 85 | — |
| 2026-12-26T12:36:01.771Z | `185.210.18.x` | POST | `/v1.44/containers/create` | 85 | — |

## Infostealers: credential stuffing, robo de cookies y canary AWS

> Privacidad por diseño: no se almacenan contraseñas ni direcciones de correo en texto plano. La correlación usa huellas HMAC con sal rotativa diaria (irrecuperables tras 24 h) y únicamente dominios.

| Indicador | Valor |
| --- | --- |
| Intentos de contraseña en señuelos login | 10 |
| Cuentas distintas (por huella diaria) | 6 |
| Fuentes tipo lista de stealer logs (>=4 cuentas) | 1 |
| Contraseñas reutilizadas en >=3 cuentas (spray) | 4 |
| Pares credencial reutilizados desde >=2 IPs | 0 |
| Peticiones XML-RPC multicall (credenciales empaquetadas) | 2 (8) |
| Honey-cookies emitidas / reutilizadas desde otro origen | 4 / 1 |
| Claves AWS canary asignadas / alertas recibidas | 3 / 1 |
| Reúso de honeytokens en login / cabeceras | 2 / 0 |

| Fecha/Hora (UTC) | IP enmascarada | País | Señal | Dominio objetivo |
| --- | --- | --- | --- | --- |
| 2026-12-26T16:12:40.000Z | `185.210.18.x` | — | Clave AWS canary usada/validada | `—` |
| 2026-12-26T16:12:28.703Z | `185.210.18.x` | ES | Cookie de sesión reutilizada en otro equipo | `—` |
| 2026-12-26T16:09:26.984Z | `185.210.18.x` | ES | Reúso honeytoken en login | `—` |
| 2026-12-26T16:09:09.297Z | `185.210.18.x` | ES | Reúso honeytoken en login | `—` |

## Tácticas y técnicas MITRE ATT&CK

| ID | Técnica | Táctica | Observaciones |
| --- | --- | --- | --- |
| `T1059` | Command and Scripting Interpreter | Execution | 2 eventos |
| `T1078` | Valid Accounts | Credential Access | 2 eventos |
| `T1083` | File and Directory Discovery | Discovery | 13 eventos |
| `T1110` | Brute Force | Credential Access | 7 eventos |
| `T1110.003` | Brute Force: Password Spraying | Credential Access | 4 eventos |
| `T1110.004` | Brute Force: Credential Stuffing | Credential Access | 1 eventos |
| `T1213` | Data from Information Repositories | Collection | 6 eventos |
| `T1539` | Steal Web Session Cookie | Credential Access | 1 eventos |
| `T1552.001` | Unsecured Credentials: Credentials In Files | Credential Access | 16 eventos |
| `T1595.002` | Active Scanning: Vulnerability Scanning | Reconnaissance | 3 eventos |
| `T1610` | Deploy Container | Execution | 2 eventos |

## Línea temporal diaria

| Fecha (UTC) | Sondas | ARTEX | Canary | Actividad |
| --- | --- | --- | --- | --- |
| 2026-12-26 | 135 | 11 | 6 | `████████████████████████` |

## Indicadores (IOCs) para correlación

**Etiquetas User-Agent observadas:**

`Docker-Client + zstd` · `artex-i9` · `artex-recon` · `browser` · `curl` · `other` · `python-http`

**Rutas objetivo más sondeadas:**

`/.env` · `/admin` · `/credentials.json` · `/.git/config` · `/package.json` · `/vercel.json` · `/` · `/admin/login` · `/backup.zip` · `/etc/passwd` · `/health` · `/internal-archive/` · `/metrics` · `/ops-backup/` · `/phpinfo.php`

**Rangos /24 referenciales (defanged, NO bloqueables):**

`185[.]210[.]18[.]0/24` · `88[.]198[.]43[.]0/24` · `88[.]216[.]93[.]0/24` · `91[.]218[.]50[.]0/24`

> **AVISO — NO USAR COMO LISTA DE BLOQUEO:** Las IPs enmascaradas representan rangos /24 (p. ej. 185[.]210[.]18[.]0/24), NO direcciones individuales, y NO deben usarse como entradas de bloqueo en firewalls: bloquear un rango /24 completo puede bloquear a usuarios legítimos que comparten ese rango. Los valores source_id son identificadores internos de correlación (hash SHA-256 salado con HONEYPOT_SECRET), no IPs bloqueables.
