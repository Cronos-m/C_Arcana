import { loadState, saveState, applyTheme, DEFAULT_STATE } from "./state/storage.js";
import { t } from "./data/i18n.js";
import { SECTIONS, LESSONS, CUMULATIVE_EXAMS } from "./data/lessons.js";
import { recordDailyActivity, getActiveStreak } from "./engine/progress.js";
import { generateLessonQuiz, generateCumulativeExam } from "./engine/quiz.js";
import { renderMenuView, bindMenuEvents } from "./ui/menu.js";
import { renderCollectionView, bindCollectionEvents } from "./ui/collection.js";
import {
  renderLearnHomeView,
  renderLessonStudyView,
  renderQuizIntroView,
  renderQuizView,
  renderQuizResultView,
  bindLearnEvents
} from "./ui/learn.js";
import { renderSettingsView, bindSettingsEvents, validateBackupPayload } from "./ui/settings.js";

const APP_VERSION = "v1.0.0";
const PASS_THRESHOLD = 80;

const appEl = document.querySelector("#app");
let state = loadState();
let currentView = "menu";

let collectionFilter = "all";
let collectionSearch = "";
let selectedCardId = null;

let settingsFeedback = null;
let confirmResetState = false;

let learnMode = "home"; // "home" | "study" | "quizIntro" | "quiz" | "result"
let activeLessonId = null;
let studyCardIndex = 0;
let quizSession = null;
let quizResult = null;
let quizIntroTimer = null;

let deferredInstallPrompt = null;
let installBannerDismissed = false;

function clearQuizIntroTimer() {
  if (quizIntroTimer) {
    clearTimeout(quizIntroTimer);
    quizIntroTimer = null;
  }
}

function syncDocumentPreferences() {
  applyTheme(state.settings.theme);
  document.documentElement.lang = state.settings.language || "es";
}

syncDocumentPreferences();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  installBannerDismissed = false;
  render();
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  render();
});

async function triggerPwaInstall() {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  try {
    await deferredInstallPrompt.userChoice;
  } catch (_) {}
  deferredInstallPrompt = null;
  render();
}

