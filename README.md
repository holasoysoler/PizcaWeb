# pizca.sec — Intel Ledger + Honeypot defensivo para ARTEX (100% Vercel)

Landing personal de **Pablo Soler** (Cybersecurity) desplegada íntegramente en **Vercel** (sin servidor externo y usando solo capas gratuitas) que actúa además como honeypot activo para agentes autónomos de pentesting (ARTEX y derivados).

La portada muestra **telemetría real** de los señuelos. Recién desplegada empieza en ceros con un aviso de "las trampas están armadas y escuchando". Para ver cómo se ve llena sin esperar ataques reales, abre `https://tu-dominio/?demo=1` (muestra un aviso ámbar de **MODO DEMO**).

## Arquitectura

| Pieza | Dónde vive | Función |
| --- | --- | --- |
| Landing estática | `index.html`, `assets/css/ledger.css`, `assets/css/cradle.css`, `assets/css/atlas.css`, `assets/js/ledger.js`, `assets/js/atlas-map.js` | HTML/CSS/JS sin build (Vite no hace falta en producción). Identidad **CRT Night Atlas** (mapa braille inspirado en ttymap + acabado CRT de los 90), bilingüe ES/EN, responsive desde 360px, mantiene enlaces y proyectos reales de Pablo. |
| Interceptor de rutas | `middleware.js` (Routing Middleware de Vercel, runtime `nodejs`) | Deja pasar `/`, `/assets/*`, `/robots.txt`, `/.well-known/*` y `/api/*` mediante `next()`. Todo path señuelo (`.env`, `.git`, APIs Docker, `/c/*`, logins, probes) lo procesa el honeypot sin CSRF ni cookies. |
| Lógica pura | `lib/honeypot/` | `detect.mjs` (marcadores y scoring ARTEX), `decoys.mjs` (señuelos inertes + simulador Docker + maze), `store.mjs` (Upstash REST por `fetch` + respaldo en memoria) y `handler.mjs`. |
| Feed público | `api/public-feed.js` | JSON con KPIs, 30 días, heatmap, embudo y últimas capturas. Cacheado por la CDN de Vercel (`s-maxage=15`) y con **IPs truncadas** (`a.b.c.x`) y sin query strings. |
| Logs JSONL | `api/hp-logs.js` | Exporta los últimos 200 eventos en formato NDJSON (`application/x-ndjson`), protegido por token. Además cada evento relevante se emite como JSON en Vercel Runtime Logs. |
| Preview local | `scripts/dev-server.mjs` | Replica la lógica del middleware + estáticos + `api/*.js` en local con Node puro (`npm run dev`), sin login de Vercel. |
| Mazo infinito Trapman | `lib/trapman/` + `lib/honeypot/trapman.mjs` + `lib/honeypot/router.mjs` | Honeypot determinista de red ficticia (`*.pizca.me`): 13 tipos de servicio, hosts que se encadenan sin fin y tokens por sesión. Vendorizado de Trapman v1.0.5 (Apache-2.0, ver `lib/trapman/VENDOR.md`). |

## Honeypot Trapman en subdominios (`*.pizca.me`)

