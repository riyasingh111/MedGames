const STATE_KEY_NAME = "hbg_user_name";
const STATE_KEY_PROGRESS = "hbg_sl_progress";   // sub-level stars
const STATE_KEY_SCORES = "hbg_high_scores";
const STATE_KEY_AVATAR = "hbg_user_avatar";
const STATE_KEY_PROFILES = "hbg_player_progress";
const STATE_KEY_PROFILE_REQUIRED = "hbg_profile_required";
const GUEST_PROFILE_KEY = "__guest__";
const DEFAULT_SUBLEVEL_STARS = {
  "1.1": 0, "1.2": 0, "1.3": 0, "1.4": 0,
  "2.1": 0, "2.2": 0, "2.3": 0, "2.4": 0,
  "3.1": 0, "3.2": 0, "3.3": 0, "3.4": 0,
  "4.1": 0, "4.2": 0, "4.3": 0, "4.4": 0
};

const AVATAR_OPTIONS = ["🧑", "👧", "👦", "🧒", "👩", "👨", "🐱", "🐶", "🦊", "🐻", "🐼", "🦁"];

// Avatar mascot removed from level maps:
// The Penguin companion exists exclusively as a floating companion outside the level map.
function createKidAvatarEl() {
  const el = document.createElement("div");
  el.className = "kid-mascot-placeholder";
  el.style.display = "none";
  return el;
}

function makeMapNodeKeyboardAccessible(node, label) {
  node.setAttribute("role", "button");
  node.setAttribute("tabindex", "0");
  node.setAttribute("aria-label", label);
  node.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      node.click();
    }
  });
}

// Persisted last-known screen position for each mascot instance,
// so walkKidTo() can tell whether it actually moved since the
// last render and animate accordingly.
const worldKidLastPos = { value: null };
const ladderKidLastPos = { value: null };

// Moves (or places, if this is the first paint ever) the kid
// mascot to the given target element inside container. Because
// the map containers are rebuilt (innerHTML cleared) on every
// render, the mascot element itself is recreated each time — so
// we track its last known coordinates in lastPosRef and, if they
// Map Mascot removed: retain coordinate tracking for any reliant logic,
// while ensuring no mascot avatar is placed or rendered on the level map.
function walkKidTo(container, kidId, targetEl, lastPosRef) {
  if (!container || !targetEl) return;

  const existingKid = document.getElementById(kidId);
  if (existingKid) existingKid.remove();
  const mascots = container.querySelectorAll(".kid-mascot, .penguin-mascot, .stepping-stone-avatar");
  mascots.forEach(m => m.remove());

  const contRect = container.getBoundingClientRect();
  const tRect = targetEl.getBoundingClientRect();
  const x = tRect.left - contRect.left + tRect.width / 2;
  const y = tRect.top - contRect.top;

  if (lastPosRef) {
    lastPosRef.value = { x, y };
  }
}

const AppState = {
  userName: "",
  avatar: "",
  subLevelStars: { ...DEFAULT_SUBLEVEL_STARS },
  profiles: {},
  highScores: []
};
let activeSubLevelId = "";
let isFirstRunDemo = false;

// Tracks the avatar currently highlighted in each picker before it's saved.
let pendingAvatarNew = "";
let pendingAvatarEdit = "";

function renderAvatarPicker(containerId, selected, onPick) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = AVATAR_OPTIONS.map(a =>
    `<button type="button" class="avatar-opt ${a === selected ? "selected" : ""}" data-avatar="${a}">${a}</button>`
  ).join("");
  el.querySelectorAll(".avatar-opt").forEach(btn => {
    btn.addEventListener("click", () => {
      el.querySelectorAll(".avatar-opt").forEach(b => b.classList.remove("selected"));
      btn.classList.add("selected");
      onPick(btn.dataset.avatar);
    });
  });
}

// Paints the player's avatar into every "avatar slot" on the page
// (the hub profile badge, and the mini badge next to the score in
// each game screen), so it stays visible wherever it's needed.
function paintAvatarEverywhere() {
  const initial = (AppState.userName && AppState.userName.length > 0)
    ? AppState.userName.charAt(0).toUpperCase()
    : "P";
  const glyph = AppState.avatar || initial;
  document.querySelectorAll(".js-avatar-slot").forEach(el => {
    el.textContent = glyph;
  });
}

// =====================================================
// PERSISTENCE
// =====================================================
function getProfileStorageKey(name) {
  return name ? name.trim().toLowerCase() : GUEST_PROFILE_KEY;
}

function normalizeSubLevelStars(stars) {
  const normalized = { ...DEFAULT_SUBLEVEL_STARS };
  if (!stars || typeof stars !== "object" || Array.isArray(stars)) return normalized;

  Object.keys(normalized).forEach(subLevelId => {
    normalized[subLevelId] = stars[subLevelId] === 1 ? 1 : 0;
  });
  return normalized;
}

function saveProfileProgress(profileKey, name, avatar, stars) {
  AppState.profiles[profileKey] = {
    name: name || "",
    avatar: avatar || "",
    subLevelStars: normalizeSubLevelStars(stars)
  };
  localStorage.setItem(STATE_KEY_PROFILES, JSON.stringify(AppState.profiles));
}

function loadAppState() {
  AppState.userName = localStorage.getItem(STATE_KEY_NAME) || "";
  AppState.avatar = localStorage.getItem(STATE_KEY_AVATAR) || "";
  const storedProfiles = localStorage.getItem(STATE_KEY_PROFILES);
  AppState.profiles = {};

  if (storedProfiles) {
    try {
      const parsedProfiles = JSON.parse(storedProfiles);
      if (!parsedProfiles || typeof parsedProfiles !== "object" || Array.isArray(parsedProfiles)) {
        throw new TypeError("Saved player progress must be an object.");
      }
      AppState.profiles = parsedProfiles;
    } catch (e) {
      console.error("Saved player progress could not be read.", e);
    }
  } else {
    // Migrate the former single-player progress record once into that player's
    // profile, or into the guest profile when onboarding is still in progress.
    const legacyProgress = localStorage.getItem(STATE_KEY_PROGRESS);
    if (legacyProgress) {
      try {
        const migratedStars = normalizeSubLevelStars(JSON.parse(legacyProgress));
        const profileKey = getProfileStorageKey(AppState.userName);
        AppState.profiles[profileKey] = {
          name: AppState.userName,
          avatar: AppState.avatar,
          subLevelStars: migratedStars
        };
      } catch (e) {
        console.error("Legacy player progress could not be migrated.", e);
      }
    }
  }

  const activeProfileKey = getProfileStorageKey(AppState.userName);
  const activeProfile = AppState.profiles[activeProfileKey];
  AppState.subLevelStars = normalizeSubLevelStars(activeProfile?.subLevelStars);
  if (activeProfile?.avatar) AppState.avatar = activeProfile.avatar;

  if (!storedProfiles) {
    localStorage.setItem(STATE_KEY_PROFILES, JSON.stringify(AppState.profiles));
  }

  const scores = localStorage.getItem(STATE_KEY_SCORES);
  if (scores) {
    try {
      AppState.highScores = JSON.parse(scores);
    } catch (e) {
      console.error("Saved game scores could not be read.", e);
      AppState.highScores = [];
    }
  } else {
    AppState.highScores = [];
  }
}

function saveProgress() {
  const profileKey = getProfileStorageKey(AppState.userName);
  saveProfileProgress(profileKey, AppState.userName, AppState.avatar, AppState.subLevelStars);
  localStorage.setItem(STATE_KEY_PROGRESS, JSON.stringify(AppState.subLevelStars));
}

function saveScore(name, score, subLevelId, bestStreak) {
  const playerName = name || "Player";
  const existing = AppState.highScores.find(entry =>
    entry.name === playerName && entry.subLevel === subLevelId
  );

  if (existing) {
    existing.bestStreak = Math.max(existing.bestStreak || 0, bestStreak || 0);
    if (score > existing.score) {
      existing.score = score;
      existing.date = new Date().toLocaleDateString("en-IN");
    }
  } else {
    AppState.highScores.push({
      name: playerName,
      score,
      subLevel: subLevelId,
      bestStreak: bestStreak || 0,
      date: new Date().toLocaleDateString("en-IN")
    });
  }

  AppState.highScores.sort((a, b) => b.score - a.score);
  AppState.highScores = AppState.highScores.slice(0, 100);
  localStorage.setItem(STATE_KEY_SCORES, JSON.stringify(AppState.highScores));
}

function getBestScoreForPlayer(subLevelId) {
  return AppState.highScores
    .filter(entry => entry.name === AppState.userName && entry.subLevel === subLevelId)
    .reduce((best, entry) => Math.max(best, Number(entry.score) || 0), 0);
}

function getPlayerTotalScore(playerName) {
  const bestByLevel = {};
  AppState.highScores
    .filter(entry => entry.name === playerName)
    .forEach(entry => {
      bestByLevel[entry.subLevel] = Math.max(bestByLevel[entry.subLevel] || 0, Number(entry.score) || 0);
    });
  return Object.values(bestByLevel).reduce((total, score) => total + score, 0);
}

function getPlayerSavedSubLevelScore(playerName, subLevelId) {
  const scores = AppState.highScores
    .filter(entry => entry.name === playerName && entry.subLevel === subLevelId)
    .map(entry => Number(entry.score))
    .filter(Number.isFinite);
  return scores.length ? Math.max(...scores) : null;
}

