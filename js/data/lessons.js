export const SECTIONS = [
  {
    id: "sec-major",
    order: 1,
    group: "major",
    color: "#7c4dff",
    titleEs: "Sección 1 · Arcanos Mayores",
    descEs: "Los 22 arquetipos principales del tarot, desde El Loco hasta El Mundo.",
    badgeEs: "Guardián de los Arcanos Mayores",
    unlocksSectionId: "sec-wands",
    examId: "exam-major"
  },
  {
    id: "sec-wands",
    order: 2,
    group: "wands",
    color: "#e07b2f",
    titleEs: "Sección 2 · Palo de Bastos (Fuego)",
    descEs: "Impulso, iniciativa, creatividad, proyectos y acción (14 cartas).",
    badgeEs: "Maestro de la Chispa de Bastos",
    unlocksSectionId: "sec-cups",
    examId: "exam-wands"
  },
  {
    id: "sec-cups",
    order: 3,
    group: "cups",
    color: "#2f8fd6",
    titleEs: "Sección 3 · Palo de Copas (Agua)",
    descEs: "Emociones, vínculos, intuición, afecto y sensibilidad (14 cartas).",
    badgeEs: "Intérprete de las Aguas de Copas",
    unlocksSectionId: "sec-swords",
    examId: "exam-cups"
  },
  {
    id: "sec-swords",
    order: 4,
    group: "swords",
    color: "#6b7a99",
    titleEs: "Sección 4 · Palo de Espadas (Aire)",
    descEs: "Pensamiento, verdad, decisiones, conflictos y claridad mental (14 cartas).",
    badgeEs: "Estratega del Filo de Espadas",
    unlocksSectionId: "sec-pentacles",
    examId: "exam-swords"
  },
  {
    id: "sec-pentacles",
    order: 5,
    group: "pentacles",
    color: "#c9a227",
    titleEs: "Sección 5 · Palo de Oros (Tierra)",
    descEs: "Recursos, trabajo, estabilidad material, cuerpo y resultados (14 cartas).",
    badgeEs: "Constructor de los Oros",
    unlocksSectionId: null,
    examId: "exam-pentacles"
  }
];

export const LESSONS = [
  // Sección 1: Arcanos Mayores (22 cartas)
  {
    id: "les-major-1",
    sectionId: "sec-major",
    order: 1,
    titleEs: "El Inicio del Viaje (0 – V)",
    subtitleEs: "El Loco hasta El Hierofante",
    tipId: "tip-1",
    cardIds: ["major-0", "major-1", "major-2", "major-3", "major-4", "major-5"]
  },
  {
    id: "les-major-2",
    sectionId: "sec-major",
    order: 2,
    titleEs: "Decisiones y Prueba Interior (VI – X)",
    subtitleEs: "Los Enamorados hasta La Rueda",
    tipId: "tip-2",
    cardIds: ["major-6", "major-7", "major-8", "major-9", "major-10"]
  },
  {
    id: "les-major-3",
    sectionId: "sec-major",
    order: 3,
    titleEs: "Transformación y Sombra (XI – XV)",
    subtitleEs: "La Justicia hasta El Diablo",
    tipId: "tip-4",
    cardIds: ["major-11", "major-12", "major-13", "major-14", "major-15"]
  },
  {
    id: "les-major-4",
    sectionId: "sec-major",
    order: 4,
    titleEs: "Ruptura, Luz y Plenitud (XVI – XXI)",
    subtitleEs: "La Torre hasta El Mundo",
    tipId: "tip-5",
    cardIds: ["major-16", "major-17", "major-18", "major-19", "major-20", "major-21"]
  },

  // Sección 2: Bastos (14 cartas)
  {
    id: "les-wands-1",
    sectionId: "sec-wands",
    order: 5,
    titleEs: "Bastos I: Chispa y Construcción (As – 5)",
    subtitleEs: "Nacimiento de la iniciativa y primeros roces",
    tipId: "tip-3",
    cardIds: ["wands-1", "wands-2", "wands-3", "wands-4", "wands-5"]
  },
  {
    id: "les-wands-2",
    sectionId: "sec-wands",
    order: 6,
    titleEs: "Bastos II: Impulso y Carga (6 – 10)",
    subtitleEs: "Reconocimiento, rapidez y resistencia",
    tipId: "tip-1",
    cardIds: ["wands-6", "wands-7", "wands-8", "wands-9", "wands-10"]
  },
  {
    id: "les-wands-3",
    sectionId: "sec-wands",
    order: 7,
    titleEs: "Bastos III: La Corte del Fuego",
    subtitleEs: "Sota, Caballo, Reina y Rey de Bastos",
    tipId: "tip-4",
    cardIds: ["wands-11", "wands-12", "wands-13", "wands-14"]
  },

  // Sección 3: Copas (14 cartas)
  {
    id: "les-cups-1",
    sectionId: "sec-cups",
    order: 8,
    titleEs: "Copas I: Vínculos y Pesar (As – 5)",
    subtitleEs: "Apertura afectiva, unión y duelo",
    tipId: "tip-3",
    cardIds: ["cups-1", "cups-2", "cups-3", "cups-4", "cups-5"]
  },
  {
    id: "les-cups-2",
    sectionId: "sec-cups",
    order: 9,
    titleEs: "Copas II: Memoria y Plenitud (6 – 10)",
    subtitleEs: "Nostalgia, opciones, búsqueda y armonía",
    tipId: "tip-2",
    cardIds: ["cups-6", "cups-7", "cups-8", "cups-9", "cups-10"]
  },
  {
    id: "les-cups-3",
    sectionId: "sec-cups",
    order: 10,
    titleEs: "Copas III: La Corte del Agua",
    subtitleEs: "Sota, Caballos, Reina y Rey de Copas",
    tipId: "tip-5",
    cardIds: ["cups-11", "cups-12", "cups-13", "cups-14"]
  },

  // Sección 4: Espadas (14 cartas)
  {
    id: "les-swords-1",
    sectionId: "sec-swords",
    order: 11,
    titleEs: "Espadas I: Verdad y Conflicto (As – 5)",
    subtitleEs: "Claridad mental, encrucijada y choque",
    tipId: "tip-3",
    cardIds: ["swords-1", "swords-2", "swords-3", "swords-4", "swords-5"]
  },
  {
    id: "les-swords-2",
    sectionId: "sec-swords",
    order: 12,
    titleEs: "Espadas II: Estrategia y Ruptura (6 – 10)",
    subtitleEs: "Transición, sigilo, bloqueos y cierre",
    tipId: "tip-4",
    cardIds: ["swords-6", "swords-7", "swords-8", "swords-9", "swords-10"]
  },
  {
    id: "les-swords-3",
    sectionId: "sec-swords",
    order: 13,
    titleEs: "Espadas III: La Corte del Aire",
    subtitleEs: "Sota, Caballo, Reina y Rey de Espadas",
    tipId: "tip-1",
    cardIds: ["swords-11", "swords-12", "swords-13", "swords-14"]
  },

  // Sección 5: Oros (14 cartas)
  {
    id: "les-pentacles-1",
    sectionId: "sec-pentacles",
    order: 14,
    titleEs: "Oros I: Semilla y Esfuerzo (As – 5)",
    subtitleEs: "Oportunidad material, equilibrio y carencia",
    tipId: "tip-3",
    cardIds: ["pentacles-1", "pentacles-2", "pentacles-3", "pentacles-4", "pentacles-5"]
  },
  {
    id: "les-pentacles-2",
    sectionId: "sec-pentacles",
    order: 15,
    titleEs: "Oros II: Cultivo y Legado (6 – 10)",
    subtitleEs: "Intercambio, paciencia, oficio y patrimonio",
    tipId: "tip-2",
    cardIds: ["pentacles-6", "pentacles-7", "pentacles-8", "pentacles-9", "pentacles-10"]
  },
  {
    id: "les-pentacles-3",
    sectionId: "sec-pentacles",
    order: 16,
    titleEs: "Oros III: La Corte de la Tierra",
    subtitleEs: "Sota, Caballo, Reina y Rey de Oros",
    tipId: "tip-5",
    cardIds: ["pentacles-11", "pentacles-12", "pentacles-13", "pentacles-14"]
  }
];

