// Textos de la web en español. `en.ts` tiene la misma forma: si falta un texto, no compila.
// Las funciones arman textos con números o nombres.

import type { ApiErrorCode, ValidationIssue } from "@age-overlay/shared";

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

/** Errores de la API (por `code`) y de Better Auth (registro e ingreso). */
const apiErrors = {
  INVALID_DATA: "Datos inválidos",
  LOGIN_REQUIRED: "Tenés que iniciar sesión",
  MODERATORS_ONLY: "Solo moderadores",
  NOT_STRATEGY_OWNER: "Solo el autor o un moderador puede modificarla",
  NOT_COMMENT_OWNER: "Solo el autor o un moderador puede borrarlo",
  STRATEGY_NOT_FOUND: "Estrategia no encontrada",
  COMMENT_NOT_FOUND: "Comentario no encontrado",
  REPORT_NOT_FOUND: "Reporte no encontrado",
  RATE_LIMITED: "Demasiados pedidos: probá de nuevo en un minuto",
  BAD_REQUEST: "Pedido inválido",
  INTERNAL: "Error del servidor. Probá de nuevo en un rato.",
  INVALID_EMAIL_OR_PASSWORD: "Email o contraseña incorrectos",
  USER_ALREADY_EXISTS: "Ya existe una cuenta con ese email",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Ya existe una cuenta con ese email",
  PASSWORD_TOO_SHORT: "La contraseña es muy corta (mínimo 8 caracteres)",
  PASSWORD_TOO_LONG: "La contraseña es muy larga",
  INVALID_EMAIL: "El email no es válido",
  INVALID_PASSWORD: "La contraseña no es correcta",
  TOO_MANY_REQUESTS: "Demasiados intentos: probá de nuevo en un rato",
} satisfies Record<ApiErrorCode, string> & Record<string, string>;

/** "al menos 3 caracteres", "como mucho 50"… según lo que se validó. */
const limit = (i: ValidationIssue, n: number) =>
  i.origin === "string"
    ? `${n} ${plural(n, "carácter", "caracteres")}`
    : i.origin === "array" || i.origin === "set"
      ? `${n} ${plural(n, "elemento", "elementos")}`
      : `${n}`;

