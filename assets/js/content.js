/* ============================================================================
   pizca.sec — CONTENT (window.SITE)
   Pablo Soler — OSINT · SIGINT · CTI.
   Schema: SPEC.md section 4. Copy facts come from LinkedIn, pizca-web and the
   public GitHub profile. No invented employers or certifications.
   ========================================================================== */
window.SITE = {
  meta: {
    handle: "soler",
    host: "archlinux",
    name: "Pablo Soler",
    role: "OSINT · SIGINT · CTI",
    location: "La Puebla de Híjar, Teruel · Spain",
    locationShort: "Teruel, ES",
    timezone: "Europe/Madrid",
    email: "hola@pizca.me",
    github: "https://github.com/holasoysoler",
    githubHandle: "holasoysoler",
    linkedin: "https://www.linkedin.com/in/pablo-soler-540a4931/",
    linkedinHandle: "pablo-soler-540a4931",
    website: "https://www.pizca.me",
    availability: "Open to OSINT, SIGINT and CTI work",
    year: 2026
  },

  banner: {
    tagline: "OSINT · SIGINT · CTI",
    sub: "I collect signals, verify sources, and turn both into intelligence someone can act on."
  },

  page: {
    title: "Pablo Soler — OSINT, SIGINT & CTI",
    description: "Pablo Soler — OSINT, SIGINT and cyber threat intelligence. Radio and satellite signal collection, open-source investigation, geolocation, infrastructure mapping and threat reporting."
  },

  boot: [
    { text: "[ 0.000] pizcacos 1.0.0 — boots /dev/curiosity", tone: "dim" },
    { text: "[ 0.021] probing hardware ................. OK", tone: "ok" },
    { text: "[ 0.049] mounting /dev/identity ........... OK", tone: "ok" },
    { text: "[ 0.102] loading rtl_sdr.ko ............... OK", tone: "ok" },
    { text: "[ 0.146] loading sigint_core.ko ........... OK", tone: "ok" },
    { text: "[ 0.202] no proprietary blobs ........... WARN", tone: "warn" },
    { text: "[ 0.231] /dev/osint mounted read-only", tone: "dim" },
    { text: "[ 0.266] starting shell on tty1 ........... OK", tone: "ok" },
    { text: "[ 0.278] soler@archlinux: ~/pizca.sec", tone: "accent" }
  ],

  hints: ["help", "whoami", "focus", "projects", "contact"],

  help: [
    { group: "identity", items: [
      ["whoami", "the 10-second version"],
      ["about", "how I got to signals"],
      ["now", "collecting, analysing, writing"],
      ["journey", "kitchens, SRE, radio"]
    ]},
    { group: "work", items: [
      ["focus", "OSINT · SIGINT · CTI"],
      ["skills", "self-assessed, by discipline"],
      ["projects", "collection, analysis, reporting"],
      ["open <id>", "detail for one project"],
      ["stack", "daily drivers"]
    ]},
    { group: "contact", items: [
      ["contact", "email, LinkedIn, location"],
      ["social", "LinkedIn, GitHub"],
      ["email", "open your mail client"]
    ]},
    { group: "shell", items: [
      ["help", "this list (also ? and h)"],
      ["lang", "english / español"],
      ["neofetch", "system and identity"],
      ["ls", "list files (ls -la for detail)"],
      ["cat <file>", "print a file"],
      ["banner", "redraw the ASCII header"],
      ["btop", "system monitor, the fun kind"],
      ["clear", "wipe the output (also cls)"],
      ["history", "recent commands"],
      ["pwd", "where am I"],
      ["uname -a", "system information"],
      ["echo <text>", "say it back"],
      ["theme", "nordic / amber / ice"],
      ["crt", "bloom / glitch on or off"]
    ]},
    { group: "fun", items: [
      ["scan", "simulated nmap against pizca.me"],
      ["spectrum", "a small waterfall"],
      ["glitch", "soft signal degradation"],
      ["sudo", "do not"],
      ["rm -rf /", "definitely do not"],
      ["exit", "leave quietly"]
    ]}
  ],

  outputs: {
    whoami:
      "<p class='out-h'>Pablo Soler</p>" +
      "<p class='out-p dim'>OSINT · SIGINT · CTI</p>" +
      "<div class='kv'>" +
        "<span class='kv__k'>disciplines</span><span class='kv__v'>open-source investigation · signals · " +
          "cyber threat intelligence</span>" +
        "<span class='kv__k'>collecting</span><span class='kv__v'>RTL-SDR · ADS-B/AIS · radiosondes " +
          "· weather satellites</span>" +
        "<span class='kv__k'>analysing</span><span class='kv__v'>verification · geolocation · " +
          "infrastructure · attribution</span>" +
        "<span class='kv__k'>based</span><span class='kv__v'>La Puebla de Híjar, Teruel · ES/EN</span>" +
        "<span class='kv__k'>status</span><span class='kv__v'>open to OSINT, SIGINT and CTI work · " +
          "<button type='button' class='cmd-link' data-cmd='contact'>contact</button></span>" +
      "</div>",

    about:
      "<p class='out-p'>Fifteen years in professional kitchens — DiverXO, Coya, El Willy, Manfreds " +
      "&amp; Relae — and three years as an SRE taught me the two things this work runs on: document " +
      "the procedure, and stay useful when the system is on fire.</p>" +
      "<p class='out-p'>Since 2020 the work has been signals and sources: RTL-SDR reception, Vaisala " +
      "RS41 radiosondes at 403 MHz, Meteor-M2 LRPT at 137 MHz, ADS-B and AIS, satellite imagery — " +
      "and the open-source investigation built on top of it: geolocation, verification, " +
      "infrastructure mapping.</p>" +
      "<p class='out-p'>Today: OSINT collection and verification, SIGINT reception and decoding, CTI " +
      "analysis and reporting. The radios and the lab are how I keep the theory honest.</p>" +
      "<div class='box'><p class='box__title'>method</p>" +
      "<p class='out-p'>collect it. verify it. correlate it. attribute it — or say you cannot. then " +
      "write it down.</p></div>" +
      "<p class='out-p dim'>Remote from rural Aragón. Oko, the dog, approves the OPSEC.</p>",

    now:
      "<p class='out-h'>now <span class='dim'>// autumn 2026</span></p>" +
      "<div class='kv'>" +
        "<span class='kv__k'>collecting</span><span class='kv__v'>RS41 radiosondes 403 MHz · Meteor-M2 " +
          "LRPT 137 MHz · ADS-B/AIS</span>" +
        "<span class='kv__k'>building</span><span class='kv__v'>an open SIGINT station: RTL-SDR + " +
          "antennas + decode stack + a notes database</span>" +
        "<span class='kv__k'>investigating</span><span class='kv__v'>OSINT geolocation and " +
          "infrastructure mapping</span>" +
        "<span class='kv__k'>analysing</span><span class='kv__v'>CTI — IOC triage · ATT&amp;CK mapping " +
          "· threat reporting</span>" +
        "<span class='kv__k'>studying</span><span class='kv__v'>HAREC amateur radio licence</span>" +
        "<span class='kv__k'>open to</span><span class='kv__v'>OSINT · SIGINT · CTI</span>" +
        "<span class='kv__k'>based</span><span class='kv__v'>Teruel, Spain · remote-friendly</span>" +
      "</div>" +
      "<p class='out-p dim'>more: <button type='button' class='cmd-link' data-cmd='projects'>projects</button> " +
      "<span class='dim'>·</span> <button type='button' class='cmd-link' data-cmd='contact'>contact</button></p>",

    focus:
      "<div class='focus'>" +
        "<div class='focus__item'>" +
          "<p class='out-h'><span class='accent'>01</span> OSINT</p>" +
          "<p class='out-p'>Open-source collection and verification: image and video geolocation, " +
          "chronolocation, infrastructure and corporate footprint mapping, satellite imagery, source " +
          "provenance. Every claim gets a source, a date and a confidence level.</p>" +
          "<p class='note'>geolocation · verification · imagery · infrastructure mapping · provenance</p>" +
        "</div>" +
        "<div class='focus__item'>" +
          "<p class='out-h'><span class='accent'>02</span> SIGINT</p>" +
          "<p class='out-p'>Radio and satellite reception: RTL-SDR and HackRF, antenna work, spectrum " +
          "survey, Vaisala RS41 at 403 MHz, Meteor-M2 LRPT at 137 MHz, ADS-B and AIS. Capture, " +
          "decode, analyse, keep the recordings.</p>" +
          "<p class='note'>RTL-SDR · HackRF · 403 MHz · 137 MHz · ADS-B/AIS · decoding</p>" +
        "</div>" +
        "<div class='focus__item'>" +
          "<p class='out-h'><span class='accent'>03</span> CTI</p>" +
          "<p class='out-p'>Cyber threat intelligence: indicator collection and enrichment, " +
          "infrastructure pivoting, ATT&amp;CK mapping, actor and campaign tracking, and reports a " +
          "decision-maker can act on without a glossary.</p>" +
          "<p class='note'>IOC triage · ATT&amp;CK · infrastructure pivoting · STIX · reporting</p>" +
        "</div>" +
      "</div>" +
      "<p class='out-p dim'>three disciplines, one habit: write down where every claim came from. " +
      "<button type='button' class='cmd-link' data-cmd='projects'>projects</button> has the receipts.</p>",

    skills:
      "<div class='skills'>" +
        "<div class='skill-group'>" +
          "<p class='out-h'>OSINT</p>" +
          "<div class='skill'><span class='skill__name'>source collection</span>" +
            "<span class='skill__bar'>████████░░</span><span class='skill__pct'>80%</span></div>" +
          "<div class='skill'><span class='skill__name'>verification</span>" +
            "<span class='skill__bar'>███████░░░</span><span class='skill__pct'>70%</span></div>" +
          "<div class='skill'><span class='skill__name'>geolocation</span>" +
            "<span class='skill__bar'>███████░░░</span><span class='skill__pct'>70%</span></div>" +
          "<div class='skill'><span class='skill__name'>satellite imagery</span>" +
            "<span class='skill__bar'>██████░░░░</span><span class='skill__pct'>60%</span></div>" +
          "<div class='skill'><span class='skill__name'>infrastructure mapping</span>" +
            "<span class='skill__bar'>██████░░░░</span><span class='skill__pct'>60%</span></div>" +
        "</div>" +
        "<div class='skill-group'>" +
          "<p class='out-h'>SIGINT</p>" +
          "<div class='skill'><span class='skill__name'>RTL-SDR</span>" +
            "<span class='skill__bar'>████████░░</span><span class='skill__pct'>80%</span></div>" +
          "<div class='skill'><span class='skill__name'>RS41 radiosonde</span>" +
            "<span class='skill__bar'>███████░░░</span><span class='skill__pct'>70%</span></div>" +
          "<div class='skill'><span class='skill__name'>Meteor-M2 LRPT</span>" +
            "<span class='skill__bar'>██████░░░░</span><span class='skill__pct'>60%</span></div>" +
          "<div class='skill'><span class='skill__name'>ADS-B / AIS</span>" +
            "<span class='skill__bar'>███████░░░</span><span class='skill__pct'>70%</span></div>" +
          "<div class='skill'><span class='skill__name'>antenna / RF</span>" +
            "<span class='skill__bar'>██████░░░░</span><span class='skill__pct'>60%</span></div>" +
        "</div>" +
        "<div class='skill-group'>" +
          "<p class='out-h'>CTI</p>" +
          "<div class='skill'><span class='skill__name'>IOC triage</span>" +
            "<span class='skill__bar'>██████░░░░</span><span class='skill__pct'>60%</span></div>" +
          "<div class='skill'><span class='skill__name'>ATT&amp;CK mapping</span>" +
            "<span class='skill__bar'>██████░░░░</span><span class='skill__pct'>60%</span></div>" +
          "<div class='skill'><span class='skill__name'>infrastructure pivoting</span>" +
            "<span class='skill__bar'>██████░░░░</span><span class='skill__pct'>60%</span></div>" +
          "<div class='skill'><span class='skill__name'>threat reporting</span>" +
            "<span class='skill__bar'>███████░░░</span><span class='skill__pct'>70%</span></div>" +
        "</div>" +
        "<div class='skill-group'>" +
          "<p class='out-h'>tradecraft / tooling</p>" +
          "<div class='skill'><span class='skill__name'>Linux</span>" +
            "<span class='skill__bar'>████████░░</span><span class='skill__pct'>80%</span></div>" +
          "<div class='skill'><span class='skill__name'>Python</span>" +
            "<span class='skill__bar'>██████░░░░</span><span class='skill__pct'>60%</span></div>" +
          "<div class='skill'><span class='skill__name'>Ghidra / radare2</span>" +
            "<span class='skill__bar'>█████░░░░░</span><span class='skill__pct'>50%</span></div>" +
          "<div class='skill'><span class='skill__name'>ES/EN writing</span>" +
            "<span class='skill__bar'>████████░░</span><span class='skill__pct'>80%</span></div>" +
          "<div class='skill'><span class='skill__name'>OPSEC</span>" +
            "<span class='skill__bar'>█████░░░░░</span><span class='skill__pct'>50%</span></div>" +
        "</div>" +
      "</div>" +
      "<p class='note'>self-assessed; the recordings, the maps and the reports are the real CV.</p>",

    journey:
      "<div class='timeline'>" +
        "<div class='tl'><span class='tl__when'>2006–2020</span><span class='tl__dot'></span>" +
          "<span class='tl__what'>Professional kitchens: Kursaal, DiverXO, Coya London, El Willy " +
          "Shanghai, Manfreds &amp; Relae. Precision, pressure, procedures.</span></div>" +
        "<div class='tl'><span class='tl__when'>2020–2023</span><span class='tl__dot'></span>" +
          "<span class='tl__what'>SRE at dftek and Codeoscopic: infrastructure reliability, " +
          "monitoring, incident response, postmortems and runbooks.</span></div>" +
        "<div class='tl'><span class='tl__when'>2020–now</span><span class='tl__dot'></span>" +
          "<span class='tl__what'>Independent signals and open-source research: RTL-SDR, " +
          "radiosondes, satellite imagery, ADS-B/AIS and OSINT.</span></div>" +
        "<div class='tl'><span class='tl__when'>2024–2025</span><span class='tl__dot'></span>" +
          "<span class='tl__what'>Repair bench: agricultural drones and industrial electronics at " +
          "component level. Where the hardware stops being abstract.</span></div>" +
        "<div class='tl'><span class='tl__when'>2025–2026</span><span class='tl__dot'></span>" +
          "<span class='tl__what'>CTI practice: threat intelligence, IOC handling, ATT&amp;CK " +
          "mapping and reporting.</span></div>" +
        "<div class='tl'><span class='tl__when'>now</span><span class='tl__dot'></span>" +
          "<span class='tl__what'>pizca.sec is live. Open to OSINT, SIGINT and CTI work.</span></div>" +
      "</div>",

    contact:
      "<p class='out-h'>let's talk</p>" +
      "<p class='out-p'>An OSINT investigation, a SIGINT collection problem, or a CTI report that " +
      "has to survive scrutiny? Email is fastest.</p>" +
      "<div class='contact'><div class='kv'>" +
        "<span class='kv__k'>email</span><span class='kv__v'>" +
          "<a class='link' href='mailto:hola@pizca.me'>hola@pizca.me</a></span>" +
        "<span class='kv__k'>linkedin</span><span class='kv__v'>" +
          "<a class='link' href='https://www.linkedin.com/in/pablo-soler-540a4931/' rel='me noopener' " +
          "target='_blank'>linkedin.com/in/pablo-soler</a></span>" +
        "<span class='kv__k'>github</span><span class='kv__v'>" +
          "<a class='link' href='https://github.com/holasoysoler' rel='me noopener'>" +
          "github.com/holasoysoler</a></span>" +
        "<span class='kv__k'>location</span><span class='kv__v'>La Puebla de Híjar, Teruel, Spain " +
          "· remote-friendly</span>" +
        "<span class='kv__k'>focus</span><span class='kv__v'>OSINT · SIGINT · CTI</span>" +
        "<span class='kv__k'>languages</span><span class='kv__v'>Spanish (native) · English " +
          "(bilingual) · Italian (professional) · Chinese (basic)</span>" +
        "<span class='kv__k'>availability</span><span class='kv__v'>open to OSINT, SIGINT and CTI " +
          "work</span>" +
      "</div></div>" +
      "<p class='out-p dim'><button type='button' class='cmd-link' data-cmd='email'>email me</button> " +
      "// or copy the address above; no forms, no calendars.</p>",

    social:
      "<p class='out-h'>elsewhere</p>" +
      "<div class='kv'>" +
        "<span class='kv__k'>linkedin</span><span class='kv__v'>" +
          "<a class='link' href='https://www.linkedin.com/in/pablo-soler-540a4931/' rel='me noopener' " +
          "target='_blank'>pablo-soler</a> <span class='dim'>· full professional history</span></span>" +
        "<span class='kv__k'>github</span><span class='kv__v'>" +
          "<a class='link' href='https://github.com/holasoysoler' rel='me noopener'>" +
          "github.com/holasoysoler</a> <span class='dim'>· tooling and experiments</span></span>" +
        "<span class='kv__k'>email</span><span class='kv__v'>" +
          "<a class='link' href='mailto:hola@pizca.me'>hola@pizca.me</a></span>" +
        "<span class='kv__k'>website</span><span class='kv__v'>" +
          "<a class='link' href='https://www.pizca.me'>pizca.me</a></span>" +
      "</div>" +
      "<p class='note'>the full professional history is on LinkedIn; the repos are mostly tooling. " +
      "field notes, decoding logs and reports come next.</p>",

    stack:
      "<p class='out-h'>daily drivers</p>" +
      "<div class='kv'>" +
        "<span class='kv__k'>systems</span><span class='kv__v'>Arch Linux (daily since age 12), " +
          "ghostty, tmux, neovim, zsh, git</span>" +
        "<span class='kv__k'>SIGINT</span><span class='kv__v'>rtl-sdr, hackrf, gnuradio, dump1090, " +
          "radiosonde_auto_rx, satdump, gpredict, kaitai struct</span>" +
        "<span class='kv__k'>OSINT</span><span class='kv__v'>exiftool, qgis, shodan, censys, " +
          "wayback, whois/rdap, google dorking, openstreetmap</span>" +
        "<span class='kv__k'>CTI</span><span class='kv__v'>misp, opencti, stix/taxii, yara, sigma, " +
          "attack navigator</span>" +
        "<span class='kv__k'>satellite</span><span class='kv__v'>noaa apt, meteor lrpt, " +
          "sentinel/landsat, qgis, satellite imagery</span>" +
        "<span class='kv__k'>analysis</span><span class='kv__v'>python, jupyter, sqlite, " +
          "wireshark/tcpdump, ghidra, radare2, binwalk</span>" +
        "<span class='kv__k'>writing</span><span class='kv__v'>markdown, intelligence reports, " +
          "source citations, diagrams</span>" +
        "<span class='kv__k'>infra</span><span class='kv__v'>docker, prometheus/grafana, " +
          "influxdb, linux, self-hosted everything</span>" +
      "</div>" +
      "<p class='note'>nothing exotic. the tools are cheap; the notes are the asset.</p>"
  },

  projects: [
    {
      id: "sigint-lab",
      name: "SIGINT / LAB",
      status: "building",
      tone: "warn",
      summary: "An open receiving station: RTL-SDR and HackRF, antennas, a decode stack and a notes database.",
      tags: ["rtl-sdr", "hackrf", "gnuradio", "antennas"],
      html:
        "<p class='out-p'>A receive-only signals station built from cheap hardware: RTL-SDR and " +
        "HackRF front ends, home-made antennas, a decode stack and one place to keep recordings, " +
        "logs and notes.</p>" +
        "<div class='kv'>" +
          "<span class='kv__k'>bands</span><span class='kv__v'>403 MHz radiosondes · 137 MHz weather " +
          "satellites · 1090 MHz ADS-B · 161.975 MHz AIS</span>" +
          "<span class='kv__k'>doing</span><span class='kv__v'>spectrum survey · antenna builds · " +
          "decoder chain · logging</span>" +
          "<span class='kv__k'>status</span><span class='kv__v'>building · receive-only · passive " +
          "collection</span>" +
        "</div>" +
        "<p class='out-p dim'>no transmissions, no interference, no shortcuts.</p>"
    },
    {
      id: "radiosonde",
      name: "RS41 / TRACK",
      status: "running",
      tone: "ok",
      summary: "Vaisala RS41 reception at 403 MHz: track the sonde, decode telemetry, predict the landing.",
      tags: ["403 MHz", "RS41", "auto_rx", "upper air"],
      html:
        "<p class='out-p'>Upper-air soundings are free intelligence if you can hear them: a weather " +
        "service launches a radiosonde, it transmits on 403 MHz on the way up and the way down, and " +
        "anyone with an SDR and a decoder can follow it.</p>" +
        "<div class='kv'>" +
          "<span class='kv__k'>signal</span><span class='kv__v'>403 MHz · Vaisala RS41 · GFSK</span>" +
          "<span class='kv__k'>decoding</span><span class='kv__v'>radiosonde_auto_rx · GPS and " +
          "pressure/temperature/humidity frames</span>" +
          "<span class='kv__k'>output</span><span class='kv__v'>track · ascent and descent profile " +
          "· landing prediction</span>" +
          "<span class='kv__k'>status</span><span class='kv__v'>running · when a launch is in range</span>" +
        "</div>" +
        "<p class='out-p dim'>a good exercise in patience: one narrow signal, a lot of empty spectrum.</p>"
    },
    {
      id: "sat-lrpt",
      name: "SAT / LRPT",
      status: "building",
      tone: "warn",
      summary: "Weather-satellite reception: Meteor-M2 LRPT at 137 MHz, NOAA APT, imagery processing.",
      tags: ["137 MHz", "LRPT", "APT", "imagery"],
      html:
        "<p class='out-p'>Weather satellites still broadcast in the clear. This is the chain that " +
        "turns a pass overhead into a georeferenced image: antenna, SDR, decoder, calibration, " +
        "archive.</p>" +
        "<div class='kv'>" +
          "<span class='kv__k'>birds</span><span class='kv__v'>Meteor-M2 LRPT · NOAA APT</span>" +
          "<span class='kv__k'>chain</span><span class='kv__v'>turnstile antenna · SDR · satdump · " +
          "georeferencing</span>" +
          "<span class='kv__k'>doing</span><span class='kv__v'>pass timing · calibration · " +
          "imagery processing</span>" +
          "<span class='kv__k'>status</span><span class='kv__v'>building · clear-sky passes only</span>" +
        "</div>" +
        "<p class='out-p dim'>weather is the easy target. the method is the point.</p>"
    },
    {
      id: "osint-geo",
      name: "OSINT / GEO",
      status: "running",
      tone: "ok",
      summary: "Open-source geolocation: image verification, chronolocation, terrain checks and infrastructure mapping.",
      tags: ["geolocation", "verification", "imagery", "mapping"],
      html:
        "<p class='out-p'>A repeatable geolocation workflow: take a photo or a video, find where it " +
        "was taken and when, and record the reasoning so someone else can check it.</p>" +
        "<div class='kv'>" +
          "<span class='kv__k'>method</span><span class='kv__v'>shadows · terrain · landmarks · " +
          "metadata · cross-source corroboration</span>" +
          "<span class='kv__k'>layers</span><span class='kv__v'>sentinel/landsat · openstreetmap · " +
          "street-level · historical imagery</span>" +
          "<span class='kv__k'>output</span><span class='kv__v'>map · source log · confidence level " +
          "· open questions</span>" +
          "<span class='kv__k'>status</span><span class='kv__v'>running · practice and self-directed " +
          "verification</span>" +
        "</div>" +
        "<p class='out-p dim'>if it cannot be checked by a second person, it is not a finding yet.</p>"
    },
    {
      id: "cti-lab",
      name: "CTI / LAB",
      status: "building",
      tone: "warn",
      summary: "A CTI workbench: IOC intake, enrichment, infrastructure pivoting, ATT&CK mapping and reporting.",
      tags: ["MISP", "ATT&CK", "STIX", "IOC"],
      html:
        "<p class='out-p'>A threat-intelligence workbench on a home lab: take raw indicators, " +
        "normalise and enrich them, pivot across infrastructure, map behaviour to ATT&amp;CK, and " +
        "write something a decision-maker can act on.</p>" +
        "<div class='kv'>" +
          "<span class='kv__k'>pipeline</span><span class='kv__v'>intake · normalise · enrich · " +
          "pivot</span>" +
          "<span class='kv__k'>mapping</span><span class='kv__v'>ATT&amp;CK techniques · actor and " +
          "campaign notes</span>" +
          "<span class='kv__k'>output</span><span class='kv__v'>report template with sources, " +
          "confidence and recommended actions</span>" +
          "<span class='kv__k'>status</span><span class='kv__v'>building · self-directed, own " +
          "hardware</span>" +
        "</div>" +
        "<p class='out-p dim'>the report is the deliverable. a feed with no analysis is noise.</p>"
    },
    {
      id: "pizca-me",
      name: "PIZCA.ME",
      status: "live",
      tone: "ok",
      summary: "This site: hand-written HTML, CSS and JS. No framework, no trackers, keyboard first.",
      tags: ["html", "css", "js", "no-deps"],
      html:
        "<p class='out-p'>The site you are reading. One HTML file, one stylesheet, one script, no " +
        "build step, no analytics, no fonts from anyone else's server. If it needed a framework " +
        "to say who I am, it would be the wrong site.</p>" +
        "<div class='kv'>" +
          "<span class='kv__k'>goal</span><span class='kv__v'>a portfolio that is also proof of " +
          "work</span>" +
          "<span class='kv__k'>doing</span><span class='kv__v'>command engine, CRT styling, " +
          "content, accessibility, 320px to 1440px</span>" +
          "<span class='kv__k'>status</span><span class='kv__v'>live · still being tuned</span>" +
        "</div>"
    }
  ],

  files: [
    { name: "about.txt", target: "about", note: "Pablo, briefly" },
    { name: "contact.txt", target: "contact", note: "reach me" },
    { name: "focus.txt", target: "focus", note: "OSINT, SIGINT, CTI" },
    { name: "journey.txt", target: "journey", note: "kitchens, SRE, radio" },
    { name: "skills.txt", target: "skills", note: "tools, self-assessed" },
    { name: "stack.txt", target: "stack", note: "daily drivers" },
    { name: "projects.txt", target: "projects", note: "signals, sources, reports" }
  ]
};
