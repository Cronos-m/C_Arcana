import { TAROT_CARDS } from "../data/cards.js";
import { SECTIONS, LESSONS, CUMULATIVE_EXAMS } from "../data/lessons.js";
import { t } from "../data/i18n.js";
import { getActiveStreak, getOrientativeRank } from "../engine/progress.js";

function findNextStep(state) {
  const completed = state.progress.completedLessons || {};
  const unlocked = new Set(state.progress.unlockedSections || ["sec-major"]);

  for (const sec of SECTIONS) {
    if (!unlocked.has(sec.id)) continue;
    const secLessons = LESSONS.filter((l) => l.sectionId === sec.id);

    for (const les of secLessons) {
      if (!completed[les.id]) {
        return {
          kind: "lesson",
          id: les.id,
          title: les.titleEs,
          subtitle: les.subtitleEs,
          sectionTitle: sec.titleEs
        };
      }
    }

    const exam = CUMULATIVE_EXAMS.find((e) => e.id === sec.examId);
    if (exam && !completed[exam.id]) {
      return {
        kind: "exam",
        id: exam.id,
        title: exam.titleEs,
        subtitle: exam.descEs,
        sectionTitle: sec.titleEs
      };
    }
  }

  return null;
}

function getDailyLearnedCard(learnedIds) {
  if (!Array.isArray(learnedIds) || learnedIds.length === 0) return null;
  const now = new Date();
  const daySeed = now.getFullYear() * 1000 + now.getMonth() * 40 + now.getDate();
  const pickedId = learnedIds[daySeed % learnedIds.length];
  return TAROT_CARDS.find((c) => c.id === pickedId) || null;
}

function localizedRank(rankId, lang) {
  const map = {
    beginner: t(lang, "rankBeginner"),
    apprentice: t(lang, "rankApprentice"),
    advanced: t(lang, "rankAdvanced"),
    connoisseur: t(lang, "rankConnoisseur")
  };
  return map[rankId] || t(lang, "rankBeginner");
}

export function renderMenuView({ state }) {
  const lang = state.settings.language;
  const learnedIds = state.progress.learnedCards || [];
  const learnedCount = learnedIds.length;
  const totalPct = Math.round((learnedCount / 78) * 100);
  const streak = getActiveStreak(state.progress);
  const rank = getOrientativeRank(state.progress);
  const nextStep = findNextStep(state);
  const dailyCard = getDailyLearnedCard(learnedIds);

  const greeting = state.profile.name
    ? `<p class="muted" style="margin-top:6px;">${t(lang, "welcomeUser", { name: state.profile.name })}</p>`
    : "";

  const continueHtml = nextStep
    ? `
      <div class="panel" style="border-left: 4px solid var(--primary);">
        <span class="tip-tag">${nextStep.sectionTitle}</span>
        <h2 class="panel-title" style="margin-top:8px;">${nextStep.title}</h2>
        <p class="muted" style="margin:4px 0 14px;">${nextStep.subtitle}</p>
        <button
          type="button"
          class="btn-primary"
          ${nextStep.kind === "lesson" ? `data-quick-lesson="${nextStep.id}"` : `data-quick-exam="${nextStep.id}"`}
        >
          ${nextStep.kind === "lesson" ? t(lang, "actionStudy") : t(lang, "actionExam")} →
        </button>
      </div>
    `
    : `
      <div class="panel" style="border-left: 4px solid var(--ok);">
        <h2 class="panel-title">¡Has completado toda la ruta de las 78 cartas!</h2>
        <p class="muted" style="margin:4px 0 14px;">Puedes repasar cualquier lección o poner a prueba tu memoria en las evaluaciones acumulativas.</p>
        <button type="button" class="btn-primary" data-nav="learn">${t(lang, "learnPathTitle")} →</button>
      </div>
    `;

  const dailyCardHtml = dailyCard
    ? `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">Repaso rápido del día</h3>
          <span class="status-badge learned">${t(lang, "learnedBadge")}</span>
        </div>
        <div class="study-layout">
          <div class="study-image-box" style="max-width:120px;">
            <img src="${dailyCard.image}" alt="${dailyCard.nameEs}">
          </div>
          <div class="study-info">
            <h3 style="margin:0 0 6px;">${dailyCard.nameEs}</h3>
            <p class="meaning-line"><strong>${t(lang, "uprightLabel")}:</strong> ${dailyCard.uprightEs}</p>
            <p class="meaning-line" style="margin-bottom:0;"><strong>${t(lang, "reversedLabel")}:</strong> ${dailyCard.reversedEs}</p>
          </div>
        </div>
      </div>
    `
    : "";

  return `
    <section class="container">
      <div class="hero-menu">
        <img class="hero-logo" src="icons/icon.png" alt="${t(lang, "appName")}">
        <h1 class="hero-title">${t(lang, "appName")}</h1>
        <p class="hero-subtitle">${t(lang, "tagline")}</p>
        ${greeting}
      </div>

      ${continueHtml}

      <div class="panel">
        <div class="mastery-head">
          <strong>Progreso global del mazo</strong>
          <span>${learnedCount}/78 (${totalPct}%)</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${totalPct}%;"></div>
        </div>

        <div class="stats-grid" style="margin-top:14px;">
          <div class="stat-box">
            <strong>${state.progress.xp}</strong>
            <span>${t(lang, "xpLabel")}</span>
          </div>
          <div class="stat-box">
            <strong>${streak}</strong>
            <span>${t(lang, "streakLabel")}</span>
          </div>
          <div class="stat-box">
            <strong>${learnedCount}/78</strong>
            <span>${t(lang, "navCollection")}</span>
          </div>
          <div class="stat-box">
            <strong>${localizedRank(rank.id, lang)}</strong>
            <span>${t(lang, "rankStatLabel")}</span>
          </div>
        </div>
      </div>

      ${dailyCardHtml}

      <div class="menu-actions">
        <button type="button" class="btn-primary" data-nav="learn">${t(lang, "learnPathTitle")}</button>
        <button type="button" class="btn-secondary" data-nav="collection">${t(lang, "collectionBtn")} (${learnedCount}/78)</button>
        <button type="button" class="btn-secondary" data-nav="settings">${t(lang, "settingsBtn")}</button>
      </div>
    </section>
  `;
}

export function bindMenuEvents(root, { onNavigate, onQuickLesson, onQuickExam }) {
  root.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-nav");
      if (target) onNavigate(target);
    });
  });

  const quickLessonBtn = root.querySelector("[data-quick-lesson]");
  if (quickLessonBtn && onQuickLesson) {
    quickLessonBtn.addEventListener("click", () => {
      const id = quickLessonBtn.getAttribute("data-quick-lesson");
      if (id) onQuickLesson(id);
    });
  }

  const quickExamBtn = root.querySelector("[data-quick-exam]");
  if (quickExamBtn && onQuickExam) {
    quickExamBtn.addEventListener("click", () => {
      const id = quickExamBtn.getAttribute("data-quick-exam");
      if (id) onQuickExam(id);
    });
  }
}