function getPlayerLevelTotalScore(playerName, subLevelId, currentScore) {
  const levelNumber = Number(subLevelId.split(".")[0]);
  const currentScoreValue = Number(currentScore);
  return getMainLevelSubLevelIds(levelNumber).reduce((total, id) => {
    if (id !== subLevelId && AppState.subLevelStars[id] !== 1) return total;

    const savedScore = getPlayerSavedSubLevelScore(playerName, id);
    const score = id === subLevelId && Number.isFinite(currentScoreValue)
      ? (savedScore === null ? currentScoreValue : Math.max(savedScore, currentScoreValue))
      : (savedScore ?? 0);
    return total + score;
  }, 0);
}

function getPlayerMainLevelScoreBreakdown(playerName) {
  return [1, 2, 3, 4].map(levelId => {
    const subLevelIds = getMainLevelSubLevelIds(levelId);
    const completedSubLevels = subLevelIds.filter(id => AppState.subLevelStars[id] === 1);
    const score = completedSubLevels.reduce(
      (total, id) => total + (getPlayerSavedSubLevelScore(playerName, id) ?? 0),
      0
    );
    const title = worldLevels.find(level => Number(level.id) === levelId)?.title || `Level ${levelId}`;
    return { levelId, title, score };
  });
}

function populateFinalScorecard() {
  const playerName = AppState.userName || "Player";
  const levels = getPlayerMainLevelScoreBreakdown(playerName);
  const totalScore = levels.reduce((total, level) => total + level.score, 0);

  document.getElementById("finalGameScore").textContent = totalScore.toLocaleString();

  const breakdown = document.getElementById("finalScoreBreakdown");
  if (!breakdown) return;
  breakdown.replaceChildren(...levels.map(level => {
    const row = document.createElement("article");
    row.className = "final-score-level";

    const label = document.createElement("span");
    label.className = "final-score-level-name";
    label.textContent = `Level ${level.levelId} — ${level.title}`;

    const score = document.createElement("strong");
    score.textContent = level.score.toLocaleString();

    row.append(label, score);
    return row;
  }));
}

function showFinalScorecard() {
  if (AppState.subLevelStars["4.4"] !== 1) return;
  populateFinalScorecard();
  showScreen("finalScorecardScreen");
  const celebration = document.getElementById("finalScorecardCelebration");
  if (!celebration) return;
  celebration.replaceChildren();
  ["🎉", "🦋", "⭐", "🎊", "✨", "🏆", "🌟", "🦋", "🎉", "💫", "⭐", "🎊", "🦋", "✨", "🌟", "🎉"].forEach((emoji, index) => {
    const popup = document.createElement("span");
    popup.className = "final-scorecard-pop";
    popup.textContent = emoji;
    popup.style.setProperty("--pop-delay", `${index * 75}ms`);
    popup.style.setProperty("--pop-x", `${(index % 5 - 2) * 42}px`);
    popup.style.setProperty("--pop-y", `${-72 - index % 4 * 18}px`);
    popup.style.setProperty("--pop-rotation", `${(index % 2 ? 1 : -1) * (12 + index * 2)}deg`);
    celebration.appendChild(popup);
  });
}

function paintScoreDashboard(levelScore) {
  document.querySelectorAll(".js-level-score").forEach(el => {
    el.textContent = levelScore;
  });
  const levelTotal = activeSubLevelId
    ? getPlayerLevelTotalScore(AppState.userName, activeSubLevelId, levelScore)
    : 0;
  document.querySelectorAll(".js-total-score").forEach(el => {
    el.textContent = levelTotal;
  });
}

// =====================================================
// SCREEN ROUTER
// =====================================================
function removeLevelBadgeBlocks() {
  document.querySelectorAll(".game-header .gh-stats .gh-stat").forEach(stat => {
    const label = stat.querySelector(".gh-stat-lbl");
    if (label && label.textContent.trim() === "LEVEL") {
      stat.remove();
    }
  });
}

function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  const target = document.getElementById(screenId);
  if (target) {
    target.classList.add("active");
    window.scrollTo(0, 0);
  }
  removeLevelBadgeBlocks();
  paintAvatarEverywhere();
}

function setInstructionHeaderLevel(screenId, levelNumber) {
  const headerTitle = document.querySelector(`#${screenId} .game-header .gh-brand`);
  if (!headerTitle) return;
  headerTitle.dataset.originalTitleMarkup ??= headerTitle.innerHTML;
  headerTitle.textContent = `Level ${levelNumber}`;
}

function restoreInstructionHeaderTitle(screenId) {
  const headerTitle = document.querySelector(`#${screenId} .game-header .gh-brand`);
  if (headerTitle?.dataset.originalTitleMarkup) {
    headerTitle.innerHTML = headerTitle.dataset.originalTitleMarkup;
  }
}

function formatGameplayNavbar(screenId) {
  const screen = document.getElementById(screenId);
  const headerStats = screen?.querySelector(".game-header .gh-stats");
  if (!screen || !headerStats) return;

  if (screenId === "screen4_4") {
    const hudMetrics = screen.querySelector("#l44NeuralHud .l44-hud-metrics");
    const score = hudMetrics?.querySelector("#l44ScoreTrack");
    const avatar = hudMetrics?.querySelector(".gh-avatar");
    if (score) headerStats.appendChild(score);
    if (avatar) headerStats.appendChild(avatar);
  }

  const score = headerStats.querySelector(".gh-score");
  const lives = headerStats.querySelector(".gh-lives, .l42-lives-hud");
  const totalScore = headerStats.querySelector(".gh-total-score");
  const avatar = headerStats.querySelector(".gh-avatar");

  if (totalScore) {
    totalScore.classList.add("gh-navbar-hidden");
  }

  if (score) {
    const value = score.querySelector("strong");
    if (value) {
      const label = document.createElement("span");
      label.className = "gh-score-label";
      label.textContent = "PTS";
      score.replaceChildren(label, value);
    }
  }

  if (lives) {
    const value = lives.querySelector("strong");
    if (value) {
      let heart = lives.querySelector(".bi-heart-fill");
      if (!heart) {
        heart = document.createElement("i");
        heart.className = "bi bi-heart-fill";
        heart.setAttribute("aria-hidden", "true");
      }
      lives.replaceChildren(heart, value);
    }
  }

  for (const child of Array.from(headerStats.children)) {
    const isNavbarItem = child === score || child === lives || child === avatar;
    child.classList.toggle("gh-navbar-hidden", !isNavbarItem);
  }

  if (score) headerStats.appendChild(score);
  if (lives) headerStats.appendChild(lives);
  if (avatar) headerStats.appendChild(avatar);
}

// =====================================================
// NAME ENTRY & PROFILE SYSTEM
// =====================================================
async function initApp() {
  showStartingScreen();
  try {
    await Promise.all([loadGameData(), loadLevelData()]);
  } catch (error) {
    console.error("Healthy Body Challenge failed to load its JSON data.", error);
    document.body.innerHTML = `
      <main class="data-load-error">
        <h1>Unable to load the game</h1>
        <p>Please open the game through a local web server and try again.</p>
      </main>
    `;
    return;
  }

  loadAppState();
  document.querySelector("#startScreen .start-play-button")?.removeAttribute("disabled");
  showStartingScreen();
}

function showStartingScreen() {
  showScreen("startScreen");
}

function playFirstSubLevel() {
  isFirstRunDemo = true;
  startFirstSubLevel();
}

function showPlayerProfile() {
  pendingAvatarNew = AppState.avatar || AVATAR_OPTIONS[0];
  renderAvatarPicker("avatarPickerNew", pendingAvatarNew, avatar => { pendingAvatarNew = avatar; });
  const pInput = document.getElementById("penguinNameInput");
  if (pInput) {
    pInput.value = localStorage.getItem("ohg_penguin_name") || (window.PenguinCompanion ? window.PenguinCompanion.getDisplayName() : "Pip");
  }
  showScreen("nameEntryScreen");
}

function startFirstSubLevel() {
  activeSubLevelId = "1.1";
  showScreen("gameScreen");
  initGame(3, "1.1");
  formatGameplayNavbar("gameScreen");
}

function backFromLevel1_1() {
  if (isFirstRunDemo) {
    isFirstRunDemo = false;
    showStartingScreen();
    return;
  }
  goBackToSubLevels();
}

function showWelcome() {
  const welcomeName = document.getElementById("welcomePlayerName");
  if (welcomeName) welcomeName.textContent = AppState.userName || "Player";

  const completedSubLevels = Object.values(AppState.subLevelStars).filter(completed => completed === 1).length;
  const completedLevels = [1, 2, 3, 4].filter(isMainLevelComplete).length;
  const progressCount = document.getElementById("welcomeProgressCount");
  const badgeCount = document.getElementById("welcomeBadgeCount");
  if (progressCount) progressCount.textContent = `${completedSubLevels}/16`;
  if (badgeCount) badgeCount.textContent = completedLevels;

  showScreen("welcomeScreen");
}

function submitName() {
  const input = document.getElementById("nameInput");
  const name = (input.value || "").trim();
  const errEl = document.getElementById("nameError");
  if (!name || name.length < 2) {
    errEl.style.display = "block";
    input.style.borderColor = "var(--danger)";
    return;
  }
  errEl.style.display = "none";
  input.style.borderColor = "";
  AppState.userName = name;
  AppState.avatar = pendingAvatarNew || AVATAR_OPTIONS[0];
  const profileKey = getProfileStorageKey(name);
  const existingProfile = AppState.profiles[profileKey];
  if (existingProfile) {
    AppState.subLevelStars = normalizeSubLevelStars(existingProfile.subLevelStars);
    AppState.avatar = existingProfile.avatar || AppState.avatar;
  } else {
    const guestProfile = AppState.profiles[GUEST_PROFILE_KEY];
    const guestStars = normalizeSubLevelStars(guestProfile?.subLevelStars);
    AppState.subLevelStars = guestStars["1.1"] === 1
      ? guestStars
      : { ...DEFAULT_SUBLEVEL_STARS };
    AppState.profiles[GUEST_PROFILE_KEY] = {
      name: "",
      avatar: "",
      subLevelStars: { ...DEFAULT_SUBLEVEL_STARS }
    };
  }
  localStorage.setItem(STATE_KEY_NAME, name);
  localStorage.setItem(STATE_KEY_AVATAR, AppState.avatar);
  const penguinInput = document.getElementById("penguinNameInput");
  if (penguinInput && penguinInput.value.trim()) {
    const pName = penguinInput.value.trim();
    localStorage.setItem("ohg_penguin_name", pName);
    if (window.PenguinCompanion) window.PenguinCompanion.setPetName(pName);
  }
  localStorage.removeItem(STATE_KEY_PROFILE_REQUIRED);
  saveProgress();
  showWelcome();
}

