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
  } catch (_) {
    // Ignorado si el usuario cierra el diálogo
  }
  deferredInstallPrompt = null;
  render();
}

function setState(updater) {
  const next = typeof updater === "function" ? updater(structuredClone(state)) : updater;
  state = saveState(next);
  syncDocumentPreferences();
  render();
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

function startLesson(lessonId) {
  clearQuizIntroTimer();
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
  const lesson = LESSONS.find((l) => l.id === lessonId);
  if (!lesson) return;
  beginQuizWithIntro({
    type: "lesson",
    targetId: lesson.id,
    sectionId: lesson.sectionId,
    title: lesson.titleEs,
    passThreshold: 60,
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
  beginQuizWithIntro({
    type: "cumulative",
    targetId: exam.id,
    sectionId: exam.sectionId,
    title: exam.titleEs,
    passThreshold: exam.passThreshold || 80,
    questions: generateCumulativeExam(exam),
    currentIndex: 0,
    answeredOptionId: null,
    correctCount: 0,
    failedCardIds: []
  });
}

function finishQuizSession() {
  if (!quizSession) return;
  const totalCount = quizSession.questions.length;
  const scorePct = Math.round((quizSession.correctCount / totalCount) * 100);
  const passed = scorePct >= quizSession.passThreshold;
  const xpEarned = passed ? quizSession.correctCount * 15 : quizSession.correctCount * 5;

  const failedLessonIds = Array.from(
    new Set(
      quizSession.failedCardIds
        .map((cid) => LESSONS.find((l) => l.cardIds.includes(cid))?.id)
        .filter(Boolean)
    )
  );
  const failedLessons = failedLessonIds
    .map((id) => LESSONS.find((l) => l.id === id))
    .filter(Boolean);

  setState((draft) => {
    draft.progress.xp += xpEarned;
    recordDailyActivity(draft.progress);

    if (passed) {
      draft.progress.completedLessons[quizSession.targetId] = {
        completedAt: new Date().toISOString(),
        bestScore: Math.max(
          scorePct,
          draft.progress.completedLessons[quizSession.targetId]?.bestScore || 0
        )
      };

      if (quizSession.type === "lesson") {
        const lesson = LESSONS.find((l) => l.id === quizSession.targetId);
        if (lesson) {
          const learned = new Set(draft.progress.learnedCards);
          lesson.cardIds.forEach((cid) => learned.add(cid));
          draft.progress.learnedCards = Array.from(learned);
        }
      } else if (quizSession.type === "cumulative") {
        const section = SECTIONS.find((s) => s.id === quizSession.sectionId);
        if (section && section.unlocksSectionId) {
          const unlocked = new Set(draft.progress.unlockedSections);
          unlocked.add(section.unlocksSectionId);
          draft.progress.unlockedSections = Array.from(unlocked);
        }
      }
    }
  });

  quizResult = {
    type: quizSession.type,
    targetId: quizSession.targetId,
    title: quizSession.title,
    isCumulative: quizSession.type === "cumulative",
    scorePct,
    correctCount: quizSession.correctCount,
    totalCount,
    passed,
    xpEarned,
    failedLessons
  };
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

  appEl.innerHTML = `${renderTopbar(lang)}${renderInstallBanner(lang)}<main>${bodyHtml}</main>${renderBottomNav(lang)}`;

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
      onSimulateSample: () => {
        setState((draft) => {
          const sampleIds = ["major-0", "major-1", "major-2"];
          const current = new Set(draft.progress.learnedCards);
          const hasAll = sampleIds.every((id) => current.has(id));
          if (hasAll) {
            sampleIds.forEach((id) => current.delete(id));
            draft.progress.xp = Math.max(0, draft.progress.xp - 30);
          } else {
            sampleIds.forEach((id) => current.add(id));
            draft.progress.xp += 30;
          }
          draft.progress.learnedCards = Array.from(current);
        });
      }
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
        });
        settingsFeedback = {
          type: "ok",
          text: t(state.settings.language, "nameSavedMsg")
        };
        render();
      },
      onChangeLanguage: (newLang) => {
        setState((draft) => {
          draft.settings.language = newLang;
        });
      },
      onChangeTheme: (newTheme) => {
        setState((draft) => {
          draft.settings.theme = newTheme;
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
        }));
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