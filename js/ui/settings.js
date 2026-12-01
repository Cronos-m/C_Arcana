import { t } from "../data/i18n.js";
import { normalizeState } from "../state/storage.js";

export function validateBackupPayload(parsed) {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { valid: false, reason: "schema" };
  }
  if (!parsed.app || parsed.app !== "Arcana") {
    return { valid: false, reason: "schema" };
  }
  if (!parsed.state || typeof parsed.state !== "object" || Array.isArray(parsed.state)) {
    return { valid: false, reason: "schema" };
  }
  const hasProgress = parsed.state.progress && typeof parsed.state.progress === "object";
  const hasSettings = parsed.state.settings && typeof parsed.state.settings === "object";
  const hasProfile = parsed.state.profile && typeof parsed.state.profile === "object";

  if (!hasProgress || !hasSettings || !hasProfile) {
    return { valid: false, reason: "schema" };
  }

  const normalized = normalizeState(parsed.state);
  return { valid: true, state: normalized };
}

export function renderSettingsView({ state, feedbackMessage, confirmReset }) {
  const lang = state.settings.language;
  const currentTheme = state.settings.theme;

  const feedbackHtml = feedbackMessage
    ? `<div class="feedback-banner ${feedbackMessage.type}">${feedbackMessage.text}</div>`
    : "";

  const resetControlsHtml = confirmReset
    ? `
      <div class="confirm-row">
        <button type="button" class="btn-danger" id="btn-confirm-reset">${t(lang, "resetConfirmBtn")}</button>
        <button type="button" class="btn-secondary" id="btn-cancel-reset">${t(lang, "resetCancelBtn")}</button>
      </div>
    `
    : `<button type="button" class="btn-ghost" id="btn-request-reset">${t(lang, "resetBtn")}</button>`;

  return `
    <section class="container">
      <div class="panel">
        <h2 class="panel-title">${t(lang, "settingsTitle")}</h2>
        <p class="muted" style="margin:4px 0 0;">${t(lang, "settingsSubtitle")}</p>
        ${feedbackHtml}
      </div>

      <div class="panel">
        <h3 class="panel-title">${t(lang, "profileSection")}</h3>
        <label for="user-name-input" class="field-label">${t(lang, "nameLabel")}</label>
        <input
          type="text"
          id="user-name-input"
          class="text-input"
          maxlength="60"
          value="${(state.profile.name || "").replace(/"/g, "&quot;")}"
          placeholder="${t(lang, "namePlaceholder")}"
        >
        <button type="button" class="btn-primary" id="btn-save-name" style="margin-top:10px;">
          ${t(lang, "saveNameBtn")}
        </button>
      </div>

      <div class="panel">
        <h3 class="panel-title">${t(lang, "preferencesSection")}</h3>

        <label class="field-label" style="margin-top:4px;">${t(lang, "languageLabel")}</label>
        <div class="segmented-group" role="group" aria-label="${t(lang, "languageLabel")}">
          <button type="button" class="seg-btn ${lang === "es" ? "active" : ""}" data-lang="es">${t(lang, "langEs")}</button>
          <button type="button" class="seg-btn ${lang === "en" ? "active" : ""}" data-lang="en">${t(lang, "langEn")}</button>
          <button type="button" class="seg-btn ${lang === "fr" ? "active" : ""}" data-lang="fr">${t(lang, "langFr")}</button>
        </div>

        <label class="field-label" style="margin-top:14px;">${t(lang, "themeLabel")}</label>
        <div class="segmented-group" role="group" aria-label="${t(lang, "themeLabel")}">
          <button type="button" class="seg-btn ${currentTheme === "dark" ? "active" : ""}" data-theme="dark">${t(lang, "themeDark")}</button>
          <button type="button" class="seg-btn ${currentTheme === "light" ? "active" : ""}" data-theme="light">${t(lang, "themeLight")}</button>
        </div>
      </div>

      <div class="panel">
        <h3 class="panel-title">${t(lang, "backupSection")}</h3>
        <p class="muted" style="margin:4px 0 12px;">${t(lang, "backupDesc")}</p>
        <div class="action-stack">
          <button type="button" class="btn-secondary" id="btn-export-data">${t(lang, "exportBtn")}</button>
          <button type="button" class="btn-secondary" id="btn-import-trigger">${t(lang, "importBtn")}</button>
          <input type="file" id="import-file-input" accept="application/json,.json" hidden>
        </div>
      </div>

      <div class="panel">
        <h3 class="panel-title">${t(lang, "resetSection")}</h3>
        <p class="muted" style="margin:4px 0 12px;">${t(lang, "resetDesc")}</p>
        ${resetControlsHtml}
      </div>
    </section>
  `;
}

export function bindSettingsEvents(root, {
  onSaveName,
  onChangeLanguage,
  onChangeTheme,
  onExportData,
  onImportFile,
  onRequestReset,
  onConfirmReset,
  onCancelReset
}) {
  const nameInput = root.querySelector("#user-name-input");
  const saveNameBtn = root.querySelector("#btn-save-name");
  if (saveNameBtn && nameInput) {
    saveNameBtn.addEventListener("click", () => {
      onSaveName(nameInput.value || "");
    });
  }

  root.querySelectorAll("[data-lang]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const lang = btn.getAttribute("data-lang");
      if (lang) onChangeLanguage(lang);
    });
  });

  root.querySelectorAll("[data-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const theme = btn.getAttribute("data-theme");
      if (theme) onChangeTheme(theme);
    });
  });

  const exportBtn = root.querySelector("#btn-export-data");
  if (exportBtn) {
    exportBtn.addEventListener("click", onExportData);
  }

  const importTrigger = root.querySelector("#btn-import-trigger");
  const fileInput = root.querySelector("#import-file-input");
  if (importTrigger && fileInput) {
    importTrigger.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) {
        onImportFile(file);
        fileInput.value = "";
      }
    });
  }

  const reqResetBtn = root.querySelector("#btn-request-reset");
  if (reqResetBtn) {
    reqResetBtn.addEventListener("click", onRequestReset);
  }

  const confirmResetBtn = root.querySelector("#btn-confirm-reset");
  if (confirmResetBtn) {
    confirmResetBtn.addEventListener("click", onConfirmReset);
  }

  const cancelResetBtn = root.querySelector("#btn-cancel-reset");
  if (cancelResetBtn) {
    cancelResetBtn.addEventListener("click", onCancelReset);
  }
}