function startJourney() {
  showScreen("hubScreen");
  renderHub();
}

function continueGame() {
  const nextSubLevelId = getNextPlayableSubLevelId();
  if (nextSubLevelId) {
    selectSubLevel(nextSubLevelId);
  } else {
    startJourney();
  }
}

function continueAfterFirstLevel() {
  if (AppState.userName && AppState.userName.trim().length >= 2) {
    continueGame();
  } else {
    showPlayerProfile();
  }
}

// Edit Player Name Modal
function openEditNameModal() {
  const modal = document.getElementById("editNameModal");
  const input = document.getElementById("editNameInput");
  const errEl = document.getElementById("editNameError");
  if (!modal || !input) return;
  input.value = AppState.userName || "";
  errEl.style.display = "none";
  input.style.borderColor = "";
  const pInput = document.getElementById("editPenguinNameInput");
  if (pInput) {
    pInput.value = localStorage.getItem("ohg_penguin_name") || (window.PenguinCompanion ? window.PenguinCompanion.getDisplayName() : "Pip");
  }
  pendingAvatarEdit = AppState.avatar || AVATAR_OPTIONS[0];
  renderAvatarPicker("avatarPickerEdit", pendingAvatarEdit, a => { pendingAvatarEdit = a; });
  modal.style.display = "flex";
  setTimeout(() => input.focus(), 100);
}

function closeEditNameModal() {
  const modal = document.getElementById("editNameModal");
  if (modal) modal.style.display = "none";
}

function saveEditedName() {
  const input = document.getElementById("editNameInput");
  const errEl = document.getElementById("editNameError");
  const newName = (input.value || "").trim();
  if (!newName || newName.length < 2) {
    errEl.style.display = "block";
    input.style.borderColor = "var(--danger)";
    return;
  }
  errEl.style.display = "none";
  const oldName = AppState.userName;
  AppState.userName = newName;
  AppState.avatar = pendingAvatarEdit || AppState.avatar || AVATAR_OPTIONS[0];
  if (oldName && oldName !== newName) {
    delete AppState.profiles[getProfileStorageKey(oldName)];
  }
  localStorage.setItem(STATE_KEY_NAME, newName);
  localStorage.setItem(STATE_KEY_AVATAR, AppState.avatar);
  const pInput = document.getElementById("editPenguinNameInput");
  if (pInput && pInput.value.trim()) {
    const pName = pInput.value.trim();
    localStorage.setItem("ohg_penguin_name", pName);
    if (window.PenguinCompanion) window.PenguinCompanion.setPetName(pName);
  }
  saveProgress();

  // Update existing high score records for this user if needed
  AppState.highScores.forEach(entry => {
    if (entry.name === oldName) {
      entry.name = newName;
    }
  });
  localStorage.setItem(STATE_KEY_SCORES, JSON.stringify(AppState.highScores));

  closeEditNameModal();
  renderHub();
}

// Logout Confirmation Modal
function openLogoutModal() {
  const modal = document.getElementById("logoutModal");
  if (modal) modal.style.display = "flex";
}

function closeLogoutModal() {
  const modal = document.getElementById("logoutModal");
  if (modal) modal.style.display = "none";
}

function performLogout() {
  closeLogoutModal();
  // Clear only the active identity; keep this player's progress under their profile.
  localStorage.removeItem(STATE_KEY_NAME);
  localStorage.removeItem(STATE_KEY_AVATAR);
  localStorage.setItem(STATE_KEY_PROFILE_REQUIRED, "true");
  AppState.userName = "";
  AppState.avatar = "";
  AppState.subLevelStars = { ...DEFAULT_SUBLEVEL_STARS };
  AppState.profiles[GUEST_PROFILE_KEY] = {
    name: "",
    avatar: "",
    subLevelStars: { ...DEFAULT_SUBLEVEL_STARS }
  };
  saveProfileProgress(GUEST_PROFILE_KEY, "", "", DEFAULT_SUBLEVEL_STARS);

  // Clear input fields
  const nameInput = document.getElementById("nameInput");
  if (nameInput) {
    nameInput.value = "";
    nameInput.style.borderColor = "";
  }
  const nameErr = document.getElementById("nameError");
  if (nameErr) nameErr.style.display = "none";

  showStartingScreen();
}

// =====================================================
// HUB — World Map
// =====================================================
function getMainLevelSubLevelIds(levelId) {
  if (levelId === 1) return subLevels.map(level => level.id);
  if (levelId === 2) return level2SubLevels.map(level => level.id);
  if (levelId === 3) return level3SubLevels.map(level => level.id);
  if (levelId === 4) return level4SubLevels.map(level => level.id);
  return [];
}

function isMainLevelComplete(levelId) {
  const subLevelIds = getMainLevelSubLevelIds(levelId);
  return subLevelIds.length > 0 && subLevelIds.every(subLevelId => AppState.subLevelStars[subLevelId] === 1);
}

function getNextPlayableSubLevelId() {
  const allSubLevels = [...subLevels, ...level2SubLevels, ...level3SubLevels, ...level4SubLevels];
  return allSubLevels.find(subLevel => AppState.subLevelStars[subLevel.id] !== 1)?.id || "";
}

function getMainLevelUnlockState(levelId) {
  if (levelId === 1) return true;
  if (levelId > 4) return false;
  return isMainLevelComplete(levelId - 1);
}

function getCurrentAvatarLevelId() {
  const levelIds = [1, 2, 3, 4];

  // The avatar should always sit on the next playable main level, never on a
  // future locked level and never jump forward before the current level is fully
  // completed. This keeps new players anchored to Level 1 and advances only when
  // all required sublevels of the current main level have been cleared.
  for (const levelId of levelIds) {
    const previousLevelComplete = levelId === 1 || isMainLevelComplete(levelId - 1);
    const currentLevelComplete = isMainLevelComplete(levelId);

    if (previousLevelComplete && !currentLevelComplete) {
      return levelId;
    }
  }

  // If every main level has been completed, keep the avatar on the final level.
  return 4;
}

function renderHub() {
  const initial = (AppState.userName && AppState.userName.length > 0)
    ? AppState.userName.charAt(0).toUpperCase()
    : "P";
  document.getElementById("profileInitial").textContent = AppState.avatar || initial;
  document.getElementById("profileName").textContent = AppState.userName || "Player";
  paintAvatarEverywhere();

  const totalStars = Object.values(AppState.subLevelStars).reduce((a, b) => a + (b ? 1 : 0), 0);
  const hubStars = document.getElementById("hubStarCount");
  if (hubStars) {
    hubStars.innerHTML = Array.from({ length: 3 }, (_, index) =>
      `<span class="hub-progress-star ${index < totalStars ? "filled" : ""}">★</span>`
    ).join("");
  }
  renderWorldMap();
}

function renderWorldMap() {
  const container = document.getElementById("worldMapContainer");
  if (!container) return;
  container.innerHTML = `
    <div class="wm-scenery" aria-hidden="true">
      <span class="wm-cloud wm-cloud-one"></span>
      <span class="wm-cloud wm-cloud-two"></span>
      <span class="wm-ripple wm-ripple-one"></span>
      <span class="wm-ripple wm-ripple-two"></span>
      <span class="wm-vitamin wm-vitamin-c">C</span>
      <span class="wm-vitamin wm-vitamin-d">D</span>
      <span class="wm-vitamin wm-vitamin-a">A</span>
      <span class="wm-fruit wm-fruit-one">🍊</span>
      <span class="wm-fruit wm-fruit-two">🍎</span>
      <span class="wm-sparkle wm-sparkle-one">✦</span>
      <span class="wm-sparkle wm-sparkle-two">✧</span>
      <span class="wm-sparkle wm-sparkle-three">✦</span>
      <div class="wm-oasis">
        <span class="wm-oasis-awning"></span>
        <span class="wm-oasis-counter"><i class="bi bi-cup-straw"></i></span>
        <span class="wm-landmark-label">Hydration Oasis</span>
      </div>
      <div class="wm-windmill">
        <span class="wm-windmill-wheel">
          <span class="wm-windmill-spoke wm-windmill-spoke-one"></span>
          <span class="wm-windmill-spoke wm-windmill-spoke-two"></span>
          <span class="wm-windmill-spoke wm-windmill-spoke-three"></span>
          <span class="wm-windmill-spoke wm-windmill-spoke-four"></span>
        </span>
        <span class="wm-windmill-center"><i class="bi bi-heart-pulse-fill"></i></span>
        <span class="wm-landmark-label">Stethoscope Windmill</span>
      </div>
    </div>
    <svg id="wmPathSvg" class="wm-path-svg"></svg>
  `;
  window.OrganMapBackground?.mount(container, "world");
  const mapLevels = worldLevels.filter(level => level.id !== 5);
  const avatarLevelId = getCurrentAvatarLevelId();

  mapLevels.forEach((level, idx) => {
    const levelPrefix = `${level.id}.`;
    const starsFilled = Object.entries(AppState.subLevelStars)
      .filter(([subLevelId, completed]) => subLevelId.startsWith(levelPrefix) && completed === 1)
      .length;
    const isLeft = idx % 2 === 0;
    const unlocked = getMainLevelUnlockState(level.id);
    const completed = isMainLevelComplete(level.id);
    const node = document.createElement("div");
    node.className = `wm-row ${isLeft ? "wm-left" : "wm-right"}`;
    node.style.setProperty("--wm-row-index", idx);
    const starsHtml = Array.from({ length: 4 }, (_, i) =>
      `<span class="star-dot ${i < starsFilled ? "filled" : ""}">★</span>`
    ).join("");

    node.innerHTML = `
      <div class="wm-node ${unlocked ? "wm-unlocked" : "wm-locked"} ${completed ? "wm-completed" : ""} ${level.id === avatarLevelId ? "wm-current" : ""}" ${unlocked ? `onclick="enterLevel(${level.id})"` : ""}>${level.icon || ""}${completed ? '<span class="wm-complete-mark" aria-hidden="true">✓</span>' : ""}</div>
      <div class="wm-label">
        <div class="wm-title">${level.title}</div>
        <div class="wm-desc">${level.description}</div>
        <div class="wm-stars">${starsHtml}</div>
      </div>
    `;
    if (unlocked) {
      makeMapNodeKeyboardAccessible(node.querySelector(".wm-node"), `Level ${level.id}: ${level.title}`);
    }
    container.appendChild(node);
  });

  drawWorldMapTrail(container);

  const currentLevelIdx = mapLevels.findIndex(level => level.id === avatarLevelId);
  const wmNodes = container.querySelectorAll(".wm-node");
  if (wmNodes[currentLevelIdx]) {
    walkKidTo(container, "wmKid", wmNodes[currentLevelIdx], worldKidLastPos);
  }
}

