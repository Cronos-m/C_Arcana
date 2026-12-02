import { TAROT_CARDS, SUIT_META } from "../data/cards.js";
import { SECTIONS, LESSONS, CUMULATIVE_EXAMS } from "../data/lessons.js";
import { TAROT_TIPS } from "../data/tips.js";
import { t } from "../data/i18n.js";
import { getGroupMastery, getEarnedBadges, getOrientativeRank, getActiveStreak } from "../engine/progress.js";

function localizedSection(sec, lang) {
  if (lang === "en") {
    const map = {
      "sec-major": ["Section 1 · Major Arcana", "The 22 major archetypes, from The Fool to The World.", "Guardian of the Major Arcana"],
      "sec-wands": ["Section 2 · Suit of Wands (Fire)", "Drive, initiative, creativity, projects, and action (14 cards).", "Master of the Wands Spark"],
      "sec-cups": ["Section 3 · Suit of Cups (Water)", "Emotions, bonds, intuition, affection, and sensitivity (14 cards).", "Interpreter of Cups Waters"],
      "sec-swords": ["Section 4 · Suit of Swords (Air)", "Thought, truth, choices, conflict, and mental clarity (14 cards).", "Strategist of Swords Edge"],
      "sec-pentacles": ["Section 5 · Suit of Pentacles (Earth)", "Resources, work, material stability, body, and results (14 cards).", "Builder of Pentacles"]
    };
    const item = map[sec.id];
    return item ? { title: item[0], desc: item[1], badge: item[2] } : { title: sec.titleEs, desc: sec.descEs, badge: sec.badgeEs };
  }
  if (lang === "fr") {
    const map = {
      "sec-major": ["Section 1 · Arcanes Majeurs", "Les 22 archétypes majeurs, du Mat au Monde.", "Gardien des Arcanes Majeurs"],
      "sec-wands": ["Section 2 · Série des Bâtons (Feu)", "Élan, initiative, créativité, projets et action (14 cartes).", "Maître de l'Étincelle des Bâtons"],
      "sec-cups": ["Section 3 · Série des Coupes (Eau)", "Émotions, liens, intuition, affection et sensibilité (14 cartes).", "Interprète des Eaux des Coupes"],
      "sec-swords": ["Section 4 · Série des Épées (Air)", "Pensée, vérité, choix, conflit et clarté mentale (14 cartes).", "Stratège du Fil des Épées"],
      "sec-pentacles": ["Section 5 · Série des Deniers (Terre)", "Ressources, travail, stabilité matérielle, corps et résultats (14 cartes).", "Bâtisseur des Deniers"]
    };
    const item = map[sec.id];
    return item ? { title: item[0], desc: item[1], badge: item[2] } : { title: sec.titleEs, desc: sec.descEs, badge: sec.badgeEs };
  }
  return { title: sec.titleEs, desc: sec.descEs, badge: sec.badgeEs };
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

function localizedGroupLabel(groupId, lang, fallback) {
  if (lang === "en") {
    return { major: "Major Arcana", wands: "Wands", cups: "Cups", swords: "Swords", pentacles: "Pentacles" }[groupId] || fallback;
  }
  if (lang === "fr") {
    return { major: "Arcanes Majeurs", wands: "Bâtons", cups: "Coupes", swords: "Épées", pentacles: "Deniers" }[groupId] || fallback;
  }
  return fallback;
}

export function renderLearnHomeView({ state }) {
  const lang = state?.settings?.language || "es";
  const completed = state.progress.completedLessons || {};
  const unlocked = new Set(state.progress.unlockedSections || ["sec-major"]);
  const mastery = getGroupMastery(state.progress.learnedCards);
  const badges = getEarnedBadges(state.progress);
  const rank = getOrientativeRank(state.progress);
  const streak = getActiveStreak(state.progress);
  const tip = TAROT_TIPS[new Date().getDate() % TAROT_TIPS.length];

  const tipTitle = lang === "en" ? tip.titleEn : lang === "fr" ? tip.titleFr : tip.titleEs;
  const tipBody = lang === "en" ? tip.bodyEn : lang === "fr" ? tip.bodyFr : tip.bodyEs;

  const sectionsHtml = SECTIONS.map((sec) => {
    const isSectionUnlocked = unlocked.has(sec.id);
    const secLessons = LESSONS.filter((l) => l.sectionId === sec.id);
    const exam = CUMULATIVE_EXAMS.find((e) => e.id === sec.examId);
    const allLessonsPassed = secLessons.every((l) => Boolean(completed[l.id]));
    const examDone = exam ? Boolean(completed[exam.id]) : false;
    const secText = localizedSection(sec, lang);

    const lessonsHtml = secLessons
      .map((les, idx) => {
        const done = Boolean(completed[les.id]);
        const prevLesson = idx > 0 ? secLessons[idx - 1] : null;
        const prevPassed = prevLesson ? Boolean(completed[prevLesson.id]) : true;
        const canAccessLesson = isSectionUnlocked && prevPassed;

        return `
          <button
            type="button"
            class="lesson-item ${done ? "done" : ""}"
            style="--sec-color:${sec.color};"
            data-start-lesson="${les.id}"
            ${canAccessLesson ? "" : "disabled"}
          >
            <span class="lesson-icon">${!canAccessLesson ? "🔒" : done ? "✓" : les.order}</span>
            <span class="lesson-meta">
              <strong>${les.titleEs}</strong>
              <small>${les.subtitleEs} · ${t(lang, "cardsCount", { count: les.cardIds.length })}</small>
            </span>
            <span class="lesson-action-tag">${
              !canAccessLesson ? t(lang, "statusLocked") : done ? t(lang, "actionRepeat") : t(lang, "actionStudy")
            }</span>
          </button>
        `;
      })
      .join("");

    const canAccessExam = isSectionUnlocked && allLessonsPassed;
    const examHtml = exam
      ? `
        <button
          type="button"
          class="lesson-item exam-item ${examDone ? "done" : ""}"
          style="--sec-color:${sec.color};"
          data-start-exam="${exam.id}"
          ${canAccessExam ? "" : "disabled"}
        >
          <span class="lesson-icon">${examDone ? "★" : "🎯"}</span>
          <span class="lesson-meta">
            <strong>${exam.titleEs}</strong>
            <small>${
              !isSectionUnlocked
                ? t(lang, "lockedExamDesc")
                : !allLessonsPassed
                ? "Completa todas las lecciones anteriores de esta sección con al menos 80 % para habilitar la evaluación."
                : exam.descEs
            }</small>
          </span>
          <span class="lesson-action-tag">${
            !canAccessExam ? t(lang, "statusLocked") : examDone ? t(lang, "actionRepeatExam") : t(lang, "actionExam")
          }</span>
        </button>
      `
      : "";

    return `
      <div class="panel section-block">
        <div class="panel-header">
          <div>
            <h3 class="panel-title" style="color:${sec.color};">${secText.title}</h3>
            <p class="muted" style="margin:4px 0 0;">${secText.desc}</p>
          </div>
          <span class="status-badge ${examDone ? "learned" : ""}">
            ${examDone ? t(lang, "statusCompleted") : isSectionUnlocked ? t(lang, "statusActive") : t(lang, "statusLocked")}
          </span>
        </div>
        <div class="lesson-list">
          ${lessonsHtml}
          ${examHtml}
        </div>
      </div>
    `;
  }).join("");

  const masteryHtml = mastery
    .map(
      (g) => `
      <div class="mastery-row">
        <div class="mastery-head">
          <span>${localizedGroupLabel(g.id, lang, g.labelEs)}</span>
          <span>${g.learned}/${g.total} (${g.percent}%)</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${g.percent}%;"></div>
        </div>
      </div>
    `
    )
    .join("");

  const badgesHtml = badges
    .map((b) => {
      const secObj = SECTIONS.find((s) => s.id === b.sectionId);
      const badgeLabel = secObj ? localizedSection(secObj, lang).badge : b.titleEs;
      return `
        <div class="badge-pill ${b.earned ? "earned" : ""}" style="--badge-color:${b.color};">
          <span>${b.earned ? "🏅" : "○"}</span>
          <span>${badgeLabel}</span>
        </div>
      `;
    })
    .join("");

  return `
    <section class="container">
      <div class="top-action-bar">
        <button type="button" class="btn-back" data-nav="menu">← ${t(lang, "navMenu")}</button>
        <span class="muted">${t(lang, "learnPathTitle")}</span>
      </div>

      <div class="panel tip-panel">
        <span class="tip-tag">${t(lang, "tipBadge")}</span>
        <h3 class="panel-title" style="margin-top:6px;">${tipTitle}</h3>
        <p class="muted" style="margin:6px 0 0;">${tipBody}</p>
      </div>

      ${sectionsHtml}

      <div class="panel">
        <h3 class="panel-title">${t(lang, "progressSectionTitle")}</h3>
        <div class="stats-grid">
          <div class="stat-box">
            <strong>${state.progress.xp}</strong>
            <span>${t(lang, "totalXpLabel")}</span>
          </div>
          <div class="stat-box">
            <strong>${streak}</strong>
            <span>${t(lang, "streakStatLabel", { best: state.progress.bestStreak || 0 })}</span>
          </div>
          <div class="stat-box">
            <strong>${state.progress.learnedCards.length}/78</strong>
            <span>${t(lang, "learnedStatLabel")}</span>
          </div>
          <div class="stat-box">
            <strong>${localizedRank(rank.id, lang)}</strong>
            <span>${t(lang, "rankStatLabel")}</span>
          </div>
        </div>
        <p class="muted" style="font-size:0.8rem;margin:8px 0 12px;">${t(lang, "rankDisclaimer")}</p>

        <h4 class="sub-heading">${t(lang, "masteryByGroupTitle")}</h4>
        ${masteryHtml}

        <h4 class="sub-heading" style="margin-top:16px;">${t(lang, "badgesBySectionTitle")}</h4>
        <div class="badges-wrap">${badgesHtml}</div>
      </div>
    </section>
  `;
}

export function renderLessonStudyView({ state, lesson, cardIndex }) {
  const lang = state?.settings?.language || "es";
  if (!lesson || !Array.isArray(lesson.cardIds) || !lesson.cardIds.length) return "";

  const safeIndex = Math.max(0, Math.min(cardIndex || 0, lesson.cardIds.length - 1));
  const cardId = lesson.cardIds[safeIndex];
  const card = TAROT_CARDS.find((c) => c.id === cardId);
  const tip = TAROT_TIPS.find((item) => item.id === lesson.tipId);
  const progressPct = Math.round(((safeIndex + 1) / lesson.cardIds.length) * 100);

  if (!card) return "";

  const suitLine =
    card.arcana === "minor" && card.suit
      ? `<p class="muted" style="margin:0 0 8px;">${SUIT_META[card.suit].nameEs} · ${SUIT_META[card.suit].elementEs}</p>`
      : `<p class="muted" style="margin:0 0 8px;">${t(lang, "cardDetailMajor")} · ${card.numeral}</p>`;

  const tipTitle = tip ? (lang === "en" ? tip.titleEn : lang === "fr" ? tip.titleFr : tip.titleEs) : "";
  const tipBody = tip ? (lang === "en" ? tip.bodyEn : lang === "fr" ? tip.bodyFr : tip.bodyEs) : "";

  return `
    <section class="container">
      <div class="top-action-bar">
        <button type="button" class="btn-back" id="btn-exit-study">← ${t(lang, "lessonsWord")}</button>
        <span class="muted">${lesson.titleEs} (${safeIndex + 1}/${lesson.cardIds.length})</span>
      </div>

      <div class="progress-track" style="margin-top:8px;">
        <div class="progress-fill" style="width:${progressPct}%;"></div>
      </div>

      <div class="panel study-card-panel">
        <div class="study-layout">
          <div class="study-image-box">
            <img src="${card.image}" alt="${card.nameEs}">
          </div>
          <div class="study-info">
            <h2 style="margin:0 0 4px;">${card.nameEs}</h2>
            ${suitLine}
            <p class="meaning-line"><strong>${t(lang, "uprightLabel")}:</strong> ${card.uprightEs}</p>
            <p class="meaning-line"><strong>${t(lang, "reversedLabel")}:</strong> ${card.reversedEs}</p>
            <p class="meaning-line"><strong>${t(lang, "summaryLabel")}:</strong> ${card.summaryEs}</p>
          </div>
        </div>

        ${
          tip
            ? `<div class="inline-tip"><strong>${t(lang, "tipBadge")}:</strong> ${tipTitle} — ${tipBody}</div>`
            : ""
        }

        <div class="study-nav-row">
          ${
            safeIndex > 0
              ? `<button type="button" class="btn-secondary" id="btn-prev-card">←</button>`
              : ""
          }
          <button type="button" class="btn-primary" id="btn-next-card">
            ${safeIndex < lesson.cardIds.length - 1 ? "→" : t(lang, "actionExam")}
          </button>
        </div>
      </div>
    </section>
  `;
}

export function renderQuizIntroView({ state, session }) {
  const lang = state?.settings?.language || "es";
  return `
    <section class="container">
      <div class="panel quiz-intro-panel">
        <div class="quiz-intro-emblem" aria-hidden="true">
          <img src="icons/icon.png" alt="">
        </div>
        <h2>${t(lang, "quizIntroTitle")}</h2>
        <p class="muted" style="margin:6px 0 0;">${session.title}</p>
        <p class="muted" style="margin:10px auto 0;max-width:46ch;">${t(lang, "quizIntroDesc")}</p>
        <div class="action-stack" style="max-width:360px;margin:20px auto 0;">
          <button type="button" class="btn-primary" id="btn-start-quiz-now">${t(lang, "quizIntroEnter")}</button>
        </div>
      </div>
    </section>
  `;
}

export function renderQuizView({ state, session }) {
  const lang = state?.settings?.language || "es";
  const q = session.questions[session.currentIndex];
  const card = TAROT_CARDS.find((c) => c.id === q.cardId);
  const pct = Math.round((session.currentIndex / session.questions.length) * 100);

  const cardPreviewHtml =
    q.showCardImage && card
      ? `
        <div class="quiz-card-wrap ${q.reversedImage ? "reversed" : ""}">
          <img src="${card.image}" alt="${card.nameEs}">
        </div>
      `
      : "";

  const optionsHtml = q.options
    .map((opt) => {
      let cls = "quiz-option";
      if (session.answeredOptionId !== null) {
        if (opt.id === q.correctOptionId) cls += " correct";
        else if (opt.id === session.answeredOptionId) cls += " wrong";
      }
      return `
        <button
          type="button"
          class="${cls}"
          data-option-id="${opt.id}"
          ${session.answeredOptionId !== null ? "disabled" : ""}
        >${opt.text}</button>
      `;
    })
    .join("");

  const isCorrectAnswer = session.answeredOptionId === q.correctOptionId;
  const feedbackHtml =
    session.answeredOptionId !== null
      ? `
        <div class="feedback-banner ${isCorrectAnswer ? "ok" : "bad"}">
          <strong>${isCorrectAnswer ? t(lang, "correctLabel") : t(lang, "wrongLabel")}</strong>
          <p style="margin:6px 0 0;">${q.explanationEs}</p>
        </div>
        <button type="button" class="btn-primary" id="btn-next-question" style="margin-top:12px;">
          ${session.currentIndex < session.questions.length - 1 ? t(lang, "nextQuestion") : t(lang, "seeResult")}
        </button>
      `
      : "";

  return `
    <section class="container">
      <div class="top-action-bar">
        <button type="button" class="btn-back" id="btn-exit-quiz">← ${t(lang, "navMenu")}</button>
        <span class="muted">${session.title} · ${session.currentIndex + 1}/${session.questions.length}</span>
      </div>

      <div class="progress-track" style="margin-top:8px;">
        <div class="progress-fill" style="width:${pct}%;"></div>
      </div>

      <div class="panel">
        ${q.isTrap ? `<span class="trap-badge">${t(lang, "trapBadge")}</span>` : ""}
        <h3 class="panel-title" style="margin-top:6px;">${q.promptEs}</h3>
        ${q.subPromptEs ? `<p class="quote-prompt">${q.subPromptEs}</p>` : ""}
        ${cardPreviewHtml}
        <div class="quiz-options">${optionsHtml}</div>
        ${feedbackHtml}
      </div>
    </section>
  `;
}

export function renderQuizResultView({ state, result }) {
  const lang = state?.settings?.language || "es";
  const {
    title,
    isCumulative,
    scorePct,
    correctCount,
    totalCount,
    passed,
    xpEarned,
    failedLessons,
    nextLesson
  } = result;

  const failedLessonsHtml =
    failedLessons && failedLessons.length > 0
      ? `
        <div class="failed-lessons-box">
          <strong>${t(lang, "reviewFailedTitle")}</strong>
          <div class="action-stack" style="margin-top:8px;">
            ${failedLessons
              .map(
                (les) => `
                <button type="button" class="btn-secondary" data-review-lesson="${les.id}">
                  ${t(lang, "reviewLessonBtn", { title: les.titleEs })}
                </button>
              `
              )
              .join("")}
          </div>
        </div>
      `
      : "";

  const isPerfectScore = scorePct === 100;
  const primaryActionHtml =
    isPerfectScore && nextLesson
      ? `<button type="button" class="btn-primary" id="btn-go-next-lesson">Pasar a la siguiente lección: ${nextLesson.titleEs}</button>`
      : `<button type="button" class="btn-primary" id="btn-retry-quiz">${t(lang, "retryQuizBtn")}</button>`;

  return `
    <section class="container">
      <div class="panel" style="text-align:center;">
        <h2>${passed ? t(lang, "quizPassedTitle") : t(lang, "quizFailedTitle")}</h2>
        <p class="muted">${title}</p>
        <div class="result-score ${passed ? "ok" : "bad"}">${scorePct}%</div>
        <p>${correctCount}/${totalCount} ${passed ? `· +${xpEarned} XP` : ""}</p>
        ${
          !passed
            ? `<p class="muted">${
                isCumulative
                  ? t(lang, "min80Notice")
                  : "Necesitas al menos 80 % para aprobar este quiz y desbloquear las cartas de la lección."
              }</p>`
            : ""
        }
        ${failedLessonsHtml}
        <div class="action-stack" style="margin-top:16px;">
          ${primaryActionHtml}
          <button type="button" class="btn-secondary" id="btn-back-to-learn">${t(lang, "backToLessonsBtn")}</button>
        </div>
      </div>
    </section>
  `;
}

export function bindLearnEvents(root, handlers) {
  root.querySelectorAll("[data-start-lesson]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-start-lesson");
      if (id) handlers.onStartLesson(id);
    });
  });

  root.querySelectorAll("[data-start-exam]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-start-exam");
      if (id) handlers.onStartExam(id);
    });
  });

  const exitStudy = root.querySelector("#btn-exit-study");
  if (exitStudy) exitStudy.addEventListener("click", handlers.onBackToLearnHome);

  const prevCard = root.querySelector("#btn-prev-card");
  if (prevCard) prevCard.addEventListener("click", handlers.onPrevCard);

  const nextCard = root.querySelector("#btn-next-card");
  if (nextCard) nextCard.addEventListener("click", handlers.onNextCard);

  const startQuizNow = root.querySelector("#btn-start-quiz-now");
  if (startQuizNow) startQuizNow.addEventListener("click", handlers.onEnterQuizFromIntro);

  const exitQuiz = root.querySelector("#btn-exit-quiz");
  if (exitQuiz) exitQuiz.addEventListener("click", handlers.onBackToLearnHome);

  root.querySelectorAll("[data-option-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const optId = btn.getAttribute("data-option-id");
      if (optId) handlers.onAnswerOption(optId);
    });
  });

  const nextQuestion = root.querySelector("#btn-next-question");
  if (nextQuestion) nextQuestion.addEventListener("click", handlers.onNextQuestion);

  const goNextLesson = root.querySelector("#btn-go-next-lesson");
  if (goNextLesson && handlers.onGoNextLesson) {
    goNextLesson.addEventListener("click", handlers.onGoNextLesson);
  }

  const retryQuiz = root.querySelector("#btn-retry-quiz");
  if (retryQuiz) retryQuiz.addEventListener("click", handlers.onRetryQuiz);

  const backLearn = root.querySelector("#btn-back-to-learn");
  if (backLearn) backLearn.addEventListener("click", handlers.onBackToLearnHome);

  root.querySelectorAll("[data-review-lesson]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-review-lesson");
      if (id) handlers.onStartLesson(id);
    });
  });
}