export const CUMULATIVE_EXAMS = [
  {
    id: "exam-major",
    sectionId: "sec-major",
    titleEs: "Evaluación Acumulativa · Arcanos Mayores",
    descEs: "Repaso integral de los 22 Arcanos Mayores. Necesitas al menos 80 % para desbloquear Bastos.",
    passThreshold: 80,
    scopeSectionIds: ["sec-major"],
    questionCount: 10
  },
  {
    id: "exam-wands",
    sectionId: "sec-wands",
    titleEs: "Evaluación Acumulativa · Bastos y Mayores",
    descEs: "Combina las 14 cartas de Bastos con Arcanos Mayores previos. Mínimo 80 % para desbloquear Copas.",
    passThreshold: 80,
    scopeSectionIds: ["sec-major", "sec-wands"],
    questionCount: 10
  },
  {
    id: "exam-cups",
    sectionId: "sec-cups",
    titleEs: "Evaluación Acumulativa · Copas y Secciones Previas",
    descEs: "Evalúa Copas junto con Bastos y Arcanos Mayores. Mínimo 80 % para desbloquear Espadas.",
    passThreshold: 80,
    scopeSectionIds: ["sec-major", "sec-wands", "sec-cups"],
    questionCount: 12
  },
  {
    id: "exam-swords",
    sectionId: "sec-swords",
    titleEs: "Evaluación Acumulativa · Espadas y Secciones Previas",
    descEs: "Evalúa Espadas y todo lo aprendido hasta aquí. Mínimo 80 % para desbloquear Oros.",
    passThreshold: 80,
    scopeSectionIds: ["sec-major", "sec-wands", "sec-cups", "sec-swords"],
    questionCount: 12
  },
  {
    id: "exam-pentacles",
    sectionId: "sec-pentacles",
    titleEs: "Evaluación Final Acumulativa · Las 78 Cartas",
    descEs: "Evaluación global de Oros y todo el mazo completo de 78 cartas (mínimo 80 %).",
    passThreshold: 80,
    scopeSectionIds: ["sec-major", "sec-wands", "sec-cups", "sec-swords", "sec-pentacles"],
    questionCount: 15
  }
];