function addSublevelMapAmbience(container, levelNumber) {
  if (!container) return;

  const levelTokens = {
    1: [["vitamin", "C"], ["vitamin", "D"], ["vitamin", "A"], ["oxygen", "O₂"], ["water", "H₂O"], ["organ", "♥"], ["fruit", "●"], ["medical", "+"]],
    2: [["oxygen", "O₂"], ["water", "H₂O"], ["vitamin", "C"], ["cell", "◎"], ["blood", "⊙"], ["vitamin", "D"], ["medical", "+"], ["cell", "✳"]],
    3: [["medical", "+"], ["medical", "✚"], ["oxygen", "O₂"], ["vitamin", "C"], ["shield", "✓"], ["water", "H₂O"], ["medical", "✚"], ["vitamin", "D"]],
    4: [["oxygen", "O₂"], ["organ", "K"], ["neuron", "⚡"], ["water", "H₂O"], ["cell", "◎"], ["vitamin", "D"], ["organ", "N"], ["medical", "+"]]
  };
  const tokens = levelTokens[levelNumber];
  if (!tokens) return;
  const tokenPositions = [
    [8, 7], [20, 87], [33, 4], [45, 89],
    [58, 5], [70, 87], [82, 7], [92, 85]
  ];

  const scenery = document.createElement("div");
  scenery.className = `map-ambience map-ambience-level-${levelNumber}`;
  scenery.setAttribute("aria-hidden", "true");

  for (let index = 0; index < 4; index++) {
    const bubble = document.createElement("span");
    bubble.className = `map-ambience-bubble map-ambience-bubble-${index + 1}`;
    scenery.appendChild(bubble);
  }

  tokens.forEach(([kind, label], index) => {
    const token = document.createElement("span");
    token.className = `map-ambience-token map-ambience-token-${kind}`;
    token.style.setProperty("--ambience-index", String(index));
    token.style.top = `${tokenPositions[index][0]}%`;
    token.style.left = `${tokenPositions[index][1]}%`;
    token.textContent = label;
    scenery.appendChild(token);
  });

  for (let index = 0; index < 3; index++) {
    const sparkle = document.createElement("span");
    sparkle.className = `map-ambience-sparkle map-ambience-sparkle-${index + 1}`;
    sparkle.textContent = index === 1 ? "✧" : "✦";
    scenery.appendChild(sparkle);
  }

  container.prepend(scenery);

  if (container.sublevelAmbienceResizeHandler) {
    window.removeEventListener("resize", container.sublevelAmbienceResizeHandler);
  }
  const positionScenery = () => {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => positionSublevelMapAmbience(container, scenery))
    );
  };
  container.sublevelAmbienceResizeHandler = positionScenery;
  window.addEventListener("resize", positionScenery);
  positionSublevelMapAmbience(container, scenery);
  positionScenery();
}

function positionSublevelMapAmbience(container, scenery) {
  const mapRect = container.getBoundingClientRect();
  if (!mapRect.width || !mapRect.height) return;

  const contentRects = [...container.querySelectorAll(
    ".sl-node, .sl-title, .sl-desc, [class*='kid'], [class*='Kid'], [class*='train'], [class*='Train']"
  )].map(element => {
    const rect = element.getBoundingClientRect();
    return {
      left: rect.left - mapRect.left - 16,
      top: rect.top - mapRect.top - 16,
      right: rect.right - mapRect.left + 16,
      bottom: rect.bottom - mapRect.top + 16
    };
  });
  const placedRects = [];
  const candidates = [];
  for (let top = 3; top <= 95; top += 5) {
    for (let left = 3; left <= 95; left += 5) {
      candidates.push({ top, left });
    }
  }

  const intersects = (first, second) =>
    first.left < second.right &&
    first.right > second.left &&
    first.top < second.bottom &&
    first.bottom > second.top;

  [...scenery.children].forEach(element => {
    const rect = element.getBoundingClientRect();
    const current = {
      left: rect.left - mapRect.left,
      top: rect.top - mapRect.top,
      right: rect.right - mapRect.left,
      bottom: rect.bottom - mapRect.top
    };
    const conflicts = [...contentRects, ...placedRects].some(occupied =>
      intersects(current, occupied)
    );

    if (conflicts) {
      const width = rect.width;
      const height = rect.height;
      const currentLeft = current.left / mapRect.width;
      const currentTop = current.top / mapRect.height;
      const available = candidates
        .filter(point =>
          point.left / 100 * mapRect.width + width <= mapRect.width &&
          point.top / 100 * mapRect.height + height <= mapRect.height
        )
        .sort((first, second) => {
          const distance = point =>
            (point.left / 100 - currentLeft) ** 2 +
            (point.top / 100 - currentTop) ** 2;
          return distance(first) - distance(second);
        });

      const position = available.find(point => {
        const candidate = {
          left: point.left / 100 * mapRect.width,
          top: point.top / 100 * mapRect.height,
          right: point.left / 100 * mapRect.width + width,
          bottom: point.top / 100 * mapRect.height + height
        };
        return ![...contentRects, ...placedRects].some(occupied =>
          intersects(candidate, occupied)
        );
      });

      if (position) {
        element.style.left = `${position.left}%`;
        element.style.right = "auto";
        element.style.top = `${position.top}%`;
        current.left = position.left / 100 * mapRect.width;
        current.top = position.top / 100 * mapRect.height;
        current.right = current.left + width;
        current.bottom = current.top + height;
      }
    }

    placedRects.push({
      left: current.left - 4,
      top: current.top - 4,
      right: current.right + 4,
      bottom: current.bottom + 4
    });
  });
}

