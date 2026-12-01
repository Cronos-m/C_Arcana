import { TAROT_CARDS } from "../data/cards.js";
import { t } from "../data/i18n.js";

export function renderMenuView({ state }) {
  const lang = state.settings.language;
  const learnedSet = new Set(state.progress.learnedCards);
  const sampleCards = TAROT_CARDS.slice(0, 12);

  const greeting = state.profile.name
    ? `<p class="muted">${t(lang, "welcomeUser", { name: state.profile.name })}</p>`
    : "";

  const tilesHtml = sampleCards
    .map((card) => {
      const isLearned = learnedSet.has(card.id);
      return `
        <article class="card-tile ${isLearned ? "" : "unlearned"}">
          <img src="${card.image}" alt="${card.nameEs}" loading="lazy">
          <span>${card.nameEs}</span>
          <small class="status-badge ${isLearned ? "learned" : ""}">
            ${t(lang, isLearned ? "learnedBadge" : "unlearnedBadge")}
          </small>
        </article>
      `;
    })
    .join("");

  return `
    <section class="container">
      <div class="hero-menu">
        <img class="hero-logo" src="icons/icon.png" alt="${t(lang, "appName")}">
        <h1 class="hero-title">${t(lang, "appName")}</h1>
        <p class="hero-subtitle">${t(lang, "tagline")}</p>
        ${greeting}
      </div>

      <div class="menu-actions">
        <button type="button" class="btn-primary" data-nav="learn">${t(lang, "startBtn")}</button>
        <button type="button" class="btn-secondary" data-nav="collection">${t(lang, "collectionBtn")} (${learnedSet.size}/78)</button>
        <button type="button" class="btn-secondary" data-nav="settings">${t(lang, "settingsBtn")}</button>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">${t(lang, "previewTitle")}</h2>
            <p class="muted" style="margin:4px 0 0;">${t(lang, "previewDesc")}</p>
          </div>
        </div>
        <button type="button" class="btn-ghost" id="btn-sim-sample">${t(lang, "togglePreviewBtn")}</button>
        <div class="deck-grid">${tilesHtml}</div>
      </div>
    </section>
  `;
}

export function bindMenuEvents(root, { onNavigate, onSimulateSample }) {
  root.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-nav");
      if (target) onNavigate(target);
    });
  });

  const simBtn = root.querySelector("#btn-sim-sample");
  if (simBtn) {
    simBtn.addEventListener("click", onSimulateSample);
  }
}