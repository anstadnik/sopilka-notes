export type Lang = "uk" | "en";

const translations = {
  // Start screen
  title: { en: "Sopilkar", uk: "Сопілкар" },
  player: { en: "Player:", uk: "Гравець:" },
  playerPlaceholder: { en: "Your name", uk: "Ваше ім'я" },
  key: { en: "Key:", uk: "Тональність:" },
  mode: { en: "Mode:", uk: "Лад:" },
  major: { en: "Major", uk: "Мажор" },
  minor: { en: "Minor", uk: "Мінор" },
  fullRange: { en: "Full sopilka range (2 octaves)", uk: "Повний діапазон сопілки (2 октави)" },
  sheetMusic: { en: "Sheet Music", uk: "Нотний стан" },
  monsterDefense: { en: "Monster Defense", uk: "Захист від монстрів" },
  enableCalibration: { en: "Enable calibration", uk: "Увімкнути калібрування" },
  calibrationHint: { en: "Turn on if note detection is unreliable", uk: "Увімкніть, якщо розпізнавання нот працює нестабільно" },
  startBtn: { en: "Start (enable mic)", uk: "Старт (увімкнути мікрофон)" },
  moreSettings: { en: "More settings", uk: "Більше налаштувань" },
  compete: { en: "Compete", uk: "Змагатися" },
  competeHint: { en: "Enter your name to save scores to the leaderboard", uk: "Введіть ім'я, щоб зберігати результати в таблицю лідерів" },

  // Leaderboard
  leaderboard: { en: "Leaderboard", uk: "Таблиця лідерів" },
  noScores: { en: "No scores yet for", uk: "Ще немає результатів для" },

  // Calibration
  calibration: { en: "Calibration", uk: "Калібрування" },
  calNote: { en: "Note", uk: "Нота" },
  calPlayAndHold: { en: "Play <strong id=\"cal-note\"></strong> and hold...", uk: "Зіграйте <strong id=\"cal-note\"></strong> і тримайте..." },
  calWaiting: { en: "Waiting to hear the note...", uk: "Очікування звуку..." },
  calListening: { en: "Listening...", uk: "Слухаю..." },
  calHoldSteady: { en: "Hold steady...", uk: "Тримайте стабільно..." },
  calHearing: { en: "Hearing:", uk: "Чую:" },

  // Game buttons
  pause: { en: "Pause", uk: "Пауза" },
  modeWait: { en: "Mode: Wait", uk: "Режим: Очікування" },
  modeScroll: { en: "Mode: Scroll", uk: "Режим: Прокрутка" },
  labelsOn: { en: "Labels: On", uk: "Підписи: Увімк" },
  labelsOff: { en: "Labels: Off", uk: "Підписи: Вимк" },
  hintsOn: { en: "Hints: On", uk: "Підказки: Увімк" },
  hintsOff: { en: "Hints: Off", uk: "Підказки: Вимк" },
  cleanOn: { en: "Clean: On", uk: "Чистий: Увімк" },
  cleanOff: { en: "Clean: Off", uk: "Чистий: Вимк" },

  // Pause overlay
  paused: { en: "Paused", uk: "Пауза" },
  resume: { en: "Resume", uk: "Продовжити" },
  exitToMenu: { en: "Exit to Menu", uk: "Вийти в меню" },

  // HUD
  note: { en: "Note:", uk: "Нота:" },
  cents: { en: "Cents:", uk: "Центи:" },
  score: { en: "Score:", uk: "Рахунок:" },
  combo: { en: "combo", uk: "комбо" },

  // Battle
  gameOver: { en: "GAME OVER", uk: "ГРА ЗАКІНЧЕНА" },

  // Session
  sessionLength: { en: "Notes:", uk: "Кількість нот:" },
  endless: { en: "Endless", uk: "Без обмежень" },
  sessionComplete: { en: "Session Complete!", uk: "Сесію завершено!" },
  notesHit: { en: "Notes Hit", uk: "Влучень" },
  notesMissed: { en: "Notes Missed", uk: "Промахів" },
  accuracy: { en: "Accuracy", uk: "Точність" },
  longestCombo: { en: "Longest Combo", uk: "Найдовше комбо" },




  // Alerts
  alertMic: { en: "Could not access the microphone. Allow microphone access and try again.", uk: "Не вдалося отримати доступ до мікрофона. Дозвольте доступ і спробуйте ще раз." },

  // Help
  helpTitle: { en: "How to Play", uk: "Як грати" },
  helpClose: { en: "Got it!", uk: "Зрозуміло!" },
  helpIntro: {
    en: "Sopilkar has two kinds of games. In the <strong>sopilka</strong> games you play notes into your microphone and the app detects them in real time. The <strong>ear training</strong> games need no instrument: you listen to piano notes and answer.",
    uk: "У Сопілкарі є два види ігор. В іграх із <strong>сопілкою</strong> ви граєте ноти в мікрофон, і застосунок розпізнає їх у реальному часі. Для ігор на <strong>слух</strong> інструмент не потрібен: ви слухаєте ноти фортепіано й відповідаєте.",
  },
  helpEarTitle: { en: "Ear Training", uk: "Тренування слуху" },
  helpDirectionDesc: {
    en: "<strong>Up or Down</strong> — two notes play. Say whether the second one is higher or lower (arrow keys also work).",
    uk: "<strong>Вгору чи вниз</strong> — звучать дві ноти. Скажіть, друга вища чи нижча (працюють і стрілки на клавіатурі).",
  },
  helpFindDesc: {
    en: "<strong>Find the Note</strong> — a target note plays, then several numbered notes. Pick the one that is the same as the target (number keys also work).",
    uk: "<strong>Знайди ноту</strong> — звучить нота-ціль, потім кілька пронумерованих нот. Виберіть ту, що збігається з ціллю (працюють і цифри на клавіатурі).",
  },
  helpAdaptiveDesc: {
    en: "The games get harder after correct answers and easier after a mistake. A round that you got wrong comes back a few rounds later. Space plays the notes again.",
    uk: "Ігри стають складнішими після правильних відповідей і легшими після помилки. Раунд, у якому ви помилилися, повернеться за кілька раундів. Пробіл відтворює ноти ще раз.",
  },
  helpKeyDesc: {
    en: "<strong>Key</strong> — the tonic note of the scale (До, Ре, Мі…).",
    uk: "<strong>Тональність</strong> — тоніка гами (До, Ре, Мі…).",
  },
  helpModeDesc: {
    en: "<strong>Mode</strong> — Major (happy) or Minor (sad) scale.",
    uk: "<strong>Лад</strong> — Мажор (веселий) або Мінор (сумний).",
  },
  helpFullRangeDesc: {
    en: "<strong>Full range</strong> — play across the full sopilka range (2 octaves). Off = 1 octave from the selected key.",
    uk: "<strong>Повний діапазон</strong> — грати через повний діапазон сопілки (2 октави). Вимкнено = 1 октава від обраної тональності.",
  },
  helpCalibrationDesc: {
    en: "<strong>Calibration</strong> — play 8 notes before the game so the app tunes to your instrument and microphone. Turn on if notes aren't detected well.",
    uk: "<strong>Калібрування</strong> — зіграйте 8 нот перед грою, щоб застосунок налаштувався на ваш інструмент і мікрофон. Увімкніть, якщо ноти погано розпізнаються.",
  },
  helpCompeteDesc: {
    en: "<strong>Compete</strong> — enter your name and your scores are saved to a leaderboard.",
    uk: "<strong>Змагатися</strong> — введіть ім'я, і ваші результати зберігатимуться в таблицю лідерів.",
  },
  helpSheetTitle: { en: "Sheet Music Mode", uk: "Режим «Нотний стан»" },
  helpSheetDesc: {
    en: "Notes scroll from right to left on a musical staff. Play the correct note on your sopilka to hit each one. <strong>Wait mode</strong> pauses notes until you play them. <strong>Scroll mode</strong> keeps them moving — timing matters!",
    uk: "Ноти рухаються справа наліво по нотному стану. Зіграйте правильну ноту на сопілці, щоб влучити. <strong>Режим очікування</strong> зупиняє ноти, поки ви їх не зіграєте. <strong>Режим прокрутки</strong> — ноти рухаються без зупинки!",
  },
  helpBattleTitle: { en: "Monster Defense Mode", uk: "Режим «Захист від монстрів»" },
  helpBattleDesc: {
    en: "Monsters approach from all directions. Each one shows a note on a mini staff — play that note to defeat it. You have 3 lives. Difficulty increases as your score grows!",
    uk: "Монстри наближаються з усіх боків. Кожен показує ноту на міні-нотному стані — зіграйте цю ноту, щоб його перемогти. У вас 3 життя. Складність зростає з рахунком!",
  },
  helpPauseDesc: {
    en: "<strong>Pause</strong> — pause the game (also ESC key).",
    uk: "<strong>Пауза</strong> — зупинити гру (також клавіша ESC).",
  },
  helpWaitToggleDesc: {
    en: "<strong>Mode: Wait / Scroll</strong> — switch between waiting for you and continuous scrolling (Sheet Music only).",
    uk: "<strong>Режим: Очікування / Прокрутка</strong> — перемикання між очікуванням і безперервною прокруткою (тільки «Нотний стан»).",
  },
  helpLabelsDesc: {
    en: "<strong>Labels</strong> — show or hide note names on the staff.",
    uk: "<strong>Підписи</strong> — показати або сховати назви нот.",
  },
  helpHintsDesc: {
    en: "<strong>Hints</strong> — show or hide sopilka fingering diagrams.",
    uk: "<strong>Підказки</strong> — показати або сховати аплікатуру сопілки.",
  },


  // Home screen
  sopilkaGames: { en: "Play the sopilka", uk: "Гра на сопілці" },
  earGames: { en: "Train your ear", uk: "Тренування слуху" },
  needsMic: { en: "Needs a sopilka and a microphone", uk: "Потрібні сопілка й мікрофон" },
  noInstrument: { en: "No instrument needed", uk: "Інструмент не потрібен" },
  battleCard: { en: "Monsters come at you. Play their note to stop them.", uk: "Монстри наступають. Зіграйте їхню ноту, щоб зупинити." },
  sheetCard: { en: "Notes scroll on a staff. Play them in order.", uk: "Ноти рухаються нотним станом. Грайте їх по черзі." },
  menu: { en: "Menu", uk: "Меню" },
  octave: { en: "oct", uk: "окт." },

  // Ear training
  directionTitle: { en: "Up or Down", uk: "Вгору чи вниз" },
  directionHint: { en: "Is the second note higher or lower than the first?", uk: "Друга нота вища чи нижча за першу?" },
  findTitle: { en: "Find the Note", uk: "Знайди ноту" },
  findHint: { en: "Which numbered note is the same as the target?", uk: "Яка з пронумерованих нот збігається з ціллю?" },
  lower: { en: "Lower", uk: "Нижча" },
  higher: { en: "Higher", uk: "Вища" },
  target: { en: "Target", uk: "Ціль" },
  level: { en: "Level", uk: "Рівень" },
  best: { en: "best:", uk: "рекорд:" },
  earInterval: { en: "interval:", uk: "інтервал:" },
  earNotes: { en: "notes:", uk: "нот:" },
  unitSemitone: { en: "st", uk: "півт." },
  unitCent: { en: "cents", uk: "центів" },
  replay: { en: "Play again", uk: "Ще раз" },
  next: { en: "Next", uk: "Далі" },
  correct: { en: "Correct", uk: "Правильно" },
  wrong: { en: "Wrong", uk: "Неправильно" },
  loadingSound: { en: "Loading the piano...", uk: "Завантаження фортепіано..." },
  soundFailed: { en: "Could not load the piano sound. Check the connection and try again.", uk: "Не вдалося завантажити звук фортепіано. Перевірте з'єднання і спробуйте ще раз." },
  pianoCredit: { en: "Piano: Salamander Grand Piano by Alexander Holm, CC BY 3.0", uk: "Фортепіано: Salamander Grand Piano, Alexander Holm, CC BY 3.0" },
} as const;

export type TranslationKey = keyof typeof translations;

const STORAGE_KEY = "sopilka-lang";

let currentLang: Lang = (localStorage.getItem(STORAGE_KEY) as Lang) || "uk";

export function getLang(): Lang {
  return currentLang;
}

export function setLang(lang: Lang): void {
  currentLang = lang;
  localStorage.setItem(STORAGE_KEY, lang);
}

/** Help texts mark words with <strong>. They are fixed strings from this file, so they are safe as HTML. */

export function t(key: TranslationKey): string {
  return translations[key][currentLang];
}