// =====================================================
// S-SHAPED ANIMATED TRAIL (Candy-Crush style path)
// Draws a smooth winding SVG line through the center of
// each level node, with a flowing dashed overlay so the
// path feels alive.
// =====================================================
function drawWorldMapTrail(container) {
  const svg = document.getElementById("wmPathSvg");
  const nodeEls = container.querySelectorAll(".wm-node");
  if (!svg || nodeEls.length < 2) return;

  const contRect = container.getBoundingClientRect();
  const w = contRect.width;
  const h = contRect.height;
  svg.setAttribute("width", w);
  svg.setAttribute("height", h);
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);

  const pts = Array.from(nodeEls).map(node => {
    const r = node.getBoundingClientRect();
    return {
      x: r.left - contRect.left + r.width / 2,
      y: r.top - contRect.top + r.height / 2
    };
  });

  // Route each curve through the gap between label columns so the
  // trail does not cross the level descriptions.
  let d = `M ${pts[0].x} ${pts[0].y}`;
  const centerX = w / 2;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const c1x = centerX;
    const c1y = p0.y;
    const c2x = centerX;
    const c2y = p1.y - Math.max(42, nodeEls[i + 1].getBoundingClientRect().width * 0.65);
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p1.x} ${p1.y}`;
  }

  // Flowing dark-navy arrows travel along the trail (instead of a
  // dashed line) using SVG animateMotion, staggered so a steady
  // stream of arrows appears to walk the path.
  const arrowCount = 3;
  let arrowsHtml = "";
  for (let i = 0; i < arrowCount; i++) {
    const beginOffset = -(i * (3 / arrowCount)).toFixed(2);
    arrowsHtml += `
      <polygon points="-9,-9 12,0 -9,9" class="wm-path-arrow">
        <animateMotion dur="3s" begin="${beginOffset}s" repeatCount="indefinite" rotate="auto" path="${d}"></animateMotion>
      </polygon>
    `;
  }

  svg.innerHTML = `
    <path d="${d}" class="wm-path-bg" fill="none"></path>
    <path d="${d}" class="wm-path-highlight" fill="none"></path>
    ${arrowsHtml}
  `;
}

let activeSublevelMapLevel = 1;

function enterLevel(levelId) {
  if (levelId === 1) {
    activeSublevelMapLevel = 1;
    showScreen("sublevelScreen");
    renderSubLevelMap();
  } else if (levelId === 2) {
    activeSublevelMapLevel = 2;
    showScreen("level2SublevelScreen");
    renderLevel2SubLevelMap();
  } else if (levelId === 3) {
    activeSublevelMapLevel = 3;
    revealCurrentLevel3Stop = true;
    showScreen("level3SublevelScreen");
    renderLevel3SubLevelMap();
  } else if (levelId === 4) {
    activeSublevelMapLevel = 4;
    showScreen("level4SublevelScreen");
    renderLevel4SubLevelMap();
  } else if (levelId === 5 && AppState.subLevelStars["4.4"] === 1) {
    showScreen("level5PreviewScreen");
  }
}

const level2LadderKidLastPos = { value: null };

function renderLevel2SubLevelMap() {
  const container = document.getElementById("level2SublevelMapContainer");
  if (!container) return;

  const nextIndex = level2SubLevels.findIndex(sl => AppState.subLevelStars[sl.id] !== 1);
  const currentIndex = nextIndex === -1 ? Math.max(0, level2SubLevels.length - 1) : nextIndex;

  const rowsHtml = level2SubLevels.map((sl, index) => {
    const done = AppState.subLevelStars[sl.id] === 1;
    const unlocked = index === 0 || AppState.subLevelStars[level2SubLevels[index - 1].id] === 1;
    const isCurrent = index === currentIndex && unlocked && !done;
    const side = index % 2 === 0 ? "sl-left" : "sl-right";
    const nodeContent = `<span class="sl-label sl-map-icon" aria-hidden="true">${sl.icon}</span>${done ? '<span class="sl-check" aria-hidden="true">✓</span>' : !unlocked ? '<i class="bi bi-lock-fill sl-lock-icon" aria-hidden="true"></i>' : ""}`;

    return `
      <div class="sl-row level2-map-row ${side}" data-level-index="${index}">
        <button class="sl-node ${unlocked ? "sl-unlocked" : "sl-locked"} ${done ? "sl-done" : ""} ${isCurrent ? "sl-current" : ""}" type="button" ${unlocked ? `onclick="selectSubLevel('${sl.id}')"` : "disabled aria-disabled=\"true\""} aria-label="${sl.title}${unlocked ? "" : ", locked"}">
          ${nodeContent}
        </button>
        <div class="sl-info">
          <div class="sl-title">${sl.title}</div>
          <div class="sl-desc">${sl.description}</div>
          <span class="sl-star ${done ? "filled" : ""}" aria-hidden="true">★</span>
        </div>
      </div>
    `;
  }).join("");
  container.innerHTML = `
    <svg class="level2-adventure-path" aria-hidden="true" focusable="false">
      <path class="level2-river-shore"></path>
      <path class="level2-river-water"></path>
      <path class="level2-river-flow"></path>
    </svg>
    ${rowsHtml}
  `;
  drawLevel2SublevelPath(container);

  const currentNode = container.querySelector(`.level2-map-row[data-level-index="${currentIndex}"] .sl-node`);
  if (currentNode) {
    walkKidTo(container, "level2LadderKid", currentNode, level2LadderKidLastPos);
  }
  addSublevelMapAmbience(container, 2);
  window.OrganMapBackground?.mount(container, "level2");

  const progress = document.getElementById("level2ProgressText");
  if (progress) progress.textContent = `${level2SubLevels.filter(sl => AppState.subLevelStars[sl.id] === 1).length}/${level2SubLevels.length}`;
}

function drawLevel2SublevelPath(container) {
  if (!container) return;
  const svg = container.querySelector(".level2-adventure-path");
  const nodes = Array.from(container.querySelectorAll(".level2-map-row .sl-node"));
  if (!svg || nodes.length === 0) return;

  const bounds = container.getBoundingClientRect();
  if (bounds.width === 0 || bounds.height === 0) return;

  const points = nodes.map(node => {
    const nodeBounds = node.getBoundingClientRect();
    return {
      x: nodeBounds.left - bounds.left + nodeBounds.width / 2,
      y: nodeBounds.top - bounds.top + nodeBounds.height / 2
    };
  });
  const path = points.map((point, index) =>
    `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
  ).join(" ");

  svg.setAttribute("viewBox", `0 0 ${bounds.width} ${bounds.height}`);
  svg.setAttribute("width", String(bounds.width));
  svg.setAttribute("height", String(bounds.height));
  svg.querySelector(".level2-river-shore").setAttribute("d", path);
  svg.querySelector(".level2-river-water").setAttribute("d", path);
  svg.querySelector(".level2-river-flow").setAttribute("d", path);
}

let level3TrainLastIndex = null;
let level3TrainMovePending = false;
let revealCurrentLevel3Stop = false;

function renderLevel3SubLevelMap() {
  const container = document.getElementById("level3SublevelMapContainer");
  if (!container) return;
  const playableLevels = level3SubLevels;
  const firstIncomplete = playableLevels.findIndex(sl => AppState.subLevelStars[sl.id] !== 1);
  const currentIndex = firstIncomplete === -1 ? playableLevels.length - 1 : firstIncomplete;
  const shouldRevealCurrentStop = revealCurrentLevel3Stop && currentIndex === 3;
  revealCurrentLevel3Stop = false;
  const rowHeight = window.matchMedia("(max-width:700px)").matches ? 220 : 170;
  const mapHeight = Math.max(250, level3SubLevels.length * rowHeight + 14);
  const mapWidth = container.clientWidth || 600;
  const nodeRadius = rowHeight === 150 ? 34 : 41;
  const stopPoints = level3SubLevels.map((_, index) => ({
    x: index % 2 === 0 ? nodeRadius : mapWidth - nodeRadius,
    y: rowHeight / 2 + index * rowHeight
  }));
  const makeRoutePath = points => {
    let path = points.length ? `M ${points[0].x} ${points[0].y}` : "";
    for (let index = 1; index < points.length; index++) {
      const start = points[index - 1];
      const end = points[index];
      path += ` C ${start.x} ${start.y + rowHeight * 2}, ${end.x} ${end.y - rowHeight * 2}, ${end.x} ${end.y}`;
    }
    return path;
  };
  const routePath = makeRoutePath(stopPoints);
  const railLeftPath = makeRoutePath(stopPoints.map(point => ({ x: point.x - 8, y: point.y })));
  const railRightPath = makeRoutePath(stopPoints.map(point => ({ x: point.x + 8, y: point.y })));
  const railTies = [];
  for (let index = 1; index < stopPoints.length; index++) {
    const start = stopPoints[index - 1];
    const end = stopPoints[index];
    const control1 = { x: start.x, y: start.y + rowHeight * 2 };
    const control2 = { x: end.x, y: end.y - rowHeight * 2 };
    for (let step = 1; step <= 5; step++) {
      const t = step / 6;
      const inverse = 1 - t;
      const x = inverse ** 3 * start.x + 3 * inverse ** 2 * t * control1.x + 3 * inverse * t ** 2 * control2.x + t ** 3 * end.x;
      const y = inverse ** 3 * start.y + 3 * inverse ** 2 * t * control1.y + 3 * inverse * t ** 2 * control2.y + t ** 3 * end.y;
      const dx = 3 * inverse ** 2 * (control1.x - start.x) + 6 * inverse * t * (control2.x - control1.x) + 3 * t ** 2 * (end.x - control2.x);
      const dy = 3 * inverse ** 2 * (control1.y - start.y) + 6 * inverse * t * (control2.y - control1.y) + 3 * t ** 2 * (end.y - control2.y);
      const length = Math.hypot(dx, dy) || 1;
      const halfWidth = 12;
      const offsetX = -dy / length * halfWidth;
      const offsetY = dx / length * halfWidth;
      railTies.push(`<path class="level3-rail-tie" d="M ${x - offsetX} ${y - offsetY}L ${x + offsetX} ${y + offsetY}"/>`);
    }
  }
  const previousIndex = level3TrainMovePending ? 2 : level3TrainLastIndex;
  const trainTargetT = .975;
  const trainPosition = currentIndex === 0 ? stopPoints[0] : (() => {
    const start = stopPoints[currentIndex - 1];
    const end = stopPoints[currentIndex];
    const control1 = { x: start.x, y: start.y + rowHeight * 2 };
    const control2 = { x: end.x, y: end.y - rowHeight * 2 };
    const t = trainTargetT;
    const inverse = 1 - t;
    return {
      x: inverse ** 3 * start.x + 3 * inverse ** 2 * t * control1.x + 3 * inverse * t ** 2 * control2.x + t ** 3 * end.x,
      y: inverse ** 3 * start.y + 3 * inverse ** 2 * t * control1.y + 3 * inverse * t ** 2 * control2.y + t ** 3 * end.y
    };
  })();
  const trainPath = previousIndex !== null && currentIndex > previousIndex
    ? (() => {
      let path = `M ${stopPoints[previousIndex].x} ${stopPoints[previousIndex].y}`;
      for (let index = previousIndex + 1; index <= currentIndex; index++) {
        const start = stopPoints[index - 1];
        const end = stopPoints[index];
        const control1 = { x: start.x, y: start.y + rowHeight * 2 };
        const control2 = { x: end.x, y: end.y - rowHeight * 2 };
        const t = index === currentIndex ? trainTargetT : 1;
        const lerp = (left, right) => ({ x: left.x + (right.x - left.x) * t, y: left.y + (right.y - left.y) * t });
        const first = lerp(start, control1);
        const second = lerp(control1, control2);
        const third = lerp(control2, end);
        const fourth = lerp(first, second);
        const fifth = lerp(second, third);
        const target = lerp(fourth, fifth);
        path += ` C ${first.x} ${first.y}, ${fourth.x} ${fourth.y}, ${target.x} ${target.y}`;
      }
      return path;
    })()
    : "";
  const animateTrain = trainPath && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const trainTransform = `translate(${trainPosition.x} ${trainPosition.y})`;
  const train = `<g class="level3-map-train" ${animateTrain ? "" : `transform="${trainTransform}"`}>
    ${animateTrain ? `<animateMotion dur="1.8s" path="${trainPath}" fill="freeze" rotate="auto"/>` : ""}
    <g transform="translate(-39.1 -35) scale(.68 1)">
      <path class="level3-train-body" d="M8 27h72q8 0 13 7l7 10H8Z"/>
      <path class="level3-train-cab" d="M11 26V20q0-5 6-5h45q7 0 10 7l2 5Z"/>
      <path class="level3-train-seat" d="M33 35V17q0-6 6-6h25q6 0 6 6v18"/>
      <path class="level3-train-wheel" d="M20 51a8 8 0 1 0 0 .1m54-.1a8 8 0 1 0 0 .1"/>
      <path class="level3-train-front" d="M99 39h8v6h-8"/>
    </g>
  </g>`;
  container.innerHTML = `<svg class="level3-adventure-path" viewBox="0 0 ${mapWidth} ${mapHeight}" preserveAspectRatio="none" aria-hidden="true">
    <path class="level3-track-bed" d="${routePath}"/>
    ${railTies.join("")}
    <path class="level3-track-rail" d="${railLeftPath}"/>
    <path class="level3-track-rail" d="${railRightPath}"/>
    <path class="level3-track-flow" d="${routePath}"/>
    ${train}
  </svg>` + level3SubLevels.map((sl, index) => {
    const done = AppState.subLevelStars[sl.id] === 1;
    const unlocked = index === 0 || AppState.subLevelStars[level3SubLevels[index - 1].id] === 1;
    const isCurrent = index === currentIndex && unlocked && !done;
    const mapIcon = sl.icon;
    const nodeContent = `<span class="sl-label sl-map-icon" aria-hidden="true">${mapIcon}</span>${done ? '<span class="sl-check" aria-hidden="true">✓</span>' : !unlocked ? '<i class="bi bi-lock-fill sl-lock-icon" aria-hidden="true"></i>' : ""}`;
    const side = index % 2 === 0 ? "sl-left" : "sl-right";
    return `<div class="sl-row level3-map-row ${side}" style="--map-row:${index}" data-level-index="${index}">
      <button class="sl-node ${unlocked ? "sl-unlocked" : "sl-locked"} ${done ? "sl-done" : ""} ${isCurrent ? "sl-current" : ""}" type="button" ${unlocked ? `onclick="selectSubLevel('${sl.id}')"` : "disabled aria-disabled=\"true\""} aria-label="${sl.label}: ${sl.title}${unlocked ? "" : ", locked"}" aria-current="${isCurrent ? "step" : "false"}">
        ${nodeContent}
      </button>
      <div class="sl-info"><div class="sl-title">${sl.title}</div><div class="sl-desc">${sl.description}</div><span class="sl-star ${done ? "filled" : ""}" aria-hidden="true">★</span></div>
    </div>`;
  }).join("");
  addSublevelMapAmbience(container, 3);
  window.OrganMapBackground?.mount(container, "level3");
  container.style.minHeight = `${mapHeight}px`;
  level3TrainLastIndex = currentIndex;
  const trainIsMoving = Boolean(animateTrain);
  level3TrainMovePending = false;
  const progress = document.getElementById("level3ProgressText");
  if (progress) progress.textContent = `${playableLevels.filter(sl => AppState.subLevelStars[sl.id] === 1).length}/4`;
  if (shouldRevealCurrentStop) {
    const currentStop = container.querySelector('.level3-map-row[data-level-index="3"] .sl-node');
    if (!currentStop) return;
    const stopRect = currentStop.getBoundingClientRect();
    const targetScroll = Math.max(0, window.scrollY + stopRect.top + stopRect.height / 2 - window.innerHeight / 2);
    window.scrollTo({ top: targetScroll, behavior: trainIsMoving ? "smooth" : "auto" });
  }
}

