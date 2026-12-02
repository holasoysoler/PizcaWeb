/* ============================================================================
   pizca.sec — assets/js/site.js
   Single source of truth. English + Spanish, same shape, real facts only.
   ========================================================================== */
window.SITE = {
  en: {
    lang: "en",
    title: "Pablo Soler — OSINT, SIGINT & CTI",
    description:
      "Pablo Soler — OSINT, SIGINT and cyber threat intelligence. Radio and satellite signal collection, open-source investigation, verification and threat reporting.",
    brand: "pizca.sec",
    topRight: "hola@pizca.me · Spain",
    kicker: "OSINT · SIGINT · CTI",
    name: "Pablo Soler",
    nameTail: "— analyst, collector, writer.",
    statement:
      "I collect radio and satellite signals, verify open-source material, and turn both into threat intelligence someone can act on — with sources, dates and confidence attached.",
    meta: [
      { k: "Based", v: "Spain" },
      { k: "Languages", v: "Spanish · English · Italian · Chinese basic" },
      { k: "Status", v: "Open to work" }
    ],
    workHead: "Selected work",
    workSpan: "2020 — 2026",
    projects: [
      {
        id: "sigint-lab",
        title: "SIGINT / LAB",
        years: "2025—",
        status: "Ongoing",
        tone: "run",
        summary: "Receive-only station: four bands, home-made antennas, one notes database.",
        tags: "rtl-sdr · hackrf · auto_rx · 403 / 137 / 1090 MHz",
        note:
          "A receive-only signals station built from cheap hardware: RTL-SDR and HackRF front ends, home-made antennas, a decode stack, and one place to keep recordings, logs and notes.",
        facts: [
          { k: "Bands", v: "403 · 137 · 1090 · 161.975 MHz" },
          { k: "Doing", v: "spectrum survey · antenna builds · decoder chain · logging" },
          { k: "Status", v: "building · receive-only · passive collection" }
        ]
      },
      {
        id: "radiosonde",
        title: "RS41 / TRACK",
        years: "2025—",
        status: "Running",
        tone: "run",
        summary: "Vaisala radiosondes at 403 MHz: track the sonde, decode telemetry, predict landing.",
        tags: "radiosonde_auto_rx · GFSK · upper air",
        note:
          "Upper-air soundings are free intelligence if you can hear them: a weather service launches a radiosonde, it transmits on 403 MHz on the way up and the way down, and anyone with an SDR and a decoder can follow it.",
        facts: [
          { k: "Signal", v: "403 MHz · Vaisala RS41 · GFSK" },
          { k: "Decoding", v: "radiosonde_auto_rx · GPS and pressure/temperature/humidity frames" },
          { k: "Output", v: "track · ascent and descent profile · landing prediction" }
        ]
      },
      {
        id: "sat-lrpt",
        title: "SAT / LRPT",
        years: "2025—",
        status: "Building",
        tone: "build",
        summary: "Meteor-M2 and NOAA passes into georeferenced imagery.",
        tags: "satdump · LRPT · APT",
        note:
          "Weather satellites still broadcast in the clear. This is the chain that turns a pass overhead into a georeferenced image: antenna, SDR, decoder, calibration, archive.",
        facts: [
          { k: "Birds", v: "Meteor-M2 LRPT · NOAA APT" },
          { k: "Chain", v: "turnstile antenna · SDR · satdump · georeferencing" },
          { k: "Status", v: "building · clear-sky passes only" }
        ]
      },
      {
        id: "osint-geo",
        title: "OSINT / GEO",
        years: "2024—",
        status: "Running",
        tone: "run",
        summary: "Repeatable geolocation: shadows, terrain, landmarks, and a source log anyone can check.",
        tags: "qgis · sentinel · openstreetmap",
        note:
          "A repeatable geolocation workflow: take a photo or a video, find where it was taken and when, and record the reasoning so someone else can check it.",
        facts: [
          { k: "Method", v: "shadows · terrain · landmarks · metadata · cross-source corroboration" },
          { k: "Layers", v: "sentinel/landsat · openstreetmap · street level · historical imagery" },
          { k: "Output", v: "map · source log · confidence level · open questions" }
        ]
      },
      {
        id: "cti-lab",
        title: "CTI / LAB",
        years: "2026—",
        status: "Building",
        tone: "build",
        summary: "Indicators to report: intake, enrichment, pivoting, ATT&CK mapping.",
        tags: "misp · stix · attack navigator",
        note:
          "A threat-intelligence workbench on a home lab: take raw indicators, normalise and enrich them, pivot across infrastructure, map behaviour to ATT&CK, and write something a decision-maker can act on.",
        facts: [
          { k: "Pipeline", v: "intake · normalise · enrich · pivot" },
          { k: "Mapping", v: "ATT&CK techniques · actor and campaign notes" },
          { k: "Output", v: "report template with sources, confidence and recommended actions" }
        ]
      },
      {
        id: "pizca-me",
        title: "PIZCA.ME",
        years: "2026",
        status: "Live",
        tone: "live",
        summary: "This site: hand-written HTML, CSS and JS. No framework, no trackers.",
        tags: "html · css · js · no-deps",
        note:
          "The site you are reading. One HTML file, one stylesheet, one script, no build step, no analytics, no fonts from anyone else's server.",
        facts: [
          { k: "Goal", v: "a portfolio that is also proof of work" },
          { k: "Doing", v: "layout, typography, content, accessibility, 320px to 1440px" },
          { k: "Status", v: "live · still being tuned" }
        ]
      }
    ],
    disciplines: [
      { n: "01", title: "OSINT", body: "Image and video geolocation, chronolocation, infrastructure mapping. Every claim sourced, dated and graded." },
      { n: "02", title: "SIGINT", body: "RTL-SDR and HackRF, antenna work, spectrum survey. Capture, decode, analyse, keep the recordings." },
      { n: "03", title: "CTI", body: "IOC triage, infrastructure pivoting, ATT&CK mapping, and reports a decision-maker can act on." }
    ],
    methodLabel: "Method",
    method:
      "Collect it. Verify it. Correlate it. Attribute it — or say you cannot. Then write it down.",
    footerLeft: "Open to OSINT, SIGINT and CTI work · remote-friendly",
    footerLinks: [
      { label: "GitHub", href: "https://github.com/holasoysoler" },
      { label: "LinkedIn", href: "https://www.linkedin.com/in/pablo-soler-540a4931/" },
      { label: "hola@pizca.me", href: "mailto:hola@pizca.me" }
    ],
    expandLabel: "project details",
    langButton: "ES",
    langButtonLabel: "Cambiar a español"
  },

  es: {
    lang: "es",
    title: "Pablo Soler — OSINT, SIGINT y CTI",
    description:
      "Pablo Soler — OSINT, SIGINT e inteligencia de amenazas. Recepción de señales de radio y satélite, investigación de fuentes abiertas, verificación e informes de amenazas.",
    brand: "pizca.sec",
    topRight: "hola@pizca.me · España",
    kicker: "OSINT · SIGINT · CTI",
    name: "Pablo Soler",
    nameTail: "— analista, recolector, escritor.",
    statement:
      "Recojo señales de radio y satélite, verifico material de fuentes abiertas y convierto ambas cosas en inteligencia que alguien pueda usar — con fuentes, fechas y confianza adjuntas.",
    meta: [
      { k: "Ubicación", v: "España" },
      { k: "Idiomas", v: "Español · inglés · italiano · chino básico" },
      { k: "Situación", v: "Abierto a trabajar" }
    ],
    workHead: "Trabajo seleccionado",
    workSpan: "2020 — 2026",
    projects: [
      {
        id: "sigint-lab",
        title: "SIGINT / LAB",
        years: "2025—",
        status: "En marcha",
        tone: "run",
        summary: "Estación de solo recepción: cuatro bandas, antenas propias, una base de notas.",
        tags: "rtl-sdr · hackrf · auto_rx · 403 / 137 / 1090 MHz",
        note:
          "Una estación de señales de solo recepción montada con hardware barato: front ends RTL-SDR y HackRF, antenas propias, una cadena de decodificación y un único lugar donde guardar grabaciones, registros y notas.",
        facts: [
          { k: "Bandas", v: "403 · 137 · 1090 · 161,975 MHz" },
          { k: "Haciendo", v: "barrido de espectro · construcción de antenas · cadena de decodificación · registro" },
          { k: "Estado", v: "en construcción · solo recepción · captura pasiva" }
        ]
      },
      {
        id: "radiosonde",
        title: "RS41 / TRACK",
        years: "2025—",
        status: "Activo",
        tone: "run",
        summary: "Radiosondas Vaisala en 403 MHz: seguir la sonda, decodificar telemetría, predecir el aterrizaje.",
        tags: "radiosonde_auto_rx · GFSK · alta atmósfera",
        note:
          "Los sondeos de altura son inteligencia gratuita si puedes oírlos: un servicio meteorológico lanza una radiosonda, transmite en 403 MHz mientras sube y mientras baja, y cualquiera con un SDR y un decodificador puede seguirla.",
        facts: [
          { k: "Señal", v: "403 MHz · Vaisala RS41 · GFSK" },
          { k: "Decodificación", v: "radiosonde_auto_rx · tramas GPS y de presión/temperatura/humedad" },
          { k: "Salida", v: "traza · perfil de ascenso y descenso · predicción de aterrizaje" }
        ]
      },
      {
        id: "sat-lrpt",
        title: "SAT / LRPT",
        years: "2025—",
        status: "En construcción",
        tone: "build",
        summary: "Pasadas de Meteor-M2 y NOAA convertidas en imágenes georreferenciadas.",
        tags: "satdump · LRPT · APT",
        note:
          "Los satélites meteorológicos siguen emitiendo en claro. Esta es la cadena que convierte una pasada por encima en una imagen georreferenciada: antena, SDR, decodificador, calibración, archivo.",
        facts: [
          { k: "Satélites", v: "Meteor-M2 LRPT · NOAA APT" },
          { k: "Cadena", v: "antena turnstile · SDR · satdump · georreferenciación" },
          { k: "Estado", v: "en construcción · solo pasadas con cielo despejado" }
        ]
      },
      {
        id: "osint-geo",
        title: "OSINT / GEO",
        years: "2024—",
        status: "Activo",
        tone: "run",
        summary: "Geolocalización repetible: sombras, terreno, referencias y un registro de fuentes que cualquiera puede comprobar.",
        tags: "qgis · sentinel · openstreetmap",
        note:
          "Un flujo de geolocalización repetible: toma una foto o un vídeo, encuentra dónde y cuándo se tomó, y deja escrito el razonamiento para que otra persona pueda comprobarlo.",
        facts: [
          { k: "Método", v: "sombras · terreno · referencias · metadatos · corroboración entre fuentes" },
          { k: "Capas", v: "sentinel/landsat · openstreetmap · nivel de calle · imágenes históricas" },
          { k: "Salida", v: "mapa · registro de fuentes · nivel de confianza · preguntas abiertas" }
        ]
      },
      {
        id: "cti-lab",
        title: "CTI / LAB",
        years: "2026—",
        status: "En construcción",
        tone: "build",
        summary: "De indicadores a informe: ingesta, enriquecimiento, pivotes y mapeo ATT&CK.",
        tags: "misp · stix · attack navigator",
        note:
          "Un banco de trabajo de inteligencia de amenazas en un laboratorio doméstico: tomar indicadores en bruto, normalizarlos y enriquecerlos, pivotar por infraestructura, mapear comportamiento a ATT&CK y escribir algo que un responsable pueda usar.",
        facts: [
          { k: "Flujo", v: "ingesta · normalización · enriquecimiento · pivote" },
          { k: "Mapeo", v: "técnicas ATT&CK · notas de actor y campaña" },
          { k: "Salida", v: "plantilla de informe con fuentes, confianza y acciones recomendadas" }
        ]
      },
      {
        id: "pizca-me",
        title: "PIZCA.ME",
        years: "2026",
        status: "En línea",
        tone: "live",
        summary: "Este sitio: HTML, CSS y JS escritos a mano. Sin framework, sin rastreadores.",
        tags: "html · css · js · sin dependencias",
        note:
          "El sitio que estás leyendo. Un archivo HTML, una hoja de estilos, un script, sin paso de compilación, sin analítica y sin fuentes servidas por terceros.",
        facts: [
          { k: "Objetivo", v: "un portafolio que sea también prueba de trabajo" },
          { k: "Haciendo", v: "maquetación, tipografía, contenido, accesibilidad, de 320 a 1440 px" },
          { k: "Estado", v: "en línea · aún afinándose" }
        ]
      }
    ],
    disciplines: [
      { n: "01", title: "OSINT", body: "Geolocalización de imagen y vídeo, cronolocalización, mapeo de infraestructura. Cada afirmación con fuente, fecha y grado." },
      { n: "02", title: "SIGINT", body: "RTL-SDR y HackRF, trabajo de antenas, barrido de espectro. Capturar, decodificar, analizar, conservar las grabaciones." },
      { n: "03", title: "CTI", body: "Triaje de IOC, pivotes de infraestructura, mapeo ATT&CK e informes que un responsable puede usar." }
    ],
    methodLabel: "Método",
    method:
      "Recógelo. Verifícalo. Correlaciónalo. Atribúyelo — o di que no puedes. Luego escríbelo.",
    footerLeft: "Abierto a trabajo de OSINT, SIGINT y CTI · remoto",
    footerLinks: [
      { label: "GitHub", href: "https://github.com/holasoysoler" },
      { label: "LinkedIn", href: "https://www.linkedin.com/in/pablo-soler-540a4931/" },
      { label: "hola@pizca.me", href: "mailto:hola@pizca.me" }
    ],
    expandLabel: "detalles del proyecto",
    langButton: "EN",
    langButtonLabel: "Switch to English"
  }
};
