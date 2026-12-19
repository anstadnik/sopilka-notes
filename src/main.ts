import "./style.css";
import { directionGame, findGame, startEarGame } from "./ear/earGame.ts";
import { getLang, setLang, t, type TranslationKey } from "./i18n.ts";
import { startMicGame, type MicMode } from "./micGame.ts";
import { MusicEngine } from "./music/MusicEngine.ts";

const app = document.querySelector<HTMLDivElement>("#app")!;
const music = new MusicEngine();

// The sopilka's lowest note is C5.
const SOPILKA_LOW = 72;
const TONICS: [name: string, label: string][] = [
  ["C", "До"], ["Db", "Ре♭"], ["D", "Ре"], ["Eb", "Мі♭"], ["E", "Мі"], ["F", "Фа"],
  ["Gb", "Соль♭"], ["G", "Соль"], ["Ab", "Ля♭"], ["A", "Ля"], ["Bb", "Сі♭"], ["B", "Сі"],
];

const setting = (key: string, fallback: string) => localStorage.getItem(`sopilka-${key}`) ?? fallback;
const saveSetting = (key: string, value: string) => localStorage.setItem(`sopilka-${key}`, value);
const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

// Line drawings on a 64 x 64 grid; the stylesheet sets the stroke.
const ICONS = {
  battle: '<path d="M10 52V30a22 22 0 0 1 44 0v22l-7-6-7 6-8-6-8 6-7-6z"/><circle cx="24" cy="29" r="4"/><circle cx="40" cy="29" r="4"/>',
  sheet: '<path d="M6 20h52M6 30h52M6 40h52M6 50h52"/><circle cx="20" cy="40" r="5"/><path d="M25 40V16"/><circle cx="42" cy="30" r="5"/><path d="M47 30V8"/>',
  direction: '<path d="M20 50V16M10 27l10-11 10 11M44 14v34M34 37l10 11 10-11"/>',
  find: '<circle cx="12" cy="22" r="7"/><circle cx="32" cy="22" r="7"/><circle cx="52" cy="22" r="7"/><circle cx="22" cy="46" r="7"/><circle cx="42" cy="46" r="7"/><path d="M29 22l2.5 2.5 4-5"/>',
};

function card(game: keyof typeof ICONS, title: TranslationKey, text: TranslationKey): string {
  return `
    <button class="card" data-game="${game}">
      <span class="card-icon" aria-hidden="true"><svg viewBox="0 0 64 64">${ICONS[game]}</svg></span>
      <span class="card-title">${t(title)}</span>
      <span class="card-text">${t(text)}</span>
    </button>`;
}

