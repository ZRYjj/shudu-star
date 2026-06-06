(function () {
  const STORAGE_KEY = "shudu-star-state-v1";
  const SAVE_KEY = "shudu-star-save-v1";
  const THEME_KEY = "shudu-star-theme-v1";

  if (new URLSearchParams(window.location.search).get("reset") === "1") {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(SAVE_KEY);
    window.localStorage.removeItem(THEME_KEY);
    window.location.replace(window.location.pathname);
    return;
  }

  const dailyQuotes = [
    { text: "知之为知之，不知为不知，是知也。", source: "《论语·为政》" },
    { text: "千里之行，始于足下。", source: "《道德经》" },
    { text: "天行健，君子以自强不息。", source: "《周易》" },
    { text: "路漫漫其修远兮，吾将上下而求索。", source: "屈原《离骚》" },
    { text: "海内存知己，天涯若比邻。", source: "王勃《送杜少府之任蜀州》" },
    { text: "会当凌绝顶，一览众山小。", source: "杜甫《望岳》" },
    { text: "不以物喜，不以己悲。", source: "范仲淹《岳阳楼记》" },
    { text: "纸上得来终觉浅，绝知此事要躬行。", source: "陆游《冬夜读书示子聿》" },
    { text: "问渠那得清如许，为有源头活水来。", source: "朱熹《观书有感》" },
    { text: "世事洞明皆学问，人情练达即文章。", source: "曹雪芹《红楼梦》" },
    { text: "真正的发现之旅不在于寻找新天地，而在于拥有新的眼光。", source: "普鲁斯特《追忆似水年华》" },
    { text: "人的全部尊严就在于思想。", source: "帕斯卡尔《思想录》" },
    { text: "生存还是毁灭，这是一个问题。", source: "莎士比亚《哈姆雷特》" },
    { text: "凡是过往，皆为序章。", source: "莎士比亚《暴风雨》" },
    { text: "美是到处都有的，对于我们的眼睛，不是缺少美，而是缺少发现。", source: "罗丹《艺术论》" },
    { text: "鉴前世之兴衰，考当今之得失。", source: "司马光《进资治通鉴表》" },
    { text: "愿原力与你同在。", source: "电影《星球大战》" },
    { text: "明天又是新的一天。", source: "电影《乱世佳人》" },
    { text: "生活就像一盒巧克力。", source: "电影《阿甘正传》" }
  ];

  const modes = {
    simple: { label: "简单版", target: 1500, hints: 3, clues: 44 },
    normal: { label: "普通版", target: 1500, hints: 2, clues: 36 },
    master: { label: "大师版", target: 1500, hints: 1, clues: 28 },
    zodiac: { label: "十二星座", target: 36, hints: 1, clues: 34 }
  };
  const ZODIAC_LOCK_COUNT = 36;
  const ZODIAC_CHALLENGE_MS = 10 * 24 * 60 * 60 * 1000;

  const baseSolution = [
    "534678912",
    "672195348",
    "198342567",
    "859761423",
    "426853791",
    "713924856",
    "961537284",
    "287419635",
    "345286179"
  ].join("");

  const signs = [
    { id: "aries", name: "白羊座", en: "Aries", element: "fire" },
    { id: "taurus", name: "金牛座", en: "Taurus", element: "earth" },
    { id: "gemini", name: "双子座", en: "Gemini", element: "air" },
    { id: "cancer", name: "巨蟹座", en: "Cancer", element: "water" },
    { id: "leo", name: "狮子座", en: "Leo", element: "fire" },
    { id: "virgo", name: "处女座", en: "Virgo", element: "earth" },
    { id: "libra", name: "天秤座", en: "Libra", element: "air" },
    { id: "scorpio", name: "天蝎座", en: "Scorpio", element: "water" },
    { id: "sagittarius", name: "射手座", en: "Sagittarius", element: "fire" },
    { id: "capricorn", name: "摩羯座", en: "Capricorn", element: "earth" },
    { id: "aquarius", name: "水瓶座", en: "Aquarius", element: "air" },
    { id: "pisces", name: "双鱼座", en: "Pisces", element: "water" }
  ].map((sign) => ({
    ...sign,
    dayImg: `assets/白天的/${sign.name}-白天.png`,
    nightImg: `assets/晚上的/${sign.name}-晚上.png`,
    detailDayImg: `assets/星座详情/${sign.name}-白天详情.png`,
    detailNightImg: `assets/星座详情/${sign.name}-晚上详情.png`
  }));

  const defaultStats = {
    wins: 0,
    played: 0,
    perfect: 0,
    clears: 0,
    current: 0,
    best: 0,
    totalTime: 0,
    fastest: 0,
    progress: { simple: 0, normal: 0, master: 0, zodiac: 0 },
    zodiacDone: {},
    zodiacProgress: {}
  };

  let stats = loadJson(STORAGE_KEY, defaultStats);
  let saves = loadJson(SAVE_KEY, {});
  let activeGame = null;
  let selectedCell = -1;
  let selectedZodiac = signs.find((sign) => sign.id === "aquarius");
  let timerId = null;
  let filter = "all";
  let activeTheme = window.localStorage.getItem(THEME_KEY) || "day";

  const screens = {
    home: document.getElementById("homeScreen"),
    zodiac: document.getElementById("zodiacScreen"),
    zodiacDetail: document.getElementById("zodiacDetailScreen"),
    game: document.getElementById("gameScreen")
  };

  const boardEl = document.getElementById("sudokuBoard");
  const padEl = document.getElementById("numberPad");
  const modalEl = document.getElementById("modal");

  init();

  function init() {
    normalizeStats();
    applyTheme(activeTheme);
    renderDailyQuote();
    renderHome();
    renderZodiacGrid();
    bindEvents();
    showScreen("home");
  }

  function bindEvents() {
    document.addEventListener("click", (event) => {
      const actionEl = event.target.closest("[data-action]");
      if (actionEl) {
        flashModeCard(actionEl.closest(".mode-card"));
        handleAction(actionEl.dataset.action, actionEl);
        return;
      }

      const modeCardEl = event.target.closest(".mode-card");
      if (modeCardEl) {
        openModeCard(modeCardEl);
        return;
      }

      const filterEl = event.target.closest("[data-filter]");
      if (filterEl) {
        filter = filterEl.dataset.filter;
        document.querySelectorAll(".filter").forEach((button) => button.classList.toggle("is-active", button === filterEl));
        renderZodiacGrid();
      }

      const themeEl = event.target.closest("[data-theme-option]");
      if (themeEl) {
        applyTheme(themeEl.dataset.themeOption);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (!activeGame || screens.game.classList.contains("is-active") === false) return;
      if (/^[1-9]$/.test(event.key)) placeNumber(Number(event.key));
      if (event.key === "Backspace" || event.key === "Delete") eraseSelected();
      if (event.key === "Escape") pauseGame();
    });
  }

  function handleAction(action, el) {
    const mode = el.dataset.mode;
    switch (action) {
      case "continue":
        startGame(mode, true);
        break;
      case "new":
        startGame(mode, false);
        break;
      case "zodiac":
        if (!isZodiacUnlocked()) {
          flashModeCard(el.closest(".mode-card"));
          return;
        }
        showScreen("zodiac");
        break;
      case "back-home":
        persistActiveGame();
        stopTimer();
        showScreen("home");
        renderHome();
        break;
      case "back-zodiac":
        showScreen("zodiac");
        break;
      case "start-zodiac":
        if (!isZodiacUnlocked()) return;
        startNextZodiacLock();
        break;
      case "zodiac-lock":
        startZodiacLock(Number(el.dataset.lockIndex));
        break;
      case "toggle-note":
        if (!activeGame) return;
        activeGame.noteMode = !activeGame.noteMode;
        el.classList.toggle("is-active", activeGame.noteMode);
        el.setAttribute("aria-pressed", String(activeGame.noteMode));
        break;
      case "erase":
        eraseSelected();
        break;
      case "hint":
        useHint();
        break;
      case "undo":
        undoMove();
        break;
      case "pause":
        pauseGame();
        break;
      case "close-modal":
        modalEl.hidden = true;
        break;
      case "next":
        modalEl.hidden = true;
        if (activeGame && activeGame.zodiacId) {
          startNextZodiacLock(activeGame.zodiacId);
        } else {
          startGame(modalEl.dataset.nextMode || (activeGame ? activeGame.mode : "simple"), false, Number(modalEl.dataset.nextLevel || 0) || undefined);
        }
        break;
      case "modal-list":
        modalEl.hidden = true;
        persistActiveGame();
        stopTimer();
        if (activeGame && activeGame.mode === "zodiac") showScreen("zodiac");
        else showScreen("home");
        renderHome();
        break;
      default:
        break;
    }
  }

  function renderDailyQuote() {
    const quote = dailyQuotes[getDailyQuoteIndex()];
    const text = `“${quote.text}” —— ${quote.source}`;
    document.querySelectorAll("[data-daily-quote]").forEach((el) => {
      el.textContent = text;
    });
  }

  function getDailyQuoteIndex() {
    const now = new Date();
    const yearStart = new Date(now.getFullYear(), 0, 0);
    const dayOfYear = Math.floor((now - yearStart) / 86400000);
    return (now.getFullYear() * 366 + dayOfYear) % dailyQuotes.length;
  }

  function openModeCard(card) {
    const mode = card.dataset.mode;
    flashModeCard(card);
    window.setTimeout(() => {
      if (mode === "zodiac") {
        if (!isZodiacUnlocked()) return;
        showScreen("zodiac");
      } else if (mode) {
        startGame(mode, true);
      }
    }, 110);
  }

  function flashModeCard(card) {
    if (!card) return;
    card.classList.remove("is-pressed");
    void card.offsetWidth;
    card.classList.add("is-pressed");
    window.setTimeout(() => card.classList.remove("is-pressed"), 260);
  }

  function showScreen(name) {
    Object.values(screens).forEach((screen) => screen.classList.remove("is-active"));
    screens[name].classList.add("is-active");
    window.scrollTo(0, 0);
    if (name !== "game") stopTimer();
    if (name === "home") renderHome();
  }

  function applyTheme(theme) {
    activeTheme = theme === "night" ? "night" : "day";
    document.body.classList.remove("theme-day", "theme-night");
    document.body.classList.add(`theme-${activeTheme}`);
    window.localStorage.setItem(THEME_KEY, activeTheme);
    document.querySelectorAll("[data-theme-option]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.themeOption === activeTheme);
      button.setAttribute("aria-pressed", String(button.dataset.themeOption === activeTheme));
    });
    if (screens.zodiac.classList.contains("is-active")) renderZodiacGrid();
    if (screens.zodiacDetail.classList.contains("is-active")) renderZodiacDetail();
  }

  function zodiacImage(sign) {
    return activeTheme === "night" ? sign.nightImg : sign.dayImg;
  }

  function zodiacDetailImage(sign) {
    return activeTheme === "night" ? sign.detailNightImg : sign.detailDayImg;
  }

  function getZodiacChallenge(sign = selectedZodiac) {
    normalizeStats();
    const existing = stats.zodiacProgress[sign.id];
    const now = Date.now();
    if (!existing || !Array.isArray(existing.locks) || existing.locks.length !== ZODIAC_LOCK_COUNT || now - existing.startedAt >= ZODIAC_CHALLENGE_MS) {
      stats.zodiacProgress[sign.id] = createZodiacChallenge(sign.id, now);
      saveJson(STORAGE_KEY, stats);
    }
    return stats.zodiacProgress[sign.id];
  }

  function createZodiacChallenge(signId, startedAt) {
    const rng = createRng(Array.from(signId).reduce((sum, char, index) => sum + char.charCodeAt(0) * (index + 31), startedAt >>> 0));
    const bag = [
      ...Array(22).fill("simple"),
      ...Array(9).fill("normal"),
      ...Array(5).fill("master")
    ];
    const difficulties = shuffle(bag, rng).slice(0, ZODIAC_LOCK_COUNT);
    return {
      startedAt,
      locks: difficulties.map((difficulty, index) => ({
        difficulty,
        level: 1 + Math.floor(rng() * modes[difficulty].target),
        done: false,
        index
      }))
    };
  }

  function getZodiacDoneCount(sign = selectedZodiac) {
    return getZodiacChallenge(sign).locks.filter((lock) => lock.done).length;
  }

  function getZodiacDaysLeft(sign = selectedZodiac) {
    const challenge = getZodiacChallenge(sign);
    return Math.max(0, Math.ceil((ZODIAC_CHALLENGE_MS - (Date.now() - challenge.startedAt)) / 86400000));
  }

  function startGame(mode, shouldContinue, levelOverride, options = {}) {
    if (mode === "zodiac" && !isZodiacUnlocked()) {
      showScreen("home");
      renderHome();
      return;
    }
    const loaded = shouldContinue ? saves[mode] : null;
    if (loaded) {
      activeGame = loaded;
      activeGame.level = activeGame.level || getNextLevel(mode);
      activeGame.startedAt = Date.now() - activeGame.elapsed * 1000;
      activeGame.paused = false;
    } else {
      activeGame = createGame(mode, levelOverride, options);
    }
    selectedCell = activeGame.cells.findIndex((cell, index) => !cell.given && !cell.value && !cell.note && activeGame.solution[index]);
    renderGame();
    showScreen("game");
    startTimer();
  }

  function startNextZodiacLock(signId = selectedZodiac.id) {
    const sign = signs.find((item) => item.id === signId) || selectedZodiac;
    selectedZodiac = sign;
    const challenge = getZodiacChallenge(sign);
    const next = challenge.locks.find((lock) => !lock.done);
    if (!next) {
      renderZodiacDetail();
      return;
    }
    startZodiacLock(next.index);
  }

  function startZodiacLock(lockIndex) {
    if (!isZodiacUnlocked()) return;
    const challenge = getZodiacChallenge(selectedZodiac);
    const lock = challenge.locks[lockIndex];
    if (!lock || lock.done) {
      renderZodiacDetail();
      return;
    }
    startGame("zodiac", false, lock.level, {
      puzzleMode: lock.difficulty,
      zodiacLockIndex: lock.index
    });
  }

  function createGame(mode, levelOverride, options = {}) {
    const puzzleMode = options.puzzleMode || mode;
    const level = clampLevel(puzzleMode, levelOverride || getNextLevel(puzzleMode));
    const generated = buildLevel(puzzleMode, level);
    return {
      mode,
      puzzleMode,
      level,
      zodiacId: mode === "zodiac" ? selectedZodiac.id : null,
      zodiacLockIndex: Number.isInteger(options.zodiacLockIndex) ? options.zodiacLockIndex : null,
      puzzle: generated.puzzle,
      solution: generated.solution,
      cells: generated.puzzle.split("").map((value, index) => ({
        given: value !== "0",
        value: value === "0" ? "" : value,
        note: "",
        state: value === "0" ? "empty" : "given",
        index
      })),
      mistakes: 0,
      steps: 0,
      hints: modes[puzzleMode].hints,
      elapsed: 0,
      startedAt: Date.now(),
      noteMode: false,
      history: [],
      paused: false
    };
  }

  function getNextLevel(mode) {
    const current = stats.progress[mode] || 0;
    return clampLevel(mode, current + 1);
  }

  function clampLevel(mode, level) {
    return Math.max(1, Math.min(modes[mode].target, Number(level) || 1));
  }

  function buildLevel(mode, level) {
    const config = modes[mode] || modes.simple;
    const seed = makeLevelSeed(mode, level);
    const rng = createRng(seed);
    const digitMap = createDigitMap(rng);
    const rowOrder = createHouseOrder(rng);
    const columnOrder = createHouseOrder(rng);
    const transposed = rng() > 0.5;
    const generatedSolution = Array.from({ length: 81 }, (_, index) => {
      const row = Math.floor(index / 9);
      const col = index % 9;
      const sourceRow = transposed ? columnOrder[col] : rowOrder[row];
      const sourceCol = transposed ? rowOrder[row] : columnOrder[col];
      return digitMap[baseSolution[sourceRow * 9 + sourceCol]];
    }).join("");
    const clues = createClueMask(config.clues, createRng(seed ^ 0x9e3779b9));
    const puzzle = generatedSolution
      .split("")
      .map((value, index) => (clues.has(index) ? value : "0"))
      .join("");

    return { puzzle, solution: generatedSolution };
  }

  function makeLevelSeed(mode, level) {
    const modeSeed = Array.from(mode).reduce((sum, char, index) => sum + char.charCodeAt(0) * (index + 17), 0);
    return (Math.imul(level + 1, 2654435761) ^ Math.imul(modeSeed + 97, 1597334677)) >>> 0;
  }

  function createDigitMap(rng) {
    const digits = shuffle(["1", "2", "3", "4", "5", "6", "7", "8", "9"], rng);
    return digits.reduce((map, digit, index) => {
      map[String(index + 1)] = digit;
      return map;
    }, {});
  }

  function createHouseOrder(rng) {
    return shuffle([0, 1, 2], rng).flatMap((band) => (
      shuffle([0, 1, 2], rng).map((offset) => band * 3 + offset)
    ));
  }

  function createClueMask(clueCount, rng) {
    const clues = new Set();
    for (let row = 0; row < 9; row += 1) {
      clues.add(row * 9 + Math.floor(rng() * 9));
    }
    for (let col = 0; col < 9; col += 1) {
      clues.add(Math.floor(rng() * 9) * 9 + col);
    }
    for (let box = 0; box < 9; box += 1) {
      const baseRow = Math.floor(box / 3) * 3;
      const baseCol = (box % 3) * 3;
      clues.add((baseRow + Math.floor(rng() * 3)) * 9 + baseCol + Math.floor(rng() * 3));
    }
    shuffle(Array.from({ length: 81 }, (_, index) => index), rng).forEach((index) => {
      if (clues.size < clueCount) clues.add(index);
    });
    return clues;
  }

  function shuffle(items, rng) {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(rng() * (index + 1));
      [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
    }
    return result;
  }

  function createRng(seed) {
    let value = seed >>> 0;
    return () => {
      value = (value + 0x6d2b79f5) >>> 0;
      let mixed = Math.imul(value ^ (value >>> 15), value | 1);
      mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
      return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
  }

  function renderGame() {
    if (!activeGame) return;
    boardEl.innerHTML = "";
    activeGame.cells.forEach((cell, index) => {
      const button = document.createElement("button");
      button.className = cellClass(cell, index);
      button.type = "button";
      button.dataset.index = index;
      button.textContent = cell.value || cell.note || "";
      button.disabled = cell.given;
      button.addEventListener("click", () => {
        selectedCell = index;
        renderGame();
      });
      boardEl.appendChild(button);
    });

    padEl.innerHTML = "";
    getRemaining().forEach((remaining, index) => {
      const number = index + 1;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "num-key";
      button.disabled = remaining <= 0;
      button.innerHTML = `<strong>${number}</strong><small>${remaining}</small>`;
      button.addEventListener("click", () => placeNumber(number));
      padEl.appendChild(button);
    });

    document.querySelector("[data-steps]").textContent = activeGame.steps;
    document.querySelector("[data-stars]").textContent = "★★★★★".slice(0, Math.max(0, 5 - activeGame.mistakes));
    document.querySelector("[data-current-mode]").innerHTML =
      `${modes[activeGame.mode].label}<br>第 ${activeGame.level} 题<br>(${stats.progress[activeGame.mode] || 0}/${modes[activeGame.mode].target})`;
    document.querySelector("[data-action='toggle-note']").classList.toggle("is-active", activeGame.noteMode);
    document.querySelector("[data-action='toggle-note']").setAttribute("aria-pressed", String(activeGame.noteMode));
    updateTimerText();
  }

  function cellClass(cell, index) {
    const classes = ["cell"];
    if (cell.given) classes.push("is-given");
    if (index === selectedCell) classes.push("is-selected");
    if (selectedCell >= 0 && isPeer(index, selectedCell)) classes.push("is-peer");
    if (selectedCell >= 0 && cell.value && cell.value === activeGame.cells[selectedCell].value) classes.push("is-same");
    if (cell.state === "right") classes.push("is-right");
    if (cell.state === "wrong") classes.push("is-wrong");
    if (cell.state === "note") classes.push("is-note");
    return classes.join(" ");
  }

  function isPeer(a, b) {
    if (a === b) return false;
    const ar = Math.floor(a / 9);
    const br = Math.floor(b / 9);
    const ac = a % 9;
    const bc = b % 9;
    return ar === br || ac === bc || (Math.floor(ar / 3) === Math.floor(br / 3) && Math.floor(ac / 3) === Math.floor(bc / 3));
  }

  function placeNumber(number) {
    if (!activeGame || selectedCell < 0 || activeGame.paused) return;
    const cell = activeGame.cells[selectedCell];
    if (!cell || cell.given) return;
    const previous = { index: selectedCell, before: { ...cell } };

    if (activeGame.noteMode) {
      cell.note = String(number);
      cell.value = "";
      cell.state = "note";
    } else {
      cell.note = "";
      cell.value = String(number);
      cell.state = activeGame.solution[selectedCell] === String(number) ? "right" : "wrong";
      if (cell.state === "wrong") {
        activeGame.mistakes += 1;
      }
    }

    activeGame.steps += 1;
    activeGame.history.push(previous);
    persistActiveGame();
    renderGame();

    if (activeGame.mistakes >= 5) {
      activeGame.paused = true;
      stopTimer();
      showResultModal(false);
      return;
    }

    if (isSolved()) {
      completeGame();
    }
  }

  function eraseSelected() {
    if (!activeGame || selectedCell < 0 || activeGame.paused) return;
    const cell = activeGame.cells[selectedCell];
    if (!cell || cell.given || (!cell.value && !cell.note)) return;
    activeGame.history.push({ index: selectedCell, before: { ...cell } });
    cell.value = "";
    cell.note = "";
    cell.state = "empty";
    activeGame.steps += 1;
    persistActiveGame();
    renderGame();
  }

  function useHint() {
    if (!activeGame || activeGame.paused) return;
    let index = selectedCell;
    if (index < 0 || activeGame.cells[index].given || activeGame.cells[index].state === "right") {
      index = activeGame.cells.findIndex((cell, cellIndex) => !cell.given && cell.value !== activeGame.solution[cellIndex]);
    }
    if (index < 0) return;
    const cell = activeGame.cells[index];
    activeGame.history.push({ index, before: { ...cell } });
    cell.value = activeGame.solution[index];
    cell.note = "";
    cell.state = "right";
    selectedCell = index;
    activeGame.hints = Math.max(0, activeGame.hints - 1);
    activeGame.steps += 1;
    persistActiveGame();
    renderGame();
    if (isSolved()) completeGame();
  }

  function undoMove() {
    if (!activeGame || activeGame.history.length === 0 || activeGame.paused) return;
    const last = activeGame.history.pop();
    activeGame.cells[last.index] = last.before;
    selectedCell = last.index;
    activeGame.steps = Math.max(0, activeGame.steps - 1);
    persistActiveGame();
    renderGame();
  }

  function isSolved() {
    return activeGame.cells.every((cell, index) => cell.value === activeGame.solution[index]);
  }

  function completeGame() {
    stopTimer();
    activeGame.elapsed = Math.max(1, Math.floor((Date.now() - activeGame.startedAt) / 1000));
    stats.played += 1;
    stats.wins += 1;
    stats.clears += 1;
    stats.current += 1;
    stats.best = Math.max(stats.best, stats.current);
    stats.totalTime += activeGame.elapsed;
    stats.fastest = stats.fastest ? Math.min(stats.fastest, activeGame.elapsed) : activeGame.elapsed;
    if (activeGame.mistakes === 0) stats.perfect += 1;
    if (activeGame.mode !== "zodiac") {
      stats.progress[activeGame.mode] = Math.min(modes[activeGame.mode].target, (stats.progress[activeGame.mode] || 0) + 1);
    }
    if (activeGame.mode === "zodiac" && activeGame.zodiacId) {
      const sign = signs.find((item) => item.id === activeGame.zodiacId);
      const challenge = getZodiacChallenge(sign);
      const lock = challenge.locks[activeGame.zodiacLockIndex];
      if (lock && !lock.done) {
        lock.done = true;
        lock.completedAt = Date.now();
      }
      stats.zodiacDone[activeGame.zodiacId] = getZodiacDoneCount(sign);
      stats.progress.zodiac = Object.values(stats.zodiacDone).reduce((sum, count) => sum + count, 0);
    }
    delete saves[activeGame.mode];
    saveJson(STORAGE_KEY, stats);
    saveJson(SAVE_KEY, saves);
    renderHome();
    showResultModal(true);
  }

  function showResultModal(won) {
    const modeLabel = activeGame ? modes[activeGame.mode].label : "简单版";
    const level = activeGame ? activeGame.level : 1;
    const mode = activeGame ? activeGame.mode : "simple";
    const nextLevel = clampLevel(mode, level + 1);
    const nextButton = document.querySelector("[data-action='next']");
    if (nextButton) {
      nextButton.dataset.nextMode = mode;
      nextButton.dataset.nextLevel = String(nextLevel);
      nextButton.disabled = won && level >= modes[mode].target;
      nextButton.textContent = activeGame && activeGame.zodiacId ? "下一锁" : (won && level >= modes[mode].target ? "已完成" : "下一题");
    }
    document.getElementById("modalTitle").textContent = won ? "通关成功" : "机会用尽";
    document.querySelector(".win-pill").textContent = won ? "WIN" : "TRY";
    document.querySelector("[data-modal-summary]").textContent =
      `用时 ${formatTime(activeGame.elapsed)}，步数 ${activeGame.steps}。${modeLabel}第 ${level} 题${won ? "已记录" : "保留进度"}.`;
    modalEl.hidden = false;
  }

  function startTimer() {
    stopTimer();
    if (!activeGame) return;
    activeGame.startedAt = Date.now() - activeGame.elapsed * 1000;
    timerId = window.setInterval(() => {
      if (!activeGame || activeGame.paused) return;
      activeGame.elapsed = Math.floor((Date.now() - activeGame.startedAt) / 1000);
      updateTimerText();
      if (activeGame.elapsed % 5 === 0) persistActiveGame();
    }, 1000);
    updateTimerText();
  }

  function stopTimer() {
    if (timerId) {
      window.clearInterval(timerId);
      timerId = null;
    }
  }

  function pauseGame() {
    if (!activeGame) return;
    activeGame.paused = !activeGame.paused;
    if (activeGame.paused) {
      activeGame.elapsed = Math.floor((Date.now() - activeGame.startedAt) / 1000);
      stopTimer();
    } else {
      startTimer();
    }
    const pauseLabel = document.querySelector("[data-pause-label]");
    const pauseIconUse = document.querySelector("[data-pause-icon] use");
    if (pauseLabel) pauseLabel.textContent = activeGame.paused ? "继续" : "暂停";
    if (pauseIconUse) pauseIconUse.setAttribute("href", activeGame.paused ? "#icon-play" : "#icon-pause");
    persistActiveGame();
  }

  function updateTimerText() {
    const text = formatTime(activeGame ? activeGame.elapsed : 0);
    document.querySelector("[data-timer]").textContent = text;
  }

  function persistActiveGame() {
    if (!activeGame) return;
    saves[activeGame.mode] = activeGame;
    saveJson(SAVE_KEY, saves);
  }

  function getRemaining() {
    const placed = Array(9).fill(0);
    activeGame.cells.forEach((cell, index) => {
      if ((cell.given || cell.state === "right") && cell.value === activeGame.solution[index]) {
        placed[Number(cell.value) - 1] += 1;
      }
    });
    return placed.map((count) => Math.max(0, 9 - count));
  }

  function renderHome() {
    normalizeStats();
    ["simple", "normal", "master"].forEach((mode) => {
      const progress = stats.progress[mode] || 0;
      const row = document.querySelector(`[data-progress-mode="${mode}"]`);
      if (!row) return;
      row.querySelector("i").style.width = `${Math.min(100, progress / modes[mode].target * 100)}%`;
      row.querySelector("em").textContent = `${progress} / ${modes[mode].target}`;
      const saved = saves[mode];
      const time = document.querySelector(`[data-time="${mode}"]`);
      if (time) time.textContent = saved ? formatLongTime(saved.elapsed || 0) : "00：00：00";
    });

    const zodiacUnlocked = isZodiacUnlocked();
    const zodiacSaved = saves.zodiac;
    const zodiacTime = document.querySelector("[data-time='zodiac']");
    if (zodiacTime) {
      zodiacTime.textContent = zodiacUnlocked && zodiacSaved ? formatLongTime(zodiacSaved.elapsed || 0) : (zodiacUnlocked ? "00：00：00" : "未解锁");
    }
    const zodiacCard = document.querySelector(".zodiac-mode");
    if (zodiacCard) {
      zodiacCard.classList.toggle("is-locked", !zodiacUnlocked);
      zodiacCard.setAttribute("aria-disabled", String(!zodiacUnlocked));
      zodiacCard.querySelectorAll("button").forEach((button) => {
        button.disabled = !zodiacUnlocked;
      });
    }
    setStat("wins", stats.wins);
    setStat("rate", `${stats.played ? Math.round(stats.wins / stats.played * 100) : 0}%`);
    setStat("perfect", stats.perfect);
    setStat("clears", stats.clears);
    setStat("current", stats.current);
    setStat("best", stats.best);
    setStat("totalTime", formatTime(stats.totalTime));
    setStat("fastest", stats.fastest ? formatTime(stats.fastest) : "00：00");
    setStat("avg", stats.wins ? formatTime(Math.floor(stats.totalTime / stats.wins)) : "00：00");
  }

  function setStat(key, value) {
    const el = document.querySelector(`[data-stat="${key}"]`);
    if (el) el.textContent = value;
  }

  function renderZodiacGrid() {
    if (!isZodiacUnlocked()) {
      showScreen("home");
      renderHome();
      return;
    }
    const container = document.getElementById("zodiacGrid");
    container.innerHTML = "";
    signs
      .filter((sign) => filter === "all" || sign.element === filter)
      .forEach((sign, index) => {
        const unlocked = isZodiacUnlocked() || (stats.zodiacDone[sign.id] || 0) > 0;
        const card = document.createElement("button");
        card.type = "button";
        card.className = `zodiac-card ${unlocked ? "" : "is-locked"}`;
        card.innerHTML = `
          <img src="${zodiacImage(sign)}" alt="${sign.name} ${sign.en}">
          <span class="zodiac-lock">开始游戏</span>
          <span class="zodiac-name">${sign.name}</span>
        `;
        card.addEventListener("click", () => {
          selectedZodiac = sign;
          renderZodiacDetail();
          showScreen("zodiacDetail");
        });
        container.appendChild(card);
      });
  }

  function renderZodiacDetail() {
    if (!isZodiacUnlocked()) {
      showScreen("home");
      renderHome();
      return;
    }
    document.getElementById("zodiacDetailTitle").textContent = `${selectedZodiac.name} · 十二星座`;
    document.getElementById("zodiacHero").src = zodiacDetailImage(selectedZodiac);
    const challenge = getZodiacChallenge(selectedZodiac);
    const doneCount = getZodiacDoneCount(selectedZodiac);
    document.querySelector("[data-zodiac-days]").textContent = `剩余时间：${getZodiacDaysLeft(selectedZodiac)}天`;
    document.querySelector("[data-zodiac-unlocked]").textContent = `解锁:${doneCount} / 36`;
    const locks = document.getElementById("constellationLocks");
    locks.innerHTML = "";
    challenge.locks.forEach((lock, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `lock-tile ${lock.done ? "done" : lock.difficulty}`;
      button.dataset.action = "zodiac-lock";
      button.dataset.lockIndex = String(index);
      button.disabled = lock.done;
      button.setAttribute("aria-label", `${selectedZodiac.name} 第 ${index + 1} 块，${modes[lock.difficulty].label}`);
      button.innerHTML = lock.done ? "" : `<svg class="lock-icon" aria-hidden="true"><use href="#icon-lock"></use></svg><span class="sr-only">锁</span>`;
      locks.appendChild(button);
    });
  }

  function normalizeStats() {
    stats = {
      ...defaultStats,
      ...stats,
      progress: { ...defaultStats.progress, ...(stats.progress || {}) },
      zodiacDone: { ...(stats.zodiacDone || {}) },
      zodiacProgress: { ...(stats.zodiacProgress || {}) }
    };
    saves = saves || {};
  }

  function isZodiacUnlocked() {
    return (stats.progress.master || 0) >= 10;
  }

  function loadJson(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }

  function saveJson(key, value) {
    window.localStorage.setItem(key, JSON.stringify(value));
  }

  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${String(minutes).padStart(2, "0")}：${String(sec).padStart(2, "0")}`;
  }

  function formatLongTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const sec = seconds % 60;
    return `${String(hours).padStart(2, "0")}：${String(minutes).padStart(2, "0")}：${String(sec).padStart(2, "0")}`;
  }
})();