export const es = {
  meta: {
    description:
      "Overlay open source de estrategias de apertura para Age of Empires II: DE. Gratis, encima del juego y sin tocar su memoria.",
    ogLocale: "es_AR",
  },
  common: {
    dateLocale: "es-AR",
    loading: "Cargando…",
    cancel: "Cancelar",
    delete: "Borrar",
    edit: "Editar",
    continue: "Continuar",
    exportJson: "Exportar JSON",
    anyCiv: "Cualquier civ",
    anyMap: "Cualquier mapa",
    any: "Cualquiera",
    by: "por",
    uploadedBy: (name: string) => `subida por ${name}`,
    verified: "✔ Verificada",
    unlisted: "No listada",
    hidden: "Oculta",
    hiddenByModeration: "Oculta por moderación",
    votes: "Votos",
    winsReported: "Victorias reportadas",
    steps: (n: number) => `${n} ${plural(n, "paso", "pasos")}`,
    /** "62% de 13 partidas". */
    winrate: (pct: number, games: number) =>
      `${pct}% de ${games} ${plural(games, "partida", "partidas")}`,
    noApi: "No se pudo conectar con la API. ¿Está corriendo?",
    unexpected: "Error inesperado",
    root: "(raíz)",
    signInLink: "Ingresá",
  },
  apiErrors,
  /** Un problema de validación, por el `code` de zod. */
  issue: (i: ValidationIssue): string => {
    switch (i.code) {
      case "too_small":
        if (i.minimum === undefined) return "es muy corto";
        if (i.minimum === 1 && i.origin !== "number") return "no puede estar vacío";
        return i.origin === "number"
          ? `tiene que ser ${i.inclusive === false ? "mayor que" : "al menos"} ${i.minimum}`
          : `tiene que tener al menos ${limit(i, i.minimum)}`;
      case "too_big":
        if (i.maximum === undefined) return "es muy largo";
        return i.origin === "number"
          ? `tiene que ser ${i.inclusive === false ? "menor que" : "como mucho"} ${i.maximum}`
          : `puede tener como mucho ${limit(i, i.maximum)}`;
      case "invalid_type":
        return "falta o no tiene el tipo correcto";
      case "invalid_format":
        return "no tiene el formato correcto";
      case "invalid_value":
        return "no es un valor permitido";
      default:
        return "no es válido";
    }
  },
  lang: {
    label: "Idioma",
    es: "Español",
    en: "English",
  },
  nav: {
    main: "Navegación principal",
    strategies: "Estrategias",
    create: "Crear",
    download: "Descargar",
    stats: "Estadísticas",
    moderation: "Moderación",
    signIn: "Ingresar",
    signUp: "Crear cuenta",
    signOut: "Salir",
    privacy: "Privacidad",
    security: "Seguridad",
  },
  footer: {
    tagline: "AoE2 Overlay · Open source · MIT",
    legalBefore: "Age of Empires II © Microsoft Corporation. AoE2 Overlay fue creado según las",
    legalRules: "Game Content Usage Rules",
    legalAfter:
      "de Microsoft usando assets de Age of Empires II, y no está respaldado ni afiliado con Microsoft.",
  },
  labels: {
    positions: { "1v1": "1 contra 1", flank: "Flanco", pocket: "Bolsillo" } as Record<
      string,
      string
    >,
    mapTypes: { open: "Abierto", closed: "Cerrado", hybrid: "Híbrido", water: "Agua" } as Record<
      string,
      string
    >,
    difficulties: {
      beginner: "Principiante",
      intermediate: "Intermedio",
      advanced: "Avanzado",
    } as Record<string, string>,
    ages: { 1: "Alta Edad Media", 2: "Feudal", 3: "Castillos", 4: "Imperial" } as Record<
      number,
      string
    >,
    roles: { user: "Jugador", moderator: "Moderador", admin: "Administrador" },
  },
  timeline: {
    startsAt: "Tiempo de juego en que empieza el paso",
    population: "Población total: aldeanos + explorador inicial",
    villagersAndScout: (n: number) => `(${n} ald. + explorador)`,
  },
  comments: {
    title: "Comentarios",
    empty: "Todavía nadie comentó. ¿La probaste?",
    confirmDelete: "¿Borrar el comentario?",
    yours: "Tu comentario",
    placeholder: "Contá cómo te fue, qué cambiarías o contra qué funciona",
    sending: "Enviando…",
    send: "Comentar",
    toComment: "para comentar.",
  },
  actions: {
    voteUp: "Votar a favor",
    voteDown: "Votar en contra",
    favorite: "Favorita",
    openInOverlay: "Abrir en el overlay",
    openInOverlayHint: "Requiere AoE2 Overlay 0.3 o posterior instalado en esta PC",
    confirmDelete: (name: string) => `¿Borrar "${name}"? No se puede deshacer.`,
    report: "Reportar",
    reportPrompt:
      "¿Por qué reportás esta estrategia? (spam, contenido ofensivo, copia sin crédito…)",
    reported: "Gracias, un moderador lo va a revisar.",
  },
  results: {
    noResults: "Todavía no hay resultados.",
    note: "(lo reportan los usuarios; el overlay lo hace solo si detecta la partida)",
    thanks: "¡Gracias por reportarlo!",
    played: "¿La jugaste?",
    won: "Gané",
    lost: "Perdí",
    toReport: "para reportar tus partidas.",
  },
  moderation: {
    title: "MODERACIÓN",
    metaTitle: "Moderación",
    open: (n: number) => `${n} ${plural(n, "reporte abierto", "reportes abiertos")}`,
    empty: "No hay reportes pendientes. 🎉",
    hide: "Ocultar estrategia",
    resolve: "Resolver sin ocultar",
    dismiss: "Descartar",
  },
  deleteAccount: {
    title: "Eliminar mi cuenta",
    confirm: "¿Seguro? Tu cuenta se borra para siempre.",
    wrongPassword: "La contraseña no es correcta.",
    failed: "No se pudo eliminar la cuenta. Probá de nuevo en un rato.",
    explain:
      "Se borran tu cuenta, tus votos y tus favoritas. Las estrategias que publicaste quedan en el catálogo sin autor.",
    passwordLabel: "Confirmá con tu contraseña (si entraste con Discord, dejalo vacío)",
    deleting: "Eliminando…",
  },
  auth: {
    loginTitle: "INGRESAR",
    registerTitle: "CREAR CUENTA",
    loginMeta: "Ingresar",
    registerMeta: "Crear cuenta",
    name: "Nombre o nick",
    email: "Email",
    password: "Contraseña",
    password2: "Repetir contraseña",
    mismatch: "Las contraseñas no coinciden",
    login: "Ingresar",
    register: "Crear cuenta",
    loginDiscord: "Ingresar con Discord",
    registerDiscord: "Crear cuenta con Discord",
    haveAccount: "¿Ya tenés cuenta?",
    noAccount: "¿No tenés cuenta?",
    createFree: "Creala gratis",
  },
  device: {
    metaTitle: "Conectar el overlay",
    title: "CONECTAR EL OVERLAY",
    badCode: "Ese código no existe. Revisá que sea el que muestra el overlay.",
    expired: "El código venció. Pedí uno nuevo desde el overlay.",
    used: "Ese código ya se usó.",
    enterBefore: "Escribí el código que te muestra el overlay en",
    enterWhere: "Ajustes → Cuenta",
    codeLabel: "Código del overlay",
    confirmBefore: "¿Conectar el overlay de esta PC con tu cuenta",
    confirmAfter: "? Va a poder ver tus favoritas.",
    warning:
      "Confirmá solo si este código lo ves en tu propio overlay. Si alguien te lo pasó, cancelá.",
    connect: "Conectar",
    approved:
      "✓ Listo. Volvé al overlay: en unos segundos va a aparecer tu cuenta. Ya podés cerrar esta pestaña.",
    denied: "Cancelado. El overlay no quedó conectado.",
  },
  importLink: {
    metaTitle: "Importar estrategia",
    title: "IMPORTAR ESTRATEGIA",
    format:
      "No se pudo leer la estrategia del link: puede estar cortado o venir de una versión más nueva.",
    invalid: "El link trae datos, pero no tienen el formato de una estrategia.",
    reading: "Leyendo la estrategia…",
    empty: "Este link no trae ninguna estrategia.",
    alsoBefore: "También podés pegar el JSON con",
    alsoButton: "Importar JSON",
    alsoMiddle: "al",
    alsoLink: "crear una estrategia",
    author: (name: string) => `Autor: ${name}`,
    maps: (list: string) => ` · Mapas: ${list}`,
    original: "Ver la partida original",
    notSaved:
      "Todavía no se guardó nada. Revisala en el editor (los aldeanos por recurso de una partida son estimados) y publicala, o descargá el JSON para usarla en otro lado.",
    editPublish: "Editar y publicar",
    download: "Descargar JSON",
  },
  filters: {
    all: "Todos",
    search: "Buscar",
    searchPlaceholder: "Nombre de la estrategia",
    civ: "Civilización",
    map: "Mapa",
    mapType: "Tipo de mapa",
    position: "Posición",
    order: "Orden:",
    top: "Más votadas",
    new: "Más nuevas",
    clear: "Limpiar filtros",
  },
  chip: { remove: "Quitar", add: "+ Agregar…" },
  editor: {
    variant: (name: string) => `${name} (variante)`,
    importFailed: (json: boolean) =>
      `No se pudo importar: ${json ? "JSON inválido" : "no tiene el formato esperado"}`,
    check: "Revisá estos datos:",
    edit: "Editar",
    preview: "Vista previa",
    importJson: "Importar JSON",
    fileName: "estrategia",
    pasteJson:
      "Pegá una estrategia en formato JSON (compatible con Build Order Guide / RTS Overlay):",
    import: "Importar",
    fillRequired: "Completá los datos obligatorios para ver la vista previa.",
    name: "Nombre *",
    civs: "Civilizaciones",
    civsEmpty: "Genérica (cualquier civ)",
    vsCivs: "Rivales ideales",
    maps: "Mapas",
    mapsEmpty: "Ninguno en particular",
    mapType: "Tipo de mapa",
    position: "Posición",
    difficulty: "Dificultad",
    visibility: "Visibilidad",
    public: "Pública",
    unlisted: "No listada (solo con el link)",
    author: "Autor original *",
    source: "Fuente (video o guía original)",
    description: "Descripción",
    tags: "Tags (separados por coma)",
    tagsPlaceholder: "feudal, arqueros, agresiva",
    steps: "Pasos",
    villagers: "Aldeanos",
    age: "Edad",
    ends: "Termina",
    endsHint: "Tiempo de juego en que termina el paso (m:ss). Vacío: se estima.",
    up: "Subir",
    down: "Bajar",
    deleteStep: "Borrar paso",
    notes: "Notas (una por línea)",
    notesPlaceholder: "6 aldeanos a las ovejas",
    addStep: "+ Agregar paso",
    saving: "Guardando…",
    saveChanges: "Guardar cambios",
    publish: "Publicar estrategia",
    fields: {
      name: "Nombre",
      author: "Autor",
      source: "Fuente",
      civilization: "Civilización",
      build_order: "Pasos",
      notes: "notas",
      villager_count: "aldeanos",
      time: "tiempo",
    } as Record<string, string>,
    strategy: "Estrategia",
    sumWarning: (step: number, sum: number, villagers: number) =>
      `Paso #${step}: los recursos suman ${sum} pero hay ${villagers} aldeanos`,
  },
  strategies: {
    metaTitle: "Estrategias",
    eyebrow: "Comunidad",
    title: "ESTRATEGIAS",
    create: "+ Crear estrategia",
    count: (n: number) => `${n} ${plural(n, "estrategia", "estrategias")}`,
    none: "No hay estrategias con esos filtros.",
    createFirst: "¿Creás la primera?",
    prev: "← Anterior",
    next: "Siguiente →",
    page: (page: number, pages: number) => `Página ${page} de ${pages}`,
  },
  strategy: {
    back: "← Estrategias",
    civ: "Civilización",
    maps: "Mapas",
    mapType: "Tipo de mapa",
    position: "Posición",
    difficulty: "Dificultad",
    vsCivs: "Rivales ideales",
    source: "fuente original",
    basedOn: "Basada en",
    steps: (n: number) => `Pasos · ${n}`,
    timesNote:
      "Cada tiempo indica cuándo empieza el paso, en tiempo de juego. Si el autor no lo cargó, se estima con los aldeanos, el telar y otras tecnologías del centro urbano, los avances de edad y los bonus de la civilización, igual que en el overlay.",
    changeTitle: "¿La querés cambiar?",
    changeText:
      "Hacé tu propia variante: se copia la estrategia, la editás y se publica con un link a esta.",
    makeVariant: "Hacer una variante",
    useTitle: "¿Usarla en el juego?",
    useText:
      'Con el overlay instalado, tocá "Abrir en el overlay": la estrategia queda elegida. Las públicas también se sincronizan solas.',
    downloadOverlay: "Descargar overlay",
    notFoundTitle: "NO ENCONTRADA",
    notFoundText: "Esta estrategia no existe o fue ocultada.",
    seeAll: "Ver estrategias",
    newMeta: "Crear estrategia",
    newTitle: "NUEVA ESTRATEGIA",
    newVariantTitle: "NUEVA VARIANTE",
    basedOnBefore: "Basada en",
    basedOnAfter:
      ". La original sigue igual; esta se publica a tu nombre y muestra el link a la original.",
    editMeta: "Editar estrategia",
    editTitle: "EDITAR",
  },
  profile: {
    metaTitle: "Mi perfil",
    mine: (n: number) => `Mis estrategias · ${n}`,
    create: "+ Crear",
    mineEmpty: "Todavía no publicaste estrategias.",
    favorites: (n: number) => `Favoritas · ${n}`,
    favoritesEmpty: "Marcá estrategias con ☆ para tenerlas a mano.",
    explore: "Explorar",
  },
  landing: {
    demoSteps: [
      "6 aldeanos a las ovejas",
      "4 a madera con campamento",
      "Atraer el primer jabalí",
      "4 a bayas con molino",
      "Telar y avanzar a Feudal",
    ],
    topline: "Estrategias de apertura",
    example: "Ejemplo del overlay",
    exampleHead: "Scouts · Alta Edad Media",
    demoEyebrow: "En 40 segundos",
    demoTitle: "Miralo en acción",
    demoVideo:
      "Demo de AoE2 Overlay: elegir mapa y civilización, jugar con el reloj y ver las estrategias de la comunidad",
    demoSteps3: [
      ["Elegí mapa y civilización", "Te sugiere estrategias para tu civ y el mapa que te tocó."],
      [
        "Dale start (o dejá que lo detecte)",
        "El reloj sigue al del juego y cada paso aparece a su tiempo. Con tu perfil, arranca solo al empezar la partida.",
      ],
      ["Seguí el ritmo", "Aldeanos, recursos y lo que viene después, sin salir del juego."],
    ] as [string, string][],
    downloadWindows: "⬇ Descargar para Windows",
    statement: [
      "AoE2 Overlay te guía paso a paso",
      "en tu apertura, encima del juego,",
      "sin tocar el juego ni su memoria.",
      "Elegí mapa y civilización, dale start",
      "y seguí el ritmo de los pros",
    ],
    aboutStats: {
      strategies: "Estrategias",
      civs: "Civilizaciones",
      maps: "Mapas",
      speed: "Velocidad del reloj",
      code: "Código (MIT)",
      codeValue: "Abierto",
      price: "Precio",
      priceValue: "Gratis",
    },
    project: "El proyecto",
    downloadLabel: "Descarga",
    logoAlt: "Logo de AoE2 Overlay",
    introText:
      "Gratis y de código abierto. Las estrategias las crea y las vota la comunidad, y podés auditar cada línea del código en GitHub.",
    seeCode: "Ver el código",
    moreTools: "Más herramientas",
    replaysLead: "Reviví tus partidas de Age of Empires II: mirá qué hizo cada jugador y cuándo.",
    replaysVideo:
      "Demo de AoE2 Replays: una partida reproducida en el mapa y el análisis de cada jugador",
    replaysPoints: [
      "Mirá cualquier partida en el mapa con los gráficos del juego: cada civilización con su arquitectura, aldeanos trabajando y ejércitos en marcha.",
      "Buscá a cualquier jugador y abrí sus partidas online, sin subir nada. O subí tu archivo .aoe2record.",
      "Analizá a cada jugador: APM, cuándo avanzó de edad y su build order completo.",
      "Copiá la partida como texto para preguntarle a una IA qué pasó.",
    ],
    replaysText:
      "Gratis, en el navegador y de código abierto. Es otro proyecto de fans, hecho por el mismo equipo.",
    openReplays: "Abrir AoE2 Replays",
  },
  download: {
    metaTitle: "Descargar",
    eyebrow: "Windows 10 / 11 · Gratis · Open source",
    title: "DESCARGAR",
    button: "⬇ Descargar para Windows",
    steps: [
      ["Descargá el instalador", "Bajá el archivo .exe del último release en GitHub."],
      [
        "Instalalo",
        "Windows puede mostrar el aviso de SmartScreen porque el instalador todavía no está firmado. Elegí «Más información» → «Ejecutar de todas formas». El código es abierto: podés revisarlo antes.",
      ],
      [
        "Elegí tu partida",
        "El overlay aparece arriba a la derecha. Elegí mapa, civilización, rival y una estrategia sugerida.",
      ],
      [
        "Jugá",
        "Tocá «Jugar», y cuando arranque la partida apretá Ctrl + Alt + P. El overlay va mostrando cada paso a tiempo.",
      ],
      [
        "Opcional: que lo haga solo",
        "En Ajustes → Detección automática buscá tu nombre del juego. Al empezar cada partida, el overlay elige civs, mapa y estrategia, y arranca el reloj. También podés ponerlo en inglés, elegir la esquina y el monitor.",
      ],
    ] as [string, string][],
    hotkeysTitle: "Atajos de teclado",
    hotkeys: [
      "Modo edición ↔ modo juego (en juego los clics atraviesan el overlay)",
      "Iniciar / pausar el reloj",
      "Reiniciar el reloj",
      "Adelantar / atrasar 5 segundos",
      "Paso siguiente / anterior",
      "Mostrar / ocultar",
    ],
    hotkeysNote: "Se pueden cambiar en Ajustes dentro del overlay.",
    safeTitle: "¿Es seguro?",
    safeText:
      "El overlay es una ventana común «siempre encima»: no se inyecta en el juego ni lee su memoria. Todo el código está en",
    signingTitle: "Firma de código",
    signingBefore: "El instalador todavía no está firmado. Cada versión publica",
    signingMiddle: "en GitHub para que puedas comprobar que el archivo es el original. Mirá la",
    signingLink: "política de firma",
  },
  privacy: {
    metaTitle: "Privacidad",
    updated: "Última actualización: diciembre de 2026",
    title: "Privacidad",
    lead: "AoE2 Overlay es un proyecto gratuito y open source. Guardamos lo mínimo para que funcione.",
    dataTitle: "Qué datos guardamos",
    data: [
      "Si creás una cuenta: nombre, email y contraseña (guardada como hash, nunca en claro). Si entrás con Discord, tu nombre, email e id de Discord (no guardamos ninguna contraseña).",
      "Lo que hacés con tu cuenta: estrategias que publicás, votos, favoritas, comentarios, resultados de partidas que reportás y reportes.",
      "Por cada sesión iniciada: dirección IP y navegador, para mantener la sesión y proteger la cuenta.",
      "Registros técnicos del servidor, que pueden incluir la IP, para detectar errores y abusos.",
    ],
    statsBefore: "Para las",
    statsLink: "estadísticas públicas",
    statsAfter:
      ": totales por día (páginas vistas, visitantes, overlays abiertos, estrategias vistas y jugadas). Para contar cada visitante una vez por día se guarda un hash de la IP y el navegador con una clave al azar que solo está en memoria y cambia cada día; esas marcas se borran al terminar el día y no permiten saber quién fue.",
    publicTitle: "Qué es público",
    public:
      "Tu nombre aparece junto a las estrategias y los comentarios que publiques. Los resultados que reportás solo se muestran sumados (winrate). Tu email no se muestra a otros usuarios.",
    useTitle: "Para qué los usamos",
    use: "Solo para que funcionen la cuenta, las estrategias y la moderación. No vendemos ni compartimos tus datos, no mostramos publicidad y no usamos servicios de analítica de terceros ni rastreo: las estadísticas son propias y solo guardan totales.",
    cookiesTitle: "Cookies",
    cookies:
      "La web usa únicamente las cookies necesarias para mantener tu sesión iniciada y recordar el idioma que elegiste.",
    overlayTitle: "El overlay de escritorio",
    overlay:
      "No se inyecta en el juego ni lee su memoria. Se conecta a nuestra API para bajar estrategias (con su número de versión) y, si iniciás sesión, para sincronizar tus favoritas. Al tocar «Jugar» avisa qué estrategia elegiste, para las estadísticas; no manda nada de tu cuenta ni de la partida. También consulta GitHub para saber si hay una versión nueva. Si activás la detección automática, consulta tu historial público de partidas en AoE2 Companion (aoe2companion.com) con tu id de perfil; esa consulta va directo desde tu PC a ellos. Tus ajustes, la caché de estrategias y la sesión se guardan en tu PC.",
    rightsTitle: "Tus derechos",
    rightsBefore: "Podés eliminar tu cuenta cuando quieras desde",
    rightsProfile: "tu perfil",
    rightsMiddle:
      ": se borran tu cuenta, tus votos y tus favoritas, y las estrategias que publicaste quedan sin autor. Para ver o corregir tus datos, abrí una",
    rightsIssue: "issue en GitHub",
    rightsAfter:
      "con tu nombre de usuario. Las issues son públicas: no escribas tu email ni otros datos personales ahí.",
  },
  stats: {
    metaTitle: "Estadísticas",
    metaDescription:
      "Visitas de la web, overlays en uso, estrategias más vistas y jugadas, y descargas de AoE2 Overlay. Públicas y sin datos personales.",
    eyebrow: "Públicas · Sin cookies · Sin servicios de terceros",
    title: "ESTADÍSTICAS",
    lead: "Cuánta gente usa AoE2 Overlay: visitas de la web, overlays abiertos, las estrategias que más se miran y se juegan, y las descargas. Solo guardamos totales por día.",
    unavailable: "No se pudieron leer las estadísticas. Probá de nuevo en unos minutos.",
    period: "Período",
    days: (n: number) => (n === 365 ? "Último año" : `${n} días`),
    tiles: {
      visitors: "Visitantes",
      views: "Páginas vistas",
      strategyViews: "Estrategias vistas",
      overlays: "Overlays abiertos",
      plays: "Estrategias jugadas",
      downloads: "Descargas",
    },
    sinceFirst: "desde el primer release",
    since: (date: string) => `Las visitas se cuentan desde el ${date}.`,
    notStarted: "Las visitas todavía no empezaron a contarse.",
    perDay:
      "Los visitantes y los overlays se cuentan una vez por día: alguien que vuelve tres días suma tres.",
    weekOf: (date: string) => `Semana del ${date}`,
    empty: "Todavía no hay datos.",
    browse: "Usá las flechas para recorrer los días.",
    asTable: "Ver como tabla",
    date: "Fecha",
    traffic: "Visitas a la web",
    overlaysTitle: "Overlays abiertos por día",
    overlaysNote:
      "Cada PC con el overlay abierto cuenta una vez por día, al bajar las estrategias.",
    overlaysName: "Overlays",
    versions: "Versión en uso",
    oldVersions: "0.4.3 o anterior",
    playsTitle: "Estrategias jugadas en el overlay",
    playsNote:
      "Cada vez que alguien toca «Jugar». Una misma estrategia cuenta una vez por día y PC.",
    playsName: "Jugadas",
    topPlayed: "Las más jugadas",
    viewedTitle: "Estrategias más vistas en la web",
    viewedNote: "Cada visitante cuenta una vez por día en cada estrategia.",
    plays: (n: number) => plural(n, "partida", "partidas"),
    views: (n: number) => plural(n, "vista", "vistas"),
    topEmpty: (min: number, unit: string) =>
      `Ninguna estrategia llegó a ${min} ${unit} en este período.`,
    resultsTitle: "Resultados reportados",
    resultsWinrate: (games: string, pct: string) =>
      `${games} partidas con resultado en el período: ${pct} ganadas.`,
    resultsNote: "Partidas que los jugadores reportaron como ganadas o perdidas.",
    won: "Ganadas",
    lost: "Perdidas",
    sections: "Secciones de la web",
    sectionNames: {
      home: "Inicio",
      strategies: "Lista de estrategias",
      strategy: "Página de una estrategia",
      create: "Crear o editar",
      import: "Importar",
      download: "Descargar",
      account: "Cuenta",
      moderation: "Moderación",
      privacy: "Privacidad",
      stats: "Estadísticas",
      other: "Otras",
    } as Record<string, string>,
    devicesTitle: "Dispositivo e idioma de los visitantes",
    deviceNames: { desktop: "Computadora", mobile: "Celular o tablet" } as Record<string, string>,
    languagesTitle: "Idioma del navegador",
    languageNames: { es: "Español", en: "Inglés", other: "Otros" } as Record<string, string>,
    downloadsTitle: "Descargas por versión",
    downloadsNote:
      "Según GitHub, desde que salió cada versión. Incluye las actualizaciones automáticas.",
    downloadLatest: "⬇ Descargar la última",
    githubDown: "GitHub no respondió. Probá de nuevo más tarde.",
    accountsTitle: "Cuentas y estrategias",
    accountsNote: "Total acumulado al final de cada semana.",
    accountsChart: "Cuentas creadas",
    accountsName: "Cuentas",
    accountsLine: (accounts: string, strategies: string) =>
      `${accounts} cuentas · ${strategies} estrategias públicas`,
    howTitle: "Cómo se cuenta",
    how: (min: number) => [
      "La web avisa a nuestra API la sección de cada página que abrís (y en la de una estrategia, cuál). Nunca la dirección completa, ni de dónde venías.",
      "Para contarte una vez por día se guarda una marca: un hash de tu IP y tu navegador con una clave al azar que vive solo en memoria y cambia cada día. Las marcas se borran al terminar el día: no se puede saber quién fue ni seguir a nadie de un día al otro.",
      "El overlay se cuenta cuando baja las estrategias al abrirse, con su versión. Al tocar «Jugar» avisa qué estrategia elegiste. No manda nada de la partida ni de tu cuenta.",
      `Sin cookies de seguimiento, sin Google Analytics ni otros servicios. Los robots que se reconocen no cuentan, y una estrategia con menos de ${min} vistas o partidas no aparece en los rankings.`,
      "Se guardan dos años de totales por día. Las descargas las cuenta GitHub.",
    ],
    code: "Ver el código",
  },
};

export type Messages = typeof es;
