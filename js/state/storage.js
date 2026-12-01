const STORAGE_KEY = "arcana_user_state";

export const DEFAULT_STATE = {
  profile: {
    name: ""
  },
  settings: {
    language: "es", // "es" | "en" | "fr"
    theme: "dark"   // "dark" | "light"
  },
  progress: {
    xp: 0,
    streak: 0,
    bestStreak: 0,
    lastActiveDate: "",
    activeDays: [],
    completedLessons: {},
    unlockedSections: ["sec-major"],
    learnedCards: [],
    quizHistory: []
  }
};

function sanitizeString(value, maxLength = 80) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

export function normalizeState(raw) {
  const base = {
    profile: { ...DEFAULT_STATE.profile },
    settings: { ...DEFAULT_STATE.settings },
    progress: {
      ...DEFAULT_STATE.progress,
      activeDays: [],
      completedLessons: {},
      unlockedSections: ["sec-major"],
      learnedCards: [],
      quizHistory: []
    }
  };

  if (!raw || typeof raw !== "object") return base;

  if (raw.profile && typeof raw.profile === "object") {
    base.profile.name = sanitizeString(raw.profile.name, 60);
  }

  if (raw.settings && typeof raw.settings === "object") {
    if (["es", "en", "fr"].includes(raw.settings.language)) {
      base.settings.language = raw.settings.language;
    }
    if (["dark", "light"].includes(raw.settings.theme)) {
      base.settings.theme = raw.settings.theme;
    }
  }

  if (raw.progress && typeof raw.progress === "object") {
    base.progress.xp =
      typeof raw.progress.xp === "number" && Number.isFinite(raw.progress.xp) && raw.progress.xp >= 0
        ? Math.floor(raw.progress.xp)
        : 0;

    base.progress.streak =
      typeof raw.progress.streak === "number" && Number.isFinite(raw.progress.streak) && raw.progress.streak >= 0
        ? Math.floor(raw.progress.streak)
        : 0;

    base.progress.bestStreak =
      typeof raw.progress.bestStreak === "number" && Number.isFinite(raw.progress.bestStreak) && raw.progress.bestStreak >= 0
        ? Math.floor(raw.progress.bestStreak)
        : base.progress.streak;

    base.progress.lastActiveDate = sanitizeString(raw.progress.lastActiveDate, 30);

    if (Array.isArray(raw.progress.activeDays)) {
      base.progress.activeDays = raw.progress.activeDays
        .filter((d) => typeof d === "string")
        .slice(-90);
    }

    if (raw.progress.completedLessons && typeof raw.progress.completedLessons === "object") {
      Object.entries(raw.progress.completedLessons).forEach(([key, val]) => {
        if (typeof key === "string" && val) {
          base.progress.completedLessons[key] = val;
        }
      });
    }

    if (Array.isArray(raw.progress.unlockedSections)) {
      const cleanSections = raw.progress.unlockedSections.filter((s) => typeof s === "string");
      base.progress.unlockedSections = cleanSections.length
        ? Array.from(new Set(["sec-major", ...cleanSections]))
        : ["sec-major"];
    }

    if (Array.isArray(raw.progress.learnedCards)) {
      base.progress.learnedCards = Array.from(
        new Set(raw.progress.learnedCards.filter((id) => typeof id === "string"))
      );
    }

    if (Array.isArray(raw.progress.quizHistory)) {
      base.progress.quizHistory = raw.progress.quizHistory.slice(-100);
    }
  }

  return base;
}

export function loadState() {
  try {
    const rawText = localStorage.getItem(STORAGE_KEY);
    if (!rawText) return normalizeState(null);
    return normalizeState(JSON.parse(rawText));
  } catch (_) {
    return normalizeState(null);
  }
}

export function saveState(state) {
  const clean = normalizeState(state);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch (_) {
    // Evita fallos si el almacenamiento local no está disponible
  }
  return clean;
}

export function applyTheme(theme) {
  const safeTheme = theme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = safeTheme;
}