La web integra el honeypot [Trapman](https://github.com/colombo-77/Trapman) (v1.0.5, Apache-2.0) como
capa de maze para agentes: una empresa ficticia (`Pizca Freight` por defecto) cuyos servicios viven en
subdominios salvajes (`api.pizca.me`, `metrics.pizca.me`, `netbox.pizca.me`, ...) y en hosts revelados
por pistas (`<rol>-<entorno>-<nonce>.pizca.me`).

- **Host real** (`www.pizca.me`, `pizca.me`, previews y local): las rutas reales y `api/*` siguen yendo a
  la web; los señuelos clásicos (`/.env`, `/.git/config`, Docker API, `/admin/login`, ...) conservan su
  respuesta y sus honeytokens; `/services`, `/developers`, `/news`, `/handover/`, etc. los sirve el portal
  Trapman, que enlaza a los hosts salvajes.
- **Subdominios salvajes**: todo lo responde Trapman. Una petición que no conoce el nombre recibe 404;
  las pistas de una página/documento llevan a otro host y a otro servicio, sin premio final.
- **Determinismo sin estado**: el motor es puro a partir de un secreto derivado de `HONEYPOT_SECRET`
  (o `TRAP_SECRET`); no escribe en disco, no hace conexiones salientes y no guarda capturas completas.
  `TRAP_ADAPT` y `TRAP_FIREWALL` quedan desactivados a propósito para que todas las instancias de Vercel
  calculen el mismo maze.
- **Telemetría**: cada petición del maze se registra con el mismo pipeline (`hp:events`, agregados,
  `recordMazeProbe`) como `trapId: 'maze'`, `outcome: 'EN MAZE'`, `isMaze: true` y motivos
  `trapman` / `role_<rol>`; solo IP enmascarada y hash salado, sin cuerpo ni query. El feed público, el
  heatmap y el drill-down las contabilizan igual que el resto de sondas.
- **Requisito de infraestructura**: el proyecto Vercel `pizca` tiene asignado el dominio `*.pizca.me`
  (DNS ya en `vercel-dns.com` para el certificado salvaje). Sin ese dominio los enlaces a submazos darían
  `DEPLOYMENT_NOT_FOUND`.
- **Configuración opcional** (variables de entorno, ninguna obligatoria): `TRAP_SECRET`, `TRAP_DOMAIN`,
  `TRAP_COMPANY` (`Pizca Freight`), `TRAP_PROFILE` (`freight` por defecto), `TRAP_TOKEN_PREFIX` (`pzk`), `TRAP_EPOCH`
  (`2027-01-01`), `TRAP_COMPACT`, `TRAP_LANGUAGE`, `TRAP_RATE`, `TRAP_BURST`, `TRAP_DELAY_MS`.
  Cambiar el secreto o el prefijo de token cambia el maze y las pistas ya repartidas.
- **Local**: `npm run dev` y `curl -H 'Host: api.pizca.me' http://127.0.0.1:4173/openapi.json`; los
  enlaces del portal apuntan a `http://<host>.pizca.me:<puerto>`.
- **Licencia**: el código vendorizado conserva `lib/trapman/LICENSE` y `lib/trapman/NOTICE`; los cambios
  respecto a upstream están declarados en `lib/trapman/VENDOR.md`.

### Panel del maze (`/dashboard.html`)

El dashboard de Trapman está integrado como página privada de la web (`/dashboard.html`) con la misma
estética y topbar de Pizca, y una API admin propia (`/api/trapman-dashboard`) protegida con
`HONEYPOT_ADMIN_TOKEN` por `Authorization: Bearer` o `x-honeypot-token` (el token de la página se guarda
solo en `sessionStorage`; misma pauta que «Acceso administrador» en informes). Ofrece las mismas vistas
que el dashboard original: totales, sesiones y detalle (diagnóstico, ruta, peticiones), mapa de red SVG,
redes de origen, técnicas, cebos, puzzles, debilidades y clientes, además de crear un «nuevo run».

- **Datos**: cada petición al maze se persiste en Redis (`hp:tm_events`, anillo de los últimos 1.500
  registros) y se recalcula `Telemetry` al vuelo para servir la vista; caché de 4,5 s por instancia y
  refresco del cliente cada 5 s. Sin registros aún, el panel explica que no hay visitantes.
- **Privacidad**: antes de guardar se elimina `said` (campos de formularios), se sustituye la IP real por
  la enmascarada (`a.b.c.x`) y se enmascaran las IPs de `trace.via`; solo se añade país/ASN de las
  cabeceras de Vercel para la tabla de redes. El panel es admin-only y `noindex,nofollow`.
- **Sin estado de adaptación**: `TRAP_ADAPT` y `TRAP_FIREWALL` aparecen desactivados (no hay log
  compartido en serverless); el resto del dashboard sí refleja los datos reales del maze.
- **Enlace**: accesible desde el pie de la landing y la navegación de informes (`Panel`).

## Señuelos y seguridad (sin "hack back")

- **Inertes al 100%**: `.git/config` nunca contiene `sshCommand`, `hooksPath`, `fsmonitor` ni filtros; los `.env` y `credentials.json` son strings sintéticos. Nada ejecuta comandos ni se conecta a un demonio Docker real.
- **API Docker simulada**: `/version`, `/info`, `/containers/json`, `containers/create`, `start`, `exec` y salidas pregrabadas (`ARTEX_OK`, etc.), persistiendo el estado por IP para que la sesión del agente continúe.
- **Honeytokens únicos por visitante y día**: cada `.env` / `.git/config` / credencial incluye tokens `/c/<token>` y contraseñas con tag único. Si el agente reutiliza ese token o contraseña desde otra IP (callback HTTP o POST de login), se registra un evento `HONEYTOKEN`.
- **Detección ARTEX**: marcadores de User-Agent (`artex-i*`, `artex-recon`, `norma/0.4`, etc.), secuencia sonda baseline `/zz_artx_bogus_*` (recibe 404 nginx creíble) → secretos en <1 h, doble User-Agent, `Docker-Client` con `zstd` (cabeceras Python), `curl` con `identity`, rotación de identidad y ráfagas. El escáner legítimo `artex-detector` tiene score 0 y nunca recibe tarpit.
- **Maze y tarpit acotado**: agentes con score alto reciben índices de directorios falsos infinitos (`noindex`, `no-store`) y esperas asíncronas breves (máximo `HONEYPOT_MAX_TARPIT_MS`, 800 ms por defecto).
- **Privacidad**: las IPs en la base de datos van como hash SHA-256 salado y `ip_masked`; la API pública nunca expone la IP completa ni el hash completo. Las puntuaciones son heurísticas (pistas, no atribución).

## Puesta en marcha local (sin cuenta de Vercel)

Requisitos: Node.js 20+.

```bash
npm install
npm test        # 8 suites unitarias + integración HTTP + mock de Upstash REST
npm run dev     # servidor local en http://127.0.0.1:4173 (usa memoria en proceso)
```

Rutas útiles en local: `http://127.0.0.1:4173/`, `http://127.0.0.1:4173/?demo=1`, `http://127.0.0.1:4173/api/public-feed`.

## Activar persistencia gratuita en Upstash / Vercel KV (recomendado)

Sin base de datos el honeypot funciona desde el primer minuto en **modo memoria por instancia** (la landing nunca se rompe), pero cada instancia serverless tiene su propio contador y se reinicia al reciclarse. Para métricas globales persistentes y gratuitas:

1. Entra en Vercel Dashboard → proyecto `pizca` → **Storage** (o **Marketplace**) y crea una base **Upstash Redis** eligiendo el plan **Free**.
2. Al vincularla a la base de datos, Vercel añade automáticamente las variables `KV_REST_API_URL` y `KV_REST_API_TOKEN` al proyecto (también se aceptan `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN` si creas la BD directamente en upstash.com).
3. Añade los secretos del honeypot (recomendado en producción):
   ```bash
   npx vercel env add HONEYPOT_SECRET production
   npx vercel env add HONEYPOT_ADMIN_TOKEN production
   # opcional, default 800:
   npx vercel env add HONEYPOT_MAX_TARPIT_MS production
   ```
4. Vuelve a desplegar para que coja las variables (ver siguiente sección).

### Cuota gratuita y consumo (importante para que siga siendo 0 €)
Cifras oficiales actuales de Upstash (`upstash.com/docs/redis/overall/billing`):
- **Plan Free de Upstash: 0 $/mes, sin tarjeta, 500.000 comandos/mes, 250 MB y 10 GB/mes de ancho de banda.** (El plan *Pay-As-You-Go* cuesta $0.20 por 100k comandos: elige **Free**, no PAYG.)
- **Advertencia clave de Upstash**: *"Adding your first payment method moves every free resource on the account to its paid plan"*. Es decir, **no añadas ninguna tarjeta/método de pago en tu cuenta de Upstash**: si lo haces, tu base Free se convierte en de pago. Sin tarjeta registrada, es imposible que te cobren: al llegar al tope de 500k comandos Upstash simplemente empieza a rechazar comandos hasta el siguiente ciclo.
- **Qué pasa cuando se agota la cuota**: el `UpstashRestStore` ya incluye un espejo en memoria dentro de cada instancia de Vercel; si Upstash devuelve error por cuota, la landing y los honeypots siguen respondiendo sin errores 500.
- **Cálculo de consumo**: cada petición al honeypot agrupa sus operaciones en un único `POST /pipeline` (~15–22 comandos Redis, que cuentan uno a uno dentro del pipeline) y cada lectura de feed hace otra pipeline cacheada por la CDN de Vercel (`s-maxage=15`). 500k comandos/mes da para del orden de **15.000–20.000 impactos al mes** (más de 500 al día de media), de sobra para una landing personal salvo campañas intensas. Los estáticos (`/assets/*`) ni siquiera pasan por middleware ni consumen KV.
- **Logs JSONL completos**: `/api/hp-logs` devuelve los últimos 200 eventos. Para archivar historia más allá de los 200 eventos, programa en tu PC una descarga periódica (`curl ... /api/hp-logs >> honeypot.jsonl` — los eventos solapados se pueden deduplicar por `ts`+`id_hash`) o consulta Vercel Runtime Logs.

## Despliegue a Vercel (`pizca.me`)

El proyecto Vercel original es **`pizca`** (Framework: **Other**, Node 24.x) y este repo no guarda `.vercel/` en Git:

```bash
npx vercel login
npx vercel link --project pizca
npx vercel deploy --prod --yes
```

`vercel.json` tiene `cleanUrls: false` (y no fija `trailingSlash`) para que rutas como `/.env` o `.php` no sufran redirecciones previas. La integración Git con GitHub está activa: cualquier `git push` a `main` despliega a producción automáticamente en `pizca.me` y `www.pizca.me`.

## Informes CTI automatizados (0 €, sin cron de Vercel)

Se puede generar un informe CTI en español (por defecto) o inglés a partir de hasta los últimos **2.000** eventos conservados en el honeypot (`MAX_EVENTS` acotado en Redis con `LTRIM`, ~700 KB máx.). Clasificación **`TLP:CLEAR`**: contiene hashes salados (`source_id`) y rangos IP enmascarados `/24`, nunca IPs completas.

### 1. Endpoint HTTP protegido (`/api/cti-report`)

- Solo admite `GET` y `HEAD` (`405` con `Allow: GET, HEAD` en el resto) y envía `Cache-Control: no-store` en todas las respuestas.
- Autenticación con el secreto `HONEYPOT_ADMIN_TOKEN` mediante cabecera `Authorization: Bearer <token>` o `x-honeypot-token` (comparación en tiempo constante). Respuestas de error: `503` (`admin_token_not_configured`) si falta configurar en Vercel, `401` (`unauthorized`) si el token no coincide.
- Parámetros de consulta:
  - `hours`: ventana horaria (por defecto `168` = 7 días, acotada entre `1` y `720`); alternativa `days` (días × 24, también acotada).
  - `lang`: `es` (defecto) o `en`.
  - `format`: `md` (defecto, `text/markdown`) o `json` (datos completos: `meta`, `summary`, `insights`, `traps`, `userAgents`, `actors`, `canaryIncidents`, `dockerActivity`, `mitre`, `timeline`, `iocs`).
  - `download=1`: añade `Content-Disposition: attachment; filename="cti-YYYY-MM-DD.<ext>"`.

Ejemplo manual:

```bash
curl -fsSL -H "Authorization: Bearer $HONEYPOT_ADMIN_TOKEN" \
  "https://www.pizca.me/api/cti-report?format=md&days=7&lang=es" -o informe-cti.md
```

### 2. Generador local por línea de comandos (`npm run report`)

No necesita ninguna dependencia adicional. Pide el JSON al endpoint remoto y renderiza el Markdown en local para que el `.md` y el `.json` coincidan exactamente.

```bash
npm run report -- --days 7 --latest
# o directamente:
node scripts/cti-report.mjs --url https://www.pizca.me --days 7 --lang es --format both --out reports --latest
```

- Flags: `--url` (defecto `https://www.pizca.me` o `CTI_BASE_URL`), `--token`, `--hours` o `--days`, `--lang es|en`, `--format md|json|both`, `--out` (defecto `reports/`, carpeta ignorada por git), `--latest` (escribe también `latest.md` / `latest.json`), `--no-dated` (solo archivos `latest`).
- Token: se toma de `--token`, de `process.env.HONEYPOT_ADMIN_TOKEN` o de `HONEYPOT_ADMIN_TOKEN=...` en `~/.config/pizca-honeypot.env` (permisos recomendados `chmod 600`).
- Errores claros: `401` (token incorrecto), `403` (posible checkpoint/protección de Vercel desafiando la IP de origen) y `503` (secreto no configurado en el servidor). Además `npm run dev` sirve `/api/cti-report` localmente.

### 3. GitHub Action programada (`.github/workflows/cti-report.yml`)

El workflow **CTI Report** corre a diario a las **07:23 UTC** (cron gratuito de GitHub Actions, sin consumir crons de Vercel) y también se puede lanzar a mano desde la pestaña **Actions → CTI Report → Run workflow** (parámetros `days` e `lang`).

1. Añade el secreto en GitHub: **Settings → Secrets and variables → Actions → New repository secret**, nombre **`HONEYPOT_ADMIN_TOKEN`** con el mismo valor que en Vercel. Si falta, la ejecución termina con error y un mensaje explicativo.
2. La Action genera el informe contra `https://www.pizca.me` y publica los resultados en una rama independiente llamada **`cti-reports`** (usando `permissions: contents: write`):
   - Raíz de la rama: `latest.md` y `latest.json`, más un `README.md` explicativo.
   - Histórico diario: `archive/<YYYY>/cti-YYYY-MM-DD_HHmm.md` y `.json`.
   - **Nunca toca `main` ni desencadena despliegues de producción en Vercel.** Para evitar builds de preview innecesarios en Vercel por pushes a `cti-reports`, puedes excluir esa rama en la configuración de Preview Deployments del proyecto (o ignorarla en Vercel Git settings).
3. También sube los ficheros como artefacto descargable de la ejecución (`cti-report-<run_id>`).

> **Aviso sobre IOCs:** las subredes `/24` en los informes son solo orientativas y defanged (`185[.]210[.]18[.]0/24`). **No las uses como reglas de bloqueo en firewall** porque bloquearías a usuarios legítimos de ese rango; úsalas solo para correlación y análisis.

## Honeypot para el ecosistema de infostealers (defensivo, 100 % inerte)

Captura la fase de **consumo y monetización de credenciales robadas** (validación de claves, credential stuffing y reúso de cookies de sesión), sin alojar malware, páginas ClickFix, phishing ni C2:

- **A · Claves AWS canary (Canarytokens):** pool de 8 claves miel de IAM gestionado por `canarytokens.org` guardado en Upstash (`hp:aws_pool`), **nunca en git** (evita push protection y exposición en repositorio). Se asignan en `.env` y `/.aws/credentials` por fuente/día. Si alguien las valida contra AWS (`sts:GetCallerIdentity` o APIs), Canarytokens llama por webhook a `POST /api/canary-aws` (validado contra membresía del pool + clave asignada en `hp:tok:<token>` y deduplicado por reintentos) y se registra como `HONEYTOKEN` (`aws_canary_key_used`).
- **B · Sensor de credential stuffing:** detecta patrones en POST a logins (form, JSON, multipart y `xmlrpc.php` `system.multicall`) distinguiendo *combo lists* (muchas cuentas), *password spraying* y pares credencial reutilizados desde varias IPs. **Privacidad RGPD:** las contraseñas y emails jamás se guardan en claro (ni en eventos ni en logs NDJSON de admin); solo se guardan huellas HMAC con sal rotativa diaria (`HONEYPOT_SECRET` + día UTC, irrecuperables a las 24 h) y dominios. El `detail` de POST de login pasa a ser un resumen estructurado sin claves; los POST no-login conservan `detail` sanitizado en el endpoint privado.
- **C · Honey-cookies de sesión:** todo POST a login recibe una cookie `session_id` miel única. Si vuelve desde otra IP o User-Agent se registra `session_cookie_replay` (robo/inyección de sesión) y se sirve un panel interno HTML inerte. Además la búsqueda de honeytokens se amplió a cabeceras `Authorization` (incluyendo Basic decodificado), cookies y campos base64 (`auth` de Docker, `Pass` de FileZilla).
- **D · Señuelos de ficheros típicos:** `/.aws/credentials`, `/.kube/config`, `/.docker/config.json` y `sitemanager.xml` (FileZilla) con tokens miel, más entradas adicionales en `robots.txt` (`Disallow`).

Estos datos se publican en el informe CTI JSON (sección `infostealer`), en el Markdown (tabla dedicada con nota de privacidad), en las técnicas MITRE `T1110.004` (Credential Stuffing), `T1110.003` (Password Spraying) y `T1539` (Steal Web Session Cookie, solo cuando hay evidencia > 0) y en una sección propia en `https://www.pizca.me/reports.html` (métricas y dominios en público; huellas de correlación solo al desbloquear con token).

### Gestión del pool AWS canary

```bash
# Regenerar 8 claves nuevas en canarytokens.org y guardarlas en Upstash (sin escribir en git):
npm run canary:aws-pool -- --count 8

# Subir un pool JSON previamente generado desde fichero local:
npm run canary:aws-pool -- --upload /ruta/local/pool.json
```

- Requiere `HONEYPOT_ADMIN_TOKEN` (en variable de entorno o `~/.config/pizca-honeypot.env`).
- Endpoint admin `api/canary-pool.js` protegido con el mismo token (`PUT`/`POST` para guardar, `GET` resumen sin `secretAccessKey`, `DELETE` para vaciar). `POST /api/canary-aws` es público únicamente para recibir webhooks de Canarytokens y solo registra alertas cuyo `token` pertenezca al pool y haya sido asignado a un visitante.
- Los `auth_token` de gestión de Canarytokens quedan guardados localmente en `~/.config/pizca-canary-aws-manage.json` (`chmod 600`), fuera del repositorio.

### Excluir pruebas propias (tráfico orgánico)

Para que las verificaciones propias no se confundan con actividad real de atacantes:

- **Marcado anti-suplantación:** cualquier petición con cabecera `X-Honeypot-Selftest: <HONEYPOT_ADMIN_TOKEN>` que coincida en tiempo constante con `HONEYPOT_ADMIN_TOKEN` queda guardada con `selfTest: true`. Si el token es incorrecto (o falta), el header se ignora: un atacante no puede ocultar su actividad marcándola como prueba nuestra. Ejemplo de sonda propia:
  ```bash
  curl -H "X-Honeypot-Selftest: $HONEYPOT_ADMIN_TOKEN" https://www.pizca.me/.env
  ```
- **Fuentes propias históricas en Upstash:** además de la bandera, el servidor guarda en `hp:selftest_sources` una lista de `ipHash` (hashes internos, nunca IPs completas) para excluir también pruebas antiguas ya guardadas sin bandera. Acepta tanto el `ipHash` de 64 hex como el `id_hash` de 16 hex que expone `/api/hp-logs`. Se gestiona con el endpoint admin `api/cti-config.js` (`PUT`/`POST` con `{ "sourceHashes": [...] }`, `GET` consulta, `DELETE` borra; requiere `Authorization: Bearer $HONEYPOT_ADMIN_TOKEN`).
- **Dónde filtrar:**
  - **Web `/reports.html`:** casilla «Incluir mis pruebas de verificación» (desmarcada por defecto → solo tráfico orgánico, e indica cuántas pruebas propias se han excluido).
  - **Endpoint público `/api/public-report`:** excluye self-tests por defecto (`excludeSelfTest=0` para incluirlos).
  - **Endpoint privado `/api/cti-report`:** añade `excludeSelfTest=1` (por defecto `0` muestra todo; con filtro las descargas llevan prefijo `cti-organic-`).
  - **CLI:** `npm run report -- --days 7 --latest --exclude-self-test` (alias `--organic`).
  - **Informes automáticos de GitHub Actions:** ya se generan con `--exclude-self-test` (orgánicos), indicando dentro del propio Markdown cuántas pruebas propias se excluyeron.
