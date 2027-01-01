# Informe CTI — Honeypot pizca.me

> **TLP:CLEAR** — pizca.me honeypot

- **Generado:** 2027-01-01T15:55:39.875Z
- **Ventana analizada:** 2026-12-25T15:55:39.875Z → 2027-01-01T15:55:39.875Z UTC (168 h)
- **Fuente:** pizca.me honeypot
- **Filtro orgánico activo:** se excluyeron **161** pruebas propias del análisis (270 eventos totales en ventana antes del filtro)

## Resumen ejecutivo

- Se registraron 109 capturas desde 27 fuentes únicas; 1 (0.9 %) encajan con perfil ARTEX y 1 fuentes alcanzaron score >= 60.
- El señuelo más golpeado fue other (69 impactos, 63.3 %), mientras la familia de cliente dominante fue "browser" (98 sondas).
- Reúso confirmado de honeytokens: 1 callbacks/reintentos (indicio de que credenciales falsas fueron extraídas y usadas fuera de contexto).
- API Docker simulada: 4 peticiones contra endpoints Docker (0 fuentes con nombre de contenedor artex-poc/zz_artex); 0 eventos desviados a maze y 0 min de tarpit acumulado.

| Métrica | Valor |
| --- | --- |
| Capturas totales | 109 |
| Fuentes únicas (hash) | 27 |
| Sondas perfil ARTEX | 1 (0.9 %) |
| Fuentes de alto score (≥ 60) | 1 |
| Países observados | 11 (US, DE, FI, LT, BE, IN, SE, UA, CA, PK, SG) |
| Impactos de honeytoken (canary) | 1 |
| Sondas a señuelos de secretos | 21 |
| Eventos en maze | 0 |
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
| other | `other` | 69 | 63.3 % |
| /.git/* | `git` | 18 | 16.5 % |
| login | `login` | 9 | 8.3 % |
| credentials.json | `creds` | 5 | 4.6 % |
| Docker API | `docker` | 4 | 3.7 % |
| /.env | `env` | 3 | 2.8 % |
| canary callback | `canary` | 1 | 0.9 % |

## Firmas de cliente (User-Agent)

| Etiqueta UA | Familia | Capturas | Fuentes distintas |
| --- | --- | --- | --- |
| `browser` | browser | 98 | 24 |
| `other` | other | 11 | 3 |

## Actores y campañas sospechosas

| source_id | IP enmascarada | País | Sondas | Score máx (medio) | UAs | Flags | Última vez (UTC) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `91e6716ecb27` | `104.28.213.x` | — | 1 | 100 (100) | other | canary_reuse, artex_ua | 2026-12-28T14:33:22.000Z |
| `eb69263611df` | `192.111.253.x` | US | 23 | 10 (6.5) | browser | — | 2026-12-31T02:51:09.509Z |
| `bd1a3f4e9d34` | `62.164.197.x` | DE | 20 | 10 (8) | browser | — | 2026-12-31T13:06:55.219Z |
| `e2a81bffc3be` | `37.27.124.x` | FI | 13 | 10 (6.9) | browser | — | 2026-12-28T17:16:58.234Z |
| `0ba0f2245c44` | `3.41.227.x` | US | 6 | 10 (3.3) | other | — | 2027-01-01T01:02:07.415Z |
| `b507dff9fd3e` | `2.29.169.x` | FI | 6 | 10 (3.3) | browser | — | 2026-12-28T23:01:52.060Z |
| `4054369a2887` | `80.46.141.x` | US | 5 | 10 (2) | browser | — | 2026-12-29T23:06:15.871Z |
| `cfd8d6c39234` | `88.216.93.x` | LT | 4 | 0 (0) | other | — | 2026-12-28T09:05:52.809Z |
| `e5ed09ff5209` | `50.21.182.x` | US | 4 | 0 (0) | browser | — | 2026-12-28T06:02:08.828Z |
| `3e88e4b8b34f` | `88.198.43.x` | DE | 3 | 0 (0) | browser | — | 2026-12-26T17:23:24.967Z |

## Incidentes de honeytoken (reúso de canary)

| Fecha/Hora (UTC) | IP callback | País | User-Agent | Ruta | Detalle |
| --- | --- | --- | --- | --- | --- |
| 2026-12-28T14:33:22.000Z | `104.28.213.x` | — | `other` | `canary:36vjhzm2` | `AWS canary alert; ListAttachedUserPolicies leak_source=/.env` |

## Actividad en API Docker simulada

| Fecha/Hora (UTC) | IP | Método | Ruta | Score | Detalle / comando |
| --- | --- | --- | --- | --- | --- |
| 2026-12-31T13:06:54.956Z | `62.164.197.x` | GET | `/tasks` | 10 | — |
| 2026-12-31T13:06:54.860Z | `62.164.197.x` | GET | `/services` | 10 | — |
| 2026-12-31T00:10:44.922Z | `192.111.253.x` | GET | `/services` | 10 | — |
| 2026-12-28T23:01:52.036Z | `2.29.169.x` | GET | `/services` | 10 | — |

## Infostealers: credential stuffing, robo de cookies y canary AWS

> Privacidad por diseño: no se almacenan contraseñas ni direcciones de correo en texto plano. La correlación usa huellas HMAC con sal rotativa diaria (irrecuperables tras 24 h) y únicamente dominios.

| Indicador | Valor |
| --- | --- |
| Intentos de contraseña en señuelos login | 0 |
| Cuentas distintas (por huella diaria) | 0 |
| Fuentes tipo lista de stealer logs (>=4 cuentas) | 0 |
| Contraseñas reutilizadas en >=3 cuentas (spray) | 0 |
| Pares credencial reutilizados desde >=2 IPs | 0 |
| Peticiones XML-RPC multicall (credenciales empaquetadas) | 0 (0) |
| Honey-cookies emitidas / reutilizadas desde otro origen | 2 / 0 |
| Claves AWS canary asignadas / alertas recibidas | 3 / 1 |
| Reúso de honeytokens en login / cabeceras | 0 / 0 |

| Fecha/Hora (UTC) | IP enmascarada | País | Señal | Dominio objetivo |
| --- | --- | --- | --- | --- |
| 2026-12-28T14:33:22.000Z | `104.28.213.x` | — | Clave AWS canary usada/validada | `—` |

## Tácticas y técnicas MITRE ATT&CK

| ID | Técnica | Táctica | Observaciones |
| --- | --- | --- | --- |
| `T1083` | File and Directory Discovery | Discovery | 18 eventos |
| `T1110` | Brute Force | Credential Access | 2 eventos |
| `T1213` | Data from Information Repositories | Collection | 18 eventos |
| `T1552.001` | Unsecured Credentials: Credentials In Files | Credential Access | 3 eventos |
| `T1595.002` | Active Scanning: Vulnerability Scanning | Reconnaissance | 109 eventos |
| `T1610` | Deploy Container | Execution | 4 eventos |

## Línea temporal diaria

| Fecha (UTC) | Sondas | ARTEX | Canary | Actividad |
| --- | --- | --- | --- | --- |
| 2026-12-26 | 7 | 0 | 0 | `████` |
| 2026-12-27 | 6 | 0 | 0 | `███` |
| 2026-12-28 | 29 | 1 | 1 | `███████████████` |
| 2026-12-29 | 6 | 0 | 0 | `███` |
| 2026-12-30 | 2 | 0 | 0 | `█` |
| 2026-12-31 | 46 | 0 | 0 | `████████████████████████` |
| 2027-01-01 | 13 | 0 | 0 | `███████` |

## Indicadores (IOCs) para correlación

**Etiquetas User-Agent observadas:**

`browser` · `other`

**Rutas objetivo más sondeadas:**

`/credentials.json` · `/ads.txt` · `/Login` · `/.env` · `/.git/config` · `/.git/HEAD` · `/admin` · `/blog` · `/dashboard` · `/events` · `/news` · `/orders` · `/posts` · `/products` · `/services`

**Rangos /24 referenciales (defanged, NO bloqueables):**

`192[.]111[.]253[.]0/24` · `62[.]164[.]197[.]0/24` · `37[.]27[.]124[.]0/24` · `2[.]29[.]169[.]0/24` · `3[.]41[.]227[.]0/24` · `80[.]46[.]141[.]0/24` · `50[.]21[.]182[.]0/24` · `88[.]216[.]93[.]0/24` · `88[.]198[.]43[.]0/24` · `102[.]135[.]10[.]0/24` · `104[.]23[.]122[.]0/24` · `136[.]70[.]22[.]0/24` · `154[.]54[.]102[.]0/24` · `188[.]44[.]78[.]0/24` · `34[.]0[.]12[.]0/24` · `80[.]46[.]137[.]0/24` · `91[.]218[.]50[.]0/24` · `103[.]203[.]45[.]0/24` · `104[.]28[.]213[.]0/24` · `143[.]244[.]47[.]0/24` · `173[.]249[.]252[.]0/24` · `193[.]183[.]89[.]0/24` · `34[.]130[.]135[.]0/24` · `35[.]247[.]147[.]0/24` · `5[.]133[.]217[.]0/24` · `89[.]163[.]155[.]0/24`

> **AVISO — NO USAR COMO LISTA DE BLOQUEO:** Las IPs enmascaradas representan rangos /24 (p. ej. 185[.]210[.]18[.]0/24), NO direcciones individuales, y NO deben usarse como entradas de bloqueo en firewalls: bloquear un rango /24 completo puede bloquear a usuarios legítimos que comparten ese rango. Los valores source_id son identificadores internos de correlación (hash SHA-256 salado con HONEYPOT_SECRET), no IPs bloqueables.