function showHome(): void {
  document.documentElement.lang = getLang();
  document.title = t("title");
  app.innerHTML = `
    <div class="screen">
      <div class="title-row">
        <h1>${t("title")}</h1>
        <div class="title-buttons">
          <button id="help-btn" class="title-icon-btn" aria-label="${t("helpTitle")}">?</button>
          <button id="lang-btn" class="title-icon-btn dark" aria-label="Language">${getLang() === "uk" ? "English" : "Українська"}</button>
        </div>
      </div>
      <p class="hello">${t("hello")}</p>
      <section class="card-group">
        <h2>${t("sopilkaGames")}</h2>
        <p class="hint">${t("needsMic")}</p>
        <div class="cards">
          ${card("battle", "monsterDefense", "battleCard")}
          ${card("sheet", "sheetMusic", "sheetCard")}
        </div>
      </section>
      <section class="card-group">
        <h2>${t("earGames")}</h2>
        <p class="hint">${t("noInstrument")}</p>
        <div class="cards">
          ${card("direction", "directionTitle", "directionHint")}
          ${card("find", "findTitle", "findHint")}
        </div>
      </section>
    </div>
    <div id="help-overlay" class="overlay" hidden>
      <div class="help-modal">
        <h2>${t("helpTitle")}</h2>
        <div class="help-body">
          <p>${t("helpIntro")}</p>
          <h3>${t("helpBattleTitle")}</h3>
          <p>${t("helpBattleDesc")}</p>
          <h3>${t("helpSheetTitle")}</h3>
          <p>${t("helpSheetDesc")}</p>
          <ul>
            ${(["helpKeyDesc", "helpModeDesc", "helpFullRangeDesc", "helpCalibrationDesc", "helpCompeteDesc",
                "helpPauseDesc", "helpWaitToggleDesc", "helpLabelsDesc", "helpHintsDesc"] as const)
              .map((key) => `<li>${t(key)}</li>`).join("")}
          </ul>
          <h3>${t("helpEarTitle")}</h3>
          <ul>
            <li>${t("helpDirectionDesc")}</li>
            <li>${t("helpFindDesc")}</li>
            <li>${t("helpAdaptiveDesc")}</li>
          </ul>
        </div>
        <button id="help-close-btn" class="primary-btn">${t("helpClose")}</button>
      </div>
    </div>
  `;

  const helpOverlay = element("help-overlay");
  element("help-btn").addEventListener("click", () => (helpOverlay.hidden = false));
  element("help-close-btn").addEventListener("click", () => (helpOverlay.hidden = true));
  helpOverlay.addEventListener("click", (event) => {
    if (event.target === helpOverlay) helpOverlay.hidden = true;
  });
  element("lang-btn").addEventListener("click", () => {
    setLang(getLang() === "uk" ? "en" : "uk");
    showHome();
  });
  for (const button of app.querySelectorAll<HTMLElement>(".card")) {
    button.addEventListener("click", () => {
      const game = button.dataset.game!;
      if (game === "direction") startEarGame(app, directionGame(), showHome);
      else if (game === "find") startEarGame(app, findGame(), showHome);
      else showSetup(game as MicMode);
    });
  }
}