// function renderSubLevelMap() {
//   const container = document.getElementById("sublevelMapContainer");
//   if (!container) return;
//   container.innerHTML = "";

//   subLevels.forEach((sl, idx) => {
//     const done = AppState.subLevelStars[sl.id] === 1;
//     // 1.1 is always unlocked; subsequent unlocked once previous is completed
//     const prevDone = idx === 0 ? true : AppState.subLevelStars[subLevels[idx - 1].id] === 1;
//     const unlocked = prevDone;
//     const isLeft = idx % 2 === 0;
//     const row = document.createElement("div");
//     row.className = `sl-row ${isLeft ? "sl-left" : "sl-right"}`;
//     row.innerHTML = `
//       <div class="sl-node ${unlocked ? "sl-unlocked" : "sl-locked"} ${done ? "sl-done" : ""}" 
//            ${unlocked ? `onclick="selectSubLevel('${sl.id}')"` : ""}>
//         <span class="sl-label">${sl.label}</span>
//         ${done ? `<span class="sl-check">✓</span>` : ""}
//       </div>
//       <div class="sl-info">
//         <div class="sl-title"><strong>${sl.title}</strong></div>
//         <div class="sl-desc" style="font-size:12px; color:var(--muted); margin-bottom:4px;">${sl.description}</div>
//         <span class="sl-star ${done ? "filled" : ""}">★</span>
//       </div>
//     `;
//     container.appendChild(row);
//     if (idx < subLevels.length - 1) {
//       const conn = document.createElement("div");
//       conn.className = `sl-connector ${isLeft ? "sl-conn-right" : "sl-conn-left"}`;
//       container.appendChild(conn);
//     }
//   });
// }

function renderSubLevelMap() {

  const container =
    document.getElementById("sublevelMapContainer");

  if (!container) return;


  container.innerHTML = "";


  /* =================================================
     FIND CURRENT LEVEL
  ================================================= */

  let currentIndex = 0;

  for (let i = 0; i < subLevels.length; i++) {

    const completed =
      AppState.subLevelStars[subLevels[i].id] === 1;

    if (completed) {
      currentIndex = Math.min(
        i + 1,
        subLevels.length - 1
      );
    }
  }


  /* =================================================
     CREATE LEVELS
  ================================================= */

  subLevels.forEach((sl, idx) => {

    const done =
      AppState.subLevelStars[sl.id] === 1;


    const prevDone =
      idx === 0
        ? true
        : AppState.subLevelStars[
        subLevels[idx - 1].id
        ] === 1;


    const unlocked =
      prevDone;


    const isLeft =
      idx % 2 === 0;


    const isCurrent =
      idx === currentIndex &&
      unlocked &&
      !done;
    const nodeContent = `<span class="sl-label sl-map-icon" aria-hidden="true">${sl.icon}</span>${done ? '<span class="sl-check" aria-hidden="true">✓</span>' : !unlocked ? '<i class="bi bi-lock-fill sl-lock-icon" aria-hidden="true"></i>' : ""}`;


    const row =
      document.createElement("div");


    row.className =
      `sl-row ${isLeft
        ? "sl-left"
        : "sl-right"
      }`;


    row.innerHTML = `

      <div
        class="
          sl-node
          ${unlocked ? "sl-unlocked" : "sl-locked"}
          ${done ? "sl-done" : ""}
          ${isCurrent ? "sl-current" : ""}
        "

        ${unlocked
        ? `onclick="selectSubLevel('${sl.id}')"`
        : ""
      }
      >

        ${nodeContent}

      </div>


      <div class="sl-info">

        <div class="sl-title">
          ${sl.title}
        </div>

        <div class="sl-desc">
          ${sl.description}
        </div>

        <span
          class="
            sl-star
            ${done ? "filled" : ""}
          "
        >
          ★
        </span>

      </div>

    `;
    if (unlocked) {
      makeMapNodeKeyboardAccessible(row.querySelector(".sl-node"), `Level ${sl.id}: ${sl.title}`);
    }
    container.appendChild(row);


    /* =================================================
       LADDER
    ================================================= */

    if (idx < subLevels.length - 1) {

      const connector =
        document.createElement("div");


      connector.className =
        "sl-connector";


      container.appendChild(
        connector
      );

    }

  });


  /* =================================================
     PROGRESS
  ================================================= */

  const completedCount =
    subLevels.filter(
      sl =>
        AppState.subLevelStars[sl.id] === 1
    ).length;


  const progress =
    document.getElementById(
      "slProgressText"
    );


  if (progress) {

    progress.textContent =
      `${completedCount}/${subLevels.length}`;

  }

  // Walk the kid mascot down the ladder to whichever sub-level is
  // now current, so he visibly climbs down from the one he just
  // finished the moment it unlocks.
  const slNodes = container.querySelectorAll(".sl-node");
  walkKidTo(container, "ladderKid", slNodes[currentIndex], ladderKidLastPos);
  addSublevelMapAmbience(container, 1);
  window.OrganMapBackground?.mount(container, "level1");

}

