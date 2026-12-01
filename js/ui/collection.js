import { TAROT_CARDS, SUIT_META } from "../data/cards.js";
import { t } from "../data/i18n.js";

export function renderCollectionView({ state, filterMode, searchQuery, selectedCardId }) {
  const lang = state.settings.language;
  const learnedSet = new Set(state.progress.learnedCards);
  const query = (searchQuery || "").trim().toLowerCase();

  const filteredCards = TAROT_CARDS.filter((card) => {
    const isLearned = learnedSet.has(card.id);
    if (filterMode === "major" && card.arcana !== "major") return false;
    if (filterMode === "minor" && card.arcana !== "minor") return false;
    if (filterMode === "learned" && !isLearned) return false;
    if (filterMode === "unlearned" && isLearned) return false;
    if (query && !card.nameEs.toLowerCase().includes(query)) return false;
    return true;
  });

  const filters = [
    { id: "all", label: t(lang, "filterAll") },
    { id: "major", label: t(lang, "filterMajor") },
    { id: "minor", label: t(lang, "filterMinor") },
    { id: "learned", label: t(lang, "filterLearned") },
    { id: "unlearned", label: t(lang, "filterUnlearned") }
  ];

  const filterButtonsHtml = filters
    .map(
      (f) => `
        <button
          type="button"
          class="filter-chip ${filterMode === f.id ? "active" : ""}"
          data-filter="${f.id}"
        >${f.label}</button>
      `
    )
    .join("");

  const cardsHtml = filteredCards.length
    ? filteredCards
        .map((card) => {
          const isLearned = learnedSet.has(card.id);
          return `
            <button
              type="button"
              class="card-tile collection-card ${isLearned ? "" : "unlearned"}"
              data-card-id="${card.id}"
            >
              <img src="${card.image}" alt="${card.nameEs}" loading="lazy">
              <span>${card.nameEs}</span>
              <small class="status-badge ${isLearned ? "learned" : ""}">
                ${t(lang, isLearned ? "learnedBadge" : "unlearnedBadge")}
              </small>
            </button>
          `;
        })
        .join("")
    : `<p class="muted" style="grid-column:1/-1;">${t(lang, "noCardsFound")}</p>`;

  const selectedCard = selectedCardId
    ? TAROT_CARDS.find((c) => c.id === selectedCardId) || null
    : null;

  let detailHtml = "";
  if (selectedCard) {
    const isLearned = learnedSet.has(selectedCard.id);
    const arcanaLabel =
      selectedCard.arcana === "major"
        ? t(lang, "cardDetailMajor")
        : `${t(lang, "cardDetailMinor")} · ${SUIT_META[selectedCard.suit]?.nameEs || ""}`;

    detailHtml = `
      <div class="panel detail-panel" id="card-detail">
        <div class="detail-layout">
          <div class="detail-img-wrap ${isLearned ? "" : "unlearned"}">
            <img src="${selectedCard.image}" alt="${selectedCard.nameEs}">
          </div>
          <div class="detail-content">
            <div class="detail-top">
              <span class="muted">${arcanaLabel}</span>
              <span class="status-badge ${isLearned ? "learned" : ""}">
                ${t(lang, isLearned ? "learnedBadge" : "unlearnedBadge")}
              </span>
            </div>
            <h3 style="margin:6px 0 10px;">${selectedCard.nameEs}</h3>
            <p class="meaning-line"><strong>${t(lang, "uprightLabel")}:</strong> ${selectedCard.uprightEs}</p>
            <p class="meaning-line"><strong>${t(lang, "reversedLabel")}:</strong> ${selectedCard.reversedEs}</p>
            <p class="meaning-line"><strong>${t(lang, "summaryLabel")}:</strong> ${selectedCard.summaryEs}</p>
            <button type="button" class="btn-secondary" id="btn-close-detail" style="margin-top:12px;">
              ${t(lang, "closeDetail")}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <section class="container">
      <div class="top-action-bar">
        <button type="button" class="btn-back" data-nav="menu">← ${t(lang, "navMenu")}</button>
        <span class="muted">${learnedSet.size}/78</span>
      </div>

      <div class="panel">
        <h2 class="panel-title">${t(lang, "collectionTitle")} (${learnedSet.size}/78)</h2>
        <p class="muted" style="margin:4px 0 12px;">${t(lang, "collectionSubtitle")}</p>

        <input
          type="search"
          id="collection-search"
          class="text-input"
          value="${query.replace(/"/g, "&quot;")}"
          placeholder="${t(lang, "searchPlaceholder")}"
          aria-label="${t(lang, "searchPlaceholder")}"
        >

        <div class="filter-row">${filterButtonsHtml}</div>
      </div>

      ${detailHtml}

      <div class="deck-grid collection-grid">
        ${cardsHtml}
      </div>
    </section>
  `;
}

export function bindCollectionEvents(root, { onFilterChange, onSearchChange, onSelectCard, onCloseDetail }) {
  root.querySelectorAll("[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.getAttribute("data-filter");
      if (mode) onFilterChange(mode);
    });
  });

  const searchInput = root.querySelector("#collection-search");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      onSearchChange(e.target.value || "");
    });
  }

  root.querySelectorAll("[data-card-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-card-id");
      if (id) onSelectCard(id);
    });
  });

  const closeBtn = root.querySelector("#btn-close-detail");
  if (closeBtn) {
    closeBtn.addEventListener("click", onCloseDetail);
  }
}