/** The settings of a sopilka game: key, range, calibration and, for the battle, the leaderboard. */
function showSetup(mode: MicMode): void {
  const sessionOptions = [["0", t("endless")], ["20", "20"], ["50", "50"], ["100", "100"]]
    .map(([value, label]) => `<option value="${value}">${label}</option>`).join("");
  app.innerHTML = `
    <div class="screen">
      <div class="title-row">
        <button id="back-btn" class="title-icon-btn" aria-label="${t("menu")}">←</button>
        <h1>${t(mode === "battle" ? "monsterDefense" : "sheetMusic")}</h1>
      </div>
      <div class="settings">
        <label>${t("key")}
          <select id="tonic">${TONICS.map(([name, label]) => `<option value="${name}">${label}</option>`).join("")}</select>
        </label>
        <label>${t("mode")}
          <select id="mode">
            <option value="major">${t("major")}</option>
            <option value="minor">${t("minor")}</option>
          </select>
        </label>
      </div>
      <details id="advanced" class="settings-advanced">
        <summary>${t("moreSettings")}</summary>
        <div class="settings-advanced-content">
          <label><input id="full-range" type="checkbox" /> ${t("fullRange")}</label>
          <label ${mode === "sheet" ? "" : "hidden"}>${t("sessionLength")}
            <select id="session-length">${sessionOptions}</select>
          </label>
          <label><input id="calibrate" type="checkbox" /> ${t("enableCalibration")}</label>
          <p class="hint">${t("calibrationHint")}</p>
          <div ${mode === "battle" ? "" : "hidden"} class="settings-advanced-content">
            <label><input id="compete" type="checkbox" /> ${t("compete")}</label>
            <div id="compete-section" class="settings-advanced-content" hidden>
              <label>${t("player")}
                <input id="player-name" type="text" placeholder="${t("playerPlaceholder")}" maxlength="20" />
              </label>
              <p class="hint">${t("competeHint")}</p>
              <div id="leaderboard"></div>
            </div>
          </div>
        </div>
      </details>
      <button id="start-btn" class="primary-btn">${t("startBtn")}</button>
      <p id="setup-error" class="error" role="alert"></p>
    </div>
  `;

  // Each control keeps its value between visits.
  const selects: [id: string, fallback: string][] = [["tonic", "C"], ["mode", "major"], ["session-length", "0"]];
  for (const [id, fallback] of selects) {
    const select = element<HTMLSelectElement>(id);
    select.value = setting(id, fallback);
    select.addEventListener("change", () => saveSetting(id, select.value));
  }
  for (const id of ["full-range", "calibrate", "compete"]) {
    const checkbox = element<HTMLInputElement>(id);
    checkbox.checked = setting(id, "false") === "true";
    checkbox.addEventListener("change", () => saveSetting(id, String(checkbox.checked)));
  }
  const nameInput = element<HTMLInputElement>("player-name");
  nameInput.value = setting("player-name", "");
  nameInput.addEventListener("change", () => saveSetting("player-name", nameInput.value.trim()));

  const competing = () => mode === "battle" && element<HTMLInputElement>("compete").checked;
  const keyName = () => `${element<HTMLSelectElement>("tonic").value} ${element<HTMLSelectElement>("mode").value}`;
  const refreshCompete = () => {
    element("compete-section").hidden = !competing();
    if (competing()) void showLeaderboard(keyName());
  };
  for (const id of ["compete", "tonic", "mode"]) element(id).addEventListener("change", refreshCompete);
  refreshCompete();
  element<HTMLDetailsElement>("advanced").open = competing();

  element("back-btn").addEventListener("click", showHome);
  const startButton = element<HTMLButtonElement>("start-btn");
  startButton.addEventListener("click", async () => {
    const playerName = nameInput.value.trim();
    if (competing() && !playerName) {
      nameInput.focus();
      return;
    }
    const tonic = element<HTMLSelectElement>("tonic").value;
    const key = keyName();
    // Full range is the sopilka's two octaves from C. Otherwise one octave from the tonic.
    const tonicMidi = SOPILKA_LOW + TONICS.findIndex(([name]) => name === tonic);
    const fullRange = element<HTMLInputElement>("full-range").checked;
    music.setKey(tonic, element<HTMLSelectElement>("mode").value as "major" | "minor");
    music.setRange(fullRange ? SOPILKA_LOW : tonicMidi, fullRange ? SOPILKA_LOW + 24 : tonicMidi + 12);

    const options = {
      mode,
      sessionLength: Number(setting("session-length", "0")),
      calibrate: element<HTMLInputElement>("calibrate").checked,
      onExit: () => showSetup(mode),
      onBattleOver(points: number) {
        if (playerName && setting("compete", "false") === "true") {
          void import("./leaderboard.ts").then((leaderboard) => leaderboard.addScore(playerName, points, "battle", key));
        }
      },
    };
    startButton.disabled = true;
    try {
      await startMicGame(app, music, options);
    } catch (error) {
      console.error(error);
      startButton.disabled = false;
      element("setup-error").textContent = t("alertMic");
    }
  });
}

/** Shows the best scores for a key. Names come from other players, so they go in as text, never as HTML. */
async function showLeaderboard(key: string): Promise<void> {
  const { getLeaderboard } = await import("./leaderboard.ts");
  const entries = await getLeaderboard(key);
  const container = document.getElementById("leaderboard");
  if (!container) return;
  const heading = document.createElement("h3");
  heading.textContent = entries.length > 0 ? `${t("leaderboard")} — ${key}` : `${t("noScores")} ${key}`;
  const table = document.createElement("table");
  entries.slice(0, 10).forEach((entry, index) => {
    const row = table.insertRow();
    for (const value of [index + 1, entry.name, entry.score]) row.insertCell().textContent = String(value);
  });
  container.replaceChildren(heading, table);
}

showHome();