const SUBLEVEL_INSTRUCTIONS = {
  "1.1": {
    title: "Organ Health Game",
    goal: "Choose foods that help each organ stay healthy.",
    steps: [
      "Tap a food to answer each question about the organ on screen.",
      "Healthy choices earn points. Avoid unhealthy choices and help all three organs."
    ]
  },
  "1.2": {
    title: "Moving Food Stream",
    goal: "Collect 8 healthy foods from the moving stream.",
    steps: [
      "Tap healthy foods as they move across the screen.",
      "Avoid unhealthy foods and missed healthy foods; they use up lives. Healthy taps earn points."
    ]
  },
  "1.3": {
    title: "Choose Your Meals",
    goal: "Build healthy meals that fit your food preference.",
    steps: [
      "Choose a cuisine, then tap or drag foods onto your plate.",
      "Confirm each breakfast, snack, and lunch. Healthy choices earn points."
    ]
  },
  "1.4": {
    title: "Health Decisions",
    goal: "Choose the best response for each situation.",
    steps: [
      "Read the situation and tap the option that fits best.",
      "Correct choices earn points. One wrong choice ends the challenge."
    ]
  },
  "2.1": {
    title: "Build the Human Body",
    goal: "Place each organ in the matching spot on the body.",
    steps: [
      "Tap an organ, then tap its body spot, or drag it into place.",
      "Place all the organs correctly. Wrong spots cost lives."
    ]
  },
  "2.2": {
    title: "Match Organs to Functions",
    goal: "Pair each organ with the job it does.",
    steps: [
      "Tap an organ, then tap its matching function.",
      "Match every pair to earn points; wrong matches lose points."
    ]
  },
  "2.3": {
    title: "Guess the Organ",
    goal: "Solve each clue by finding the organ it describes.",
    steps: [
      "Read the clue and tap the organ that fits.",
      "Correct guesses earn points. Keep going until all clues are done."
    ]
  },
  "2.4": {
    title: "Follow the Journey",
    goal: "Guide food, air, and blood along their body journeys.",
    steps: [
      "For each question, tap the next stop in the journey.",
      "Follow the stops in order. Correct answers earn points."
    ]
  },
  "3.1": {
    title: "Helping Hands",
    goal: "Choose helpful items for each person’s situation.",
    steps: [
      "Tap or drag helpful items into the empty bedside spots.",
      "Avoid unhelpful choices and fill the three spots to help each person."
    ]
  },
  "3.2": {
    title: "Emergency Response",
    goal: "Pick the safest first step for each situation.",
    steps: [
      "Read the situation and tap the safest choice.",
      "Safe choices earn points. Complete all four situations."
    ]
  },
  "3.3": {
    title: "Triage Sorting Station",
    goal: "Sort each situation into the best place for help.",
    steps: [
      "Tap a Home Care, Doctor, or Emergency chute, or drag the card to it.",
      "Sort before time runs out. Correct sorts earn points."
    ]
  },
  "3.4": {
    title: "Everyday Care Path",
    goal: "Connect the steps of each everyday care routine in order.",
    steps: [
      "Tap or drag the bubbles in the right order to connect the steps.",
      "Wrong steps cost a life. Finish the routines before your lives run out."
    ]
  }
};

function showSubLevelInstructions(subLevelId, screenId, startGame) {
  const instructions = SUBLEVEL_INSTRUCTIONS[subLevelId];
  if (!instructions) {
    throw new Error(`Missing instructions for sublevel ${subLevelId}`);
  }

  showScreen(screenId);
  const screen = document.getElementById(screenId);
  if (!screen) {
    throw new Error(`Unable to show game screen ${screenId}`);
  }

  screen.classList.add("game-instructions-open");
  setInstructionHeaderLevel(screenId, subLevelId.split(".")[0]);

  screen.querySelector(".game-instructions")?.remove();
  const intro = document.createElement("div");
  const titleId = `instructions-${subLevelId.replace(".", "-")}-title`;
  intro.className = "s41-intro game-instructions";
  intro.setAttribute("role", "dialog");
  intro.setAttribute("aria-modal", "true");
  intro.setAttribute("aria-labelledby", titleId);
  intro.innerHTML = `
    <div class="s41-intro-card">
      <span class="s41-intro-kicker">${instructions.title}</span>
      <h2 id="${titleId}">How to Play</h2>
      <p>${instructions.goal}</p>
      <ol class="s41-instructions">
        ${instructions.steps.map((step, index) => `
          <li><span class="s41-instruction-number">${index + 1}</span><span>${step}</span></li>
        `).join("")}
      </ol>
      <button class="s41-intro-start" type="button">Start Challenge</button>
    </div>
  `;
  intro.querySelector(".s41-intro-start").addEventListener("click", () => {
    intro.remove();
    screen.classList.remove("game-instructions-open");
    restoreInstructionHeaderTitle(screenId);
    if (window.PenguinCompanion && typeof window.PenguinCompanion.tuckIntoSide === "function") {
      window.PenguinCompanion.tuckIntoSide();
    }
    startGame();
    formatGameplayNavbar(screenId);
  });
  screen.appendChild(intro);

  // Trigger supportive Penguin instruction speech and pop-up
  if (window.PenguinCompanion && typeof window.PenguinCompanion.guideInstructions === "function") {
    window.PenguinCompanion.guideInstructions(subLevelId);
  }
}

function selectSubLevel(subLevelId) {
  const levelGroups = [subLevels, level2SubLevels, level3SubLevels, level4SubLevels];
  const levelIndex = levelGroups.findIndex(levels => levels.some(level => level.id === subLevelId));
  if (levelIndex < 0) return;

  const subLevelIndex = levelGroups[levelIndex].findIndex(level => level.id === subLevelId);
  if (levelIndex > 0 && !isMainLevelComplete(levelIndex)) return;
  if (subLevelIndex > 0 && AppState.subLevelStars[levelGroups[levelIndex][subLevelIndex - 1].id] !== 1) return;

  activeSubLevelId = subLevelId;
  if (subLevelId === "1.1") {
    isFirstRunDemo = false;
    showSubLevelInstructions(subLevelId, "gameScreen", () => initGame(3, "1.1"));
  } else if (subLevelId === "1.2") {
    showSubLevelInstructions(subLevelId, "screen1_2", initLevel1_2);
  } else if (subLevelId === "1.3") {
    showSubLevelInstructions(subLevelId, "screen1_3", initLevel1_3);
  } else if (subLevelId === "1.4") {
    showSubLevelInstructions(subLevelId, "screen1_4", initLevel1_4);
  } else if (subLevelId === "2.1") {
    showSubLevelInstructions(subLevelId, "screen2_1", initLevel2_1);
  } else if (subLevelId === "2.2") {
    showSubLevelInstructions(subLevelId, "screen2_2", initLevel2_2);
  } else if (subLevelId === "2.3") {
    showSubLevelInstructions(subLevelId, "screen2_3", initLevel2_3);
  } else if (subLevelId === "2.4") {
    showSubLevelInstructions(subLevelId, "screen2_4", initLevel2_4);
  } else if (subLevelId === "3.1") {
    showSubLevelInstructions(subLevelId, "screen3_1", initLevel3_1);
  } else if (subLevelId === "3.2") {
    showSubLevelInstructions(subLevelId, "screen3_2", initLevel3_2);
  } else if (subLevelId === "3.3") {
    showSubLevelInstructions(subLevelId, "screen3_3", initLevel3_3);
  } else if (subLevelId === "3.4") {
    showSubLevelInstructions(subLevelId, "screen3_4", initLevel3_4);
  } else if (subLevelId === "4.1") {
    showScreen("screen4_1");
    initLevel4_1();
    formatGameplayNavbar("screen4_1");
    if (window.PenguinCompanion && typeof window.PenguinCompanion.guideInstructions === "function") {
      window.PenguinCompanion.guideInstructions("4.1");
    }
  } else if (subLevelId === "4.2") {
    showScreen("screen4_2");
    initLevel4_2();
    formatGameplayNavbar("screen4_2");
    if (window.PenguinCompanion && typeof window.PenguinCompanion.guideInstructions === "function") {
      window.PenguinCompanion.guideInstructions("4.2");
    }
  } else if (subLevelId === "4.3") {
    showScreen("screen4_3");
    initLevel4_3();
    formatGameplayNavbar("screen4_3");
    if (window.PenguinCompanion && typeof window.PenguinCompanion.guideInstructions === "function") {
      window.PenguinCompanion.guideInstructions("4.3");
    }
  } else if (subLevelId === "4.4") {
    showScreen("screen4_4");
    initLevel4_4();
    formatGameplayNavbar("screen4_4");
    if (window.PenguinCompanion && typeof window.PenguinCompanion.guideInstructions === "function") {
      window.PenguinCompanion.guideInstructions("4.4");
    }
  }
}

function renderLevel4SubLevelMap() {
  const container = document.getElementById("level4SublevelMapContainer");
  if (!container) return;
  container.innerHTML = "";
  const level4Descriptions = {
    "4.1": "Trace ECG, bone, and tooth shapes to discover health secrets.",
    "4.2": "Carry oxygen and deliver it to each organ checkpoint.",
    "4.3": "Race nephron laps, collect healthy fuel, and keep toxin buildup in check.",
    "4.4": "Guide brain signals through branching nerve pathways to the hand, leg, and eye."
  };

  let currentIndex = 0;
  for (let i = 0; i < level4SubLevels.length; i++) {
    const completed = AppState.subLevelStars[level4SubLevels[i].id] === 1;
    if (completed) {
      currentIndex = Math.min(i + 1, level4SubLevels.length - 1);
    }
  }

  level4SubLevels.forEach((sl, idx) => {
    const done = AppState.subLevelStars[sl.id] === 1;
    const prevDone = idx === 0 ? true : AppState.subLevelStars[level4SubLevels[idx - 1].id] === 1;
    const unlocked = prevDone;
    const isLeft = idx % 2 === 0;
    const isCurrent = idx === currentIndex && unlocked && !done;
    const title = sl.title;
    const description = level4Descriptions[sl.id] || sl.description;
    const nodeContent = `<span class="sl-label sl-map-icon" aria-hidden="true">${sl.icon}</span>${done ? '<span class="sl-check" aria-hidden="true">✓</span>' : !unlocked ? '<i class="bi bi-lock-fill sl-lock-icon" aria-hidden="true"></i>' : ""}`;

    const row = document.createElement("div");
    row.className = `sl-row ${isLeft ? "sl-left" : "sl-right"}`;
    row.innerHTML = `
      <div class="sl-node ${unlocked ? "sl-unlocked" : "sl-locked"} ${done ? "sl-done" : ""} ${isCurrent ? "sl-current" : ""}"
           ${unlocked ? `onclick="selectSubLevel('${sl.id}')"` : ""}>
        ${nodeContent}
      </div>
      <div class="sl-info">
        <div class="sl-title">${title}</div>
        <div class="sl-desc">${description}</div>
        <span class="sl-star ${done ? "filled" : ""}">★</span>
      </div>
    `;


    container.appendChild(row);

    if (idx < level4SubLevels.length - 1) {
      const connector = document.createElement("div");
      connector.className = "sl-connector";
      container.appendChild(connector);
    }
  });

  const completedCount = level4SubLevels.filter(sl => AppState.subLevelStars[sl.id] === 1).length;
  const progress = document.getElementById("level4ProgressText");
  if (progress) {
    progress.textContent = `${completedCount}/${level4SubLevels.length}`;
  }

  const slNodes = container.querySelectorAll(".sl-node");
  walkKidTo(container, "level4LadderKid", slNodes[currentIndex], ladderKidLastPos);
  addSublevelMapAmbience(container, 4);
  window.OrganMapBackground?.mount(container, "level4");
}

