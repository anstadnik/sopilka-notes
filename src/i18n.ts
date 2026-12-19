export type Lang = "uk" | "en";

const translations = {
  // Home
  title: { en: "Sopilkar", uk: "Сопілкар" },
  hello: { en: "Hi! What shall we play?", uk: "Привіт! У що пограємо?" },
  sopilkaGames: { en: "With your sopilka", uk: "Із сопілкою" },
  earGames: { en: "Just your ears", uk: "Лише слух" },
  needsMic: { en: "You need a sopilka and a microphone", uk: "Потрібні сопілка й мікрофон" },
  noInstrument: { en: "No instrument needed", uk: "Інструмент не потрібен" },
  monsterDefense: { en: "Monster Defense", uk: "Захист від монстрів" },
  battleCard: { en: "Monsters carry notes. Play the right one and the monster is gone.", uk: "Монстри несуть ноти. Зіграй правильну — і монстр зникне." },
  sheetMusic: { en: "Sheet Music", uk: "Ноти з листа" },
  sheetCard: { en: "Notes float along the staff. Read them and play them in time.", uk: "Ноти пливуть нотним станом. Читай і грай їх вчасно." },
  directionTitle: { en: "Up or Down", uk: "Вгору чи вниз" },
  directionHint: { en: "Two notes play. Is the second one higher or lower?", uk: "Звучать дві ноти. Друга вища чи нижча?" },
  findTitle: { en: "Find the Note", uk: "Знайди ноту" },
  findHint: { en: "Listen to a note. Then find it among the others.", uk: "Послухай ноту. Потім знайди її серед інших." },
  soundOn: { en: "Sound effects are on", uk: "Звукові ефекти увімкнено" },
  soundOff: { en: "Sound effects are off", uk: "Звукові ефекти вимкнено" },
  menu: { en: "Menu", uk: "Меню" },
  tunerTitle: { en: "Tuner", uk: "Тюнер" },
  tunerCard: { en: "Play anything. See the note, how true it is, and its fingering.", uk: "Грай що завгодно. Побачиш ноту, чи вона чиста, та її аплікатуру." },
  tunerEmpty: { en: "Play any note", uk: "Зіграй будь-яку ноту" },
  inTune: { en: "In tune", uk: "Чисто" },
  tooLow: { en: "Too low", uk: "Занизько" },
  tooHigh: { en: "Too high", uk: "Зависоко" },
  today: { en: "Today", uk: "Сьогодні" },
  goalDone: { en: "Today's goal is done!", uk: "Ціль на сьогодні виконано!" },
  daysInRow: { en: "Days in a row", uk: "Днів поспіль" },
  recalibrate: { en: "Tune again", uk: "Налаштувати заново" },

  // Setup of a sopilka game
  key: { en: "Key", uk: "Тональність" },
  mode: { en: "Scale", uk: "Лад" },
  major: { en: "Major", uk: "Мажор" },
  minor: { en: "Minor", uk: "Мінор" },
  moreSettings: { en: "More settings", uk: "Більше налаштувань" },
  fullRange: { en: "Full range, 2 octaves", uk: "Увесь діапазон, 2 октави" },
  sessionLength: { en: "Notes in a session", uk: "Нот за сесію" },
  endless: { en: "No limit", uk: "Без ліміту" },
  enableCalibration: { en: "Tune to my sopilka", uk: "Налаштуватися на мою сопілку" },
  calibrationHint: { en: "Turn this on if the game mishears your notes. You tune once and the game remembers it.", uk: "Увімкни, якщо гра чує твої ноти неправильно. Налаштовуєш один раз — гра запам’ятає." },
  compete: { en: "Compete", uk: "Змагатися" },
  player: { en: "Your name", uk: "Твоє ім’я" },
  playerPlaceholder: { en: "Name", uk: "Ім’я" },
  competeHint: { en: "Your score goes to the leaderboard under this name.", uk: "Твій результат потрапить у таблицю лідерів під цим ім’ям." },
  startBtn: { en: "Play", uk: "Грати" },
  micNote: { en: "The browser will ask for the microphone. The sound stays on your device.", uk: "Браузер попросить доступ до мікрофона. Звук не залишає твій пристрій." },
  alertMic: { en: "No microphone access. Allow it in the browser and try again.", uk: "Немає доступу до мікрофона. Дозволь його в браузері та спробуй ще раз." },
  leaderboard: { en: "Leaderboard", uk: "Таблиця лідерів" },
  noScores: { en: "No scores yet for", uk: "Ще немає результатів для" },

  // Calibration
  calibration: { en: "Tuning to your sopilka", uk: "Налаштування на твою сопілку" },
  calNote: { en: "Note", uk: "Нота" },
  calPlayAndHold: { en: "Play <strong id=\"cal-note\"></strong> and hold it", uk: "Зіграй <strong id=\"cal-note\"></strong> і тримай" },
  calWaiting: { en: "Waiting for the note…", uk: "Чекаю на ноту…" },
  calListening: { en: "Listening…", uk: "Слухаю…" },
  calHoldSteady: { en: "Keep it steady…", uk: "Тримай рівно…" },
  calHearing: { en: "I hear", uk: "Чую" },

  // In a sopilka game
  pause: { en: "Pause", uk: "Пауза" },
  resume: { en: "Continue", uk: "Продовжити" },
  exitToMenu: { en: "Menu", uk: "Меню" },
  playAgain: { en: "Play again", uk: "Ще раз" },
  switchWait: { en: "Wait for me", uk: "Чекати на мене" },
  switchLives: { en: "Three lives", uk: "Три життя" },
  switchLabels: { en: "Note names", uk: "Назви нот" },
  switchHints: { en: "Fingering", uk: "Аплікатура" },
  hear: { en: "I hear", uk: "Чую" },
  score: { en: "Score", uk: "Рахунок" },
  octave: { en: "octave", uk: "октава" },
  playHere: { en: "play here", uk: "грай тут" },

  // Results
  gameOver: { en: "Game over", uk: "Гру закінчено" },
  sessionComplete: { en: "Well done!", uk: "Чудово!" },
  newRecord: { en: "New record!", uk: "Новий рекорд!" },
  notesHit: { en: "hits", uk: "влучень" },
  notesMissed: { en: "misses", uk: "промахів" },
  accuracy: { en: "accuracy", uk: "точність" },
  longestCombo: { en: "best streak", uk: "найдовша серія" },
  bestScore: { en: "record", uk: "рекорд" },

  // Ear training
  lower: { en: "Lower", uk: "Нижча" },
  higher: { en: "Higher", uk: "Вища" },
  target: { en: "Listen", uk: "Слухай" },
  level: { en: "Level", uk: "Рівень" },
  best: { en: "record", uk: "рекорд" },
  streak: { en: "in a row", uk: "поспіль" },
  replay: { en: "Listen again", uk: "Послухати ще раз" },
  next: { en: "Next", uk: "Далі" },
  correct: { en: "Got it!", uk: "Влучно!" },
  wrong: { en: "Not this one", uk: "Не та" },
  levelUp: { en: "Level up!", uk: "Новий рівень!" },
  summaryTitle: { en: "Nice session!", uk: "Гарне тренування!" },
  summaryCorrect: { en: "correct", uk: "правильно" },
  keepPlaying: { en: "Keep playing", uk: "Грати далі" },
  loadingSound: { en: "Loading the piano…", uk: "Завантажую фортепіано…" },
  soundFailed: { en: "The piano sound did not load. Check your connection and try again.", uk: "Звук фортепіано не завантажився. Перевір з’єднання і спробуй ще раз." },
  pianoCredit: { en: "Piano: Salamander Grand Piano by Alexander Holm, CC BY 3.0", uk: "Фортепіано: Salamander Grand Piano, Alexander Holm, CC BY 3.0" },

  // Help
  helpTitle: { en: "How to play", uk: "Як грати" },
  helpClose: { en: "Got it!", uk: "Зрозуміло!" },
  helpBattle: {
    en: "<strong>Monster Defense</strong> — each monster carries a note. Play that note on your sopilka before the monster reaches you. You have 3 lives. After every 20 hits a boss with a crown comes: it needs 3 notes in a row.",
    uk: "<strong>Захист від монстрів</strong> — кожен монстр несе ноту. Зіграй її на сопілці, поки він до тебе не дійшов. У тебе 3 життя. Після кожних 20 влучань приходить бос у короні: йому треба зіграти 3 ноти поспіль.",
  },
  helpSheet: {
    en: "<strong>Sheet Music</strong> — notes float along the staff. Play each one when it reaches the yellow lane. The game speeds up when you play cleanly.",
    uk: "<strong>Ноти з листа</strong> — ноти пливуть нотним станом. Грай кожну, коли вона дійде до жовтої доріжки. Гра пришвидшується, коли ти граєш чисто.",
  },
  helpDirection: {
    en: "<strong>Up or Down</strong> — two piano notes play. Say whether the second is higher or lower. The arrow keys work too.",
    uk: "<strong>Вгору чи вниз</strong> — звучать дві ноти фортепіано. Скажи, друга вища чи нижча. Стрілки на клавіатурі теж працюють.",
  },
  helpFind: {
    en: "<strong>Find the Note</strong> — one note plays, then several numbered ones. Pick the one that matches. The number keys work too.",
    uk: "<strong>Знайди ноту</strong> — звучить одна нота, потім кілька пронумерованих. Обери ту саму. Цифри на клавіатурі теж працюють.",
  },
  helpAdaptive: {
    en: "Every game gets harder when you answer right and easier after a mistake. What you missed comes back soon, so you can try it again.",
    uk: "Кожна гра стає складнішою, коли ти відповідаєш правильно, і легшою після помилки. Те, що не вдалося, скоро повернеться — спробуєш ще раз.",
  },
  helpTipsTitle: { en: "Good to know", uk: "Корисно знати" },
  helpKeys: {
    en: "<strong>Space</strong> plays the notes again. <strong>Esc</strong> pauses a sopilka game.",
    uk: "<strong>Пробіл</strong> програє ноти ще раз. <strong>Esc</strong> ставить гру з сопілкою на паузу.",
  },
  helpCalibration: {
    en: "If the game mishears your sopilka, turn on <strong>Tune to my sopilka first</strong> in the settings of the game.",
    uk: "Якщо гра чує сопілку неправильно, увімкни <strong>Спершу налаштуватися на мою сопілку</strong> в налаштуваннях гри.",
  },
  helpPrivacy: {
    en: "The microphone sound is analysed on your device and is not sent anywhere.",
    uk: "Звук із мікрофона аналізується на твоєму пристрої й нікуди не надсилається.",
  },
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
