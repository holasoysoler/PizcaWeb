/* ============================================================================
   pizca.sec — CONTENIDO (window.SITE_ES)
   Pablo Soler — OSINT · SIGINT · CTI.
   Traducción al español de content.js. Mismo esquema, mismas clases, mismos
   hechos. Solo cambia el idioma de las cadenas visibles.
   ========================================================================== */
window.SITE_ES = {
  meta: {
    handle: "soler",
    host: "archlinux",
    name: "Pablo Soler",
    role: "OSINT · SIGINT · CTI",
    location: "La Puebla de Híjar, Teruel · España",
    locationShort: "Teruel, España",
    timezone: "Europe/Madrid",
    email: "hola@pizca.me",
    github: "https://github.com/holasoysoler",
    githubHandle: "holasoysoler",
    linkedin: "https://www.linkedin.com/in/pablo-soler-540a4931/",
    linkedinHandle: "pablo-soler-540a4931",
    website: "https://www.pizca.me",
    availability: "Abierto a trabajo de OSINT, SIGINT y CTI",
    year: 2026
  },

  banner: {
    tagline: "OSINT · SIGINT · CTI",
    sub: "Recojo señales, verifico fuentes y convierto ambas cosas en inteligencia que se puede usar."
  },

  page: {
    title: "Pablo Soler — OSINT, SIGINT y CTI",
    description: "Pablo Soler — OSINT, SIGINT e inteligencia de amenazas. Recepción de radio y satélite, investigación de fuentes abiertas, geolocalización, mapeo de infraestructura e informes de amenazas."
  },

  boot: [
    { text: "[ 0.000] pizcacos 1.0.0 — arranca /dev/curiosity", tone: "dim" },
    { text: "[ 0.021] sondeando hardware ............... OK", tone: "ok" },
    { text: "[ 0.049] montando /dev/identity ........... OK", tone: "ok" },
    { text: "[ 0.102] cargando rtl_sdr.ko .............. OK", tone: "ok" },
    { text: "[ 0.146] cargando sigint_core.ko .......... OK", tone: "ok" },
    { text: "[ 0.202] sin blobs privativos ........... WARN", tone: "warn" },
    { text: "[ 0.231] /dev/osint montado en lectura", tone: "dim" },
    { text: "[ 0.266] arrancando shell en tty1 ......... OK", tone: "ok" },
    { text: "[ 0.278] soler@archlinux: ~/pizca.sec", tone: "accent" }
  ],

  hints: ["help", "whoami", "focus", "projects", "contact"],

  help: [
    { group: "identidad", items: [
      ["whoami", "la versión en 10 segundos"],
      ["about", "cómo llegué a las señales"],
      ["now", "recogiendo, analizando, escribiendo"],
      ["journey", "cocinas, SRE, radio"]
    ]},
    { group: "trabajo", items: [
      ["focus", "OSINT · SIGINT · CTI"],
      ["skills", "autoevaluadas, por disciplina"],
      ["projects", "colección, análisis, informes"],
      ["open <id>", "detalle de un proyecto"],
      ["stack", "herramientas del día a día"]
    ]},
    { group: "contacto", items: [
      ["contact", "email, LinkedIn, ubicación"],
      ["social", "LinkedIn, GitHub"],
      ["email", "abrir tu cliente de correo"]
    ]},
    { group: "shell", items: [
      ["help", "esta lista (también ? y h)"],
      ["lang", "inglés / español"],
      ["neofetch", "sistema e identidad"],
      ["ls", "listar archivos (ls -la para detalle)"],
      ["cat <file>", "imprimir un archivo"],
      ["banner", "redibujar la cabecera ASCII"],
      ["btop", "monitor del sistema, el divertido"],
      ["clear", "limpiar la salida (también cls)"],
      ["history", "comandos recientes"],
      ["pwd", "¿dónde estoy?"],
      ["uname -a", "información del sistema"],
      ["echo <text>", "repetirlo"],
      ["theme", "nordic / amber / ice"],
      ["crt", "brillo / glitch on/off"]
    ]},
    { group: "diversión", items: [
      ["scan", "nmap simulado contra pizca.me"],
      ["spectrum", "una pequeña cascada"],
      ["glitch", "degradación suave de señal"],
      ["sudo", "no"],
      ["rm -rf /", "definitivamente no"],
      ["exit", "salir en silencio"]
    ]}
  ],

  outputs: {
    whoami:
      "<p class='out-h'>Pablo Soler</p>" +
      "<p class='out-p dim'>OSINT · SIGINT · CTI</p>" +
      "<div class='kv'>" +
        "<span class='kv__k'>disciplinas</span><span class='kv__v'>investigación de fuentes abiertas " +
          "· señales · inteligencia de amenazas</span>" +
        "<span class='kv__k'>recogiendo</span><span class='kv__v'>RTL-SDR · ADS-B/AIS · radiosondas " +
          "· satélites meteorológicos</span>" +
        "<span class='kv__k'>analizando</span><span class='kv__v'>verificación · geolocalización · " +
          "infraestructura · atribución</span>" +
        "<span class='kv__k'>base</span><span class='kv__v'>La Puebla de Híjar, Teruel · ES/EN</span>" +
        "<span class='kv__k'>estado</span><span class='kv__v'>abierto a trabajo de OSINT, SIGINT y " +
          "CTI · <button type='button' class='cmd-link' data-cmd='contact'>contacto</button></span>" +
      "</div>",

    about:
      "<p class='out-p'>Quince años en cocinas profesionales — DiverXO, Coya, El Willy, Manfreds " +
      "&amp; Relae — y tres años como SRE me enseñaron las dos cosas sobre las que se apoya este " +
      "trabajo: documentar el procedimiento y seguir siendo útil cuando el sistema está en llamas.</p>" +
      "<p class='out-p'>Desde 2020 el trabajo ha sido señales y fuentes: recepción RTL-SDR, " +
      "radiosondas Vaisala RS41 a 403 MHz, Meteor-M2 LRPT a 137 MHz, ADS-B y AIS, imágenes de " +
      "satélite — y la investigación de fuentes abiertas construida encima: geolocalización, " +
      "verificación, mapeo de infraestructura.</p>" +
      "<p class='out-p'>Hoy: colección y verificación OSINT, recepción y decodificación SIGINT, " +
      "análisis y redacción CTI. Las radios y el laboratorio son la forma de mantener la teoría " +
      "honesta.</p>" +
      "<div class='box'><p class='box__title'>método</p>" +
      "<p class='out-p'>recógelo. verifícalo. correlaciónalo. atribúyelo — o di que no puedes. " +
      "luego escríbelo.</p></div>" +
      "<p class='out-p dim'>En remoto desde el medio rural de Aragón. Oko, el perro, aprueba la " +
      "OPSEC.</p>",

    now:
      "<p class='out-h'>ahora <span class='dim'>// otoño 2026</span></p>" +
      "<div class='kv'>" +
        "<span class='kv__k'>recogiendo</span><span class='kv__v'>radiosondas RS41 403 MHz · Meteor-M2 " +
          "LRPT 137 MHz · ADS-B/AIS</span>" +
        "<span class='kv__k'>construyendo</span><span class='kv__v'>una estación SIGINT abierta: " +
          "RTL-SDR + antenas + cadena de decodificación + base de notas</span>" +
        "<span class='kv__k'>investigando</span><span class='kv__v'>geolocalización OSINT y mapeo " +
          "de infraestructura</span>" +
        "<span class='kv__k'>analizando</span><span class='kv__v'>CTI — triaje de IOC · mapeo " +
          "ATT&amp;CK · informes de amenazas</span>" +
        "<span class='kv__k'>estudiando</span><span class='kv__v'>licencia de radioaficionado HAREC</span>" +
        "<span class='kv__k'>abierto a</span><span class='kv__v'>OSINT · SIGINT · CTI</span>" +
        "<span class='kv__k'>base</span><span class='kv__v'>Teruel, España · remoto</span>" +
      "</div>" +
      "<p class='out-p dim'>más: <button type='button' class='cmd-link' data-cmd='projects'>proyectos</button> " +
      "<span class='dim'>·</span> <button type='button' class='cmd-link' data-cmd='contact'>contacto</button></p>",

    focus:
      "<div class='focus'>" +
        "<div class='focus__item'>" +
          "<p class='out-h'><span class='accent'>01</span> OSINT</p>" +
          "<p class='out-p'>Colección y verificación de fuentes abiertas: geolocalización de " +
          "imágenes y vídeo, cronolocalización, mapeo de infraestructura y huella corporativa, " +
          "imágenes de satélite, procedencia de las fuentes. Cada afirmación lleva su fuente, su " +
          "fecha y su nivel de confianza.</p>" +
          "<p class='note'>geolocalización · verificación · imágenes · mapeo de infraestructura · " +
          "procedencia</p>" +
        "</div>" +
        "<div class='focus__item'>" +
          "<p class='out-h'><span class='accent'>02</span> SIGINT</p>" +
          "<p class='out-p'>Recepción de radio y satélite: RTL-SDR y HackRF, trabajo de antenas, " +
          "barrido de espectro, Vaisala RS41 a 403 MHz, Meteor-M2 LRPT a 137 MHz, ADS-B y AIS. " +
          "Capturar, decodificar, analizar, guardar las grabaciones.</p>" +
          "<p class='note'>RTL-SDR · HackRF · 403 MHz · 137 MHz · ADS-B/AIS · decodificación</p>" +
        "</div>" +
        "<div class='focus__item'>" +
          "<p class='out-h'><span class='accent'>03</span> CTI</p>" +
          "<p class='out-p'>Inteligencia de amenazas: colección y enriquecimiento de indicadores, " +
          "pivoting sobre infraestructura, mapeo ATT&amp;CK, seguimiento de actores y campañas, e " +
          "informes que un responsable puede usar sin glosario.</p>" +
          "<p class='note'>triaje de IOC · ATT&amp;CK · pivoting de infraestructura · STIX · " +
          "informes</p>" +
        "</div>" +
      "</div>" +
      "<p class='out-p dim'>tres disciplinas, una costumbre: anotar de dónde sale cada afirmación. " +
      "<button type='button' class='cmd-link' data-cmd='projects'>proyectos</button> tiene las " +
      "pruebas.</p>",

    skills:
      "<div class='skills'>" +
        "<div class='skill-group'>" +
          "<p class='out-h'>OSINT</p>" +
          "<div class='skill'><span class='skill__name'>colección de fuentes</span>" +
            "<span class='skill__bar'>████████░░</span><span class='skill__pct'>80%</span></div>" +
          "<div class='skill'><span class='skill__name'>verificación</span>" +
            "<span class='skill__bar'>███████░░░</span><span class='skill__pct'>70%</span></div>" +
          "<div class='skill'><span class='skill__name'>geolocalización</span>" +
            "<span class='skill__bar'>███████░░░</span><span class='skill__pct'>70%</span></div>" +
          "<div class='skill'><span class='skill__name'>imágenes de satélite</span>" +
            "<span class='skill__bar'>██████░░░░</span><span class='skill__pct'>60%</span></div>" +
          "<div class='skill'><span class='skill__name'>mapeo de infraestructura</span>" +
            "<span class='skill__bar'>██████░░░░</span><span class='skill__pct'>60%</span></div>" +
        "</div>" +
        "<div class='skill-group'>" +
          "<p class='out-h'>SIGINT</p>" +
          "<div class='skill'><span class='skill__name'>RTL-SDR</span>" +
            "<span class='skill__bar'>████████░░</span><span class='skill__pct'>80%</span></div>" +
          "<div class='skill'><span class='skill__name'>radiosonda RS41</span>" +
            "<span class='skill__bar'>███████░░░</span><span class='skill__pct'>70%</span></div>" +
          "<div class='skill'><span class='skill__name'>Meteor-M2 LRPT</span>" +
            "<span class='skill__bar'>██████░░░░</span><span class='skill__pct'>60%</span></div>" +
          "<div class='skill'><span class='skill__name'>ADS-B / AIS</span>" +
            "<span class='skill__bar'>███████░░░</span><span class='skill__pct'>70%</span></div>" +
          "<div class='skill'><span class='skill__name'>antena / RF</span>" +
            "<span class='skill__bar'>██████░░░░</span><span class='skill__pct'>60%</span></div>" +
        "</div>" +
        "<div class='skill-group'>" +
          "<p class='out-h'>CTI</p>" +
          "<div class='skill'><span class='skill__name'>triaje de IOC</span>" +
            "<span class='skill__bar'>██████░░░░</span><span class='skill__pct'>60%</span></div>" +
          "<div class='skill'><span class='skill__name'>mapeo ATT&amp;CK</span>" +
            "<span class='skill__bar'>██████░░░░</span><span class='skill__pct'>60%</span></div>" +
          "<div class='skill'><span class='skill__name'>pivoting de infraestructura</span>" +
            "<span class='skill__bar'>██████░░░░</span><span class='skill__pct'>60%</span></div>" +
          "<div class='skill'><span class='skill__name'>informes de amenazas</span>" +
            "<span class='skill__bar'>███████░░░</span><span class='skill__pct'>70%</span></div>" +
        "</div>" +
        "<div class='skill-group'>" +
          "<p class='out-h'>oficio / herramientas</p>" +
          "<div class='skill'><span class='skill__name'>Linux</span>" +
            "<span class='skill__bar'>████████░░</span><span class='skill__pct'>80%</span></div>" +
          "<div class='skill'><span class='skill__name'>Python</span>" +
            "<span class='skill__bar'>██████░░░░</span><span class='skill__pct'>60%</span></div>" +
          "<div class='skill'><span class='skill__name'>Ghidra / radare2</span>" +
            "<span class='skill__bar'>█████░░░░░</span><span class='skill__pct'>50%</span></div>" +
          "<div class='skill'><span class='skill__name'>redacción ES/EN</span>" +
            "<span class='skill__bar'>████████░░</span><span class='skill__pct'>80%</span></div>" +
          "<div class='skill'><span class='skill__name'>OPSEC</span>" +
            "<span class='skill__bar'>█████░░░░░</span><span class='skill__pct'>50%</span></div>" +
        "</div>" +
      "</div>" +
      "<p class='note'>autoevaluado; las grabaciones, los mapas y los informes son el CV real.</p>",

    journey:
      "<div class='timeline'>" +
        "<div class='tl'><span class='tl__when'>2006–2020</span><span class='tl__dot'></span>" +
          "<span class='tl__what'>Cocinas profesionales: Kursaal, DiverXO, Coya London, El Willy " +
          "Shanghai, Manfreds &amp; Relae. Precisión, presión, procedimientos.</span></div>" +
        "<div class='tl'><span class='tl__when'>2020–2023</span><span class='tl__dot'></span>" +
          "<span class='tl__what'>SRE en dftek y Codeoscopic: fiabilidad de infraestructura, " +
          "monitorización, respuesta a incidentes, postmortems y runbooks.</span></div>" +
        "<div class='tl'><span class='tl__when'>2020–ahora</span><span class='tl__dot'></span>" +
          "<span class='tl__what'>Investigación independiente de señales y fuentes abiertas: " +
          "RTL-SDR, radiosondas, imágenes de satélite, ADS-B/AIS y OSINT.</span></div>" +
        "<div class='tl'><span class='tl__when'>2024–2025</span><span class='tl__dot'></span>" +
          "<span class='tl__what'>Taller de reparación: drones agrícolas y electrónica industrial " +
          "a nivel de componente. Donde el hardware deja de ser abstracto.</span></div>" +
        "<div class='tl'><span class='tl__when'>2025–2026</span><span class='tl__dot'></span>" +
          "<span class='tl__what'>Práctica CTI: inteligencia de amenazas, gestión de IOC, mapeo " +
          "ATT&amp;CK e informes.</span></div>" +
        "<div class='tl'><span class='tl__when'>ahora</span><span class='tl__dot'></span>" +
          "<span class='tl__what'>pizca.sec está en línea. Abierto a trabajo de OSINT, SIGINT y " +
          "CTI.</span></div>" +
      "</div>",

    contact:
      "<p class='out-h'>hablemos</p>" +
      "<p class='out-p'>¿Una investigación OSINT, un problema de colección SIGINT o un informe CTI " +
      "que tiene que resistir el escrutinio? El email es lo más rápido.</p>" +
      "<div class='contact'><div class='kv'>" +
        "<span class='kv__k'>email</span><span class='kv__v'>" +
          "<a class='link' href='mailto:hola@pizca.me'>hola@pizca.me</a></span>" +
        "<span class='kv__k'>linkedin</span><span class='kv__v'>" +
          "<a class='link' href='https://www.linkedin.com/in/pablo-soler-540a4931/' rel='me noopener' " +
          "target='_blank'>linkedin.com/in/pablo-soler</a></span>" +
        "<span class='kv__k'>github</span><span class='kv__v'>" +
          "<a class='link' href='https://github.com/holasoysoler' rel='me noopener'>" +
          "github.com/holasoysoler</a></span>" +
        "<span class='kv__k'>ubicación</span><span class='kv__v'>La Puebla de Híjar, Teruel, " +
          "España · remoto</span>" +
        "<span class='kv__k'>enfoque</span><span class='kv__v'>OSINT · SIGINT · CTI</span>" +
        "<span class='kv__k'>idiomas</span><span class='kv__v'>Español (nativo) · Inglés " +
          "(bilingüe) · Italiano (profesional) · Chino (básico)</span>" +
        "<span class='kv__k'>disponibilidad</span><span class='kv__v'>abierto a trabajo de OSINT, " +
          "SIGINT y CTI</span>" +
      "</div></div>" +
      "<p class='out-p dim'><button type='button' class='cmd-link' data-cmd='email'>escríbeme</button> " +
      "// o copia la dirección de arriba; sin formularios, sin calendarios.</p>",

    social:
      "<p class='out-h'>en otros sitios</p>" +
      "<div class='kv'>" +
        "<span class='kv__k'>linkedin</span><span class='kv__v'>" +
          "<a class='link' href='https://www.linkedin.com/in/pablo-soler-540a4931/' rel='me noopener' " +
          "target='_blank'>pablo-soler</a> <span class='dim'>· historial profesional completo</span></span>" +
        "<span class='kv__k'>github</span><span class='kv__v'>" +
          "<a class='link' href='https://github.com/holasoysoler' rel='me noopener'>" +
          "github.com/holasoysoler</a> <span class='dim'>· herramientas y experimentos</span></span>" +
        "<span class='kv__k'>email</span><span class='kv__v'>" +
          "<a class='link' href='mailto:hola@pizca.me'>hola@pizca.me</a></span>" +
        "<span class='kv__k'>web</span><span class='kv__v'>" +
          "<a class='link' href='https://www.pizca.me'>pizca.me</a></span>" +
      "</div>" +
      "<p class='note'>el historial profesional completo está en LinkedIn; los repos son sobre todo " +
      "herramientas. las notas de campo, los registros de decodificación y los informes llegan " +
      "después.</p>",

    stack:
      "<p class='out-h'>herramientas del día a día</p>" +
      "<div class='kv'>" +
        "<span class='kv__k'>sistemas</span><span class='kv__v'>Arch Linux (a diario desde los " +
          "12), ghostty, tmux, neovim, zsh, git</span>" +
        "<span class='kv__k'>SIGINT</span><span class='kv__v'>rtl-sdr, hackrf, gnuradio, dump1090, " +
          "radiosonde_auto_rx, satdump, gpredict, kaitai struct</span>" +
        "<span class='kv__k'>OSINT</span><span class='kv__v'>exiftool, qgis, shodan, censys, " +
          "wayback, whois/rdap, google dorking, openstreetmap</span>" +
        "<span class='kv__k'>CTI</span><span class='kv__v'>misp, opencti, stix/taxii, yara, sigma, " +
          "attack navigator</span>" +
        "<span class='kv__k'>satélite</span><span class='kv__v'>noaa apt, meteor lrpt, " +
          "sentinel/landsat, qgis, imágenes de satélite</span>" +
        "<span class='kv__k'>análisis</span><span class='kv__v'>python, jupyter, sqlite, " +
          "wireshark/tcpdump, ghidra, radare2, binwalk</span>" +
        "<span class='kv__k'>redacción</span><span class='kv__v'>markdown, informes de " +
          "inteligencia, citas de fuentes, diagramas</span>" +
        "<span class='kv__k'>infra</span><span class='kv__v'>docker, prometheus/grafana, " +
          "influxdb, linux, todo autoalojado</span>" +
      "</div>" +
      "<p class='note'>nada exótico. las herramientas son baratas; las notas son el activo.</p>"
  },

  projects: [
    {
      id: "sigint-lab",
      name: "SIGINT / LAB",
      status: "building",
      tone: "warn",
      summary: "Una estación receptora abierta: RTL-SDR y HackRF, antenas, cadena de decodificación y base de notas.",
      tags: ["rtl-sdr", "hackrf", "gnuradio", "antenas"],
      html:
        "<p class='out-p'>Una estación de señales solo de recepción montada con hardware barato: " +
        "frontales RTL-SDR y HackRF, antenas caseras, una cadena de decodificación y un único " +
        "sitio donde guardar grabaciones, registros y notas.</p>" +
        "<div class='kv'>" +
          "<span class='kv__k'>bandas</span><span class='kv__v'>403 MHz radiosondas · 137 MHz " +
          "satélites meteorológicos · 1090 MHz ADS-B · 161.975 MHz AIS</span>" +
          "<span class='kv__k'>haciendo</span><span class='kv__v'>barrido de espectro · montaje de " +
          "antenas · cadena de decodificadores · registro</span>" +
          "<span class='kv__k'>estado</span><span class='kv__v'>construyendo · solo recepción · " +
          "colección pasiva</span>" +
        "</div>" +
        "<p class='out-p dim'>sin transmisiones, sin interferencias, sin atajos.</p>"
    },
    {
      id: "radiosonde",
      name: "RS41 / TRACK",
      status: "running",
      tone: "ok",
      summary: "Recepción de Vaisala RS41 a 403 MHz: seguir la radiosonda, decodificar telemetría y predecir el aterrizaje.",
      tags: ["403 MHz", "RS41", "auto_rx", "alta atmósfera"],
      html:
        "<p class='out-p'>Los sondeos de alta atmósfera son inteligencia gratis si puedes oírlos: " +
        "un servicio meteorológico lanza una radiosonda, transmite en 403 MHz al subir y al bajar, " +
        "y cualquiera con un SDR y un decodificador puede seguirla.</p>" +
        "<div class='kv'>" +
          "<span class='kv__k'>señal</span><span class='kv__v'>403 MHz · Vaisala RS41 · GFSK</span>" +
          "<span class='kv__k'>decodificación</span><span class='kv__v'>radiosonde_auto_rx · tramas " +
          "GPS y de presión/temperatura/humedad</span>" +
          "<span class='kv__k'>salida</span><span class='kv__v'>traza · perfil de ascenso y descenso " +
          "· predicción de aterrizaje</span>" +
          "<span class='kv__k'>estado</span><span class='kv__v'>en marcha · cuando hay un lanzamiento " +
          "al alcance</span>" +
        "</div>" +
        "<p class='out-p dim'>un buen ejercicio de paciencia: una señal estrecha, mucho espectro vacío.</p>"
    },
    {
      id: "sat-lrpt",
      name: "SAT / LRPT",
      status: "building",
      tone: "warn",
      summary: "Recepción de satélites meteorológicos: Meteor-M2 LRPT a 137 MHz, NOAA APT, procesado de imágenes.",
      tags: ["137 MHz", "LRPT", "APT", "imágenes"],
      html:
        "<p class='out-p'>Los satélites meteorológicos siguen emitiendo en claro. Esta es la cadena " +
        "que convierte un paso por encima en una imagen georreferenciada: antena, SDR, decodificador, " +
        "calibración, archivo.</p>" +
        "<div class='kv'>" +
          "<span class='kv__k'>pájaros</span><span class='kv__v'>Meteor-M2 LRPT · NOAA APT</span>" +
          "<span class='kv__k'>cadena</span><span class='kv__v'>antena turnstile · SDR · satdump · " +
          "georreferenciación</span>" +
          "<span class='kv__k'>haciendo</span><span class='kv__v'>cálculo de pasos · calibración · " +
          "procesado de imágenes</span>" +
          "<span class='kv__k'>estado</span><span class='kv__v'>construyendo · solo pasos con cielo " +
          "despejado</span>" +
        "</div>" +
        "<p class='out-p dim'>el tiempo es el objetivo fácil. el método es lo importante.</p>"
    },
    {
      id: "osint-geo",
      name: "OSINT / GEO",
      status: "running",
      tone: "ok",
      summary: "Geolocalización de fuentes abiertas: verificación de imágenes, cronolocalización, comprobación de terreno y mapeo de infraestructura.",
      tags: ["geolocalización", "verificación", "imágenes", "mapeo"],
      html:
        "<p class='out-p'>Un flujo de geolocalización repetible: coger una foto o un vídeo, encontrar " +
        "dónde y cuándo se tomó, y registrar el razonamiento para que otra persona pueda comprobarlo.</p>" +
        "<div class='kv'>" +
          "<span class='kv__k'>método</span><span class='kv__v'>sombras · terreno · referencias · " +
          "metadatos · corroboración entre fuentes</span>" +
          "<span class='kv__k'>capas</span><span class='kv__v'>sentinel/landsat · openstreetmap · " +
          "nivel de calle · imágenes históricas</span>" +
          "<span class='kv__k'>salida</span><span class='kv__v'>mapa · registro de fuentes · nivel " +
          "de confianza · preguntas abiertas</span>" +
          "<span class='kv__k'>estado</span><span class='kv__v'>en marcha · práctica y verificación " +
          "autodirigida</span>" +
        "</div>" +
        "<p class='out-p dim'>si no lo puede comprobar una segunda persona, todavía no es un hallazgo.</p>"
    },
    {
      id: "cti-lab",
      name: "CTI / LAB",
      status: "building",
      tone: "warn",
      summary: "Un banco de trabajo CTI: entrada de IOC, enriquecimiento, pivoting de infraestructura, mapeo ATT&CK e informes.",
      tags: ["MISP", "ATT&CK", "STIX", "IOC"],
      html:
        "<p class='out-p'>Un banco de trabajo de inteligencia de amenazas en un laboratorio casero: " +
        "coger indicadores en bruto, normalizarlos y enriquecerlos, hacer pivoting sobre " +
        "infraestructura, mapear comportamiento a ATT&amp;CK y escribir algo que un responsable pueda " +
        "usar.</p>" +
        "<div class='kv'>" +
          "<span class='kv__k'>pipeline</span><span class='kv__v'>entrada · normalización · " +
          "enriquecimiento · pivoting</span>" +
          "<span class='kv__k'>mapeo</span><span class='kv__v'>técnicas ATT&amp;CK · notas de " +
          "actores y campañas</span>" +
          "<span class='kv__k'>salida</span><span class='kv__v'>plantilla de informe con fuentes, " +
          "confianza y acciones recomendadas</span>" +
          "<span class='kv__k'>estado</span><span class='kv__v'>construyendo · autodirigido, " +
          "hardware propio</span>" +
        "</div>" +
        "<p class='out-p dim'>el informe es el entregable. un feed sin análisis es ruido.</p>"
    },
    {
      id: "pizca-me",
      name: "PIZCA.ME",
      status: "live",
      tone: "ok",
      summary: "Este sitio: HTML, CSS y JS escritos a mano. Sin framework, sin rastreadores, teclado primero.",
      tags: ["html", "css", "js", "no-deps"],
      html:
        "<p class='out-p'>El sitio que estás leyendo. Un archivo HTML, una hoja de estilos, un " +
        "script, sin build, sin analítica, sin fuentes del servidor de nadie. Si necesitara un " +
        "framework para decir quién soy, sería el sitio equivocado.</p>" +
        "<div class='kv'>" +
          "<span class='kv__k'>objetivo</span><span class='kv__v'>un portafolio que también es " +
          "prueba de trabajo</span>" +
          "<span class='kv__k'>haciendo</span><span class='kv__v'>motor de comandos, estilo CRT, " +
          "contenido, accesibilidad, de 320px a 1440px</span>" +
          "<span class='kv__k'>estado</span><span class='kv__v'>en línea · todavía afinándose</span>" +
        "</div>"
    }
  ],

  files: [
    { name: "about.txt", target: "about", note: "Pablo, en breve" },
    { name: "contact.txt", target: "contact", note: "escríbeme" },
    { name: "focus.txt", target: "focus", note: "OSINT, SIGINT, CTI" },
    { name: "journey.txt", target: "journey", note: "cocinas, SRE, radio" },
    { name: "skills.txt", target: "skills", note: "herramientas, autoevaluadas" },
    { name: "stack.txt", target: "stack", note: "día a día" },
    { name: "projects.txt", target: "projects", note: "señales, fuentes, informes" }
  ]
};