// =====================================================
// LEADERBOARD
// =====================================================
function showLeaderboard() {
  showScreen("leaderboardScreen");
  const container = document.getElementById("leaderboardList");
  if (!container) return;
  if (AppState.highScores.length === 0) {
    container.innerHTML = `<div class="lb-empty">No scores recorded yet. Complete a sublevel to appear here!</div>`;
    return;
  }
  const bestByPlayerLevel = {};
  AppState.highScores.forEach(entry => {
    if (!bestByPlayerLevel[entry.name]) bestByPlayerLevel[entry.name] = {};
    bestByPlayerLevel[entry.name][entry.subLevel] = Math.max(
      bestByPlayerLevel[entry.name][entry.subLevel] || 0,
      Number(entry.score) || 0
    );
  });
  const totals = Object.fromEntries(Object.entries(bestByPlayerLevel).map(([name, levels]) => [
    name,
    Object.values(levels).reduce((total, score) => total + score, 0)
  ]));
  const rows = Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 25);
  const currentRank = rows.findIndex(([name]) => name === AppState.userName) + 1;
  const bestStreak = AppState.highScores
    .filter(entry => entry.name === AppState.userName)
    .reduce((best, entry) => Math.max(best, Number(entry.bestStreak) || 0), 0);
  const completed = Object.values(AppState.subLevelStars).filter(Boolean).length;

  container.innerHTML = `
    <div class="lb-hero"><span>🏆</span><h2>LEADERBOARD</h2></div>
    <div class="lb-podium">
      ${rows.slice(0, 3).map(([name, score], index) => `
        <div class="lb-podium-row ${name === AppState.userName ? "lb-mine" : ""}">
          <span class="lb-medal">${["🥇", "🥈", "🥉"][index]}</span>
          <strong>${name}</strong><b>${score.toLocaleString()}</b>
        </div>
      `).join("")}
    </div>
    <div class="lb-list-rows">
      ${rows.slice(3).map(([name, score], index) => `
        <div class="lb-row ${name === AppState.userName ? "lb-mine" : ""}">
          <span class="lb-rank">${index + 4}</span>
          <span class="lb-avatar">${name.charAt(0).toUpperCase()}</span>
          <span class="lb-name">${name}</span>
          <span class="lb-score">${score.toLocaleString()}</span>
        </div>
      `).join("")}
    </div>
    <div class="lb-player-summary">
      <span>⭐ ${currentRank || "-"}</span>
      <strong>${AppState.userName}</strong>
      <b>${getPlayerTotalScore(AppState.userName).toLocaleString()}</b>
      <p>🔥 Best Streak: ${bestStreak}</p>
      <p>⭐ Levels Completed: ${completed}</p>
    </div>
  `;
}

// Called when any sublevel finishes
function onSessionComplete(subLevelId, score, bestStreak, hasWon = true) {
  const previousBest = getBestScoreForPlayer(subLevelId);

  // Map of previous sublevel for each level in the game
  const prevSublevelMap = {
    "1.2": "1.1", "1.3": "1.2", "1.4": "1.3",
    "2.2": "2.1", "2.3": "2.2", "2.4": "2.3",
    "3.2": "3.1", "3.3": "3.2", "3.4": "3.3",
    "4.2": "4.1", "4.3": "4.2", "4.4": "4.3"
  };

  const prevId = prevSublevelMap[subLevelId];
  // Sublevel bonus (+50) is only given if:
  // 1. The player completely finishes this game (hasWon === true)
  // 2. The previous sublevel was completely finished (AppState.subLevelStars[prevId] === 1)
  // (First sublevels in each level: 1.1, 2.1, 3.1, 4.1 have no prevId and qualify upon winning)
  const isPrevComplete = !prevId || AppState.subLevelStars[prevId] === 1;

  let sublevelBonus = 0;
  if (hasWon && isPrevComplete) {
    // Healthy Meal's item-by-item score is the full score for that sublevel.
    sublevelBonus = subLevelId === "1.3" ? 0 : 50;
    AppState.subLevelStars[subLevelId] = 1; // Mark star completed
    if (subLevelId === "3.3" && AppState.subLevelStars["3.4"] !== 1) level3TrainMovePending = true;
    saveProgress();
  } else if (hasWon) {
    // Player finished the sublevel game, but previous sublevel was not completed yet
    sublevelBonus = 0;
    AppState.subLevelStars[subLevelId] = 1;
    saveProgress();
  } else {
    // Player did not finish the game (lost / game over / failed)
    sublevelBonus = 0;
    // Do NOT award completion star or trigger train move
  }

  const total = score + sublevelBonus;
  saveScore(AppState.userName, total, subLevelId, bestStreak);
  return { total, sublevelBonus, levelBonus: 0, isNewBest: total > previousBest, hasWon };
}

// =====================================================
// NAVIGATION HELPERS
// =====================================================
function goBackToHub() {
  if (typeof stopFoodStreamGame === "function") stopFoodStreamGame();
  showScreen("hubScreen");
  renderHub();
}

function goBackToSubLevels() {
  if (typeof stopFoodStreamGame === "function") stopFoodStreamGame();
  if (typeof stopLevel3Games === "function") stopLevel3Games();
  if (activeSublevelMapLevel === 3) {
    revealCurrentLevel3Stop = true;
    showScreen("level3SublevelScreen");
    renderLevel3SubLevelMap();
  } else if (activeSublevelMapLevel === 2) {
    goBackToLevel2();
  } else {
    showScreen("sublevelScreen");
    renderSubLevelMap();
  }
}

function goBackToLevel2() {
  showScreen("level2SublevelScreen");
  renderLevel2SubLevelMap();
}

function goToNextSubLevel() {
  const nextLevel = subLevels.find(level => AppState.subLevelStars[level.id] !== 1);
  if (nextLevel) {
    selectSubLevel(nextLevel.id);
  } else {
    goBackToSubLevels();
  }
}

// =====================================================
// BOOT
// =====================================================
window.addEventListener("DOMContentLoaded", initApp);

let _wmResizeT = null;
window.addEventListener("resize", () => {
  clearTimeout(_wmResizeT);
  _wmResizeT = setTimeout(() => {
    const hub = document.getElementById("hubScreen");
    const container = document.getElementById("worldMapContainer");
    if (hub && hub.classList.contains("active") && container) {
      drawWorldMapTrail(container);
    }
    const level3Map = document.getElementById("level3SublevelScreen");
    if (level3Map && level3Map.classList.contains("active")) {
      renderLevel3SubLevelMap();
    }
    const level2Map = document.getElementById("level2SublevelScreen");
    if (level2Map && level2Map.classList.contains("active")) {
      drawLevel2SublevelPath(document.getElementById("level2SublevelMapContainer"));
    }
  }, 150);
});
function openMedindiaHealth() {
  window.open(
    "https://www.medindia.net/health/centers/index.htm",
    "_blank"
  );
}

function getShareText() {
  const activeSublevel = typeof activeSubLevelId === "string" ? activeSubLevelId : "";
  const isFinalScorecard = document.getElementById("finalScorecardScreen")?.classList.contains("active");
  const title = activeSublevel && typeof getSubLevelDisplayTitle === "function"
    && !isFinalScorecard
    ? getSubLevelDisplayTitle(activeSublevel)
    : "Organ Health Game";
  const scoreSelector = isFinalScorecard
    ? "#finalGameScore"
    : activeSublevel === "4.4"
    ? "#l44Summary .l44-level-score strong"
    : activeSublevel === "4.3"
      ? "#l43Summary .l43-score-box strong"
      : "#lcScore";
  const score = document.querySelector(scoreSelector)?.textContent || "0";
  return `I completed ${title} with ${score} points in the Organ Health Game! Can you beat me?\n\nPlay games at Medindia: ${location.origin}${location.pathname}`;
}

function shareWhatsApp() {
  window.open(`https://wa.me/?text=${encodeURIComponent(getShareText())}`, "_blank");
}

function shareTwitter() {
  window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(getShareText())}`, "_blank");
}

function shareFacebook() {
  window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`, "_blank");
}

function shareMessage() {
  if (navigator.share) {
    navigator.share({ title: "Healthy Body Challenge", text: getShareText() });
  } else {
    navigator.clipboard?.writeText(getShareText());
  }
}

window.shareWhatsApp = shareWhatsApp;
window.shareTwitter = shareTwitter;
window.shareFacebook = shareFacebook;
window.shareMessage = shareMessage;