function cloneState(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function setState(updater, shouldRender = true) {
  const draft = cloneState(state);
  const next = typeof updater === "function" ? updater(draft) : updater;
  state = saveState(next || draft);
  syncDocumentPreferences();
  if (shouldRender) render();
}

function navigate(view) {
  clearQuizIntroTimer();
  currentView = view;
  settingsFeedback = null;
  confirmResetState = false;
  if (view === "learn") {
    learnMode = "home";
  }
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function canAccessLesson(lessonId) {
  const lesson = LESSONS.find((l) => l.id === lessonId);
  if (!lesson) return false;
  const unlocked = new Set(state.progress.unlockedSections || ["sec-major"]);
  if (!unlocked.has(lesson.sectionId)) return false;

  const secLessons = LESSONS.filter((l) => l.sectionId === lesson.sectionId);
  const idx = secLessons.findIndex((l) => l.id === lesson.id);
  if (idx <= 0) return true;

  const prevLesson = secLessons[idx - 1];
  return Boolean(state.progress.completedLessons?.[prevLesson.id]);
}

function getNextLessonAfterTarget(type, targetId, sectionId) {
  if (type === "lesson") {
    const currentLesson = LESSONS.find((l) => l.id === targetId);
    if (!currentLesson) return null;
    const secLessons = LESSONS.filter((l) => l.sectionId === currentLesson.sectionId);
    const idx = secLessons.findIndex((l) => l.id === currentLesson.id);
    if (idx >= 0 && idx < secLessons.length - 1) {
      return secLessons[idx + 1];
    }
    return null;
  }

  if (type === "cumulative") {
    const section = SECTIONS.find((s) => s.id === sectionId);
    if (section?.unlocksSectionId) {
      return LESSONS.find((l) => l.sectionId === section.unlocksSectionId) || null;
    }
  }
  return null;
}

function startLesson(lessonId) {
  clearQuizIntroTimer();
  if (!canAccessLesson(lessonId)) return;
  const lesson = LESSONS.find((l) => l.id === lessonId);
  if (!lesson) return;
  activeLessonId = lesson.id;
  studyCardIndex = 0;
  learnMode = "study";
  currentView = "learn";
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function beginQuizWithIntro(sessionObj) {
  clearQuizIntroTimer();
  quizSession = sessionObj;
  learnMode = "quizIntro";
  currentView = "learn";
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });

  quizIntroTimer = setTimeout(() => {
    if (currentView === "learn" && learnMode === "quizIntro" && quizSession) {
      learnMode = "quiz";
      render();
    }
  }, 1350);
}

function startLessonQuiz(lessonId) {
  if (!canAccessLesson(lessonId)) return;
  const lesson = LESSONS.find((l) => l.id === lessonId);
  if (!lesson) return;
  beginQuizWithIntro({
    type: "lesson",
    targetId: lesson.id,
    sectionId: lesson.sectionId,
    title: lesson.titleEs,
    passThreshold: PASS_THRESHOLD,
    questions: generateLessonQuiz(lesson),
    currentIndex: 0,
    answeredOptionId: null,
    correctCount: 0,
    failedCardIds: []
  });
}

function startCumulativeExam(examId) {
  const exam = CUMULATIVE_EXAMS.find((e) => e.id === examId);
  if (!exam) return;
  const unlocked = new Set(state.progress.unlockedSections || ["sec-major"]);
  const secLessons = LESSONS.filter((l) => l.sectionId === exam.sectionId);
  const allPassed = secLessons.every((l) => Boolean(state.progress.completedLessons?.[l.id]));
  if (!unlocked.has(exam.sectionId) || !allPassed) return;

  beginQuizWithIntro({
    type: "cumulative",
    targetId: exam.id,
    sectionId: exam.sectionId,
    title: exam.titleEs,
    passThreshold: PASS_THRESHOLD,
    questions: generateCumulativeExam(exam),
    currentIndex: 0,
    answeredOptionId: null,
    correctCount: 0,
    failedCardIds: []
  });
}

function finishQuizSession() {
  if (!quizSession) return;
  const session = quizSession;
  const totalCount = session.questions.length;
  const scorePct = Math.round((session.correctCount / totalCount) * 100);
  const passed = scorePct > PASS_THRESHOLD;
  const xpEarned = Math.max(10, passed ? session.correctCount * 15 : session.correctCount * 5);

  const failedLessonIds = Array.from(
    new Set(
      session.failedCardIds
        .map((cid) => LESSONS.find((l) => l.cardIds.includes(cid))?.id)
        .filter(Boolean)
    )
  );
  const failedLessons = failedLessonIds
    .map((id) => LESSONS.find((l) => l.id === id))
    .filter(Boolean);

  setState((draft) => {
    draft.progress.xp = (draft.progress.xp || 0) + xpEarned;
    recordDailyActivity(draft.progress);

    if (!Array.isArray(draft.progress.quizHistory)) {
      draft.progress.quizHistory = [];
    }
    draft.progress.quizHistory.push({
      targetId: session.targetId,
      type: session.type,
      scorePct,
      passed,
      date: new Date().toISOString()
    });

    if (passed) {
      const prevBest = draft.progress.completedLessons[session.targetId]?.bestScore || 0;
      draft.progress.completedLessons[session.targetId] = {
        completedAt: new Date().toISOString(),
        bestScore: Math.max(scorePct, prevBest)
      };

      if (session.type === "lesson") {
        const lesson = LESSONS.find((l) => l.id === session.targetId);
        if (lesson) {
          const learned = new Set(draft.progress.learnedCards || []);
          lesson.cardIds.forEach((cid) => learned.add(cid));
          draft.progress.learnedCards = Array.from(learned);
        }
      } else if (session.type === "cumulative") {
        const section = SECTIONS.find((s) => s.id === session.sectionId);
        if (section && section.unlocksSectionId) {
          const unlocked = new Set(draft.progress.unlockedSections || ["sec-major"]);
          unlocked.add(section.unlocksSectionId);
          draft.progress.unlockedSections = Array.from(unlocked);
        }
      }
    }
    return draft;
  }, false);

  const nextCandidate = getNextLessonAfterTarget(session.type, session.targetId, session.sectionId);
  const nextLesson = passed && nextCandidate && canAccessLesson(nextCandidate.id) ? nextCandidate : null;

  quizResult = {
    type: session.type,
    targetId: session.targetId,
    title: session.title,
    isCumulative: session.type === "cumulative",
    scorePct,
    correctCount: session.correctCount,
    totalCount,
    passed,
    xpEarned,
    failedLessons,
    nextLesson
  };
  quizSession = null;
  learnMode = "result";
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function exportBackup() {
  const payload = {
    app: "Arcana",
    exportedAt: new Date().toISOString(),
    state
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "arcana-respaldo.json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  settingsFeedback = {
    type: "ok",
    text: t(state.settings.language, "exportSuccessMsg")
  };
  render();
}

function handleImportFile(file) {
  const lang = state.settings.language;
  const reader = new FileReader();
  reader.onload = () => {
    let parsed = null;
    try {
      parsed = JSON.parse(String(reader.result || ""));
    } catch (_) {
      settingsFeedback = { type: "bad", text: t(lang, "importInvalidJsonMsg") };
      render();
      return;
    }

    const validation = validateBackupPayload(parsed);
    if (!validation.valid) {
      settingsFeedback = { type: "bad", text: t(lang, "importInvalidSchemaMsg") };
      render();
      return;
    }

    state = saveState(validation.state);
    syncDocumentPreferences();
    settingsFeedback = {
      type: "ok",
      text: t(state.settings.language, "importSuccessMsg")
    };
    render();
  };
  reader.onerror = () => {
    settingsFeedback = { type: "bad", text: t(lang, "importInvalidJsonMsg") };
    render();
  };
  reader.readAsText(file);
}

function renderInstallBanner(lang) {
  if (!deferredInstallPrompt || installBannerDismissed) return "";
  return `
    <div class="container" style="padding-top:0;padding-bottom:0;">
      <div class="install-banner">
        <div>
          <strong>${t(lang, "installTitle")}</strong>
          <p>${t(lang, "installDesc")}</p>
        </div>
        <div class="install-actions">
          <button type="button" class="btn-install" id="btn-pwa-install">${t(lang, "installAction")}</button>
          <button type="button" class="btn-dismiss" id="btn-pwa-dismiss">${t(lang, "dismissAction")}</button>
        </div>
      </div>
    </div>
  `;
}

function renderTopbar(lang) {
  const streak = getActiveStreak(state.progress);
  return `
    <header class="topbar">
      <div class="topbar-inner">
        <div class="brand-inline" data-nav="menu" style="cursor:pointer;">
          <img src="icons/icon.png" alt="${t(lang, "appName")}">
          <span>${t(lang, "appName")}</span>
        </div>
        <div class="hud-pills">
          <span class="hud-pill">${t(lang, "streakLabel")}: ${streak}</span>
          <span class="hud-pill">${t(lang, "xpLabel")}: ${state.progress.xp}</span>
        </div>
      </div>
    </header>
  `;
}

function renderFooter(lang) {
  const byLine =
    lang === "en"
      ? `Arcana ${APP_VERSION} · Made by Cronos`
      : lang === "fr"
      ? `Arcana ${APP_VERSION} · Créé par Cronos`
      : `Arcana ${APP_VERSION} · Hecho por Cronos`;

  return `
    <footer class="app-footer">
      <p>${byLine}</p>
    </footer>
  `;
}

function renderBottomNav(lang) {
  return `
    <nav class="bottom-nav" aria-label="Navegación principal">
      <button type="button" class="${currentView === "menu" ? "active" : ""}" data-nav="menu">${t(lang, "navMenu")}</button>
      <button type="button" class="${currentView === "learn" ? "active" : ""}" data-nav="learn">${t(lang, "startBtn")}</button>
      <button type="button" class="${currentView === "collection" ? "active" : ""}" data-nav="collection">${t(lang, "navCollection")}</button>
      <button type="button" class="${currentView === "settings" ? "active" : ""}" data-nav="settings">${t(lang, "navSettings")}</button>
    </nav>
  `;
}

function render() {
  const lang = state.settings.language;
  let bodyHtml = "";

  if (currentView === "menu") {
    bodyHtml = renderMenuView({ state, onNavigate: navigate });
  } else if (currentView === "collection") {
    bodyHtml = renderCollectionView({
      state,
      filterMode: collectionFilter,
      searchQuery: collectionSearch,
      selectedCardId
    });
  } else if (currentView === "settings") {
    bodyHtml = renderSettingsView({
      state,
      feedbackMessage: settingsFeedback,
      confirmReset: confirmResetState
    });
  } else if (currentView === "learn") {
    if (learnMode === "study") {
      const lesson = LESSONS.find((l) => l.id === activeLessonId);
      bodyHtml = renderLessonStudyView({ state, lesson, cardIndex: studyCardIndex });
    } else if (learnMode === "quizIntro" && quizSession) {
      bodyHtml = renderQuizIntroView({ state, session: quizSession });
    } else if (learnMode === "quiz" && quizSession) {
      bodyHtml = renderQuizView({ state, session: quizSession });
    } else if (learnMode === "result" && quizResult) {
      bodyHtml = renderQuizResultView({ state, result: quizResult });
    } else {
      bodyHtml = renderLearnHomeView({ state });
    }
  }

  appEl.innerHTML = `${renderTopbar(lang)}${renderInstallBanner(lang)}<main>${bodyHtml}</main>${renderFooter(lang)}${renderBottomNav(lang)}`;

  const installBtn = appEl.querySelector("#btn-pwa-install");
  if (installBtn) installBtn.addEventListener("click", triggerPwaInstall);

  const dismissBtn = appEl.querySelector("#btn-pwa-dismiss");
  if (dismissBtn) {
    dismissBtn.addEventListener("click", () => {
      installBannerDismissed = true;
      render();
    });
  }

  appEl.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-nav");
      if (target) navigate(target);
    });
  });

  if (currentView === "menu") {
    bindMenuEvents(appEl, {
      onNavigate: navigate,
      onQuickLesson: startLesson,
      onQuickExam: startCumulativeExam
    });
  } else if (currentView === "collection") {
    bindCollectionEvents(appEl, {
      onFilterChange: (mode) => {
        collectionFilter = mode;
        render();
      },
      onSearchChange: (q) => {
        collectionSearch = q;
        render();
      },
      onSelectCard: (id) => {
        selectedCardId = id;
        render();
      },
      onCloseDetail: () => {
        selectedCardId = null;
        render();
      }
    });
  } else if (currentView === "learn") {
    bindLearnEvents(appEl, {
      onStartLesson: startLesson,
      onStartExam: startCumulativeExam,
      onBackToLearnHome: () => {
        clearQuizIntroTimer();
        learnMode = "home";
        quizSession = null;
        render();
      },
      onPrevCard: () => {
        if (studyCardIndex > 0) {
          studyCardIndex -= 1;
          render();
        }
      },
      onNextCard: () => {
        const lesson = LESSONS.find((l) => l.id === activeLessonId);
        if (!lesson) return;
        if (studyCardIndex < lesson.cardIds.length - 1) {
          studyCardIndex += 1;
          render();
        } else {
          startLessonQuiz(lesson.id);
        }
      },
      onEnterQuizFromIntro: () => {
        clearQuizIntroTimer();
        if (quizSession) {
          learnMode = "quiz";
          render();
        }
      },
      onAnswerOption: (optionId) => {
        if (!quizSession || quizSession.answeredOptionId !== null) return;
        const currentQ = quizSession.questions[quizSession.currentIndex];
        quizSession.answeredOptionId = optionId;
        if (optionId === currentQ.correctOptionId) {
          quizSession.correctCount += 1;
        } else {
          quizSession.failedCardIds.push(currentQ.cardId);
        }
        render();
      },
      onNextQuestion: () => {
        if (!quizSession) return;
        if (quizSession.currentIndex < quizSession.questions.length - 1) {
          quizSession.currentIndex += 1;
          quizSession.answeredOptionId = null;
          render();
        } else {
          finishQuizSession();
        }
      },
      onGoNextLesson: () => {
        if (quizResult?.nextLesson) {
          startLesson(quizResult.nextLesson.id);
        }
      },
      onRetryQuiz: () => {
        if (!quizResult) return;
        if (quizResult.type === "lesson") {
          startLessonQuiz(quizResult.targetId);
        } else {
          startCumulativeExam(quizResult.targetId);
        }
      }
    });
  } else if (currentView === "settings") {
    bindSettingsEvents(appEl, {
      onSaveName: (name) => {
        setState((draft) => {
          draft.profile.name = name.trim().slice(0, 60);
          return draft;
        }, false);
        settingsFeedback = {
          type: "ok",
          text: t(state.settings.language, "nameSavedMsg")
        };
        render();
      },
      onChangeLanguage: (newLang) => {
        setState((draft) => {
          draft.settings.language = newLang;
          return draft;
        });
      },
      onChangeTheme: (newTheme) => {
        setState((draft) => {
          draft.settings.theme = newTheme;
          return draft;
        });
      },
      onExportData: exportBackup,
      onImportFile: handleImportFile,
      onRequestReset: () => {
        confirmResetState = true;
        render();
      },
      onConfirmReset: () => {
        setState((draft) => ({
          ...DEFAULT_STATE,
          profile: { name: draft.profile.name },
          settings: { ...draft.settings }
        }), false);
        confirmResetState = false;
        settingsFeedback = {
          type: "ok",
          text: t(state.settings.language, "resetDoneMsg")
        };
        render();
      },
      onCancelReset: () => {
        confirmResetState = false;
        render();
      }
    });
  }
}

render();