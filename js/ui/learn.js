import { TAROT_CARDS, SUIT_META } from "../data/cards.js";
import { SECTIONS, LESSONS, CUMULATIVE_EXAMS } from "../data/lessons.js";
import { TAROT_TIPS } from "../data/tips.js";
import { getGroupMastery, getEarnedBadges, getOrientativeRank, getActiveStreak } from "../engine/progress.js";

export function renderLearnHomeView({ state }) {
  const completed = state.progress.completedLessons || {};
  const unlocked = new Set(state.progress.unlockedSections || ["sec-major"]);
  const mastery = getGroupMastery(state.progress.learnedCards);
  const badges = getEarnedBadges(state.progress);
  const rank = getOrientativeRank(state.progress);
  const streak = getActiveStreak(state.progress);
  const tip = TAROT_TIPS[new Date().getDate() % TAROT_TIPS.length];

  const sectionsHtml = SECTIONS.map((sec) => {
    const isUnlocked = unlocked.has(sec.id);
    const secLessons = LESSONS.filter((l) => l.sectionId === sec.id);
    const exam = CUMULATIVE_EXAMS.find((e) => e.id === sec.examId);
    const examDone = exam ? Boolean(completed[exam.id]) : false;

    const lessonsHtml = secLessons
      .map((les) => {
        const done = Boolean(completed[les.id]);
        return `
          <button
            type="button"
            class="lesson-item ${done ? "done" : ""}"
            style="--sec-color:${sec.color};"
            data-start-lesson="${les.id}"
            ${isUnlocked ? "" : "disabled"}
          >
            <span class="lesson-icon">${!isUnlocked ? "🔒" : done ? "✓" : les.order}</span>
            <span class="lesson-meta">
              <strong>${les.titleEs}</strong>
              <small>${les.subtitleEs} · ${les.cardIds.length} cartas</small>
            </span>
            <span class="lesson-action-tag">${!isUnlocked ? "Bloqueada" : done ? "Repetir" : "Estudiar"}</span>
          </button>
        `;
      })
      .join("");

    const examHtml = exam
      ? `
        <button
          type="button"
          class="lesson-item exam-item ${examDone ? "done" : ""}"
          style="--sec-color:${sec.color};"
          data-start-exam="${exam.id}"
          ${isUnlocked ? "" : "disabled"}
        >
          <span class="lesson-icon">${examDone ? "★" : "🎯"}</span>
          <span class="lesson-meta">
            <strong>${exam.titleEs}</strong>
            <small>${
              !isUnlocked
                ? "Desbloquea esta sección obteniendo al menos 80 % en la evaluación acumulativa anterior."
                : `${exam.descEs}`
            }</small>
          </span>
          <span class="lesson-action-tag">${!isUnlocked ? "Bloqueada" : examDone ? "Repetir (≥80%)" : "Evaluar"}</span>
        </button>
      `
      : "";

    return `
      <div class="panel section-block">
        <div class="panel-header">
          <div>
            <h3 class="panel-title" style="color:${sec.color};">${sec.titleEs}</h3>
            <p class="muted" style="margin:4px 0 0;">${sec.descEs}</p>
          </div>
          <span class="status-badge ${examDone ? "learned" : ""}">
            ${examDone ? "Completada" : isUnlocked ? "Activa" : "Bloqueada"}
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
          <span>${g.labelEs}</span>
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
    .map(
      (b) => `
      <div class="badge-pill ${b.earned ? "earned" : ""}" style="--badge-color:${b.color};">
        <span>${b.earned ? "🏅" : "○"}</span>
        <span>${b.titleEs}</span>
      </div>
    `
    )
    .join("");

  return `
    <section class="container">
      <div class="top-action-bar">
        <button type="button" class="btn-back" data-nav="menu">← Menú</button>
        <span class="muted">Ruta de aprendizaje</span>
      </div>

      <div class="panel tip-panel">
        <span class="tip-tag">Consejo práctico de tarot</span>
        <h3 class="panel-title" style="margin-top:6px;">${tip.titleEs}</h3>
        <p class="muted" style="margin:6px 0 0;">${tip.bodyEs}</p>
      </div>

      ${sectionsHtml}

      <div class="panel">
        <h3 class="panel-title">Progreso, logros y rango orientativo</h3>
        <div class="stats-grid">
          <div class="stat-box">
            <strong>${state.progress.xp}</strong>
            <span>XP total</span>
          </div>
          <div class="stat-box">
            <strong>${streak} d</strong>
            <span>Racha actual (máx. ${state.progress.bestStreak || 0})</span>
          </div>
          <div class="stat-box">
            <strong>${state.progress.learnedCards.length}/78</strong>
            <span>Cartas aprendidas</span>
          </div>
          <div class="stat-box">
            <strong>${rank.labelEs}</strong>
            <span>Rango orientativo</span>
          </div>
        </div>
        <p class="muted" style="font-size:0.8rem;margin:8px 0 12px;">
          Nota: Los rangos (Principiante, Aprendiz, Estudiante avanzado y Conocedor) son referencias internas de avance en la aplicación y no constituyen certificaciones ni acreditación de maestría en tarot.
        </p>

        <h4 class="sub-heading">Dominio por grupo de cartas</h4>
        ${masteryHtml}

        <h4 class="sub-heading" style="margin-top:16px;">Insignias por sección</h4>
        <div class="badges-wrap">${badgesHtml}</div>
      </div>
    </section>
  `;
}

export function renderLessonStudyView({ lesson, cardIndex }) {
  const cardId = lesson.cardIds[cardIndex];
  const card = TAROT_CARDS.find((c) => c.id === cardId);
  const tip = TAROT_TIPS.find((t) => t.id === lesson.tipId);
  const progressPct = Math.round(((cardIndex + 1) / lesson.cardIds.length) * 100);

  if (!card) return "";

  const suitLine =
    card.arcana === "minor" && card.suit
      ? `<p class="muted" style="margin:0 0 8px;">Palo de ${SUIT_META[card.suit].nameEs} · Elemento ${SUIT_META[card.suit].elementEs}</p>`
      : `<p class="muted" style="margin:0 0 8px;">Arcano Mayor · Número ${card.numeral}</p>`;

  return `
    <section class="container">
      <div class="top-action-bar">
        <button type="button" class="btn-back" id="btn-exit-study">← Lecciones</button>
        <span class="muted">${lesson.titleEs} (${cardIndex + 1}/${lesson.cardIds.length})</span>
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
            <p class="meaning-line"><strong>Al derecho:</strong> ${card.uprightEs}</p>
            <p class="meaning-line"><strong>Invertida:</strong> ${card.reversedEs}</p>
            <p class="meaning-line"><strong>Lectura y sentido:</strong> ${card.summaryEs}</p>
          </div>
        </div>

        ${
          tip
            ? `<div class="inline-tip"><strong>Consejo:</strong> ${tip.titleEs} — ${tip.bodyEs}</div>`
            : ""
        }

        <div class="study-nav-row">
          ${
            cardIndex > 0
              ? `<button type="button" class="btn-secondary" id="btn-prev-card">Anterior</button>`
              : ""
          }
          <button type="button" class="btn-primary" id="btn-next-card">
            ${cardIndex < lesson.cardIds.length - 1 ? "Siguiente carta" : "Iniciar evaluación de lección"}
          </button>
        </div>
      </div>
    </section>
  `;
}

export function renderQuizView({ session }) {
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
          <strong>${isCorrectAnswer ? "¡Correcto!" : "Respuesta incorrecta"}</strong>
          <p style="margin:6px 0 0;">${q.explanationEs}</p>
        </div>
        <button type="button" class="btn-primary" id="btn-next-question" style="margin-top:12px;">
          ${session.currentIndex < session.questions.length - 1 ? "Siguiente pregunta" : "Ver resultado"}
        </button>
      `
      : "";

  return `
    <section class="container">
      <div class="top-action-bar">
        <button type="button" class="btn-back" id="btn-exit-quiz">← Salir</button>
        <span class="muted">${session.title} · ${session.currentIndex + 1}/${session.questions.length}</span>
      </div>

      <div class="progress-track" style="margin-top:8px;">
        <div class="progress-fill" style="width:${pct}%;"></div>
      </div>

      <div class="panel">
        ${q.isTrap ? `<span class="trap-badge">Pregunta de atención</span>` : ""}
        <h3 class="panel-title" style="margin-top:6px;">${q.promptEs}</h3>
        ${q.subPromptEs ? `<p class="quote-prompt">${q.subPromptEs}</p>` : ""}
        ${cardPreviewHtml}
        <div class="quiz-options">${optionsHtml}</div>
        ${feedbackHtml}
      </div>
    </section>
  `;
}

export function renderQuizResultView({ result }) {
  const {
    title,
    isCumulative,
    scorePct,
    correctCount,
    totalCount,
    passed,
    xpEarned,
    failedLessons
  } = result;

  const failedLessonsHtml =
    failedLessons && failedLessons.length > 0
      ? `
        <div class="failed-lessons-box">
          <strong>Lecciones recomendadas para reforzar los temas donde hubo fallos:</strong>
          <div class="action-stack" style="margin-top:8px;">
            ${failedLessons
              .map(
                (les) => `
                <button type="button" class="btn-secondary" data-review-lesson="${les.id}">
                  Repasar: ${les.titleEs}
                </button>
              `
              )
              .join("")}
          </div>
        </div>
      `
      : "";

  return `
    <section class="container">
      <div class="panel" style="text-align:center;">
        <h2>${passed ? "¡Evaluación superada!" : "Aún no alcanzas el mínimo requerido"}</h2>
        <p class="muted">${title}</p>
        <div class="result-score ${passed ? "ok" : "bad"}">${scorePct}%</div>
        <p>${correctCount} de ${totalCount} respuestas correctas ${passed ? `· +${xpEarned} XP` : ""}</p>
        ${
          isCumulative && !passed
            ? `<p class="muted">Se requiere al menos un <strong>80 %</strong> en la evaluación acumulativa para desbloquear la siguiente sección.</p>`
            : ""
        }
        ${failedLessonsHtml}
        <div class="action-stack" style="margin-top:16px;">
          <button type="button" class="btn-primary" id="btn-retry-quiz">Repetir evaluación ahora</button>
          <button type="button" class="btn-secondary" id="btn-back-to-learn">Volver a las lecciones</button>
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