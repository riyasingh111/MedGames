// =====================================================
// GAME CONTROLLER — LEVEL 1 SUBLEVELS
// 1.1 Organ Health Game
// 1.2 Healthy Food Catch
// 1.3 Build a Healthy Plate
// 1.4 Health Decisions
// =====================================================

const TOAST_DURATION_MS = 1800;
const LEVEL3_NOTE_DURATION_MS = 3000;
const TOTAL_HEALTH_SEGS = 10;

// Cached DOM elements
const dom = {};

function syncMobileProgress(sourceId) {
  const source = document.getElementById(sourceId);
  if (!source) return;
  document.querySelectorAll(`[data-progress-for="${sourceId}"]`).forEach(target => {
    target.textContent = source.textContent;
  });
}
let currentAttemptBreakdown = null;

function resetAttemptBreakdown() {
  currentAttemptBreakdown = {
    correct: 0,
    wrong: 0,
    wrongAttempts: 0,
    combo: 0,
    sublevelBonus: 0
  };
}

function awardAttemptBonus(type, points, label, showButterflies = true, duration = 1100) {
  if (!currentAttemptBreakdown) resetAttemptBreakdown();
  currentAttemptBreakdown[type] += points;
  showFloatingScore(`+${points} ${label}`, true, window.innerWidth / 2, 160, duration);
  if (type === "combo" || showButterflies) spawnBonusButterflies();
}

function spawnBonusButterflies() {
  for (let i = 0; i < 4; i++) {
    const butterfly = document.createElement("span");
    butterfly.className = "bonus-butterfly";
    butterfly.textContent = "🦋";
    butterfly.style.setProperty("--flight-x", `${(Math.random() - 0.5) * 260}px`);
    butterfly.style.setProperty("--flight-y", `${-100 - Math.random() * 160}px`);
    butterfly.style.setProperty("--flight-delay", `${i * 0.12}s`);
    butterfly.style.left = `${35 + Math.random() * 30}%`;
    butterfly.style.top = `${45 + Math.random() * 20}%`;
    document.body.appendChild(butterfly);
    setTimeout(() => butterfly.remove(), 1800);
  }
}

function cacheDOM() {
  [
    "gameLevelBadge", "gameQLbl", "livesDisplay", "scoreDisplay", "scoreBadge",
    "organDisplay", "organEmoji", "organNameHdr", "organNameLabel",
    "questionText", "foodGrid", "healthSegWrap", "comboDisplay",
    "particlesContainer", "feedbackToast", "feedbackIcon", "feedbackTitle",
    "feedbackBody", "organCompleteScreen", "ocEmoji", "ocOrganName", "ocResult",
    "burstContainer", "levelCompleteScreen", "lcStars", "lcScore", "lcHealth",
    "lcStreak", "lcMessage", "gameScreen"
  ].forEach(id => {
    const el = document.getElementById(id);
    if (el) dom[id] = el;
  });
}

// =====================================================
// COMMON UI & FEEDBACK UTILITIES
// =====================================================
let _feedbackTimer = null;
let _feedbackHideTimer = null;

function showFeedbackToast(isHealthy, title, body, durationMs = TOAST_DURATION_MS) {
  clearTimeout(_feedbackTimer);
  clearTimeout(_feedbackHideTimer);
  const toast = document.getElementById("feedbackToast");
  const icon = document.getElementById("feedbackIcon");
  const tTitle = document.getElementById("feedbackTitle");
  const tBody = document.getElementById("feedbackBody");
  if (!toast || !icon || !tTitle || !tBody) return;

  icon.textContent = isHealthy ? "💡" : "⚠️";
  icon.className = `feedback-icon ${isHealthy ? "fi-healthy" : "fi-unhealthy"}`;
  tTitle.textContent = title;
  tBody.textContent = body;
  toast.hidden = false;
  toast.setAttribute("aria-hidden", "false");
  toast.className = `feedback-toast show ${isHealthy ? "ft-healthy" : "ft-unhealthy"}`;
  spawnAnswerEmojis(isHealthy);

  _feedbackTimer = setTimeout(() => {
    hideFeedbackToast();
  }, durationMs - 200);
}

function hideFeedbackToast() {
  clearTimeout(_feedbackTimer);
  clearTimeout(_feedbackHideTimer);
  const toast = document.getElementById("feedbackToast");
  if (toast) {
    toast.classList.remove("show");
    toast.setAttribute("aria-hidden", "true");
    _feedbackHideTimer = setTimeout(() => {
      toast.hidden = true;
    }, 400);
  }
}

function spawnAnswerEmojis(isHealthy) {
  const emojis = isHealthy ? ["✨", "💚", "👍", "🌟"] : ["💭", "😟", "⚠️", "📚"];
  emojis.forEach((emoji, index) => {
    const el = document.createElement("span");
    el.className = "answer-popup-emoji";
    el.textContent = emoji;
    el.style.setProperty("--popup-x", `${(index - 1.5) * 70}px`);
    el.style.setProperty("--popup-delay", `${index * 0.08}s`);
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1300);
  });
}

function showFloatingScore(text, isPositive, x, y, duration = 1100) {
  const el = document.createElement("div");
  el.className = `floating-score ${isPositive ? "fs-positive" : "fs-negative"}`;
  el.textContent = text;

  // Keep inside viewport bounds
  const safeX = Math.max(40, Math.min(window.innerWidth - 60, x));
  const safeY = Math.max(60, y);

  el.style.left = safeX + "px";
  el.style.top = safeY + "px";
  el.style.animationDuration = `${duration}ms`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), duration);
}

function recordLevel2Correct(state) {
  state.score += 10;
  state.streak += 1;
  state.maxStreak = Math.max(state.maxStreak, state.streak);
  currentAttemptBreakdown.correct += 10;
  showFloatingScore("+10", true, window.innerWidth / 2, 160, 1800);

  if (state.streak % 3 === 0) {
    state.score += 5;
    awardAttemptBonus("combo", 5, "COMBO", true, 1800);
    showCombo("🔥 COMBO x3! +5 pts");
  }
}

function recordLevel2Wrong(state) {
  state.score = Math.max(0, state.score - 5);
  state.streak = 0;
  currentAttemptBreakdown.wrong += 5;
  currentAttemptBreakdown.wrongAttempts += 1;
  showFloatingScore("-5", false, window.innerWidth / 2, 160, 1800);
}

function spawnParticles(isHealthy, container) {
  const targetWrap = container || dom.particlesContainer || document.body;
  for (let i = 0; i < 12; i++) {
    const p = document.createElement("div");
    p.className = `particle ${isHealthy ? "p-healthy" : "p-unhealthy"}`;
    const angle = Math.random() * Math.PI * 2;
    const radius = 50 + Math.random() * 40;
    p.style.setProperty("--tx", `${Math.cos(angle) * radius}px`);
    p.style.setProperty("--ty", `${Math.sin(angle) * radius}px`);
    p.style.left = "50%";
    p.style.top = "50%";
    targetWrap.appendChild(p);
    setTimeout(() => p.remove(), 900);
  }
}

function getSubLevelDisplayTitle(subLevelId) {
  const allSubLevels = [...subLevels, ...level2SubLevels, ...level3SubLevels, ...level4SubLevels];
  return allSubLevels.find(level => level.id === subLevelId)?.title || subLevelId;
}

function showCommonCompletion(subLevelId, score, maxScore, streak, message, hasWon = true) {
  hideFeedbackToast();
  const completionScreen = document.getElementById("levelCompleteScreen");
  completionScreen?.classList.remove("first-game-onboarding");
  completionScreen?.classList.toggle(
    "level-1-1-completion",
    hasWon && subLevelId === "1.1" && !AppState.userName.trim()
  );
  const completion = onSessionComplete(subLevelId, score, streak, hasWon);
  const totalScore = completion.total;
  if (!currentAttemptBreakdown) resetAttemptBreakdown();
  currentAttemptBreakdown.sublevelBonus = completion.sublevelBonus;
  if (hasWon && completion.sublevelBonus > 0 && subLevelId !== "3.4") {
    spawnBonusButterflies();
  }

  const pct = Math.max(0, Math.min(1, score / Math.max(1, maxScore)));
  const starCount = !hasWon ? 0 : (pct >= 0.95 ? 5 : pct >= 0.75 ? 4 : pct >= 0.55 ? 3 : pct >= 0.3 ? 2 : 1);

  const lcStars = document.getElementById("lcStars");
  if (lcStars) {
    lcStars.innerHTML = Array.from({ length: 5 }, (_, i) =>
      `<span class="lc-star ${i < starCount ? "filled" : ""}" style="animation-delay:${i * 0.12}s">★</span>`
    ).join("");
  }

  const scoreEl = document.getElementById("lcScore");
  if (scoreEl) scoreEl.textContent = totalScore;
  const levelTotalEl = document.getElementById("lcHealth");
  if (levelTotalEl) {
    levelTotalEl.textContent = getPlayerLevelTotalScore(AppState.userName, subLevelId, totalScore);
  }
  const streakEl = document.getElementById("lcStreak");
  if (streakEl) streakEl.textContent = `🔥 ${streak || 0}`;
  const bestScoreEl = document.getElementById("lcBestScore");
  if (bestScoreEl) bestScoreEl.textContent = getBestScoreForPlayer(subLevelId);
  const breakdownEl = document.getElementById("lcBreakdown");
  if (breakdownEl) {
    const wrongValue = `−${currentAttemptBreakdown.wrong}${currentAttemptBreakdown.wrongAttempts ? ` (${currentAttemptBreakdown.wrongAttempts} ${currentAttemptBreakdown.wrongAttempts === 1 ? "miss" : "misses"})` : ""}`;
    const rows = [
      ["Correct", `+${currentAttemptBreakdown.correct}`],
      ["Wrong", wrongValue],
      ["Combo", `+${currentAttemptBreakdown.combo}`],
      ["Sublevel", `+${completion.sublevelBonus}`]
    ];
    breakdownEl.innerHTML = rows.map(([label, value]) =>
      `<div><span>${label}</span><strong>${value}</strong></div>`
    ).join("") + `<div class="lc-breakdown-total"><span>Total</span><strong>${totalScore}</strong></div>`;
  }
  paintScoreDashboard(totalScore);
  const msgEl = document.getElementById("lcMessage");
  const personalBest = hasWon && subLevelId === "1.3" && completion.isNewBest
    ? "🎉 NEW PERSONAL BEST! "
    : "";
  if (msgEl) msgEl.textContent = personalBest + (message || (hasWon ? "Well done! You're building healthy habits for life." : "Keep practicing! You can try again to master this routine."));
  const titleEl = document.getElementById("lcTitle");
  if (titleEl) {
    if (!hasWon) {
      titleEl.textContent = "GAME OVER 💔";
    } else {
      titleEl.textContent = getSubLevelDisplayTitle(subLevelId);
    }
  }
  const trophyEl = document.querySelector("#levelCompleteScreen .lc-trophy i");
  if (trophyEl) {
    trophyEl.className = hasWon ? "bi bi-award-fill" : "bi bi-heartbreak-fill";
  }
  const primaryAction = document.getElementById("lcPrimaryAction");
  if (primaryAction) {
    primaryAction.classList.remove("lc-main-level-unlock");
    if (!hasWon) {
      primaryAction.innerHTML = `<i class="bi bi-arrow-repeat"></i><span>Try Again</span>`;
      primaryAction.onclick = () => selectSubLevel(subLevelId);
    } else if (subLevelId === "1.1" && !AppState.userName.trim()) {
      completionScreen?.classList.add("first-game-onboarding");
      const message = document.getElementById("lcMessage");
      if (message) message.textContent = "Great job! You've completed 1.1.";
      primaryAction.innerHTML = `<i class="bi bi-arrow-right"></i><span>Continue</span>`;
      primaryAction.onclick = continueAfterFirstLevel;
    } else {
      const nextId = subLevelId === "1.1" ? "1.2" : subLevelId === "1.2" ? "1.3" : subLevelId === "1.3" ? "1.4"
        : subLevelId === "2.1" ? "2.2" : subLevelId === "2.2" ? "2.3" : subLevelId === "2.3" ? "2.4"
          : subLevelId === "3.1" ? "3.2" : subLevelId === "3.2" ? "3.3" : subLevelId === "3.3" ? "3.4"
            : subLevelId === "4.1" ? "4.2" : subLevelId === "4.2" ? "4.3" : subLevelId === "4.3" ? "4.4" : "";
      const nextMainLevelId = subLevelId === "1.4" ? 2
        : subLevelId === "2.4" ? 3
          : subLevelId === "3.4" ? 4
            : subLevelId === "4.4" ? 5
              : null;
      primaryAction.innerHTML = nextId
        ? `<i class="bi bi-arrow-right"></i><span>Next Level</span>`
        : nextMainLevelId
          ? `${nextMainLevelId <= 4 ? "" : '<i class="bi bi-unlock"></i>'}<span>Unlock Level ${nextMainLevelId}</span>`
          : `<i class="bi bi-grid"></i><span>Select Level</span>`;
      if (nextMainLevelId >= 2 && nextMainLevelId <= 4) {
        primaryAction.classList.add("lc-main-level-unlock");
      }
      primaryAction.onclick = nextId
        ? () => selectSubLevel(nextId)
        : nextMainLevelId
          ? () => enterLevel(nextMainLevelId)
          : goBackToSubLevels;
    }
  }

  showScreen("levelCompleteScreen");
}

// =====================================================
// 1.1 — ORGAN HEALTH GAME
// =====================================================
let G1_1 = {
  organIndex: 0,
  questionInOrgan: 0,
  organCorrect: 0,
  totalOrgans: 5,
  score: 0,
  lives: 3,
  health: 100,
  combo: 0,
  maxStreak: 0,
  isLocked: false,
  organH: [],
  organU: [],
  qUsedH: [],
  qUsedU: []
};

const QUESTIONS_PER_ORGAN = 2;

function initGame(organCount, subLevelId) {
  cacheDOM();
  resetAttemptBreakdown();
  G1_1.organIndex = 0;
  G1_1.questionInOrgan = 0;
  G1_1.organCorrect = 0;
  G1_1.totalOrgans = organCount || 3;
  G1_1.score = 0;
  G1_1.lives = 3;
  G1_1.health = 100;
  G1_1.combo = 0;
  G1_1.maxStreak = 0;
  G1_1.isLocked = false;

  if (dom.gameLevelBadge) dom.gameLevelBadge.textContent = "🫀";
  buildHealthSegments();
  updateHUD1_1();
  loadOrgan1_1();
}

function buildHealthSegments() {
  if (!dom.healthSegWrap) return;
  dom.healthSegWrap.innerHTML = "";
  for (let i = 0; i < TOTAL_HEALTH_SEGS; i++) {
    const seg = document.createElement("div");
    seg.className = "health-seg active";
    dom.healthSegWrap.appendChild(seg);
  }
}

function updateHealthSegments() {
  if (!dom.healthSegWrap) return;
  const segs = dom.healthSegWrap.querySelectorAll(".health-seg");
  const filled = Math.round((G1_1.health / 100) * TOTAL_HEALTH_SEGS);
  const color = G1_1.health > 60 ? "var(--teal)" : G1_1.health > 30 ? "var(--warning)" : "var(--danger)";
  segs.forEach((s, i) => {
    if (i < filled) {
      s.classList.add("active");
      s.style.background = color;
    } else {
      s.classList.remove("active");
      s.style.background = "";
    }
  });
}

function updateHUD1_1() {
  if (dom.scoreDisplay) dom.scoreDisplay.textContent = G1_1.score;
  paintScoreDashboard(G1_1.score);
  if (dom.livesDisplay) dom.livesDisplay.textContent = G1_1.lives;
  if (dom.gameQLbl) dom.gameQLbl.textContent = `Q ${G1_1.questionInOrgan + 1} / ${QUESTIONS_PER_ORGAN}`;
  syncMobileProgress("gameQLbl");
  updateHealthSegments();
}

function loadOrgan1_1() {
  const organ = organData[G1_1.organIndex];
  G1_1.questionInOrgan = 0;
  G1_1.organCorrect = 0;
  G1_1.qUsedH = [];
  G1_1.qUsedU = [];
  G1_1.organH = [...organ.healthyFoods].sort(() => Math.random() - 0.5);
  G1_1.organU = [...organ.unhealthyFoods].sort(() => Math.random() - 0.5);

  if (dom.organEmoji) {
    dom.organEmoji.textContent = organ.emoji;
  }
  if (dom.organNameHdr) dom.organNameHdr.textContent = organ.organ;
  if (dom.organNameLabel) dom.organNameLabel.textContent = organ.organ;
  if (dom.organDisplay) dom.organDisplay.className = "organ-display state-neutral";

  loadQuestion1_1();
}

function loadQuestion1_1() {
  G1_1.isLocked = false;
  const organ = organData[G1_1.organIndex];
  if (dom.questionText) dom.questionText.textContent = organ.questionTexts[G1_1.questionInOrgan];
  if (dom.gameQLbl) dom.gameQLbl.textContent = `Q ${G1_1.questionInOrgan + 1} / ${QUESTIONS_PER_ORGAN}`;

  const pickH = pickUnused(G1_1.organH, G1_1.qUsedH, 1);
  const pickU = pickUnused(G1_1.organU, G1_1.qUsedU, 3);

  const foods = [
    ...pickH.map(f => ({ ...f, healthy: true })),
    ...pickU.map(f => ({ ...f, healthy: false }))
  ].sort(() => Math.random() - 0.5);

  renderFoods1_1(foods);
}

function pickUnused(pool, usedArr, count) {
  const result = [];
  const usedKeys = new Set(usedArr);
  for (const food of pool) {
    const foodKey = food.id || food.name;
    if (usedKeys.has(foodKey) || result.some(item => (item.id || item.name) === foodKey)) continue;
    result.push(food);
    usedArr.push(foodKey);
    usedKeys.add(foodKey);
    if (result.length === count) break;
  }
  if (result.length < count) {
    for (const food of pool) {
      const foodKey = food.id || food.name;
      if (result.some(item => (item.id || item.name) === foodKey)) continue;
      result.push(food);
      if (result.length === count) break;
    }
  }
  return result;
}

function renderFoods1_1(foods) {
  if (!dom.foodGrid) return;
  dom.foodGrid.innerHTML = "";
  foods.forEach(food => {
    const card = document.createElement("div");
    card.className = "food-card";
    card.innerHTML = `
      <div class="food-emoji">${food.emoji}</div>
      <div class="food-name">${food.name}</div>
    `;
    card.addEventListener("click", e => handleFoodClick1_1(food, e));
    dom.foodGrid.appendChild(card);
  });
}

function handleFoodClick1_1(food, event) {
  if (G1_1.isLocked) return;
  G1_1.isLocked = true;

  const rect = event.currentTarget.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top;
  const organ = organData[G1_1.organIndex];

  if (food.healthy) {
    // HEALTHY CHOICE 
    G1_1.combo += 1;
    G1_1.maxStreak = Math.max(G1_1.maxStreak, G1_1.combo);

    // Combo multiplier
    let gainedPoints = 10;
    let comboMsg = "+10";

    currentAttemptBreakdown.correct += 10;
    if (G1_1.combo === 3) {
      gainedPoints += 5;
      awardAttemptBonus("combo", 5, "COMBO");
      comboMsg = `+${gainedPoints} (COMBO x${G1_1.combo})!`;
      showCombo(`🔥 COMBO x${G1_1.combo}! +${gainedPoints} pts`);
    } else if (G1_1.combo === 5) {
      gainedPoints += 10;
      awardAttemptBonus("combo", 10, "COMBO");
      comboMsg = `+${gainedPoints} (COMBO x${G1_1.combo})!`;
      showCombo(`🔥 COMBO x${G1_1.combo}! +${gainedPoints} pts`);
    }

    G1_1.score += gainedPoints;

    // Recover organ health smoothly
    G1_1.health = Math.min(100, G1_1.health + 10);
    G1_1.organCorrect += 1;

    // Organ happy bounce + glow + happy emojis + sparkles
    showHealthyOrganEffect();

    spawnParticles(true);
    showFloatingScore(comboMsg, true, x, y);
    showFeedbackToast(true, food.message.title, food.message.body);

  } else {
    // UNHEALTHY CHOICE
    G1_1.score = Math.max(0, G1_1.score - 5);
    G1_1.combo = 0;
    G1_1.lives -= 1;
    G1_1.health = Math.max(0, G1_1.health - 20);
    currentAttemptBreakdown.wrong += 5;

    // Organ shrinks + dims + sad/thumbs-down emojis
    showUnhealthyOrganEffect();

    spawnParticles(false);
    showFloatingScore("-5", false, x, y);
    showFeedbackToast(false, food.message.title, food.message.body);
  }

  updateHUD1_1();


  /* =========================================
   ORGAN FEEDBACK EFFECTS
========================================= */

  function clearFeedbackEffects() {
    if (!dom.organDisplay) return;

    dom.organDisplay
      .querySelectorAll(".feedback-emoji, .feedback-sparkle")
      .forEach(el => el.remove());
  }


  /* -----------------------------------------
     HAPPY / HEALTHY EFFECT
  ----------------------------------------- */

  function showHealthyOrganEffect() {

    if (!dom.organDisplay) return;

    clearFeedbackEffects();

    // Happy organ animation
    dom.organDisplay.classList.remove("state-sad");
    dom.organDisplay.classList.add("state-happy");

    // Happy emojis
    const happyEmojis = ["😊", "😄", "💚", "❤️"];

    const positions = [
      ["-75px", "-45px"],
      ["65px", "-50px"],
      ["-80px", "30px"],
      ["70px", "35px"]
    ];

    happyEmojis.forEach((emoji, index) => {

      const el = document.createElement("span");

      el.className = "feedback-emoji";
      el.textContent = emoji;

      el.style.setProperty("--x", positions[index][0]);
      el.style.setProperty("--y", positions[index][1]);

      dom.organDisplay.appendChild(el);
    });


    // Sparkles
    const sparkles = ["✨", "⭐", "✦", "✨", "💫"];

    sparkles.forEach((sparkle, index) => {

      const el = document.createElement("span");

      el.className = "feedback-sparkle";
      el.textContent = sparkle;

      const angle = (index / sparkles.length) * Math.PI * 2;
      const radius = 75;

      el.style.setProperty(
        "--x",
        `${Math.cos(angle) * radius}px`
      );

      el.style.setProperty(
        "--y",
        `${Math.sin(angle) * radius}px`
      );

      el.style.animationDelay = `${index * 0.08}s`;

      dom.organDisplay.appendChild(el);
    });


    // Return to normal after animation
    setTimeout(() => {
      dom.organDisplay.classList.remove("state-happy");
    }, 900);
  }


  /* -----------------------------------------
     SAD / UNHEALTHY EFFECT
  ----------------------------------------- */

  function showUnhealthyOrganEffect() {
    clearFeedbackEffects();

    if (!dom.organDisplay) return;

    clearFeedbackEffects();

    // Sad + shrink + dim
    dom.organDisplay.classList.remove("state-happy");
    dom.organDisplay.classList.remove("state-sad");

    // Force animation restart
    void dom.organDisplay.offsetWidth;

    dom.organDisplay.classList.add("state-sad");


    // Negative emojis
    const sadEmojis = ["👎", "😢", "💔", "👎"];

    const positions = [
      ["-75px", "-45px"],
      ["65px", "-50px"],
      ["-80px", "30px"],
      ["70px", "35px"]
    ];

    sadEmojis.forEach((emoji, index) => {

      const el = document.createElement("span");

      el.className = "feedback-emoji";
      el.textContent = emoji;

      el.style.setProperty("--x", positions[index][0]);
      el.style.setProperty("--y", positions[index][1]);

      el.style.animationDelay = `${index * 0.08}s`;

      dom.organDisplay.appendChild(el);
    });
  }

  // Check Game Over
  if (G1_1.lives <= 0 || G1_1.health <= 0) {
    setTimeout(() => {
      showCommonCompletion("1.1", G1_1.score, G1_1.totalOrgans * 25, G1_1.maxStreak,
        "Organ wellness session ended! You ran out of lives. Practice makes healthy choices second nature.", false);
    }, TOAST_DURATION_MS + 200);
    return;
  }

  setTimeout(() => {
    G1_1.questionInOrgan += 1;

    if (G1_1.questionInOrgan >= QUESTIONS_PER_ORGAN) {
      clearFeedbackEffects();
      showOrganComplete1_1();
    } else {
      // Clear old emojis BEFORE loading the next question
      clearFeedbackEffects();

      // Remove old organ animation
      if (dom.organDisplay) {
        dom.organDisplay.classList.remove(
          "state-happy",
          "state-sad",
          "state-yellow"
        );
      }

      loadQuestion1_1();
    }
  }, TOAST_DURATION_MS + 100);
}

function showOrganComplete1_1() {
  const organ = organData[G1_1.organIndex];
  const success = G1_1.organCorrect >= 2;
  if (dom.ocEmoji) dom.ocEmoji.textContent = organ.emoji;
  if (dom.ocOrganName) dom.ocOrganName.textContent = organ.organ;
  if (dom.ocResult) {
    dom.ocResult.textContent = success
      ? `${G1_1.organCorrect}/${QUESTIONS_PER_ORGAN} correct — excellent organ protection!`
      : `${G1_1.organCorrect}/${QUESTIONS_PER_ORGAN} correct — keep learning!`;
    dom.ocResult.className = `oc-result ${success ? "oc-success" : "oc-warning"}`;
  }
  launchBurst1_1(success);
  showScreen("organCompleteScreen");

  setTimeout(() => {
    G1_1.organIndex += 1;
    if (G1_1.organIndex >= G1_1.totalOrgans) {
      showCommonCompletion("1.1", G1_1.score, G1_1.totalOrgans * 25, G1_1.maxStreak,
        `Outstanding! You fed all ${G1_1.totalOrgans} organs the vital nutrients they need to thrive.`, true);
    } else {
      showScreen("gameScreen");
      loadOrgan1_1();
    }
  }, 2600);
}

function launchBurst1_1(success) {
  if (!dom.burstContainer) return;
  dom.burstContainer.innerHTML = "";
  const pool = success
    ? ["👍", "✅", "🎉", "💪", "⭐", "🌟", "👏", "🏆", "😊", "💚"]
    : ["👎", "😟", "❌", "💭", "📚", "🤔", "😕"];
  for (let i = 0; i < 18; i++) {
    const el = document.createElement("div");
    el.className = "burst-emoji";
    el.textContent = pool[Math.floor(Math.random() * pool.length)];
    el.style.cssText = `
      left:${10 + Math.random() * 80}%;
      top:${10 + Math.random() * 80}%;
      font-size:${22 + Math.random() * 22}px;
      animation-delay:${(Math.random() * 0.6).toFixed(2)}s;
    `;
    dom.burstContainer.appendChild(el);
  }
}

function showCombo(text) {
  const combo = document.querySelector(".screen.active .combo-toast") || dom.comboDisplay;
  if (!combo) return;
  combo.textContent = text;
  combo.classList.add("show");
  const duration = combo.closest(".level3-game-screen") ? 3000 : 2200;
  setTimeout(() => {
    combo.classList.remove("show");
  }, duration);
}

// =====================================================
// 1.2 - MOVING FOOD STREAM
// =====================================================
let streamTimer = null;
let streamFoods = [];
let streamScore = 0;
let streamLives = 3;
let streamSpeed = 2.0;
let streamStreak = 0;
let streamMaxStreak = 0;
let streamSpawnTimer = null;
let streamActive = false;
let streamHealthyCollected = 0;
let streamHealthyMisses = 0;
let streamUnhealthyTapped = 0;
let streamSpeedBoosted = false;
const STREAM_TARGET_HEALTHY = 8;
let streamCharacterBusy = false;
let streamTargetFood = null;
let streamFoodQueue = [];
let streamFoodBag = [];
let streamFoodBagReady = false;
const STREAM_FOOD_OPTIONS = [
  ["Apple", "🍎", true],
  ["Banana", "🍌", true],
  ["Orange", "🍊", true],
  ["Mango", "🥭", true],
  ["Strawberry", "🍓", true],
  ["Broccoli", "🥦", true],
  ["Carrot", "🥕", true],
  ["Spinach", "🥬", true],
  ["Cucumber", "🥒", true],
  ["Tomato", "🍅", true],
  ["Avocado", "🥑", true],
  ["Egg", "🥚", true],
  ["Fish", "🐟", true],
  ["Grilled Chicken", "🍗", false],
  ["Dal", "🥣", true],
  ["Idli", "🥣", true],
  ["Roti", "🫓", true],
  ["Brown Rice", "🍚", true],
  ["Yogurt", "🥛", true],
  ["Almonds", "🥜", true],
  ["Walnuts", "🌰", true],
  ["Salad", "🥗", true],
  ["Oats", "🌾", true],
  ["Burger", "🍔", false],
  ["Fries", "🍟", false],
  ["Pizza", "🍕", false],
  ["Hot Dog", "🌭", false],
  ["Fried Chicken", "🍗", false],
  ["Chips", "🥔", false],
  ["Bhatura", "🫓", false],
  ["Donut", "🍩", false],
  ["Cake", "🍰", false],
  ["Cupcake", "🧁", false],
  ["Cookies", "🍪", false],
  ["Chocolate", "🍫", false],
  ["Candy", "🍬", false],
  ["Ice Cream", "🍦", false],
  ["Soda", "🥤", false],
  ["Lollipop", "🍭", false],
  ["Jalebi", "🥨", false],
  ["Gulab Jamun", "🍬", false],
  ["Fried Dumplings", "🥟", false],
  ["Noodles", "🍜", false]
];

function isMobileStream() {
  return window.matchMedia("(max-width: 768px)").matches;
}

function initLevel1_2() {
  stopFoodStreamGame();
  resetAttemptBreakdown();
  streamScore = 0;
  streamLives = 3;
  streamSpeed = 2.8;
  streamStreak = 0;
  streamMaxStreak = 0;
  streamFoods = [];
  streamHealthyCollected = 0;
  streamHealthyMisses = 0;
  streamUnhealthyTapped = 0;
  streamSpeedBoosted = false;
  streamTargetFood = null;
  streamFoodQueue = [];
  streamFoodBag = [];
  streamFoodBagReady = false;

  const scoreEl = document.getElementById("scoreDisplay1_2");
  if (scoreEl) scoreEl.textContent = "0";
  const livesEl = document.getElementById("streamLivesDisplay");
  if (livesEl) livesEl.textContent = "3";
  const waveLbl = document.getElementById("streamWaveLbl");
  if (waveLbl) waveLbl.textContent = `Healthy: 0/${STREAM_TARGET_HEALTHY}`;
  const targetLbl = document.getElementById("streamHealthyTargetLbl");
  if (targetLbl) targetLbl.textContent = `0 / ${STREAM_TARGET_HEALTHY}`;
  updateStreamLivesHud();

  setManCharacterState("char-idle", "Feed me healthy foods! 😋");
  paintScoreDashboard(0);

  const button = document.getElementById("streamStartBtn");
  if (button) {
    button.style.display = "inline-flex";
    button.innerHTML = `<i class="bi bi-play-fill"></i> Start Food Stream`;
  }
  const layer = document.getElementById("streamItemsLayer");
  if (layer) layer.innerHTML = "";
}

function setManCharacterState(stateClass, speechText, durationMs, onDone) {
  const charEl = document.getElementById("streamManCharacter");
  const bubble = document.getElementById("manSpeechBubble");
  if (charEl) {
    charEl.className = `stream-man ${stateClass}`;
  }
  if (bubble && speechText) {
    bubble.textContent = speechText;
  }
  if (durationMs && durationMs > 0) {
    setTimeout(() => {
      if (streamActive) {
        if (onDone) {
          onDone();
        } else {
          setManCharacterState("char-idle", "Feed me healthy foods! 😋");
        }
      }
    }, durationMs);
  }
}

function startFoodStreamGame() {
  const button = document.getElementById("streamStartBtn");
  if (button) button.style.display = "none";
  streamActive = true;
  streamFoods = [];
  streamFoodBag = [];
  streamFoodBagReady = false;
  const layer = document.getElementById("streamItemsLayer");
  if (layer) layer.innerHTML = "";
  scheduleStreamSpawn();
  cancelAnimationFrame(streamTimer);
  streamTimer = requestAnimationFrame(updateStreamLoop);
}

function stopFoodStreamGame() {
  streamActive = false;
  cancelAnimationFrame(streamTimer);
  clearTimeout(streamSpawnTimer);
  streamCharacterBusy = false;
  streamTargetFood = null;
  streamFoodQueue = [];
  streamFoodBag = [];
  streamFoodBagReady = false;
  const layer = document.getElementById("streamItemsLayer");
  if (layer) layer.innerHTML = "";
  const manCharacter = document.getElementById("streamManCharacter");
  if (manCharacter) {
    manCharacter.classList.remove("auto-feeding");
    manCharacter.style.removeProperty("--feed-x");
    manCharacter.style.removeProperty("--feed-y");
  }
  streamFoods = [];
}

function scheduleStreamSpawn() {
  if (!streamActive) return;
  const interval = Math.max(1000, 2200 - streamHealthyCollected * 130);
  streamSpawnTimer = setTimeout(() => {
    spawnStreamItem();
    scheduleStreamSpawn();
  }, interval);
}

function getStreamFoodPool() {
  return STREAM_FOOD_OPTIONS.map(([name, emoji, healthy]) => ({
    name,
    emoji,
    healthy,
    message: {
      title: healthy ? "Healthy Choice!" : "Enjoy Sometimes",
      body: healthy
        ? `${name} can be part of a varied, balanced diet.`
        : `${name} can be enjoyed sometimes as part of a balanced diet.`
    }
  }));
}

function getNextStreamFood() {
  if (!streamFoodBagReady) {
    streamFoodBag = shuffleArray(getStreamFoodPool());
    streamFoodBagReady = true;
  }

  return streamFoodBag.shift() || null;
}

function spawnStreamItem() {
  const layer = document.getElementById("streamItemsLayer");
  const track = document.getElementById("streamTrack");
  if (!layer || !track) return;

  const food = getNextStreamFood();
  if (!food) {
    const won = streamHealthyCollected >= STREAM_TARGET_HEALTHY;
    finishStreamGame(won ? "You've seen every food in this stream and collected your healthy target!" : "You ran out of stream foods before reaching the target. Try again!", won);
    return;
  }
  const el = document.createElement("div");
  el.className = "stream-food-item";
  el.innerHTML = `<span class="sfi-emoji">${food.emoji}</span><span class="sfi-name">${food.name}</span>`;

  const mobile = isMobileStream();
  const item = {
    el,
    posX: mobile ? 0 : -75,
    posY: mobile
      ? Math.max(10, Math.floor(Math.random() * (track.clientWidth - 85)))
      : Math.max(10, Math.floor(Math.random() * (track.clientHeight - 85))),
    food,
    isDragging: false,
    consumed: false,
    queued: false
  };

  el.style.left = mobile ? `${item.posY}px` : `${item.posX}px`;
  el.style.top = mobile ? `${item.posX}px` : `${item.posY}px`;
  el.addEventListener("pointerdown", event => handleStreamFoodTap(event, item));

  layer.appendChild(el);
  streamFoods.push(item);
}

function updateStreamLivesHud() {
  streamLives = Math.max(0, 3 - Math.max(streamHealthyMisses, streamUnhealthyTapped));
  const livesEl = document.getElementById("streamLivesDisplay");
  if (livesEl) livesEl.textContent = streamLives;
}

function handleStreamFoodTap(event, item) {
  if (!streamActive || item.consumed || item.queued) return;
  event.preventDefault();
  event.stopPropagation();

  item.queued = true;
  streamFoodQueue.push(item);
  item.el.classList.add("queued-food");
  processNextStreamFood();
}

function processNextStreamFood() {
  if (!streamActive || streamCharacterBusy) return;

  while (streamFoodQueue.length > 0) {
    const item = streamFoodQueue.shift();
    if (!item || item.consumed || !streamFoods.includes(item) || !item.el.isConnected) continue;

    const manCharacter = document.getElementById("streamManCharacter");
    const mouth = document.getElementById("manMouthTarget");
    if (!manCharacter || !mouth) return;

    const mobile = isMobileStream();
    const mouthRect = mouth.getBoundingClientRect();
    const foodRect = item.el.getBoundingClientRect();
    const deltaX = foodRect.left + foodRect.width / 2 - (mouthRect.left + mouthRect.width / 2);
    const deltaY = foodRect.top + foodRect.height / 2 - (mouthRect.top + mouthRect.height / 2);

    streamCharacterBusy = true;
    streamTargetFood = item;
    item.el.classList.remove("queued-food");
    item.el.classList.add("being-eaten", "targeted-food");
    manCharacter.classList.add("auto-feeding");
    manCharacter.style.setProperty("--feed-x", mobile ? `${deltaX}px` : "0px");
    manCharacter.style.setProperty("--feed-y", mobile ? "0px" : `${deltaY}px`);
    return;
  }
}

function catchStreamFood(item) {
  if (!streamActive || item.consumed) return;
  streamTargetFood = null;
  item.el.classList.remove("targeted-food", "being-eaten");
  feedStreamFoodToMan(item);

  setTimeout(() => {
    if (!streamActive) return;
    const manCharacter = document.getElementById("streamManCharacter");
    if (manCharacter) {
      manCharacter.style.setProperty("--feed-y", "0px");
      manCharacter.style.setProperty("--feed-x", "0px");
      manCharacter.classList.remove("auto-feeding");
    }
    streamCharacterBusy = false;
    processNextStreamFood();
  }, 1500);
}

function feedStreamFoodToMan(item) {
  if (item.consumed) return;
  item.consumed = true;

  const rect = item.el.getBoundingClientRect();
  item.el.remove();
  const idx = streamFoods.indexOf(item);
  if (idx >= 0) streamFoods.splice(idx, 1);

  if (item.food.healthy) {
    streamScore += 10;
    streamHealthyCollected += 1;
    streamStreak += 1;
    streamMaxStreak = Math.max(streamMaxStreak, streamStreak);
    currentAttemptBreakdown.correct += 10;

    if (streamStreak === 3) {
      streamScore += 5;
      currentAttemptBreakdown.combo += 5;
      showCombo("🔥 COMBO x3! +5 pts");
    } else if (streamStreak === 5) {
      streamScore += 10;
      currentAttemptBreakdown.combo += 10;
      showCombo("🔥 COMBO x5! +10 pts");
    }

    showFloatingScore("+10", true, rect.left, rect.top);
    showFeedbackToast(true, item.food.message.title, item.food.message.body);

    // Eating animation then happy reaction
    setManCharacterState("char-eating", "Nom nom! 😋", 500, () => {
      setManCharacterState("char-happy", "Delicious! +10 💖", 800);
    });

    // Gradually increase movement speed
    if (!streamSpeedBoosted && streamScore >= 20) {
      streamSpeedBoosted = true;
      showCombo("⚡ SPEED BOOST! Keep watching!");
    }

    streamSpeed = streamSpeedBoosted
      ? 3.5 + (streamHealthyCollected * 0.25)
      : 3.0 + (streamHealthyCollected * 0.25);

    document.getElementById("scoreDisplay1_2").textContent = streamScore;
    document.getElementById("streamHealthyTargetLbl").textContent = `${streamHealthyCollected} / ${STREAM_TARGET_HEALTHY}`;
    document.getElementById("streamWaveLbl").textContent = `Healthy: ${streamHealthyCollected}/${STREAM_TARGET_HEALTHY}`;
    paintScoreDashboard(streamScore);

    if (streamHealthyCollected >= STREAM_TARGET_HEALTHY) {
      setManCharacterState("char-happy", "Champion Eater! 🏆", 1200);
      finishStreamGame("Outstanding work! You fed the champion 8 healthy foods directly into his mouth!", true);
    }
  } else {
    // Unhealthy food fed: vomiting reaction, deduct 5 points, then count a strike.
    streamScore = Math.max(0, streamScore - 5);
    streamUnhealthyTapped += 1;
    updateStreamLivesHud();
    streamStreak = 0;
    currentAttemptBreakdown.wrong += 5;

    showFloatingScore("-5", false, rect.left, rect.top);
    showFeedbackToast(false, "Unhealthy Food!", "That food is high in saturated fats or sugars and upset the character's stomach.");

    setManCharacterState("char-vomit", "Yuck! Limit food! -5 🤢", 1100);

    document.getElementById("scoreDisplay1_2").textContent = streamScore;
    paintScoreDashboard(streamScore);

    if (streamUnhealthyTapped >= 3) {
      setManCharacterState("char-vomit", "Too many limit foods! Game over! 🤢", 1200);
      finishStreamGame("You tapped 3 unhealthy foods. Choose nourishing foods to help the champion!", false);
    }
  }
}

function finishStreamGame(message, hasWon = true) {
  stopFoodStreamGame();
  setTimeout(() => showCommonCompletion("1.2", streamScore, 95, streamMaxStreak, message, hasWon), 600);
}

function updateStreamLoop() {
  if (!streamActive) return;
  const track = document.getElementById("streamTrack");
  const mobile = isMobileStream();
  const finishPosition = (track ? (mobile ? track.clientHeight : track.clientWidth) : 600) + 20;

  for (let index = streamFoods.length - 1; index >= 0; index -= 1) {
    const item = streamFoods[index];
    if (item.consumed) {
      streamFoods.splice(index, 1);
      continue;
    }
    const itemFinishPosition = mobile && track
      ? Math.max(0, track.clientHeight - item.el.offsetHeight)
      : finishPosition;
    // Only update position if player isn't actively dragging it
    if (!item.isDragging) {
      item.posX += streamSpeed;
      if (mobile) {
        item.posX = Math.min(item.posX, itemFinishPosition);
        item.el.style.top = `${item.posX}px`;
      } else {
        item.el.style.left = `${item.posX}px`;
      }

      if (streamTargetFood === item) {
        const mouth = document.getElementById("manMouthTarget");
        const mouthRect = mouth ? mouth.getBoundingClientRect() : null;
        const trackRect = track ? track.getBoundingClientRect() : null;
        const mouthPosition = mouthRect && trackRect
          ? (mobile
            ? mouthRect.top + mouthRect.height / 2 - trackRect.top
            : mouthRect.left + mouthRect.width / 2 - trackRect.left)
          : (mobile ? track.clientHeight - 58 : track.clientWidth - 58);
        const itemHalfSize = mobile ? item.el.offsetHeight / 2 : item.el.offsetWidth / 2;
        if (item.posX + itemHalfSize >= mouthPosition) {
          catchStreamFood(item);
          continue;
        }
      }

      if (item.queued && streamTargetFood !== item) {
        const mouth = document.getElementById("manMouthTarget");
        const mouthRect = mouth ? mouth.getBoundingClientRect() : null;
        const trackRect = track ? track.getBoundingClientRect() : null;
        const mouthPosition = mouthRect && trackRect
          ? (mobile
            ? mouthRect.top + mouthRect.height / 2 - trackRect.top
            : mouthRect.left + mouthRect.width / 2 - trackRect.left)
          : (mobile ? track.clientHeight - 58 : track.clientWidth - 58);
        const itemHalfSize = mobile ? item.el.offsetHeight / 2 : item.el.offsetWidth / 2;
        if (item.posX + itemHalfSize >= mouthPosition) {
          item.posX = mouthPosition - itemHalfSize;
          if (mobile) {
            item.el.style.top = `${item.posX}px`;
          } else {
            item.el.style.left = `${item.posX}px`;
          }
          continue;
        }
      }

      if (item.posX >= itemFinishPosition) {
        const missedRect = item.el.getBoundingClientRect();
        item.el.remove();
        streamFoods.splice(index, 1);
        streamFoodQueue = streamFoodQueue.filter(queuedItem => queuedItem !== item);
        item.queued = false;
        if (item.food.healthy) {
          streamHealthyMisses += 1;
          updateStreamLivesHud();
          showFloatingScore("💨 Missed!", false, missedRect.left, missedRect.top);
          showFeedbackToast(false, "Healthy Food Missed!", `You missed ${item.food.name}. Catch ${3 - streamHealthyMisses} more healthy chances.`);
          setManCharacterState("char-sad", "I missed it! 😟", 700);
          if (streamHealthyMisses >= 3) {
            finishStreamGame("You missed 3 healthy foods. Watch the stream carefully and try again!", false);
          }
        }
        if (streamTargetFood === item) {
          streamTargetFood = null;
          streamCharacterBusy = false;
          processNextStreamFood();
        }
      }
    }
  }
  streamTimer = requestAnimationFrame(updateStreamLoop);
}

// =====================================================
// 1.3 — BUILD A HEALTHY PLATE
// One meal-question at a time. The plate starts empty in
// the middle; foods sit in a ring around it and tapping a
// food adds/removes it from the plate (name only, no
// vegetable/fruit/etc. category is shown).
// =====================================================
let SL3 = {
  cuisine: "Asian",
  selected: [],
  questionIndex: 0,
  mealQuestions: [],
  score: 0,
  isLocked: false,
  streak: 0,
  maxStreak: 0
};
let sl3SummaryTimer = null;

function initLevel1_3() {
  resetAttemptBreakdown();
  SL3.selected = [];
  SL3.questionIndex = 0;
  SL3.mealQuestions = [];
  SL3.score = 0;
  SL3.isLocked = false;
  SL3.streak = 0;
  SL3.maxStreak = 0;
  clearTimeout(sl3SummaryTimer);

  const scoreEl = document.getElementById("scoreDisplay1_3");
  if (scoreEl) scoreEl.textContent = "0";
  paintScoreDashboard(0);

  // Show cuisine preference selection view initially
  openCuisineSelector();
}

function openCuisineSelector() {
  const selectView = document.getElementById("sl3CuisineSelectView");
  const plateView = document.getElementById("sl3PlateView");
  const cuisineGrid = document.querySelector("#sl3CuisineSelectView .sl3-cuisine-grid");
  const dataError = document.getElementById("sl3DataError");
  if (selectView) selectView.style.display = "flex";
  if (plateView) plateView.style.display = "none";
  document.getElementById("screen1_3")?.classList.add("sl3-cuisine-open");
  if (cuisineGrid) cuisineGrid.style.display = cuisineFoodsLoadError ? "none" : "";
  if (dataError) dataError.hidden = !cuisineFoodsLoadError;

  const progLbl = document.getElementById("sl3ProgressLbl");
  if (progLbl) progLbl.textContent = "Preference";
  syncMobileProgress("sl3ProgressLbl");

  if (window.PenguinCompanion && typeof window.PenguinCompanion.popupAndSpeak === "function") {
    window.PenguinCompanion.popupAndSpeak("Choose your cuisine preference! Then let's build healthy meals together! 🍱", "wave", 5000);
  }
}

function chooseCuisine(cuisine) {
  SL3.cuisine = cuisine;
  SL3.questionIndex = 0;
  const selectView = document.getElementById("sl3CuisineSelectView");
  const plateView = document.getElementById("sl3PlateView");
  if (selectView) selectView.style.display = "none";
  if (plateView) plateView.style.display = "block";
  document.getElementById("screen1_3")?.classList.remove("sl3-cuisine-open");

  const cuisineLbl = document.getElementById("sl3CurrentCuisineLbl");
  if (cuisineLbl) cuisineLbl.textContent = cuisine;
  const progLbl = document.getElementById("sl3ProgressLbl");
  if (progLbl) progLbl.textContent = cuisine;
  syncMobileProgress("sl3ProgressLbl");

  if (window.PenguinCompanion && typeof window.PenguinCompanion.popupAndSpeak === "function") {
    window.PenguinCompanion.popupAndSpeak(`Great choice! Now tap or drag healthy foods onto your ${cuisine} plate!`, "happyBounce", 4200);
  }

  loadPlateForCuisine();
}

function loadPlateForCuisine() {
  SL3.selected = [];
  SL3.isLocked = false;

  const summaryCard = document.getElementById("sl3SummaryCard");
  if (summaryCard) summaryCard.style.display = "none";

  document.getElementById("sl3PlateDropZone")?.classList.remove("plate-broken");
  document.querySelector("#sl3RingWrap .sl3-plate")?.classList.remove("plate-break");

  SL3.mealQuestions = buildCuisineMealQuestions(SL3.cuisine);
  const question = SL3.mealQuestions[SL3.questionIndex];
  const questionText = document.getElementById("sl3QuestionText");
  if (questionText) questionText.textContent = question ? question.question : "Build a breakfast that gives you energy for the morning!";
  const progLbl = document.getElementById("sl3ProgressLbl");
  if (progLbl) progLbl.textContent = `${SL3.cuisine} ${SL3.questionIndex + 1}/3`;
  syncMobileProgress("sl3ProgressLbl");

  const foods = question ? question.foods : [];

  renderFoodRing(foods);
  renderPlateItems();
  updatePlateNutritionHud();
}

function buildCuisineMealQuestions(cuisine) {
  const foods = (cuisineFoods && cuisineFoods[cuisine]) ? cuisineFoods[cuisine] : [];
  const mealQuestions = [
    { mealType: "breakfast", question: "Build a breakfast that gives you energy for the morning!" },
    { mealType: "snacks", question: "Feeling hungry between meals? Build a smart snack!" },
    { mealType: "lunch", question: "Your lunch plate is ready to fill. Which foods belong on it?" }
  ];

  return mealQuestions.map(({ mealType, question }) => {
    const mealFoods = foods.filter(food => food.mealType === mealType);
    const healthyFoods = mealFoods.filter(food => food.healthy);
    const lessHealthyFoods = mealFoods.filter(food => !food.healthy);
    const mixedFoods = [];

    for (let index = 0; index < Math.max(healthyFoods.length, lessHealthyFoods.length); index++) {
      if (healthyFoods[index]) mixedFoods.push(healthyFoods[index]);
      if (lessHealthyFoods[index]) mixedFoods.push(lessHealthyFoods[index]);
    }

    return { question, foods: mixedFoods };
  });
}

function renderFoodRing(foods) {
  const wrap = document.getElementById("sl3RingWrap");
  if (!wrap) return;
  wrap.querySelectorAll(".sl3-food-item").forEach(el => el.remove());

  const total = foods.length;
  const radius = 40; // percent from center
  foods.forEach((food, i) => {
    const angle = (i * (360 / total) - 90) * (Math.PI / 180);
    const left = 50 + radius * Math.cos(angle);
    const top = 50 + radius * Math.sin(angle);

    const item = document.createElement("div");
    item.className = "sl3-food-item";
    item.dataset.foodId = String(food.id);
    item.style.left = left + "%";
    item.style.top = top + "%";
    item.style.setProperty("--food-delay", `${i * 0.14}s`);
    item.draggable = true;
    item.innerHTML = `
      <span class="fi-emoji">${food.emoji}</span>
      <span class="fi-name">${food.name}</span>
    `;
    item.addEventListener("click", () => togglePlateFoodQ(food, item));
    item.addEventListener("dragstart", e => handleSl3DragStart(e, food, item));
    item.addEventListener("dragend", () => item.classList.remove("dragging"));
    wrap.appendChild(item);
  });
}

// Drag & drop onto plate
let sl3DragFood = null;
let sl3DragEl = null;

function handleSl3DragStart(event, food, itemEl) {
  if (SL3.isLocked) { event.preventDefault(); return; }
  sl3DragFood = food;
  sl3DragEl = itemEl;
  event.dataTransfer.setData("text/plain", food.id);
  event.dataTransfer.effectAllowed = "move";
  itemEl.classList.add("dragging");
}

function handleSl3PlateDragOver(event) {
  event.preventDefault();
  const zone = document.getElementById("sl3PlateDropZone");
  if (zone) zone.classList.add("drag-over");
}

function handleSl3PlateDragLeave(event) {
  const zone = document.getElementById("sl3PlateDropZone");
  if (zone) zone.classList.remove("drag-over");
}

function handleSl3PlateDrop(event) {
  event.preventDefault();
  const zone = document.getElementById("sl3PlateDropZone");
  if (zone) zone.classList.remove("drag-over");

  const food = sl3DragFood;
  const itemEl = sl3DragEl;
  sl3DragFood = null;
  sl3DragEl = null;
  if (itemEl) itemEl.classList.remove("dragging");
  if (!food || SL3.isLocked) return;

  const alreadyOn = SL3.selected.some(f => f.id === food.id);
  if (!alreadyOn) {
    SL3.selected.push(food);
    if (itemEl) itemEl.classList.add("selected");
    renderPlateItems();
    updatePlateNutritionHud();
  }
}

function togglePlateFoodQ(food, itemEl) {
  if (SL3.isLocked) return;
  const idx = SL3.selected.findIndex(f => f.id === food.id);
  if (idx >= 0) {
    SL3.selected.splice(idx, 1);
    if (itemEl) itemEl.classList.remove("selected");
  } else {
    SL3.selected.push(food);
    if (itemEl) itemEl.classList.add("selected");
  }
  renderPlateItems();
  updatePlateNutritionHud();
}

function updatePlateNutritionHud() {
  const total = SL3.selected.length;
  const healthyCount = SL3.selected.filter(f => f.healthy).length;
  const pct = total > 0 ? ((healthyCount / total) * 100).toFixed(1) : "0";

  let cal = 0, pro = 0, carbs = 0, fat = 0, fib = 0, sugar = 0;
  SL3.selected.forEach(f => {
    cal += (f.calories || 0);
    pro += (f.protein || 0);
    carbs += (f.carbs || 0);
    fat += (f.fat || 0);
    fib += (f.fiber || 0);
    sugar += (f.sugar || 0);
  });

  const pctEl = document.getElementById("nutriHealthyPct");
  if (pctEl) {
    pctEl.textContent = `${pct}%`;
    pctEl.style.color = Number(pct) >= 70 ? "var(--teal)" : (Number(pct) >= 40 ? "var(--warning)" : "var(--danger)");
  }
  const calEl = document.getElementById("nutriCal");
  if (calEl) calEl.textContent = `${Math.round(cal)} kcal`;
  const proEl = document.getElementById("nutriProtein");
  if (proEl) proEl.textContent = `${pro.toFixed(1)} g`;
  const carbsEl = document.getElementById("nutriCarbs");
  if (carbsEl) carbsEl.textContent = `${carbs.toFixed(1)} g`;
  const fatEl = document.getElementById("nutriFat");
  if (fatEl) fatEl.textContent = `${fat.toFixed(1)} g`;
  const fibEl = document.getElementById("nutriFiber");
  if (fibEl) fibEl.textContent = `${fib.toFixed(1)} g`;

  const countEl = document.getElementById("sl3SelectedCount");
  if (countEl) countEl.textContent = total;
}

function renderPlateItems() {
  const plateItems = document.getElementById("sl3PlateItems");
  if (!plateItems) return;

  if (SL3.selected.length === 0) {
    plateItems.innerHTML = `<span class="sl3-plate-placeholder">Tap or drag foods here</span>`;
    return;
  }

  plateItems.innerHTML = SL3.selected.map(food =>
    `<span class="sl3-plate-chip" title="${food.name}">${food.emoji}</span>`
  ).join("");
}

function spawnPlateShards(plateEl) {
  if (!plateEl) return;
  const layer = document.createElement("div");
  layer.className = "plate-shard-layer";

  const shardCount = 6;
  for (let i = 0; i < shardCount; i++) {
    const shard = document.createElement("div");
    shard.className = "plate-shard";
    const angle = (i * (360 / shardCount)) + (Math.random() * 18 - 9);
    const distance = 70 + Math.random() * 50;
    const tx = Math.cos(angle * Math.PI / 180) * distance;
    const ty = Math.sin(angle * Math.PI / 180) * distance;
    shard.style.setProperty("--shard-r0", `${angle}deg`);
    shard.style.setProperty("--shard-r1", `${angle + (Math.random() > 0.5 ? 1 : -1) * (140 + Math.random() * 120)}deg`);
    shard.style.setProperty("--shard-tx", `${tx}px`);
    shard.style.setProperty("--shard-ty", `${ty}px`);
    shard.style.setProperty("--shard-duration", `${0.65 + Math.random() * 0.35}s`);
    shard.style.setProperty("--shard-delay", `${Math.random() * 0.1}s`);
    layer.appendChild(shard);
  }

  const crackCount = 4;
  for (let i = 0; i < crackCount; i++) {
    const crack = document.createElement("div");
    crack.className = "plate-crack-line";
    crack.style.setProperty("--crack-r", `${(i * (360 / crackCount)) + Math.random() * 20}deg`);
    crack.style.setProperty("--crack-delay", `${i * 0.03}s`);
    layer.appendChild(crack);
  }

  plateEl.appendChild(layer);
  setTimeout(() => layer.remove(), 1100);
}

function resetPlateSelection() {
  if (SL3.isLocked) return;
  SL3.selected = [];
  document.querySelectorAll("#sl3RingWrap .sl3-food-item.selected").forEach(el => el.classList.remove("selected"));
  renderPlateItems();
  updatePlateNutritionHud();
}

function submitPlateAnswer() {
  if (SL3.isLocked) return;
  if (SL3.selected.length === 0) {
    showFeedbackToast(false, "Empty Plate!", "Tap a few foods around the plate before confirming your choice.");
    return;
  }
  SL3.isLocked = true;

  const healthyPicked = SL3.selected.filter(f => f.healthy).length;
  const unhealthyPicked = SL3.selected.filter(f => !f.healthy).length;
  const totalPicked = SL3.selected.length;
  const healthyPct = ((healthyPicked / totalPicked) * 100).toFixed(1);

  const plateZone = document.getElementById("sl3PlateDropZone");
  const plate = document.querySelector("#sl3RingWrap .sl3-plate");

  // ONLY break the plate if player chooses completely unhealthy foods (healthyPicked === 0 && unhealthyPicked > 0)
  // If 2 healthy + 1 less-healthy, the plate remains intact!
  const isCompletelyUnhealthy = (healthyPicked === 0 && unhealthyPicked > 0);
  if (isCompletelyUnhealthy) {
    if (plateZone) plateZone.classList.add("plate-broken");
    if (plate) plate.classList.add("plate-break");
    spawnPlateShards(plate);
  }

  SL3.selected.forEach(food => {
    const points = food.healthy ? 10 : -5;
    SL3.score += points;
    if (food.healthy) {
      currentAttemptBreakdown.correct += points;
    } else {
      currentAttemptBreakdown.wrong += Math.abs(points);
    }
    showPlateItemScoreFeedback(food);
  });

  if (healthyPicked >= 3) {
    SL3.streak += 1;
    SL3.maxStreak = Math.max(SL3.maxStreak, SL3.streak);
    showCombo("🔥 BALANCED COMBO!");
  }

  const scoreEl = document.getElementById("scoreDisplay1_3");
  if (scoreEl) scoreEl.textContent = SL3.score;
  paintScoreDashboard(SL3.score);

  if (window.PenguinCompanion) {
    if (isCompletelyUnhealthy) {
      const msg = "This plate is full of unhealthy choices! Try rebuilding your meal with fresh vegetables, whole grains, and lean proteins! 🥦💡";
      if (typeof window.PenguinCompanion.popupAndSpeak === "function") {
        window.PenguinCompanion.popupAndSpeak(msg, "encouragement", 5000);
      } else if (typeof window.PenguinCompanion.onAnswerSelected === "function") {
        window.PenguinCompanion.onAnswerSelected(false, "Unhealthy Choices", msg);
      }
    } else if (unhealthyPicked > 0) {
      const msg = `Good meal overall with ${healthyPct}% healthy choices, but keep in mind: treats and processed foods should only be eaten in moderation! 🍎⚠️`;
      if (typeof window.PenguinCompanion.popupAndSpeak === "function") {
        window.PenguinCompanion.popupAndSpeak(msg, "happyBounce", 5000);
      } else if (typeof window.PenguinCompanion.onAnswerSelected === "function") {
        window.PenguinCompanion.onAnswerSelected(true, "Good Choice with Caution", msg);
      }
    } else {
      const msg = "Outstanding healthy choices! 100% wholesome foods to keep your body energized and organs thriving! 🥗✨";
      if (typeof window.PenguinCompanion.popupAndSpeak === "function") {
        window.PenguinCompanion.popupAndSpeak(msg, "happyBounce", 5000);
      } else if (typeof window.PenguinCompanion.onAnswerSelected === "function") {
        window.PenguinCompanion.onAnswerSelected(true, "Outstanding Meal!", msg);
      }
    }
  }

  // Prepare Educational Summary
  let eduFeedback = "";
  if (isCompletelyUnhealthy) {
    eduFeedback = "Plate broken! All your choices were less-healthy foods. A nutritious plate should be built around wholesome grains, vegetables, and lean protein.";
  } else if (unhealthyPicked > 0) {
    eduFeedback = `Good balance! Most of your choices were healthy (${healthyPct}%). Remember: less-healthy treats should be eaten only in moderation.`;
  } else {
    eduFeedback = "Outstanding balance! 100% of your choices were nourishing whole foods, delivering essential macro and micronutrients.";
  }

  // Calculate aggregate nutrients
  let totCal = 0, totPro = 0, totCarb = 0, totFat = 0, totFib = 0;
  SL3.selected.forEach(f => {
    totCal += (f.calories || 0);
    totPro += (f.protein || 0);
    totCarb += (f.carbs || 0);
    totFat += (f.fat || 0);
    totFib += (f.fiber || 0);
  });

  // Render Summary Card
  const metricsWrap = document.getElementById("sl3SummaryMetrics");
  if (metricsWrap) {
    metricsWrap.innerHTML = `
      <div class="summary-metric">
        <span class="sm-label">Healthy Choices</span>
        <strong class="sm-value" style="color:${Number(healthyPct) >= 70 ? 'var(--teal)' : (Number(healthyPct) >= 40 ? 'var(--warning)' : 'var(--danger)')}">${healthyPct}%</strong>
      </div>
      <div class="summary-metric">
        <span class="sm-label">Calories</span>
        <strong class="sm-value">${Math.round(totCal)} kcal</strong>
      </div>
      <div class="summary-metric">
        <span class="sm-label">Protein</span>
        <strong class="sm-value">${totPro.toFixed(1)} g</strong>
      </div>
      <div class="summary-metric">
        <span class="sm-label">Carbs</span>
        <strong class="sm-value">${totCarb.toFixed(1)} g</strong>
      </div>
      <div class="summary-metric">
        <span class="sm-label">Fat</span>
        <strong class="sm-value">${totFat.toFixed(1)} g</strong>
      </div>
      <div class="summary-metric">
        <span class="sm-label">Fibre</span>
        <strong class="sm-value">${totFib.toFixed(1)} g</strong>
      </div>
    `;
  }
  const summaryTitle = document.getElementById("sl3SummaryTitle");
  if (summaryTitle) {
    const mealName = ["Breakfast", "Snacks", "Lunch"][SL3.questionIndex];
    summaryTitle.textContent = isCompletelyUnhealthy ? `${mealName} Choice Needs a Rethink` : `${SL3.cuisine} ${mealName} Nutrition Summary`;
  }
  const summaryText = document.getElementById("sl3SummaryText");
  if (summaryText) {
    summaryText.textContent = eduFeedback;
  }
  const summaryCard = document.getElementById("sl3SummaryCard");
  if (summaryCard) {
    summaryCard.style.display = "none";
    clearTimeout(sl3SummaryTimer);
    setTimeout(() => {
      summaryCard.style.display = "flex";
      sl3SummaryTimer = setTimeout(handlePlateSummaryContinue, 5000);
    }, 3200);
  }
}

function showPlateItemScoreFeedback(food) {
  const foodItem = Array.from(document.querySelectorAll("#sl3RingWrap .sl3-food-item"))
    .find(item => item.dataset.foodId === String(food.id));
  if (!foodItem) return;

  const rect = foodItem.getBoundingClientRect();
  const indicator = document.createElement("span");
  indicator.className = `sl3-score-float ${food.healthy ? "is-positive" : "is-negative"}`;
  indicator.textContent = food.healthy ? "+10 POINTS" : "-5 POINTS";
  indicator.setAttribute("aria-hidden", "true");
  indicator.style.left = `${rect.left + rect.width / 2}px`;
  indicator.style.top = `${Math.max(12, rect.top - 8)}px`;
  document.body.appendChild(indicator);
  window.setTimeout(() => indicator.remove(), 1400);
}

function handlePlateSummaryContinue() {
  clearTimeout(sl3SummaryTimer);
  const summaryCard = document.getElementById("sl3SummaryCard");
  if (summaryCard) summaryCard.style.display = "none";

  if (SL3.questionIndex < 2) {
    SL3.questionIndex += 1;
    loadPlateForCuisine();
    return;
  }

  const maxScore = SL3.mealQuestions.reduce(
    (total, meal) => total + meal.foods.filter(food => food.healthy).length * 10,
    0
  );
  showCommonCompletion("1.3", SL3.score, maxScore, SL3.maxStreak,
    "You made thoughtful breakfast, snack, and lunch choices for your cuisine preference!");
}

// =====================================================
// 1.4 - HEALTH DECISIONS
// Each situation shows ONE illustrated cartoon scene for context
// (a custom flat-vector character — never an emoji), a question,
// and THREE plain, neutral answer cards (left / right / centre)
// in randomised order — no colour hinting toward the right answer.
// =====================================================

// Hand-drawn flat-vector scenes (no emoji, no photos). Reused
// character proportions across scenes for a consistent cartoon
// style: round head, rounded torso, simple limbs.
const DECISION_SCENE_SVGS = {
  diabetes: `
<svg viewBox="0 0 320 190" xmlns="http://www.w3.org/2000/svg" class="decision-scene-svg">
  <rect width="320" height="120" fill="#BFE3F5"/>
  <rect y="120" width="320" height="70" fill="#B7DDBB"/>
  <circle cx="272" cy="34" r="20" fill="#F7C948"/>
  <path d="M0 150 Q80 120 160 148 T320 140 V190 H0 Z" fill="#CBE9C6"/>
  <g opacity=".9">
    <circle cx="48" cy="96" r="20" fill="#5FA867"/>
    <rect x="44" y="112" width="8" height="26" fill="#8A5A34"/>
    <circle cx="284" cy="102" r="16" fill="#5FA867"/>
    <rect x="280" y="115" width="7" height="22" fill="#8A5A34"/>
  </g>
  <g transform="translate(150,96)">
    <ellipse cx="0" cy="82" rx="30" ry="6" fill="#0B1F3A" opacity=".1"/>
    <path d="M-10 46 L-22 78" stroke="#16305A" stroke-width="8" stroke-linecap="round"/>
    <path d="M12 46 L20 80" stroke="#16305A" stroke-width="8" stroke-linecap="round"/>
    <path d="M-13 0 L-24 22" stroke="#F4C89B" stroke-width="7" stroke-linecap="round"/>
    <path d="M13 0 L26 18" stroke="#F4C89B" stroke-width="7" stroke-linecap="round"/>
    <rect x="-16" y="-6" width="32" height="46" rx="14" fill="#18A878"/>
    <circle cx="0" cy="-26" r="15" fill="#F4C89B"/>
    <path d="M-14 -30 Q0 -46 14 -30 L14 -34 Q0 -42 -14 -34 Z" fill="#241408"/>
    <circle cx="-5" cy="-27" r="1.6" fill="#0B1F3A"/>
    <circle cx="5" cy="-27" r="1.6" fill="#0B1F3A"/>
    <path d="M-5 -19 Q0 -16 5 -19" stroke="#0B1F3A" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  </g>
</svg>`,

  pregnancy: `
<svg viewBox="0 0 320 190" xmlns="http://www.w3.org/2000/svg" class="decision-scene-svg">
  <rect width="320" height="190" fill="#FBF0E4"/>
  <rect y="150" width="320" height="40" fill="#E9D3B0"/>
  <ellipse cx="176" cy="150" rx="92" ry="14" fill="#F4E3C8"/>
  <rect x="150" y="150" width="10" height="30" fill="#D8BD93"/>
  <rect x="196" y="150" width="10" height="30" fill="#D8BD93"/>
  <ellipse cx="140" cy="140" rx="16" ry="10" fill="#7FBF83"/>
  <ellipse cx="176" cy="136" rx="13" ry="9" fill="#F2A65A"/>
  <ellipse cx="210" cy="141" rx="15" ry="9" fill="#EFD9A6"/>
  <g transform="translate(96,70)">
    <ellipse cx="0" cy="108" rx="34" ry="7" fill="#0B1F3A" opacity=".08"/>
    <path d="M-18 40 Q-24 66 -14 96" stroke="#C97B72" stroke-width="10" stroke-linecap="round" fill="none"/>
    <path d="M18 40 Q26 62 30 84" stroke="#C97B72" stroke-width="10" stroke-linecap="round" fill="none"/>
    <ellipse cx="4" cy="46" rx="26" ry="24" fill="#E28B82"/>
    <path d="M-22 8 Q0 -14 22 8 L26 40 Q0 58 -26 40 Z" fill="#D97267"/>
    <circle cx="0" cy="-16" r="17" fill="#F4C89B"/>
    <path d="M-17 -20 Q0 -40 17 -20 Q19 -2 14 8 Q17 -16 0 -22 Q-16 -16 -13 8 Q-19 -2 -17 -20Z" fill="#2E1810"/>
    <circle cx="-6" cy="-16" r="1.7" fill="#0B1F3A"/>
    <circle cx="6" cy="-16" r="1.7" fill="#0B1F3A"/>
    <path d="M-6 -7 Q0 -4 6 -7" stroke="#0B1F3A" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  </g>
</svg>`,

  bp: `
<svg viewBox="0 0 320 190" xmlns="http://www.w3.org/2000/svg" class="decision-scene-svg">
  <rect width="320" height="120" fill="#CFEAF7"/>
  <rect y="120" width="320" height="70" fill="#9ED2A3"/>
  <circle cx="46" cy="30" r="16" fill="#FFFFFF" opacity=".8"/>
  <circle cx="66" cy="30" r="20" fill="#FFFFFF" opacity=".8"/>
  <circle cx="88" cy="32" r="14" fill="#FFFFFF" opacity=".8"/>
  <g>
    <rect x="228" y="130" width="70" height="8" rx="3" fill="#8A5A34"/>
    <rect x="234" y="138" width="6" height="20" fill="#6B4225"/>
    <rect x="286" y="138" width="6" height="20" fill="#6B4225"/>
  </g>
  <circle cx="30" cy="112" r="17" fill="#5FA867"/>
  <rect x="26" y="126" width="7" height="24" fill="#8A5A34"/>
  <g transform="translate(150,96) rotate(-6)">
    <ellipse cx="0" cy="82" rx="30" ry="6" fill="#0B1F3A" opacity=".1"/>
    <path d="M-12 46 L-26 74" stroke="#16305A" stroke-width="8" stroke-linecap="round"/>
    <path d="M14 46 L26 80" stroke="#16305A" stroke-width="8" stroke-linecap="round"/>
    <path d="M-15 0 L-30 -8" stroke="#F4C89B" stroke-width="7" stroke-linecap="round"/>
    <path d="M15 0 L30 14" stroke="#F4C89B" stroke-width="7" stroke-linecap="round"/>
    <rect x="-16" y="-6" width="32" height="46" rx="14" fill="#F2A65A"/>
    <circle cx="0" cy="-26" r="15" fill="#F4C89B"/>
    <path d="M-14 -30 Q0 -44 14 -30 L14 -35 Q0 -41 -14 -35 Z" fill="#241408"/>
    <circle cx="-5" cy="-27" r="1.6" fill="#0B1F3A"/>
    <circle cx="5" cy="-27" r="1.6" fill="#0B1F3A"/>
    <path d="M-5 -19 Q0 -16 5 -19" stroke="#0B1F3A" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  </g>
</svg>`,

  baby: `
<svg viewBox="0 0 320 190" xmlns="http://www.w3.org/2000/svg" class="decision-scene-svg">
  <rect width="320" height="190" fill="#FBF0E4"/>
  <rect y="150" width="320" height="40" fill="#E9D3B0"/>
  <!-- table -->
  <ellipse cx="180" cy="150" rx="100" ry="14" fill="#F4E3C8"/>
  <rect x="150" y="150" width="10" height="28" fill="#D8BD93"/>
  <rect x="200" y="150" width="10" height="28" fill="#D8BD93"/>
  <ellipse cx="176" cy="140" rx="16" ry="10" fill="#F2A65A"/>
  <ellipse cx="176" cy="136" rx="11" ry="6" fill="#7FBF83"/>
  <!-- caregiver -->
  <g transform="translate(96,76)">
    <ellipse cx="0" cy="100" rx="32" ry="6" fill="#0B1F3A" opacity=".08"/>
    <path d="M-14 42 L-24 74" stroke="#16305A" stroke-width="9" stroke-linecap="round"/>
    <path d="M16 42 L26 74" stroke="#16305A" stroke-width="9" stroke-linecap="round"/>
    <rect x="-18" y="-4" width="36" height="48" rx="15" fill="#18A878"/>
    <circle cx="0" cy="-24" r="16" fill="#F4C89B"/>
    <path d="M-15 -28 Q0 -44 15 -28 L15 -32 Q0 -39 -15 -32 Z" fill="#241408"/>
    <circle cx="-5" cy="-24" r="1.7" fill="#0B1F3A"/>
    <circle cx="5" cy="-24" r="1.7" fill="#0B1F3A"/>
    <path d="M-5 -16 Q0 -13 5 -16" stroke="#0B1F3A" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  </g>
  <!-- highchair (scene furniture only, not an answer option) -->
  <g transform="translate(228,70)">
    <rect x="-24" y="34" width="48" height="10" rx="4" fill="#D9A25C"/>
    <rect x="-18" y="44" width="8" height="40" fill="#C08847"/>
    <rect x="10" y="44" width="8" height="40" fill="#C08847"/>
    <ellipse cx="0" cy="88" rx="30" ry="6" fill="#0B1F3A" opacity=".08"/>
    <!-- baby -->
    <path d="M-9 22 L-15 34" stroke="#F4C89B" stroke-width="6" stroke-linecap="round"/>
    <path d="M9 22 L15 34" stroke="#F4C89B" stroke-width="6" stroke-linecap="round"/>
    <rect x="-13" y="4" width="26" height="26" rx="11" fill="#F2A65A"/>
    <path d="M-14 10 Q0 -2 14 10 L11 18 Q0 10 -11 18 Z" fill="#fff"/>
    <circle cx="0" cy="-10" r="13" fill="#F7D3AE"/>
    <path d="M-11 -16 Q0 -26 11 -16 Q11 -20 0 -22 Q-11 -20 -11 -16Z" fill="#2E1810"/>
    <circle cx="-4" cy="-10" r="1.4" fill="#0B1F3A"/>
    <circle cx="4" cy="-10" r="1.4" fill="#0B1F3A"/>
    <path d="M-4 -3 Q0 -1 4 -3" stroke="#0B1F3A" stroke-width="1.3" fill="none" stroke-linecap="round"/>
  </g>
</svg>`
};

// Cartoon scenes for each option across all 4 situations
const OPTION_CARTOON_SVGS = {
  // Scenario 1: Diabetes
  diabetes_stop: `
    <svg viewBox="0 0 120 70" xmlns="http://www.w3.org/2000/svg">
      <rect width="120" height="70" fill="#FDF3F2" rx="8"/>
      <g transform="translate(60, 35)">
        <rect x="-12" y="-18" width="24" height="34" rx="4" fill="#E85D5D"/>
        <rect x="-8" y="-24" width="16" height="8" rx="2" fill="#FFFFFF"/>
        <path d="M-6 -2 L6 -2" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
        <circle cx="14" cy="10" r="14" fill="#D32F2F"/>
        <path d="M7 3 L21 17 M21 3 L7 17" stroke="#FFF" stroke-width="3.5" stroke-linecap="round"/>
      </g>
    </svg>`,

  diabetes_dose: `
    <svg viewBox="0 0 120 70" xmlns="http://www.w3.org/2000/svg">
      <rect width="120" height="70" fill="#FFF8F0" rx="8"/>
      <g transform="translate(60, 35)">
        <ellipse cx="-16" cy="4" rx="10" ry="6" fill="#F2A65A" transform="rotate(-25 -16 4)"/>
        <ellipse cx="14" cy="-4" rx="10" ry="6" fill="#9B59B6" transform="rotate(35 14 -4)"/>
        <circle cx="0" cy="14" r="6" fill="#E85D5D"/>
        <path d="M-8 -14 Q0 -22 8 -14" stroke="#D97267" stroke-width="2.5" stroke-dasharray="2,2" fill="none"/>
        <text x="0" y="-10" font-size="16" font-weight="900" fill="#D97267" text-anchor="middle">?</text>
      </g>
    </svg>`,

  diabetes_doctor: `
    <svg viewBox="0 0 120 70" xmlns="http://www.w3.org/2000/svg">
      <rect width="120" height="70" fill="#EDF7F4" rx="8"/>
      <g transform="translate(60, 35)">
        <rect x="-18" y="-4" width="36" height="36" rx="8" fill="#FFFFFF" stroke="#0E6B4B" stroke-width="1.5"/>
        <path d="M-10 6 Q0 18 10 6" stroke="#18A878" stroke-width="2.5" fill="none"/>
        <circle cx="0" cy="-16" r="12" fill="#FFDFBA"/>
        <path d="M-10 -20 Q0 -28 10 -20 Q8 -25 0 -25 Q-8 -25 -10 -20 Z" fill="#3D2314"/>
        <circle cx="-4" cy="-16" r="1.5" fill="#1C2D42"/>
        <circle cx="4" cy="-16" r="1.5" fill="#1C2D42"/>
        <path d="M-3 -10 Q0 -7 3 -10" stroke="#C88E5E" stroke-width="1.5" fill="none"/>
        <circle cx="20" cy="8" r="10" fill="#18A878"/>
        <path d="M16 8 L19 11 L25 5" stroke="#FFF" stroke-width="2" stroke-linecap="round" fill="none"/>
      </g>
    </svg>`,

  // Scenario 2: Pregnancy
  pregnancy_likes: `
    <svg viewBox="0 0 120 70" xmlns="http://www.w3.org/2000/svg">
      <rect width="120" height="70" fill="#FFF0F5" rx="8"/>
      <g transform="translate(60, 35)">
        <rect x="-16" y="-24" width="32" height="48" rx="5" fill="#2C3E50"/>
        <rect x="-13" y="-19" width="26" height="38" rx="2" fill="#FFFFFF"/>
        <path d="M-4 -8 C-7 -12 -12 -8 -12 -5 C-12 0 -4 4 0 8 C4 4 12 0 12 -5 C12 -8 7 -12 4 -8 C2 -6 -2 -6 -4 -8 Z" fill="#E85D5D"/>
        <text x="0" y="14" font-size="8" font-weight="900" fill="#E85D5D" text-anchor="middle">99k ❤️</text>
      </g>
    </svg>`,

  pregnancy_easy: `
    <svg viewBox="0 0 120 70" xmlns="http://www.w3.org/2000/svg">
      <rect width="120" height="70" fill="#F6F7F9" rx="8"/>
      <g transform="translate(60, 35)">
        <circle cx="0" cy="-14" r="11" fill="#FFDFBA"/>
        <path d="M-9 -17 Q0 -24 9 -17" fill="#3D2314"/>
        <circle cx="-3" cy="-14" r="1.3" fill="#1C2D42"/>
        <circle cx="3" cy="-14" r="1.3" fill="#1C2D42"/>
        <path d="M-3 -8 L3 -8" stroke="#0B1F3A" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M-18 4 L-8 0 L8 0 L18 4" stroke="#F4C89B" stroke-width="5" stroke-linecap="round" fill="none"/>
        <rect x="-8" y="0" width="16" height="24" rx="4" fill="#95A5A6"/>
      </g>
    </svg>`,

  pregnancy_doctor: `
    <svg viewBox="0 0 120 70" xmlns="http://www.w3.org/2000/svg">
      <rect width="120" height="70" fill="#EDF7F4" rx="8"/>
      <g transform="translate(60, 35)">
        <rect x="-24" y="-18" width="22" height="34" rx="3" fill="#FFFFFF" stroke="#0E6B4B" stroke-width="1.5"/>
        <rect x="-18" y="-22" width="10" height="5" rx="1.5" fill="#0E6B4B"/>
        <path d="M-19 -8 L-7 -8 M-19 -2 L-9 -2 M-19 4 L-11 4" stroke="#BDC3C7" stroke-width="2" stroke-linecap="round"/>
        <circle cx="16" cy="-14" r="11" fill="#FFDFBA"/>
        <rect x="5" y="-1" width="22" height="25" rx="6" fill="#18A878"/>
        <path d="M12 7 Q16 16 20 7" stroke="#FFFFFF" stroke-width="2" fill="none"/>
      </g>
    </svg>`,

  // Scenario 3: High BP
  bp_walk: `
    <svg viewBox="0 0 120 70" xmlns="http://www.w3.org/2000/svg">
      <rect width="120" height="70" fill="#E8F8F5" rx="8"/>
      <circle cx="102" cy="18" r="9" fill="#F7C948"/>
      <ellipse cx="20" cy="30" rx="14" ry="18" fill="#5FA867" opacity="0.6"/>
      <rect x="18" y="44" width="4" height="12" fill="#8A5A34"/>
      <path d="M0 64 Q60 52 120 62 L120 70 L0 70 Z" fill="#D5E8D4"/>
      <g transform="translate(62, 34)">
        <circle cx="0" cy="-18" r="8" fill="#FFDFBA"/>
        <rect x="-7" y="-8" width="14" height="20" rx="5" fill="#18A878"/>
        <path d="M-4 12 L-10 24 M4 12 L10 22" stroke="#16305A" stroke-width="4" stroke-linecap="round"/>
        <path d="M-6 -4 L-12 6 M6 -4 L12 2" stroke="#FFDFBA" stroke-width="3" stroke-linecap="round"/>
      </g>
    </svg>`,

  bp_rest: `
    <svg viewBox="0 0 120 70" xmlns="http://www.w3.org/2000/svg">
      <rect width="120" height="70" fill="#FFF5EB" rx="8"/>
      <g transform="translate(60, 36)">
        <rect x="-38" y="4" width="76" height="18" rx="6" fill="#D9A25C"/>
        <rect x="-42" y="-6" width="14" height="26" rx="4" fill="#C08847"/>
        <rect x="28" y="-6" width="14" height="26" rx="4" fill="#C08847"/>
        <ellipse cx="-16" cy="4" rx="8" ry="7" fill="#FFDFBA"/>
        <path d="M-8 6 Q10 4 24 8" stroke="#4A90E2" stroke-width="9" stroke-linecap="round"/>
        <text x="8" y="-12" font-size="10" font-weight="900" fill="#9B59B6">Z</text>
        <text x="18" y="-18" font-size="12" font-weight="900" fill="#9B59B6">z</text>
      </g>
    </svg>`,

  bp_salty: `
    <svg viewBox="0 0 120 70" xmlns="http://www.w3.org/2000/svg">
      <rect width="120" height="70" fill="#FDF3E7" rx="8"/>
      <g transform="translate(60, 35)">
        <path d="M-22 -18 L-14 20 L8 20 L16 -18 Z" fill="#E85D5D"/>
        <path d="M-22 -18 L16 -18 L13 -22 L-19 -22 Z" fill="#D32F2F"/>
        <rect x="18" y="-8" width="14" height="22" rx="3" fill="#BDC3C7"/>
        <rect x="21" y="-12" width="8" height="4" rx="1" fill="#7F8C8D"/>
        <circle cx="-4" cy="-2" r="1.5" fill="#FFF"/>
        <circle cx="2" cy="4" r="1.5" fill="#FFF"/>
        <circle cx="24" cy="18" r="1.5" fill="#7F8C8D"/>
        <circle cx="28" cy="22" r="1.5" fill="#7F8C8D"/>
      </g>
    </svg>`,

  // Scenario 4: Baby
  baby_soft: `
    <svg viewBox="0 0 120 70" xmlns="http://www.w3.org/2000/svg">
      <rect width="120" height="70" fill="#FFF9E6" rx="8"/>
      <g transform="translate(60, 36)">
        <path d="M-24 -4 Q-24 20 0 20 Q24 20 24 -4 Z" fill="#F7C948"/>
        <ellipse cx="0" cy="-4" rx="24" ry="7" fill="#F2A65A"/>
        <ellipse cx="0" cy="-4" rx="20" ry="5" fill="#FFA500"/>
        <path d="M-6 -12 Q-4 -18 -6 -22 M4 -10 Q6 -16 4 -20" stroke="#F2A65A" stroke-width="2" stroke-linecap="round" fill="none"/>
        <path d="M8 8 L28 -14 Q32 -18 28 -20 Q24 -18 20 -14 L6 6" fill="#18A878"/>
      </g>
    </svg>`,

  baby_nuts: `
    <svg viewBox="0 0 120 70" xmlns="http://www.w3.org/2000/svg">
      <rect width="120" height="70" fill="#FDF2E9" rx="8"/>
      <g transform="translate(60, 35)">
        <ellipse cx="-14" cy="4" rx="12" ry="8" fill="#A0522D" transform="rotate(-20 -14 4)"/>
        <circle cx="12" cy="6" r="10" fill="#8B4513"/>
        <path d="M0 -22 L14 4 L-14 4 Z" fill="#E85D5D"/>
        <text x="0" y="0" font-size="16" font-weight="900" fill="#FFFFFF" text-anchor="middle">!</text>
      </g>
    </svg>`,

  baby_rawveg: `
    <svg viewBox="0 0 120 70" xmlns="http://www.w3.org/2000/svg">
      <rect width="120" height="70" fill="#FFF0E6" rx="8"/>
      <g transform="translate(60, 35)">
        <path d="M-22 14 L18 -16 L24 -8 L-14 18 Z" fill="#FF7F00"/>
        <path d="M22 -14 L30 -22 M24 -10 L34 -14 M20 -16 L26 -24" stroke="#27AE60" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M-2 -3 L2 2 L-1 6" stroke="#990000" stroke-width="2" stroke-linecap="round" fill="none"/>
        <path d="M-18 -18 L-8 0 L-28 0 Z" fill="#E85D5D"/>
        <text x="-18" y="-3" font-size="12" font-weight="900" fill="#FFFFFF" text-anchor="middle">!</text>
      </g>
    </svg>`
};

const healthDecisionScenarios = [
  {
    id: "diabetes",
    title: "Diabetes",
    scene: "diabetes",
    situation: "Rahul feels better today and is thinking about changing his diabetes treatment on his own. What should he do?",
    note: "People with diabetes should follow their healthcare professional's treatment advice and should not change medication on their own.",
    options: [
      {
        label: "Stop his treatment",
        sceneSvgKey: "diabetes_stop",
        correct: false,
        wrongExplanation: "Stopping diabetes medication abruptly causes acute blood sugar spikes and can rapidly trigger serious diabetic complications."
      },
      {
        label: "Change the dose himself",
        sceneSvgKey: "diabetes_dose",
        correct: false,
        wrongExplanation: "Self-adjusting insulin or oral antidiabetic dosages without medical guidance poses a severe risk of hypoglycemia or uncontrolled hyperglycemia."
      },
      {
        label: "Follow his healthcare professional's advice",
        sceneSvgKey: "diabetes_doctor",
        correct: true
      }
    ]
  },

  {
    id: "pregnancy",
    title: "Pregnancy",
    scene: "pregnancy",
    situation: "Meera finds two different pregnancy-health recommendations online that contradict each other. What is the best next step?",
    note: "Health information online can vary. Check reliable medical sources or ask a healthcare professional for appropriate guidance.",
    options: [
      {
        label: "Choose the one with more social-media likes",
        sceneSvgKey: "pregnancy_likes",
        correct: false,
        wrongExplanation: "Social media likes do not represent verified medical safety. Unverified health advice during pregnancy can be dangerous for both mother and child."
      },
      {
        label: "Follow whichever recommendation sounds easier",
        sceneSvgKey: "pregnancy_easy",
        correct: false,
        wrongExplanation: "Personal convenience should never replace clinical validity when making maternal and fetal health choices."
      },
      {
        label: "Check a reliable medical source or ask her healthcare professional",
        sceneSvgKey: "pregnancy_doctor",
        correct: true
      }
    ]
  },

  {
    id: "bp",
    title: "High Blood Pressure",
    scene: "bp",
    situation: "Ravi has high blood pressure and wants to make a healthier lifestyle choice. What should he choose?",
    note: "Suitable physical activity and healthier lifestyle choices can support overall health. Follow an individual plan from a healthcare professional.",
    options: [
      {
        label: "Go for a walk or do appropriate physical activity",
        sceneSvgKey: "bp_walk",
        correct: true
      },
      {
        label: "Sit and take rest all day",
        sceneSvgKey: "bp_rest",
        correct: false,
        wrongExplanation: "Complete physical inactivity weakens cardiovascular fitness and contributes to chronic high blood pressure."
      },
      {
        label: "Eat salty snacks",
        sceneSvgKey: "bp_salty",
        correct: false,
        wrongExplanation: "High-sodium foods cause fluid retention in the bloodstream, directly spiking arterial blood pressure."
      }
    ]
  },

  {
    id: "baby",
    title: "8-Month-Old Baby",
    scene: "baby",
    situation: "An 8-month-old baby is ready for complementary foods. Which is an appropriate choice?",
    note: "At around 6 months, babies can begin complementary foods. Foods should have an age-appropriate texture and be prepared safely.",
    options: [
      {
        label: "Soft, mashed or otherwise age-appropriate food",
        sceneSvgKey: "baby_soft",
        correct: true
      },
      {
        label: "Whole nuts",
        sceneSvgKey: "baby_nuts",
        correct: false,
        wrongExplanation: "Whole nuts are hard and spherical, creating an extreme choking hazard for infants."
      },
      {
        label: "Hard raw vegetables",
        sceneSvgKey: "baby_rawveg",
        correct: false,
        wrongExplanation: "Hard raw vegetables cannot be masticated safely by an 8-month-old baby and are a severe choking danger."
      }
    ]
  }
];

let decisionIndex = 0;
let decisionScore = 0;
let decisionCorrect = 0;
let decisionStreak = 0;
let decisionMaxStreak = 0;
let decisionLocked = false;
let decisionShuffledOptions = [];

function shuffleArray(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function initLevel1_4() {
  resetAttemptBreakdown();
  decisionIndex = 0;
  decisionScore = 0;
  decisionCorrect = 0;
  decisionStreak = 0;
  decisionMaxStreak = 0;
  decisionLocked = false;

  const gameOverCard = document.getElementById("decisionGameOverCard");
  if (gameOverCard) gameOverCard.style.display = "none";

  paintScoreDashboard(0);
  renderHealthDecision();
}

function renderHealthDecision() {
  const scenario = healthDecisionScenarios[decisionIndex];
  decisionLocked = false;

  document.getElementById("decisionTitle").textContent = scenario.title;
  document.getElementById("decisionSituation").textContent = scenario.situation;

  const sceneCard = document.getElementById("decisionSceneCard");
  if (sceneCard) sceneCard.innerHTML = DECISION_SCENE_SVGS[scenario.scene] || "";

  document.getElementById("decisionProgressLbl").textContent = `Situation ${decisionIndex + 1}/4`;
  document.getElementById("decisionFeedback").textContent = "Select the option card that best supports the situation.";
  document.getElementById("decisionFeedback").className = "decision-feedback";
  syncMobileProgress("decisionProgressLbl");

  // Shuffle options so the correct answer is not always in the same position
  decisionShuffledOptions = shuffleArray(scenario.options);

  const wrap = document.getElementById("decisionOptions");
  wrap.innerHTML = decisionShuffledOptions.map((opt, index) => `
    <button class="decision-opt" type="button" data-opt-index="${index}">
      <span class="opt-result-badge" aria-hidden="true"></span>
      <div class="opt-cartoon-scene">
        ${OPTION_CARTOON_SVGS[opt.sceneSvgKey] || ""}
      </div>
      <span class="opt-label">${opt.label}</span>
    </button>
  `).join("");

  wrap.querySelectorAll(".decision-opt").forEach(button => {
    button.addEventListener("click", () => answerHealthDecision(Number(button.dataset.optIndex)));
  });
  paintScoreDashboard(decisionScore);
}

function answerHealthDecision(optIndex) {
  if (decisionLocked) return;
  decisionLocked = true;
  const scenario = healthDecisionScenarios[decisionIndex];
  const option = decisionShuffledOptions[optIndex];
  const feedback = document.getElementById("decisionFeedback");
  const buttons = document.querySelectorAll(".decision-opt");
  buttons.forEach(button => button.disabled = true);
  buttons[optIndex].classList.add(option.correct ? "opt-correct" : "opt-wrong");

  if (option.correct) {
    decisionScore += 10;
    decisionCorrect += 1;
    decisionStreak += 1;
    decisionMaxStreak = Math.max(decisionMaxStreak, decisionStreak);
    currentAttemptBreakdown.correct += 10;

    if (decisionStreak === 3) {
      decisionScore += 5;
      currentAttemptBreakdown.combo += 5;
      awardAttemptBonus("combo", 5, "COMBO");
      showCombo(`🔥 COMBO x${decisionStreak}! +5 pts`);
    } else if (decisionStreak === 4) {
      decisionScore += 10;
      currentAttemptBreakdown.combo += 10;
      awardAttemptBonus("combo", 10, "COMBO");
      showCombo(`🔥 COMBO x${decisionStreak}! +10 pts`);
    }

    feedback.textContent = "Appropriate choice!";
    feedback.className = "decision-feedback decision-feedback-good";
    showFeedbackToast(true, scenario.title, scenario.note);
    paintScoreDashboard(decisionScore);

    setTimeout(() => {
      decisionIndex += 1;
      if (decisionIndex >= healthDecisionScenarios.length) {
        showCommonCompletion("1.4", decisionScore, 55, decisionMaxStreak,
          "You learned how everyday health decisions can vary depending on age, condition and situation.");
      } else {
        renderHealthDecision();
      }
    }, TOAST_DURATION_MS + 200);
  } else {
    // WRONG ANSWER MUST END THE GAME IMMEDIATELY!
    // Do NOT continue to next question.
    // Do NOT increase question number.
    decisionStreak = 0;
    currentAttemptBreakdown.wrong += 5;
    feedback.textContent = "Unsuitable choice selected.";
    feedback.className = "decision-feedback decision-feedback-think";
    paintScoreDashboard(decisionScore);
    showFeedbackToast(false, "Unsuitable Choice", option.wrongExplanation || "This option is not appropriate for this situation.");

    setTimeout(() => {
      const gameOverCard = document.getElementById("decisionGameOverCard");
      if (gameOverCard) {
        document.getElementById("dgScore").textContent = decisionScore;
        document.getElementById("dgCorrectCount").textContent = `${decisionCorrect} / 4`;
        document.getElementById("dgExplanation").textContent = option.wrongExplanation || "This option is not appropriate for this situation.";
        gameOverCard.style.display = "flex";
      }
    }, 700);
  }
}

window.shareWhatsApp = window.shareWhatsApp || function () {
  const score = document.getElementById("lcScore")?.textContent || "0";
  window.open(`https://wa.me/?text=${encodeURIComponent(`I completed the Healthy Body Challenge with ${score} points! Can you beat me?\n\nPlay games at Medindia: ${location.origin}${location.pathname}`)}`, "_blank");
};
window.shareTwitter = window.shareTwitter || function () {
  const score = document.getElementById("lcScore")?.textContent || "0";
  window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(`I completed the Healthy Body Challenge with ${score} points! Can you beat me?\n\nPlay games at Medindia: ${location.origin}${location.pathname}`)}`, "_blank");
};
window.shareFacebook = window.shareFacebook || function () {
  window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`, "_blank");
};
window.shareMessage = window.shareMessage || function () {
  const score = document.getElementById("lcScore")?.textContent || "0";
  const text = `I completed the Healthy Body Challenge with ${score} points! Can you beat me?\n\nPlay games at Medindia: ${location.origin}${location.pathname}`;
  if (navigator.share) navigator.share({ title: "Healthy Body Challenge", text });
  else navigator.clipboard?.writeText(text);
};

// =====================================================
// LEVEL 2.1 - ORGAN PLACEMENT
// =====================================================
let organArtInstance = 0;
const ORGAN_ART = {
  bone: id => `<svg viewBox="0 0 200 170" aria-hidden="true"><defs><linearGradient id="${id}-bone" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff1ca"/><stop offset="55%" stop-color="#efd39c"/><stop offset="100%" stop-color="#dcb978"/></linearGradient></defs><path d="M55 92C43 90 35 83 28 73C21 63 10 64 5 76C0 88 6 102 23 110C7 119 2 132 8 144C14 158 31 160 42 150C49 144 53 133 61 127C69 122 82 123 100 123C118 123 131 122 139 127C147 133 151 144 158 150C170 160 187 158 193 144C199 132 194 119 177 110C194 102 200 88 195 76C190 64 179 63 172 73C165 83 157 90 145 92C134 95 118 94 100 94C82 94 66 95 55 92Z" fill="#806744" opacity=".22" transform="translate(3 5)"/><path d="M55 92C43 90 35 83 28 73C21 63 10 64 5 76C0 88 6 102 23 110C7 119 2 132 8 144C14 158 31 160 42 150C49 144 53 133 61 127C69 122 82 123 100 123C118 123 131 122 139 127C147 133 151 144 158 150C170 160 187 158 193 144C199 132 194 119 177 110C194 102 200 88 195 76C190 64 179 63 172 73C165 83 157 90 145 92C134 95 118 94 100 94C82 94 66 95 55 92Z" fill="url(#${id}-bone)" stroke="#8a704b" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="22" cy="77" rx="7" ry="4" transform="rotate(-38 22 77)" fill="#fff8e6" opacity=".78"/><ellipse cx="174" cy="77" rx="7" ry="4" transform="rotate(-38 174 77)" fill="#fff8e6" opacity=".72"/><path d="M67 100C91 102 111 102 133 101M66 107C91 109 111 109 134 108" fill="none" stroke="#dfc18e" stroke-width="2" stroke-linecap="round" opacity=".68"/></svg>`,
  brain: id => `<svg viewBox="0 0 160 140" aria-hidden="true"><defs><radialGradient id="${id}-brain" cx="38%" cy="28%" r="78%"><stop stop-color="#ffd9ce"/><stop offset=".52" stop-color="#eea393"/><stop offset="1" stop-color="#a94450"/></radialGradient><linearGradient id="${id}-fold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffe5da"/><stop offset="1" stop-color="#c86669"/></linearGradient></defs><path d="M76 123c-7 7-21 5-22-7-16 4-27-8-23-21C12 85 15 66 25 58 14 43 25 24 41 24 41 8 60 3 73 14 88 1 107 7 112 22 130 18 144 34 137 49 150 60 145 79 134 85 143 101 131 118 114 115 106 131 88 133 76 123Z" fill="#903e49" opacity=".25" transform="translate(3 5)"/><path d="M76 120c-7 7-21 5-22-7-16 4-27-8-23-21C12 82 15 63 25 55 14 40 25 21 41 21 41 5 60 0 73 11 88-2 107 4 112 19 130 15 144 31 137 46 150 57 145 76 134 82 143 98 131 115 114 112 106 128 88 130 76 120Z" fill="url(#${id}-brain)" stroke="#9c4652" stroke-width="3"/><path d="M78 17v99M77 37c-8-13-22-13-26-3-11-2-17 10-9 17-10 8-5 22 6 23-6 12 5 22 15 17 3 12 11 15 15 9m1-63c9-13 22-10 25-1 12-1 17 11 8 18 11 8 5 21-6 23 6 12-5 21-15 16-3 12-10 15-13 9" fill="none" stroke="url(#${id}-fold)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 47c4-7 10-9 17-6m-8 31c6-3 11-1 14 4m-15 20c6-5 12-5 17-1m45-49c-5-6-11-7-16-3m19 34c-6-3-11-1-14 4m14 17c-7-5-12-4-16 0" fill="none" stroke="#ffe1d5" stroke-width="3" stroke-linecap="round" opacity=".85"/><path d="M68 119v12q0 5 6 5h10q6 0 6-5v-12" fill="#b95659" stroke="#8f3b47" stroke-width="3"/></svg>`,
  heart: id => `<svg viewBox="0 0 160 150" aria-hidden="true"><defs><radialGradient id="${id}-heart" cx="35%" cy="28%" r="76%"><stop stop-color="#ff9d91"/><stop offset=".44" stop-color="#ed4d4e"/><stop offset="1" stop-color="#981d35"/></radialGradient><linearGradient id="${id}-artery" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff8b83"/><stop offset="1" stop-color="#a6293a"/></linearGradient></defs><path d="M72 43C68 24 68 8 76 6c8-2 10 14 9 34m10 1c0-18 10-32 19-29 9 3 2 21-8 35M56 52C49 37 39 25 32 31c-7 6 3 19 15 30" fill="none" stroke="#87263a" stroke-width="14" stroke-linecap="round"/><path d="M73 43C68 23 69 9 76 7m20 35c0-17 10-30 18-28" fill="none" stroke="url(#${id}-artery)" stroke-width="9" stroke-linecap="round"/><path d="M80 136C65 123 28 100 27 68 26 45 44 34 59 41c9 4 15 13 21 22 8-17 21-29 37-25 19 5 23 25 14 45-10 21-34 41-51 53Z" fill="#761e34" opacity=".25" transform="translate(4 5)"/><path d="M80 132C65 119 28 96 27 64 26 41 44 30 59 37c9 4 15 13 21 22 8-17 21-29 37-25 19 5 23 25 14 45-10 21-34 41-51 53Z" fill="url(#${id}-heart)" stroke="#8c243a" stroke-width="3"/><path d="M39 61c2-12 12-17 22-12m-9 61c-8-12-12-24-10-34m37 4c-1 14-7 28-15 39m29-48c13-13 25-13 33-5" fill="none" stroke="#ffb0a1" stroke-width="4" stroke-linecap="round" opacity=".78"/><path d="M77 91c-12 4-18 14-20 25m27-32c11-7 18-7 26-4m-39 18 4 19" fill="none" stroke="#b52e43" stroke-width="4" stroke-linecap="round"/><path d="M56 53c7 4 14 13 19 24" fill="none" stroke="#ffdad0" stroke-width="3" stroke-linecap="round" opacity=".72"/><path d="M114 14c8-2 12 3 11 10m-48-9c-1 6 0 13 2 19" fill="none" stroke="#ffd0c2" stroke-width="3" stroke-linecap="round"/></svg>`,
  lungs: id => `<svg viewBox="0 0 160 150" aria-hidden="true"><defs><radialGradient id="${id}-lung" cx="35%" cy="30%" r="78%"><stop stop-color="#ffb0ad"/><stop offset=".52" stop-color="#ee727d"/><stop offset="1" stop-color="#a5334d"/></radialGradient><linearGradient id="${id}-tube" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#ffd3be"/><stop offset=".5" stop-color="#ed9f92"/><stop offset="1" stop-color="#a94d5b"/></linearGradient></defs><path d="M77 11v45c-8 3-15 9-21 17-10-18-19-29-29-26-14 4-20 28-20 49 0 28 12 43 31 42 20-1 32-16 35-38V11Zm6 0v45c8 3 15 9 21 17 10-18 19-29 29-26 14 4 20 28 20 49 0 28-12 43-31 42-20-1-32-16-35-38V11Z" fill="#802a43" opacity=".23" transform="translate(3 5)"/><path d="M77 9v45c-8 3-15 9-21 17-10-18-19-29-29-26-14 4-20 28-20 49 0 28 12 43 31 42 20-1 32-16 35-38V9Zm6 0v45c8 3 15 9 21 17 10-18 19-29 29-26 14 4 20 28 20 49 0 28-12 43-31 42-20-1-32-16-35-38V9Z" fill="url(#${id}-lung)" stroke="#96364e" stroke-width="3" stroke-linejoin="round"/><path d="M77 13v49M83 13v49" stroke="url(#${id}-tube)" stroke-width="8" stroke-linecap="round"/><path d="M80 57 59 76m21-19 21 19m-21-19V89m-21-13-14-15m14 15-4 22m25-22 15-15m-15 15 5 24" fill="none" stroke="#be4d61" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 91c1-17 6-29 15-34m-14 50c4 15 13 22 25 21m101-37c-1-17-6-29-15-34m14 50c-4 15-13 22-25 21" fill="none" stroke="#ffc6bf" stroke-width="4" stroke-linecap="round" opacity=".82"/><path d="M78 21v27m4-27v27" stroke="#ffe1d1" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/></svg>`,
  liver: id => `<svg viewBox="0 0 160 140" aria-hidden="true"><defs><radialGradient id="${id}-liver" cx="36%" cy="24%" r="82%"><stop stop-color="#e9a16f"/><stop offset=".55" stop-color="#b96858"/><stop offset="1" stop-color="#783e49"/></radialGradient></defs><path d="M22 57c10-22 33-35 62-35 18 0 29 7 44 6 12-1 18 5 13 16-4 10-7 17-10 27-5 18-19 34-39 39-22 6-35-5-51-5-18 0-32-8-31-22 0-10 6-19 12-26Z" fill="#733944" opacity=".24" transform="translate(3 5)"/><path d="M22 53c10-22 33-35 62-35 18 0 29 7 44 6 12-1 18 5 13 16-4 10-7 17-10 27-5 18-19 34-39 39-22 6-35-5-51-5-18 0-32-8-31-22 0-10 6-19 12-26Z" fill="url(#${id}-liver)" stroke="#783e49" stroke-width="3"/><path d="M83 20c-4 15-5 28-3 42 2 13 7 25 13 36m-68-48c12 5 27 8 43 8 16 0 28-5 39-14" fill="none" stroke="#f3c09a" stroke-width="4" stroke-linecap="round" opacity=".76"/><path d="M29 57c13-13 31-20 51-20m33 34c-7 12-17 20-30 24" fill="none" stroke="#a65552" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>`,
  stomach: id => `<svg viewBox="0 0 160 150" aria-hidden="true"><defs><radialGradient id="${id}-stomach" cx="34%" cy="27%" r="82%"><stop stop-color="#ffe0a4"/><stop offset=".48" stop-color="#efa85f"/><stop offset="1" stop-color="#a94e46"/></radialGradient><linearGradient id="${id}-stomach-hi" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff0c6"/><stop offset="1" stop-color="#f0ba72"/></linearGradient></defs><path d="M64 10c-3 22-3 35 9 44 9 7 26 9 35 22 18 28 4 56-21 63-24 7-52-6-57-30-5-23 9-37 20-47 7-7 8-18 8-35V10c0-11 8-13 14-13" fill="#874342" opacity=".25" transform="translate(4 5)"/><path d="M61 8c-3 22-3 35 9 44 9 7 26 9 35 22 18 28 4 56-21 63-24 7-52-6-57-30-5-23 9-37 20-47 7-7 8-18 8-35V8c0-11 8-13 14-13" fill="url(#${id}-stomach)" stroke="#a15445" stroke-width="4" stroke-linejoin="round"/><path d="M62 14c-1 15-1 28 4 36m8 11c14 7 28 11 35 25 8 17 1 34-13 42" fill="none" stroke="url(#${id}-stomach-hi)" stroke-width="7" stroke-linecap="round" opacity=".9"/><path d="M42 73c-13 12-18 29-11 43 4 8 10 14 19 17m49-57c-5 9-12 14-22 17" fill="none" stroke="#c16f52" stroke-width="4" stroke-linecap="round" opacity=".62"/><path d="M54 7c0 6 2 11 8 13m18 43c12 5 20 12 24 21" fill="none" stroke="#fff1c5" stroke-width="3" stroke-linecap="round" opacity=".72"/><path d="M107 115c8 8 10 17 8 25" fill="none" stroke="#b45d4c" stroke-width="8" stroke-linecap="round"/></svg>`,
  'small-intestine': id => `<svg viewBox="0 0 160 140" aria-hidden="true"><defs><radialGradient id="${id}-small" cx="35%" cy="24%" r="85%"><stop stop-color="#ffd0a6"/><stop offset=".5" stop-color="#ed9675"/><stop offset="1" stop-color="#a94f52"/></radialGradient></defs><path d="M40 17h80q14 0 14 12t-14 12H48q-13 0-13 12t13 12h66q14 0 14 12t-14 12H47q-13 0-13 12t13 12h72" fill="none" stroke="#8f4149" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 14h80q14 0 14 12t-14 12H48q-13 0-13 12t13 12h66q14 0 14 12t-14 12H47q-13 0-13 12t13 12h72" fill="none" stroke="url(#${id}-small)" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/><path d="M43 16h74m-67 37h60m-62 37h61m-61 36h65" fill="none" stroke="#ffe0bc" stroke-width="3" stroke-linecap="round" opacity=".86"/><path d="M49 30h66m-65 36h55m-56 36h56" fill="none" stroke="#bf6a61" stroke-width="2" stroke-linecap="round" opacity=".68"/><path d="M36 13c-7 2-9 10-6 16m100 21c8 0 12 7 10 13m-99 26c-8 1-11 8-8 14" fill="none" stroke="#fff0d4" stroke-width="4" stroke-linecap="round"/></svg>`,
  'large-intestine': id => `<svg viewBox="0 0 160 140" aria-hidden="true"><defs><radialGradient id="${id}-large" cx="34%" cy="22%" r="87%"><stop stop-color="#ffd0a0"/><stop offset=".48" stop-color="#e98769"/><stop offset="1" stop-color="#9f4148"/></radialGradient></defs><path d="M47 27H31v80h98V27h-17v47H47Z" fill="none" stroke="#863944" stroke-width="27" stroke-linecap="round" stroke-linejoin="round"/><path d="M47 24H31v80h98V24h-17v47H47Z" fill="none" stroke="url(#${id}-large)" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 22v8m18-8v8m19-8v8m19-8v8m20-8v8M25 42h10m-10 19h10m-10 19h10m-10 19h10m107-76h-10m10 19h-10m10 19h-10m10 19h-10m-74 41c5-7 11-7 16 0 5 6 11 6 16 0 5-6 11-6 16 0 5 6 11 6 16 0" fill="none" stroke="#ffd8b1" stroke-width="4" stroke-linecap="round"/><path d="M43 29v64m72-62v34" fill="none" stroke="#b85654" stroke-width="3" opacity=".72"/></svg>`,
  kidneys: id => `<svg viewBox="0 0 160 140" aria-hidden="true"><defs><radialGradient id="${id}-kidney" cx="32%" cy="26%" r="80%"><stop stop-color="#f6b18e"/><stop offset=".5" stop-color="#c76255"/><stop offset="1" stop-color="#702f45"/></radialGradient><linearGradient id="${id}-vessel" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#ee5b51"/><stop offset="1" stop-color="#9e2942"/></linearGradient></defs><path d="M78 20v42m0 0-22 17m22-17 23 17" fill="none" stroke="#96334a" stroke-width="9" stroke-linecap="round"/><path d="M78 20v42m0 0-22 17m22-17 23 17" fill="none" stroke="url(#${id}-vessel)" stroke-width="5" stroke-linecap="round"/><path d="M50 35c-21-10-38 9-35 34 3 23 20 39 39 31 12-5 18-21 14-34-4-12-14-15-21-12 4-8 9-14 3-19Zm60 0c21-10 38 9 35 34-3 23-20 39-39 31-12-5-18-21-14-34 4-12 14-15 21-12-4-8-9-14-3-19Z" fill="#612c41" opacity=".25" transform="translate(3 5)"/><path d="M48 31c-21-10-38 9-35 34 3 23 20 39 39 31 12-5 18-21 14-34-4-12-14-15-21-12 4-8 9-14 3-19Zm64 0c21-10 38 9 35 34-3 23-20 39-39 31-12-5-18-21-14-34 4-12 14-15 21-12-4-8-9-14-3-19Z" fill="url(#${id}-kidney)" stroke="#723347" stroke-width="3"/><path d="M57 48c-9-2-15 5-16 15-1 12 5 23 13 25m51-40c9-2 15 5 16 15 1 12-5 23-13 25" fill="none" stroke="#f5bf9b" stroke-width="4" stroke-linecap="round" opacity=".83"/><path d="M65 64c9 3 13 10 12 18m18-18c-9 3-13 10-12 18" fill="none" stroke="#f0aa7e" stroke-width="6" stroke-linecap="round"/><path d="M66 80v34m28-34v34" stroke="#e7bd75" stroke-width="5" stroke-linecap="round"/><path d="M74 16c2-8 8-11 14-7" fill="none" stroke="#ffd3a9" stroke-width="3" stroke-linecap="round"/></svg>`,
  trachea: id => `<svg viewBox="0 0 120 150" aria-hidden="true"><defs><linearGradient id="${id}-trachea" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#b8535e"/><stop offset=".35" stop-color="#ffd0b8"/><stop offset=".7" stop-color="#ef9d96"/><stop offset="1" stop-color="#a64858"/></linearGradient></defs><path d="M60 13v83M60 96 28 137m32-41 32 41" fill="none" stroke="#974553" stroke-width="29" stroke-linecap="round" stroke-linejoin="round"/><path d="M60 12v83M60 95 28 137m32-42 32 42" fill="none" stroke="url(#${id}-trachea)" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/><path d="M49 20h22m-22 12h22m-22 12h22m-22 12h22m-22 12h22m-22 12h22m-22 12h22" stroke="#a95460" stroke-width="2.5" opacity=".72"/><path d="M53 17v72m14-72v72" stroke="#fff0da" stroke-width="3" opacity=".72"/><path d="M29 126c5 2 9 2 13-1m49 0c-5 2-9 2-13-1" fill="none" stroke="#ffe0c8" stroke-width="3" stroke-linecap="round"/></svg>`,
  'blood-vessels': id => `<svg viewBox="0 0 160 140" aria-hidden="true"><defs><linearGradient id="${id}-artery" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fa7a68"/><stop offset="1" stop-color="#a82741"/></linearGradient><linearGradient id="${id}-vein" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8ad3ef"/><stop offset="1" stop-color="#236aa8"/></linearGradient></defs><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M80 126V72M80 91 48 65 25 39m23 26 3-31m-3 31L18 79m62-7 32-26 24-25m-24 25-3-32m3 32 31 12M80 72 59 43 44 16m15 27 22-22 4-12m-26 40-28 8m49 15 22-29 26-17m-26 17 26 9" stroke="#742c43" stroke-width="16" opacity=".28" transform="translate(3 4)"/><path d="M80 126V72M80 91 48 65 25 39m23 26 3-31m-3 31L18 79m62-7 32-26 24-25m-24 25-3-32m3 32 31 12M80 72 59 43 44 16m15 27 22-22 4-12m-26 40-28 8m49 15 22-29 26-17m-26 17 26 9" stroke="url(#${id}-artery)" stroke-width="10"/><path d="M80 126V72M80 91 48 65 25 39m23 26 3-31m-3 31L18 79m62-7 32-26 24-25m-24 25-3-32m3 32 31 12" stroke="url(#${id}-vein)" stroke-width="5"/></g><path d="M75 116V77m-26-16 3-19m60-11-16 14" fill="none" stroke="#ffd4b7" stroke-width="3" stroke-linecap="round" opacity=".85"/></svg>`,
  body: id => `<svg viewBox="0 0 140 160" aria-hidden="true"><defs><linearGradient id="${id}-body" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffe2c5"/><stop offset=".5" stop-color="#eeb18f"/><stop offset="1" stop-color="#bc756e"/></linearGradient></defs><ellipse cx="70" cy="32" rx="20" ry="24" fill="url(#${id}-body)" stroke="#a76563" stroke-width="3"/><path d="M50 59c-17 2-27 8-32 19l10 35 22-7 4 44h32l4-44 22 7 10-35c-5-11-15-17-32-19-7 13-33 13-40 0Z" fill="url(#${id}-body)" stroke="#a76563" stroke-width="3" stroke-linejoin="round"/><path d="m52 67-22 10-17 36m75-46 22 10 17 36M54 105l-4 45m36-45 4 45" fill="none" stroke="#c98477" stroke-width="9" stroke-linecap="round"/><path d="M60 30c2-11 9-17 17-15M57 75c8 5 18 5 26 0" fill="none" stroke="#fff0d7" stroke-width="3" stroke-linecap="round" opacity=".83"/><path d="M56 84c8 4 20 4 28 0m-27 10c8 4 18 4 26 0" fill="none" stroke="#b8706d" stroke-width="2" opacity=".65"/></svg>`,
  mouth: id => `<svg viewBox="0 0 150 110" aria-hidden="true"><defs><radialGradient id="${id}-mouth" cx="35%" cy="28%" r="85%"><stop stop-color="#ffcab6"/><stop offset=".55" stop-color="#ec8e8e"/><stop offset="1" stop-color="#9f425b"/></radialGradient></defs><path d="M25 55c9-31 29-43 50-43s41 12 50 43c-9 31-29 43-50 43S34 86 25 55Z" fill="#9c4356" opacity=".24" transform="translate(2 4)"/><path d="M25 51c9-31 29-43 50-43s41 12 50 43c-9 31-29 43-50 43S34 82 25 51Z" fill="url(#${id}-mouth)" stroke="#984353" stroke-width="4"/><path d="M31 51c14-11 29-15 44-15s30 4 44 15c-14 7-29 10-44 10s-30-3-44-10Z" fill="#7d263e"/><path d="M35 51c13-6 26-9 40-9s27 3 40 9c-13 3-26 5-40 5s-27-2-40-5Z" fill="#c94e62"/><path d="M39 45c14-8 24-11 36-11s22 3 36 11" fill="none" stroke="#fff0d4" stroke-width="5" stroke-linecap="round"/><path d="M41 72c11 7 22 10 34 10s23-3 34-10" fill="none" stroke="#ffd0bc" stroke-width="4" stroke-linecap="round" opacity=".83"/><path d="M47 26c12-8 25-12 38-9" fill="none" stroke="#fff0dc" stroke-width="3" stroke-linecap="round" opacity=".8"/></svg>`,
  nose: id => `<svg viewBox="0 0 130 140" aria-hidden="true"><defs><radialGradient id="${id}-nose" cx="35%" cy="25%" r="80%"><stop stop-color="#ffe0c4"/><stop offset=".5" stop-color="#efa58a"/><stop offset="1" stop-color="#a85556"/></radialGradient></defs><path d="M67 12c-7 26-13 44-27 64-9 13-11 28 1 39 12 12 35 14 52 6 16-8 18-22 8-37-12-18-24-43-28-72-1-8-4-8-6 0Z" fill="#914452" opacity=".24" transform="translate(4 5)"/><path d="M63 9c-7 26-13 44-27 64-9 13-11 28 1 39 12 12 35 14 52 6 16-8 18-22 8-37-12-18-24-43-28-72-1-8-4-8-6 0Z" fill="url(#${id}-nose)" stroke="#a05251" stroke-width="4"/><path d="M61 23c-4 24-12 43-22 57-7 10-7 18 0 25" fill="none" stroke="#fff0d7" stroke-width="6" stroke-linecap="round" opacity=".86"/><path d="M42 105c7-5 13-4 19 1m7-1c6-5 12-6 20-1" fill="none" stroke="#82404b" stroke-width="5" stroke-linecap="round"/><path d="M80 36c4 15 10 28 17 40" fill="none" stroke="#ffd4b8" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>`
};

function renderOrganArt(organ) {
  const render = ORGAN_ART[organ];
  return render ? render(`organ-art-${++organArtInstance}`) : "";
}

const PLACEMENT_QUESTIONS = [
  { title: "BUILD THE HUMAN BODY", instruction: "Tap or drag each organ to its proper location.", correct: ["brain", "heart", "lungs", "stomach", "small-intestine", "large-intestine"], organs: ["brain", "lungs", "heart", "stomach", "small-intestine", "large-intestine"], message: "You built a complete human body. Each organ has an important job that helps us live, move, breathe, and grow." }
];
const PLACEMENT_NOTES = {
  brain: ["Brain", "Controls thinking, memory, senses, and movement by sending messages through the body."],
  heart: ["Heart", "Pumps blood around the body so oxygen and nutrients can reach cells."],
  lungs: ["Lungs", "Bring oxygen into the body and remove carbon dioxide."],
  stomach: ["Stomach", "Helps break down the food we eat."],
  "small-intestine": ["Small intestine", "Absorbs nutrients from digested food."],
  "large-intestine": ["Large intestine", "Absorbs water and helps form waste."]
};
let placementState = null;
let bodyZoom = 1;

function organCardMarkup(organ) {
  return `<button class="organ-tray-card" type="button" draggable="true" data-organ="${organ}" aria-label="${organ.replaceAll("-", " ")}">${renderOrganArt(organ)}<span>${organ.replaceAll("-", " ")}</span></button>`;
}

function initLevel2_1() {
  resetAttemptBreakdown();
  placementState = { question: 0, score: 0, lives: 3, placed: new Set(), selected: null, streak: 0, maxStreak: 0, locked: false };
  resetBodyView();
  loadPlacementQuestion();
}

function loadPlacementQuestion() {
  const question = PLACEMENT_QUESTIONS[placementState.question];
  placementState.placed = new Set();
  placementState.selected = null;
  placementState.locked = false;
  document.getElementById("placementQuestion").textContent = question.title;
  document.getElementById("placementInstruction").textContent = question.instruction;
  document.getElementById("placementQuestionLabel").textContent = `QUESTION ${placementState.question + 1} OF 1`;
  document.getElementById("placementProgress").textContent = `Q ${placementState.question + 1}/1`;
  document.getElementById("placementLives").textContent = placementState.lives;
  const board = document.getElementById("bodyBoard");
  const bodyArt = document.getElementById("bodyArt");
  bodyArt.classList.remove("digestive-active", "respiratory-active", "body-built");
  board.querySelectorAll(".body-organ-target").forEach(target => {
    target.classList.remove("target-correct", "target-wrong", "target-active");
    target.innerHTML = `<span class="organ-target-guide" aria-hidden="true">${renderOrganArt(target.dataset.target)}</span>`;
  });
  const tray = document.getElementById("placementTray");
  tray.innerHTML = question.organs.map(organCardMarkup).join("");
  tray.querySelectorAll(".organ-tray-card").forEach(card => {
    card.addEventListener("click", () => selectPlacementOrgan(card));
    card.addEventListener("dragstart", event => {
      selectPlacementOrgan(card);
      event.dataTransfer.setData("text/plain", card.dataset.organ);
      event.dataTransfer.effectAllowed = "move";
    });
    card.addEventListener("pointerdown", event => startTouchOrganDrag(card, event));
  });
  board.querySelectorAll(".body-organ-target").forEach(target => {
    target.addEventListener("click", () => placeOrgan(target, placementState.selected));
    target.addEventListener("dragover", event => event.preventDefault());
    target.addEventListener("drop", event => { event.preventDefault(); placeOrgan(target, event.dataTransfer.getData("text/plain")); });
  });
  document.getElementById("placementFeedback").textContent = "Tap or drag each organ to its position.";
  document.getElementById("placementScore").textContent = placementState.score;
  paintScoreDashboard(placementState.score);
}

function selectPlacementOrgan(card) {
  if (placementState.locked || card.classList.contains("is-placed")) return;
  document.querySelectorAll(".organ-tray-card").forEach(item => item.classList.remove("is-selected"));
  card.classList.add("is-selected");
  placementState.selected = card.dataset.organ;
  document.querySelectorAll(".body-organ-target").forEach(target => target.classList.toggle("target-active", target.dataset.target === placementState.selected));
}

function focusBodyRegion(organ) {
  const bodyArt = document.getElementById("bodyArt");
  if (!bodyArt) return;
  const target = document.querySelector(`.body-organ-target[data-target="${organ}"]`);
  if (!target) return;
  bodyZoom = Math.min(1.18, Math.max(bodyZoom, 1.08));
  bodyArt.style.transform = `scale(${bodyZoom})`;
}

function changeBodyZoom(delta) {
  bodyZoom = Math.min(1.28, Math.max(.86, bodyZoom + delta));
  const bodyArt = document.getElementById("bodyArt");
  if (bodyArt) bodyArt.style.transform = `scale(${bodyZoom})`;
}

function resetBodyView() {
  bodyZoom = 1;
  const bodyArt = document.getElementById("bodyArt");
  if (bodyArt) bodyArt.style.transform = "scale(1)";
}

function placeOrgan(target, organ) {
  if (placementState.locked || !organ || placementState.placed.has(organ)) return;
  const question = PLACEMENT_QUESTIONS[placementState.question];
  const card = document.querySelector(`.organ-tray-card[data-organ="${organ}"]`);
  if (!card) return;
  if (target.dataset.target !== organ || !question.correct.includes(organ)) {
    target.classList.remove("target-wrong");
    void target.offsetWidth;
    target.classList.add("target-wrong");
    placementState.lives = Math.max(0, placementState.lives - 1);
    recordLevel2Wrong(placementState);
    document.getElementById("placementLives").textContent = placementState.lives;
    document.getElementById("placementScore").textContent = placementState.score;
    paintScoreDashboard(placementState.score);
    if (placementState.lives === 0) {
      placementState.locked = true;
      document.getElementById("placementFeedback").textContent = "Game Over! You used all 3 lives.";
      showFeedbackToast(false, "Game Over", "You ran out of lives! Review organ placements and try again.");
      setTimeout(() => {
        completeLevel2("2.1", placementState.score, "You used all 3 lives. Review organ placements and try again!", placementState.maxStreak, false);
      }, 1000);
      return;
    }
    document.getElementById("placementFeedback").textContent = `${organ.replaceAll("-", " ")} does not belong in that position. Try again.`;
    showFeedbackToast(false, "Not quite", `${organ.replaceAll("-", " ")} does not belong in that position. Try again.`);
    return;
  }
  placementState.placed.add(organ);
  recordLevel2Correct(placementState);
  const note = PLACEMENT_NOTES[organ];
  showFeedbackToast(true, note?.[0] || "Organ placed", note?.[1] || "This organ has an important job in the body.");
  target.innerHTML = renderOrganArt(organ);
  target.classList.add("target-correct");
  card.classList.add("is-placed");
  placementState.selected = null;
  document.querySelectorAll(".body-organ-target").forEach(item => item.classList.remove("target-active"));
  document.getElementById("placementScore").textContent = placementState.score;
  paintScoreDashboard(placementState.score);
  document.getElementById("placementFeedback").textContent = `Correct! ${organ.replaceAll("-", " ")} is in place.`;
  if (placementState.placed.size === question.correct.length) finishPlacementQuestion();
}

function finishPlacementQuestion() {
  const question = PLACEMENT_QUESTIONS[placementState.question];
  placementState.locked = true;
  const bodyArt = document.getElementById("bodyArt");
  bodyArt.classList.add("body-built");
  document.getElementById("placementFeedback").textContent = "SYSTEM BUILT! ✓";
  setTimeout(() => {
    completeLevel2("2.1", placementState.score, question.message, placementState.maxStreak);
  }, 1200);
}

// =====================================================
// LEVEL 2.2 - ORGAN DETECTIVE
// =====================================================
const MATCH_PAIRS = [
  ["brain", "Controls the body and helps us think"],
  ["heart", "Pumps blood around the body"],
  ["lungs", "Helps us breathe and exchange gases"],
  ["stomach", "Breaks down food"],
  ["small-intestine", "Absorbs nutrients from digested food"]
];
let matchingState = null;

function initLevel2_2() {
  resetAttemptBreakdown();
  matchingState = { selectedOrgan: null, matched: new Set(), score: 0, streak: 0, maxStreak: 0 };
  const organColumn = document.getElementById("organChoices");
  const functionColumn = document.getElementById("functionChoices");
  organColumn.innerHTML = MATCH_PAIRS.map(([organ]) => `<button class="detective-choice organ-choice" type="button" data-organ="${organ}">${renderOrganArt(organ)}<span>${organ.replaceAll("-", " ")}</span></button>`).join("");
  functionColumn.innerHTML = [...MATCH_PAIRS].sort(() => Math.random() - 0.5).map(([organ, text]) => `<button class="detective-choice function-choice" type="button" data-function-for="${organ}">${text}</button>`).join("");
  organColumn.querySelectorAll("[data-organ]").forEach(button => button.addEventListener("click", () => selectMatchOrgan(button)));
  functionColumn.querySelectorAll("[data-function-for]").forEach(button => button.addEventListener("click", () => selectMatchFunction(button)));
  document.getElementById("matchingProgress").textContent = "0/5 matched";
  document.getElementById("matchingScore").textContent = "0";
  document.getElementById("matchingFeedback").textContent = "Select an organ to begin your investigation.";
  document.getElementById("matchLinesSvg").innerHTML = "";
  paintScoreDashboard(0);
}

function selectMatchOrgan(button) {
  if (matchingState.matched.has(button.dataset.organ)) return;
  document.querySelectorAll(".organ-choice").forEach(item => item.classList.remove("is-selected"));
  button.classList.add("is-selected");
  matchingState.selectedOrgan = button.dataset.organ;
  document.getElementById("matchingFeedback").textContent = "Now choose the function that belongs to this organ.";
}

function selectMatchFunction(button) {
  const organ = matchingState.selectedOrgan;
  if (!organ || matchingState.matched.has(button.dataset.functionFor)) return;
  const organButton = document.querySelector(`.organ-choice[data-organ="${organ}"]`);
  if (button.dataset.functionFor !== organ) {
    recordLevel2Wrong(matchingState);
    button.classList.remove("is-wrong");
    void button.offsetWidth;
    button.classList.add("is-wrong");
    document.getElementById("matchingScore").textContent = matchingState.score;
    paintScoreDashboard(matchingState.score);
    document.getElementById("matchingFeedback").textContent = "That function belongs to a different organ. Try again.";
    showFeedbackToast(false, "Not quite", "That function belongs to a different organ. Try again.");
    return;
  }
  matchingState.matched.add(organ);
  recordLevel2Correct(matchingState);
  const organEducationalNotes = {
    brain: {
      title: "🧠 The Brain — Command Center",
      body: "The brain controls everything you do! Over 86 billion neurons process thoughts, senses, and movements faster than lightning."
    },
    heart: {
      title: "❤️ The Heart — Constant Engine",
      body: "Your heart beats ~100,000 times each day, pumping nutrient- and oxygen-rich blood through 60,000 miles of blood vessels."
    },
    lungs: {
      title: "🫁 The Lungs — Oxygen Station",
      body: "Your lungs take in oxygen when you inhale and release waste carbon dioxide when you exhale, powering every cell in your body."
    },
    stomach: {
      title: "🥣 The Stomach — Digestion Mixer",
      body: "The stomach churns food with digestive juices and enzymes, turning solid meals into a smooth mixture ready for nutrient absorption."
    },
    "small-intestine": {
      title: "🧬 The Small Intestine — Nutrient Absorber",
      body: "Stretched out, the small intestine is about 20 feet long! Its specialized surface absorbs vitamins and minerals directly into your blood."
    }
  };
  const eduNote = organEducationalNotes[organ];
  showFeedbackToast(true, eduNote ? eduNote.title : "Correct match!", eduNote ? eduNote.body : MATCH_PAIRS.find(pair => pair[0] === organ)[1], 3400);
  organButton.classList.remove("is-selected");
  organButton.classList.add("is-matched");
  button.classList.add("is-matched");
  drawMatchLine(organButton, button);
  matchingState.selectedOrgan = null;
  document.getElementById("matchingProgress").textContent = `${matchingState.matched.size}/5 matched`;
  document.getElementById("matchingScore").textContent = matchingState.score;
  paintScoreDashboard(matchingState.score);
  document.getElementById("matchingFeedback").textContent = "Correct match! Keep investigating.";
  if (matchingState.matched.size === MATCH_PAIRS.length) {
    setTimeout(() => {
      completeLevel2(
        "2.2",
        matchingState.score,
        "Super detective work! Your brain, heart, lungs, stomach, and intestines work 24/7 as an interconnected team. Healthy foods, fresh water, and active play keep every organ running at its best.",
        matchingState.maxStreak
      );
    }, 700);
  }
}

function drawMatchLine(organButton, functionButton) {
  const board = document.getElementById("detectiveBoard");
  const svg = document.getElementById("matchLinesSvg");
  const boardRect = board.getBoundingClientRect();
  const left = organButton.getBoundingClientRect();
  const right = functionButton.getBoundingClientRect();
  const x1 = left.right - boardRect.left;
  const y1 = left.top + left.height / 2 - boardRect.top;
  const x2 = right.left - boardRect.left;
  const y2 = right.top + right.height / 2 - boardRect.top;
  svg.setAttribute("viewBox", `0 0 ${boardRect.width} ${boardRect.height}`);
  svg.insertAdjacentHTML("beforeend", `<path class="match-line" d="M ${x1} ${y1} C ${(x1 + x2) / 2} ${y1}, ${(x1 + x2) / 2} ${y2}, ${x2} ${y2}"/>`);
}

const LEVEL2_MAX_SCORES = { "2.1": 70, "2.2": 55, "2.3": 55, "2.4": 80 };

function completeLevel2(subLevelId, score, message, bestStreak = 0, hasWon = true) {
  if (hasWon) spawnAnswerEmojis(true);
  showCommonCompletion(subLevelId, score, LEVEL2_MAX_SCORES[subLevelId], bestStreak, message, hasWon);
  const primaryAction = document.getElementById("lcPrimaryAction");
  if (!hasWon) {
    primaryAction.innerHTML = '<i class="bi bi-arrow-repeat"></i><span>Try Again</span>';
    primaryAction.onclick = () => selectSubLevel(subLevelId);
    return;
  }
  const nextSubLevel = { "2.1": "2.2", "2.2": "2.3", "2.3": "2.4" }[subLevelId];
  if (nextSubLevel) {
    primaryAction.innerHTML = '<i class="bi bi-arrow-right"></i><span>Next Level</span>';
    primaryAction.onclick = () => selectSubLevel(nextSubLevel);
  }
}

// =====================================================
// LEVEL 2.3 - ORGAN DETECTIVE (WHO AM I?)
// =====================================================
const RIDDLE_BANK = [
  { organ: "brain", clue: "I’m your body’s control center. I help you think, learn, and remember. Who am I?", options: ["Brain", "Heart", "Lungs", "Stomach"], explanation: "The brain controls the whole body. It helps you think, learn, remember and move." },
  { organ: "heart", clue: "I beat all day and night and pump blood around your body. Who am I?", options: ["Heart", "Brain", "Kidneys", "Lungs"], explanation: "The heart is a muscle that pumps blood, carrying oxygen and nutrients everywhere they're needed." },
  { organ: "lungs", clue: "I help you breathe and bring oxygen into your body. Who am I?", options: ["Lungs", "Stomach", "Heart", "Kidneys"], explanation: "The lungs bring in oxygen when you breathe in and remove carbon dioxide when you breathe out." },
  { organ: "stomach", clue: "Your food travels to me after you swallow. I mix and break it down to help your body get nutrients. Who am I?", options: ["Stomach", "Brain", "Lungs", "Kidneys"], explanation: "The stomach churns food and mixes it with digestive juices to start breaking it down." },
  { organ: "kidneys", clue: "I help filter waste from your blood. Who am I?", options: ["Kidneys", "Heart", "Brain", "Stomach"], explanation: "The kidneys filter waste and extra water out of the blood to make urine." }
];
let riddleState = null;

function initLevel2_3() {
  resetAttemptBreakdown();
  riddleState = { index: 0, score: 0, streak: 0, maxStreak: 0, locked: false, order: shuffleArray(RIDDLE_BANK) };
  document.getElementById("riddleScore").textContent = "0";
  paintScoreDashboard(0);
  renderRiddleQuestion();
}

function renderRiddleQuestion() {
  const item = riddleState.order[riddleState.index];
  riddleState.locked = false;
  document.getElementById("riddleQuestionLabel").textContent = `QUESTION ${riddleState.index + 1} OF ${riddleState.order.length}`;
  document.getElementById("riddleProgress").textContent = `Q ${riddleState.index + 1}/${riddleState.order.length}`;
  document.getElementById("riddleClueText").textContent = item.clue;
  document.getElementById("riddleFeedback").textContent = "Read the clue and choose the organ it describes.";
  syncMobileProgress("riddleProgress");

  const answers = shuffleArray(item.options);
  const wrap = document.getElementById("riddleAnswers");
  wrap.innerHTML = answers.map(name => {
    const organ = name.toLowerCase().replace(/\s+/g, "-");
    return `<button class="riddle-answer-card riddle-organ-option" type="button" data-organ="${organ}"><span class="riddle-option-art">${renderOrganArt(organ)}</span><span class="riddle-option-name">${name}</span></button>`;
  }).join("");
  wrap.querySelectorAll(".riddle-answer-card").forEach(button => button.addEventListener("click", () => answerRiddle(button, item)));
}

function speakRiddleClue() {
  if (!riddleState || !("speechSynthesis" in window)) return;
  const item = riddleState.order[riddleState.index];
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(item.clue);
  utter.rate = 0.95;
  window.speechSynthesis.speak(utter);
}
window.speakRiddleClue = speakRiddleClue;

function answerRiddle(button, item) {
  if (riddleState.locked) return;
  riddleState.locked = true;
  const chosen = button.dataset.organ;
  const isCorrect = chosen === item.organ;
  document.querySelectorAll(".riddle-answer-card").forEach(card => card.disabled = true);
  if (isCorrect) {
    button.classList.add("is-correct");
    recordLevel2Correct(riddleState);
    showFeedbackToast(true, "Correct!", item.explanation);
    document.getElementById("riddleFeedback").textContent = "Correct! Well investigated, detective.";
  } else {
    button.classList.add("is-wrong");
    recordLevel2Wrong(riddleState);
    const correctBtn = document.querySelector(`.riddle-answer-card[data-organ="${item.organ}"]`);
    if (correctBtn) correctBtn.classList.add("is-correct");
    showFeedbackToast(false, "Not quite", item.explanation);
    document.getElementById("riddleFeedback").textContent = `That's ${item.organ.replace(/-/g, " ")}. Here's why:`;
  }
  document.getElementById("riddleScore").textContent = riddleState.score;
  paintScoreDashboard(riddleState.score);

  setTimeout(() => {
    riddleState.index += 1;
    if (riddleState.index >= riddleState.order.length) {
      completeLevel2("2.3", riddleState.score, "Great detective work! Every organ has its own job, and now you can recognise them from their clues.", riddleState.maxStreak);
    } else {
      renderRiddleQuestion();
    }
  }, TOAST_DURATION_MS + 300);
}

// =====================================================
// LEVEL 2.4 - FOLLOW THE JOURNEY
// =====================================================
const JOURNEYS = [
  {
    title: "Food Journey", icon: "🍎", intro: "Follow the food as it travels through the digestive system.",
    stops: [
      { key: "mouth", label: "Mouth" },
      { key: "stomach", label: "Stomach" },
      { key: "small-intestine", label: "Small Intestine" },
      { key: "large-intestine", label: "Large Intestine" }
    ],
    steps: [
      { prompt: "You swallow a bite of food. Where does it go first?", choices: ["Stomach", "Lungs", "Kidneys"], explanation: "Food travels down through the mouth into the stomach first." },
      { prompt: "The stomach has churned the food. Where does it go next?", choices: ["Small Intestine", "Brain", "Heart"], explanation: "From the stomach, partly-digested food moves into the small intestine, where nutrients are absorbed." },
      { prompt: "Nutrients have been absorbed. What comes next?", choices: ["Large Intestine", "Lungs", "Mouth"], explanation: "Leftover material passes into the large intestine, which absorbs water and forms waste." }
    ]
  },
  {
    title: "Air Journey", icon: "💨", intro: "Follow the path of air through the respiratory system.",
    stops: [
      { key: "nose", label: "Nose" },
      { key: "trachea", label: "Trachea" },
      { key: "lungs", label: "Lungs" }
    ],
    steps: [
      { prompt: "You breathe in through your nose. Where does the air go next?", choices: ["Trachea", "Stomach", "Kidneys"], explanation: "Air travels down the trachea (windpipe) on its way to the lungs." },
      { prompt: "Air is moving down the trachea. What does it reach next?", choices: ["Lungs", "Heart", "Small Intestine"], explanation: "The trachea carries air into the lungs, where oxygen passes into the blood." }
    ]
  },
  {
    title: "Circulatory Journey", icon: "🩸", intro: "Follow blood as it moves through the body.",
    stops: [
      { key: "heart", label: "Heart" },
      { key: "blood-vessels", label: "Blood Vessels" },
      { key: "body", label: "The Body" }
    ],
    steps: [
      { prompt: "The heart pumps blood out. Where does it travel next?", choices: ["Blood Vessels", "Stomach", "Trachea"], explanation: "Blood leaves the heart and travels through blood vessels — arteries, veins and capillaries." },
      { prompt: "Blood is moving through the vessels. Where does it deliver oxygen and nutrients?", choices: ["The Body", "The Mouth", "The Nose"], explanation: "Blood vessels carry oxygen and nutrients to every part of the body, then return to the heart." }
    ]
  }
];
let journeyState = null;

function initLevel2_4() {
  resetAttemptBreakdown();
  journeyState = { journeyIndex: 0, stepIndex: 0, score: 0, streak: 0, maxStreak: 0, locked: false };
  document.getElementById("journeyScore").textContent = "0";
  paintScoreDashboard(0);
  renderJourneyStart();
}

function renderJourneyStart() {
  const journey = JOURNEYS[journeyState.journeyIndex];
  journeyState.stepIndex = 0;
  document.getElementById("journeyKicker").textContent = `JOURNEY ${journeyState.journeyIndex + 1} OF ${JOURNEYS.length}`;
  document.getElementById("journeyTitle").textContent = journey.title;
  document.getElementById("journeyIntro").textContent = journey.intro;
  renderJourneyTrack();
  renderJourneyStep();
}

function renderJourneyTrack() {
  const journey = JOURNEYS[journeyState.journeyIndex];
  const track = document.getElementById("journeyTrack");
  track.innerHTML = journey.stops.map((stop, index) => `
    <div class="journey-stop ${index === 0 ? "is-active is-source is-revealed" : "is-empty"}" data-stop-index="${index}" aria-label="${index === 0 ? stop.label : "Hidden journey stop"}">
      <div class="journey-target-box">${index === 0 ? renderOrganArt(stop.key) : ""}</div>
      <span class="journey-stop-label">${index === 0 ? stop.label : ""}</span>
    </div>
    ${index < journey.stops.length - 1 ? '<div class="journey-connector" data-connector-index="' + index + '"><span class="journey-traveler">' + journey.icon + '</span></div>' : ""}
  `).join("");
}

function renderJourneyStep() {
  const journey = JOURNEYS[journeyState.journeyIndex];
  const step = journey.steps[journeyState.stepIndex];
  journeyState.locked = false;
  document.getElementById("journeyProgress").textContent = `Step ${journeyState.stepIndex + 1}/${journey.steps.length}`;
  syncMobileProgress("journeyProgress");
  document.getElementById("journeyQuestion").textContent = step.prompt;
  document.getElementById("journeyFeedback").textContent = "Pick where it goes next.";

  document.querySelectorAll(".journey-stop").forEach((el, index) => {
    el.classList.toggle("is-active", index === journeyState.stepIndex);
    el.classList.toggle("is-done", index < journeyState.stepIndex);
  });

  const answers = shuffleArray(step.choices);
  const wrap = document.getElementById("journeyChoices");
  wrap.innerHTML = answers.map(label => {
    const organ = label.replace(/^The\s+/i, "").toLowerCase().replace(/\s+/g, "-");
    return `<button class="journey-choice-card journey-organ-choice" type="button" data-choice="${label}"><span class="journey-option-art">${renderOrganArt(organ)}</span><span>${label}</span></button>`;
  }).join("");
  wrap.querySelectorAll(".journey-choice-card").forEach(button => button.addEventListener("click", () => answerJourneyStep(button, step)));
}

function answerJourneyStep(button, step) {
  if (journeyState.locked) return;
  const journey = JOURNEYS[journeyState.journeyIndex];
  const correctLabel = journey.stops[journeyState.stepIndex + 1].label;
  const isCorrect = button.dataset.choice === correctLabel;

  if (isCorrect) {
    journeyState.locked = true;
    recordLevel2Correct(journeyState);
    document.querySelectorAll(".journey-choice-card").forEach(card => card.disabled = true);
    button.classList.add("is-correct");
    document.getElementById("journeyFeedback").textContent = "Correct! Moving on...";
    const connector = document.querySelector(`.journey-connector[data-connector-index="${journeyState.stepIndex}"]`);
    if (connector) connector.classList.add("is-flowing");
    const nextStop = document.querySelector(`.journey-stop[data-stop-index="${journeyState.stepIndex + 1}"]`);
    if (nextStop) {
      const revealedStop = journey.stops[journeyState.stepIndex + 1];
      nextStop.classList.remove("is-empty");
      nextStop.classList.add("is-arriving", "is-revealed");
      nextStop.setAttribute("aria-label", revealedStop.label);
      nextStop.querySelector(".journey-target-box").innerHTML = renderOrganArt(revealedStop.key);
      nextStop.querySelector(".journey-stop-label").textContent = revealedStop.label;
    }

    document.getElementById("journeyScore").textContent = journeyState.score;
    paintScoreDashboard(journeyState.score);
    showFeedbackToast(true, "Correct!", step.explanation);

    setTimeout(() => {
      journeyState.stepIndex += 1;
      if (journeyState.stepIndex >= journey.steps.length) {
        journeyState.journeyIndex += 1;
        if (journeyState.journeyIndex >= JOURNEYS.length) {
          completeLevel2("2.4", journeyState.score, "You followed food, air and blood on their journeys through the body — every organ plays its part along the way.", journeyState.maxStreak);
        } else {
          renderJourneyStart();
        }
      } else {
        renderJourneyStep();
      }
    }, TOAST_DURATION_MS + 200);
  } else {
    button.classList.remove("is-wrong");
    recordLevel2Wrong(journeyState);
    void button.offsetWidth;
    button.classList.add("is-wrong");
    document.getElementById("journeyScore").textContent = journeyState.score;
    document.getElementById("journeyFeedback").textContent = "Not quite that way — try again.";
    paintScoreDashboard(journeyState.score);
    showFeedbackToast(false, "Not quite", "That's not the next stop on this journey. Give it another try.");
  }
}

function startTouchOrganDrag(card, event) {
  if (event.pointerType !== "touch" || placementState.locked || card.classList.contains("is-placed")) return;
  event.preventDefault();
  selectPlacementOrgan(card);
  const ghost = card.cloneNode(true);
  ghost.className = "organ-drag-ghost";
  ghost.style.left = `${event.clientX - 42}px`;
  ghost.style.top = `${event.clientY - 42}px`;
  document.body.appendChild(ghost);
  const move = moveEvent => {
    ghost.style.left = `${moveEvent.clientX - 42}px`;
    ghost.style.top = `${moveEvent.clientY - 42}px`;
  };
  const end = endEvent => {
    document.removeEventListener("pointermove", move);
    document.removeEventListener("pointerup", end);
    ghost.remove();
    const target = document.elementFromPoint(endEvent.clientX, endEvent.clientY)?.closest(".body-organ-target");
    if (target) placeOrgan(target, card.dataset.organ);
  };
  document.addEventListener("pointermove", move);
  document.addEventListener("pointerup", end, { once: true });
}

// =====================================================
// LEVEL 3 — EVERYDAY CARE & SAFETY
// =====================================================
let level3AdvanceTimer = null;
let triageTimer = null;
let careHintTimer = null;
let careAudioContext = null;
let helpGame = null;
let emergencyGame = null;
let triageGame = null;
let careGame = null;

function stopLevel3Games() {
  clearTimeout(level3AdvanceTimer);
  clearTimeout(triageTimer);
  clearTimeout(careHintTimer);
  level3AdvanceTimer = null;
  triageTimer = null;
  careHintTimer = null;
}

function recordLevel3Correct(game, scoreId) {
  game.score += 10;
  game.streak += 1;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  currentAttemptBreakdown.correct += 10;
  showFloatingScore("+10 pts", true, window.innerWidth / 2, 160, 2500);
  if (game.streak === 3 || game.streak === 5) {
    const points = game.streak === 3 ? 5 : 10;
    game.score += points;
    if (game === careGame) {
      currentAttemptBreakdown.combo += points;
      showFloatingScore(`+${points} COMBO`, true, window.innerWidth / 2, 160, 2600);
    } else {
      awardAttemptBonus("combo", points, "COMBO", true, 2600);
    }
    showCombo(`COMBO x${game.streak}! +${points} pts`);
  }
  paintScoreDashboard(game.score);
  const score = document.getElementById(scoreId);
  if (score) score.textContent = game.score;
}

function recordLevel3Wrong(game, scoreId) {
  game.score = Math.max(0, game.score - 5);
  game.streak = 0;
  currentAttemptBreakdown.wrong += 5;
  currentAttemptBreakdown.wrongAttempts += 1;
  showFloatingScore("−5 pts", false, window.innerWidth / 2, 160, 2500);
  paintScoreDashboard(game.score);
  const score = document.getElementById(scoreId);
  if (score) score.textContent = game.score;
}

function level3OptionArt(artKey) {
  const scenes = {
    snake_still: ["#e6f3e8", '<path d="M114 83q12-13 23-2t13-3" fill="none" stroke="#5b9a72" stroke-width="5" stroke-linecap="round"/><circle cx="140" cy="77" r="8" fill="#fff" stroke="#6d9b7e" stroke-width="3"/><path d="M136 77h8m-4-4v8" stroke="#6d9b7e" stroke-width="2"/><path d="M143 50q8-12 15 0v12h-15Z" fill="#e9b15f"/><path d="M146 47v-4h9v4m-9 7h9m-9 4h9" stroke="#8a6642" stroke-width="2"/>'],
    snake_suck: ["#f9ece7", '<path d="M106 43q12 1 12 12v13m0-3 13 8-15 8-12-7" fill="none" stroke="#c47a66" stroke-width="7" stroke-linecap="round"/><circle cx="116" cy="38" r="11" fill="#eab28e"/><path d="M107 35q5-15 17-8" fill="none" stroke="#594239" stroke-width="6" stroke-linecap="round"/><path d="M125 39h8" stroke="#a64f53" stroke-width="3"/>'],
    snake_run: ["#e7f2e8", '<path d="M105 24h32m-26 9h36m-41 9h24" stroke="#89b99b" stroke-width="3" stroke-linecap="round"/><circle cx="132" cy="49" r="9" fill="#eab28e"/><path d="M128 60 115 73l15 8m-15-8-10 13m25-5 14 9m-17-28 13-5" fill="none" stroke="#db8a58" stroke-width="6" stroke-linecap="round"/>'],
    snake_ice: ["#eaf4fa", '<path d="m116 69 12-11 15 10-2 17-17 4-9-8Z" fill="#9ed8ea" stroke="#5ea8c0" stroke-width="3"/><path d="m122 70 12 11m-6-19 7 18" stroke="#e9fbff" stroke-width="3" stroke-linecap="round"/><path d="M110 92q17 6 31 0" fill="none" stroke="#d87567" stroke-width="4" stroke-linecap="round"/>'],
    choke_grownup: ["#e9f3ec", '<circle cx="131" cy="35" r="12" fill="#eab28e"/><path d="M119 34q2-17 16-13 9 4 9 16-12-8-25-3Z" fill="#594239"/><path d="M117 49q14-9 28 0l8 37h-43Z" fill="#4b8eb2"/><path d="M122 54 109 65m27-11 11-17" fill="none" stroke="#eab28e" stroke-width="6" stroke-linecap="round"/><path d="M148 31l8-7m-3 13 11-1" stroke="#e6a34b" stroke-width="3" stroke-linecap="round"/>'],
    choke_water: ["#e9f3f7", '<path d="M111 49h21l-3 23h-15Z" fill="#93d4e2" stroke="#5b9eb4" stroke-width="3"/><path d="M115 55h13" stroke="#fff" stroke-width="3"/><path d="M107 48q-9-4-13 2" fill="none" stroke="#eab28e" stroke-width="6" stroke-linecap="round"/><path d="M134 42q10-7 17 0" fill="none" stroke="#6b8ba1" stroke-width="3" stroke-dasharray="3 4"/>'],
    choke_pat: ["#fff1e8", '<path d="M105 45q14-9 27 0l7 35h-42Z" fill="#db9d5d"/><path d="M108 51q-7 8-4 19m31-20q8 5 11 15" fill="none" stroke="#eab28e" stroke-width="7" stroke-linecap="round"/><path d="M143 55q12 1 11 13-1 8-10 9" fill="none" stroke="#d2876f" stroke-width="6" stroke-linecap="round"/><path d="M150 48l4 5m-10-8 1 6" stroke="#d2876f" stroke-width="2"/>'],
    choke_wait: ["#eef1f6", '<circle cx="128" cy="49" r="18" fill="#fff" stroke="#7895a7" stroke-width="3"/><path d="M128 36v14l9 5" fill="none" stroke="#395d70" stroke-width="3" stroke-linecap="round"/><path d="M116 75h24" stroke="#7895a7" stroke-width="4" stroke-linecap="round"/><path d="M145 34q8 5 8 14" fill="none" stroke="#e4ad55" stroke-width="3" stroke-dasharray="3 4"/>'],
    scrape_clean: ["#e9f3f7", '<path d="M114 21h23v8h-23Z" fill="#78b5c9"/><path d="M120 29v10m10-10v10m-11 4q-4 6 0 10m11-10q-4 6 0 10" stroke="#70c4dc" stroke-width="3" stroke-linecap="round"/><path d="m119 72 10-7 11 7-2 12h-17Z" fill="#fff" stroke="#5ca49c" stroke-width="3"/><path d="M127 67v17m-7-9h19" stroke="#65b59e" stroke-width="3"/>'],
    scrape_dirty: ["#f2eee6", '<circle cx="118" cy="72" r="5" fill="#87684e"/><circle cx="135" cy="68" r="4" fill="#a18561"/><circle cx="146" cy="81" r="5" fill="#87684e"/><circle cx="120" cy="91" r="3" fill="#a18561"/><path d="M111 61q19 5 37 0" fill="none" stroke="#b98d60" stroke-width="3" stroke-dasharray="3 5"/>'],
    scrape_pick: ["#fff0e9", '<path d="M143 38q9-2 10 7l-4 23q-2 8-8 4l-4-19Z" fill="#eab28e" stroke="#bf836e" stroke-width="2"/><path d="M124 79q12-9 24-2" fill="none" stroke="#d76e64" stroke-width="5" stroke-linecap="round"/><path d="M123 71l5 5m-6-13 5 5" stroke="#c45455" stroke-width="3"/>'],
    scrape_ignore: ["#edf2f6", '<path d="M111 49h31l-2 28h-29Z" fill="#6688b8"/><circle cx="126" cy="35" r="10" fill="#eab28e"/><path d="M115 34q4-17 17-8l5 9" fill="#594239"/><path d="M110 79 104 96m34-17 7 17" stroke="#496580" stroke-width="6" stroke-linecap="round"/><path d="M149 46l12-8m-10 19 15-1" stroke="#88a8bb" stroke-width="3"/>'],
    burn_cool: ["#e8f4f6", '<path d="M112 23h31v7h-31Zm24 7v10q0 6-7 6h-12" fill="none" stroke="#6d9dad" stroke-width="4" stroke-linecap="round"/><path d="M117 52q-4 6 0 11m10-11q-4 6 0 11m10-11q-4 6 0 11" stroke="#70c7dc" stroke-width="3" stroke-linecap="round"/><path d="M103 79q16-7 30-1l9 9-7 7-20-4" fill="#eab28e" stroke="#c4836d" stroke-width="3"/>'],
    burn_ice: ["#e8f4fa", '<path d="m116 68 12-12 17 9-2 20-19 4-10-9Z" fill="#9ed8ea" stroke="#5ea8c0" stroke-width="3"/><path d="m122 68 13 13m-6-20 7 20" stroke="#e9fbff" stroke-width="3" stroke-linecap="round"/><path d="M109 93q18 6 34-1" fill="none" stroke="#d87567" stroke-width="4"/>'],
    burn_butter: ["#fff2e3", '<rect x="114" y="61" width="32" height="22" rx="5" fill="#f2c657" stroke="#d49b36" stroke-width="3"/><path d="M118 67h24" stroke="#fff2b9" stroke-width="3"/><path d="m107 45 23 10-3 6-23-10Z" fill="#bccbd0" stroke="#718891" stroke-width="2"/><path d="M126 61q-5 6-5 12" stroke="#eab28e" stroke-width="5" stroke-linecap="round"/>'],
    burn_poke: ["#fff0eb", '<path d="M106 77q16-11 34 0l-4 14h-25Z" fill="#eab28e" stroke="#c4836d" stroke-width="3"/><circle cx="126" cy="78" r="7" fill="#f5b1a2" stroke="#cf766d" stroke-width="3"/><path d="m144 42-13 26" stroke="#667985" stroke-width="3"/><path d="m141 43 6-5" stroke="#667985" stroke-width="3"/>']
  };
  const [background, action] = scenes[artKey] || ["#edf4f2", ""];
  return `<svg viewBox="0 0 180 110" aria-hidden="true"><rect width="180" height="110" rx="14" fill="${background}"/><path d="M8 89h164" stroke="#c9dcd5" stroke-width="3" stroke-linecap="round"/><circle cx="67" cy="26" r="13" fill="#eab28e"/><path d="M54 25q4-20 19-14 9 5 8 16-11-8-27-2Z" fill="#594239"/><path d="M54 43q13-7 26 0l8 31H47Z" fill="#4b9b83" stroke="#28765f" stroke-width="2"/><path d="M53 49 39 67m28-17 15 14M55 74l-8 20m26-20 8 20" fill="none" stroke="#eab28e" stroke-width="7" stroke-linecap="round"/><path d="M51 94h-8m39 0h-8" stroke="#40596c" stroke-width="5" stroke-linecap="round"/>${action}</svg>`;
}

const HELP_ROUNDS = [
  {
    id: "cold", title: "Common Cold", person: "Mom", question: "Mom has a cold and needs rest. What can help her feel better?",
    symptoms: [["runny", "Runny nose"], ["sneeze", "Sneezing"], ["headache", "Headache"]],
    items: [
      { id: "cold-water", label: "Water glass", art: "glass", helpful: true, response: "A little water can feel soothing." },
      { id: "cold-medicine", label: "Medicine bottle", art: "medicine", helpful: true, adultOnly: true, response: "A grown-up takes the medicine and checks the label." },
      { id: "cold-lamp", label: "Dim lamp", art: "lamp", helpful: true, response: "Soft light makes the room feel calm." },
      { id: "cold-soup", label: "Warm soup", art: "soup", helpful: true, response: "A warm bowl can be comforting when Mom feels ready." },
      { id: "cold-tissues", label: "Tissues", art: "tissues", helpful: true, response: "Tissues help keep sniffles tidy." },
      { id: "cold-alarm", label: "Alarm clock", art: "clock", helpful: false, response: "An alarm could disturb her rest." }
    ]
  },
  {
    id: "fever", title: "Fever", person: "Baby brother", question: "Baby brother has a fever. What is a safe way to help him feel comfortable?",
    symptoms: [["thermometer", "High temperature"], ["cheeks", "Warm cheeks"], ["sweat", "Sweat drops"]],
    items: [
      { id: "fever-blanket", label: "Thick blanket", art: "thick-blanket", helpful: false, response: "A thick blanket can make a feverish baby too warm." },
      { id: "fever-shirt", label: "Light cotton shirt", art: "shirt", helpful: true, response: "Light, comfy clothes can help him feel cooler." },
      { id: "fever-syrup", label: "Fever syrup", art: "syrup", helpful: true, adultOnly: true, response: "A grown-up checks the medicine and gives it safely." },
      { id: "fever-toy", label: "Soft toy", art: "teddy", helpful: true, response: "A soft toy can comfort him while he rests." },
      { id: "fever-tub", label: "Cold water tub", art: "ice-tub", helpful: false, response: "Ice-cold water can make him shiver. Ask a grown-up for help." },
      { id: "fever-cloth", label: "Cool washcloth", art: "cool-cloth", helpful: true, response: "A cool, damp cloth may feel soothing. Ask a grown-up to help." }
    ]
  },
  {
    id: "stomach", title: "Stomach Ache", person: "Sister", question: "Your sister has a sore tummy. What gentle help can you offer?",
    symptoms: [["tummy", "Sore tummy"], ["pale", "Pale face"], ["queasy", "Feeling queasy"]],
    items: [
      { id: "stomach-fizzy", label: "Fizzy drink", art: "fizzy", helpful: false, response: "Fizzy drinks may upset her tummy more." },
      { id: "stomach-water", label: "Small water cup", art: "small-cup", helpful: true, response: "Small sips of water can be gentle." },
      { id: "stomach-snacks", label: "Snack plate", art: "snacks", helpful: false, response: "A big snack may not feel good while her tummy hurts." },
      { id: "stomach-blanket", label: "Warm blanket", art: "warm-blanket", helpful: true, response: "A warm blanket can help her feel cozy." },
      { id: "stomach-tablet", label: "Tummy tablet", art: "tablet", helpful: true, adultOnly: true, response: "A grown-up decides whether medicine is right." },
      { id: "stomach-pillow", label: "Soft pillow", art: "cushion", helpful: true, response: "A soft pillow can help her rest comfortably." }
    ]
  },
  {
    id: "ankle", title: "Sprained Ankle", person: "Brother", question: "Your brother twisted his ankle. What can help him rest safely?",
    symptoms: [["ankle", "Puffy ankle"], ["pain", "Sore ankle"], ["walking", "Needs help walking"]],
    items: [
      { id: "ankle-heat", label: "Heating pad", art: "heating-pad", helpful: false, response: "Heat is not the best first choice for a new sprain." },
      { id: "ankle-cushion", label: "Cushion", art: "cushion", helpful: true, response: "A cushion can help support his ankle while he rests." },
      { id: "ankle-ice", label: "Ice on bare skin", art: "bare-ice", helpful: false, response: "Ice directly on skin can hurt it. Use a cloth and ask a grown-up." },
      { id: "ankle-pack", label: "Cold pack in cloth", art: "cold-pack", helpful: true, response: "A wrapped cold pack can soothe swelling with a grown-up's help." },
      { id: "ankle-shoe", label: "Loosen the shoe", art: "shoe", helpful: true, response: "Loosening a tight shoe gently may feel more comfortable." },
      { id: "ankle-chair", label: "Chair to rest", art: "chair", helpful: true, response: "A chair helps him stay off his sore ankle." }
    ]
  }
];

const HELP_ITEM_DRAWINGS = {
  glass: '<path d="M34 17h52l-6 55q-1 8-9 8H50q-8 0-9-8Z" fill="#eefaff" stroke="#528ca4" stroke-width="4"/><path d="M40 48h40l-3 22H43Z" fill="#8bd2e6"/><circle cx="59" cy="43" r="4" fill="#fff"/>',
  medicine: '<rect x="39" y="25" width="42" height="55" rx="10" fill="#a96348" stroke="#704431" stroke-width="4"/><rect x="46" y="15" width="28" height="14" rx="4" fill="#fff" stroke="#cbd8d8" stroke-width="3"/><rect x="47" y="43" width="26" height="24" rx="5" fill="#fff"/><path d="M60 47v16m-8-8h16" stroke="#dc7266" stroke-width="4"/>',
  lamp: '<path d="M35 28h50L74 54H46Z" fill="#f6cc72" stroke="#c08b3d" stroke-width="4"/><path d="M60 54v24m-20 4h40" stroke="#725b4b" stroke-width="5" stroke-linecap="round"/><path d="M30 20 22 13m76 7 8-7M59 9V2" stroke="#f2c15c" stroke-width="4" stroke-linecap="round"/>',
  soup: '<path d="M27 47h66q-3 30-33 30T27 47Z" fill="#f6b65f" stroke="#a96543" stroke-width="4"/><path d="M25 49h70" stroke="#fff0c7" stroke-width="5"/><path d="M47 39q-7-12 2-19m15 19q-7-12 2-19m12 19q-6-12 3-19" fill="none" stroke="#df8a55" stroke-width="4" stroke-linecap="round"/><path d="M80 25 96 67" stroke="#8b7156" stroke-width="4"/>',
  tissues: '<rect x="23" y="39" width="74" height="40" rx="10" fill="#f8ffff" stroke="#9cc8cb" stroke-width="4"/><path d="M46 42q-4-22 9-25 15 3 11 26" fill="#fff" stroke="#b7d9db" stroke-width="3"/><path d="M45 61h31" stroke="#7dbdb8" stroke-width="4"/>',
  clock: '<circle cx="60" cy="49" r="31" fill="#fff4d5" stroke="#b97852" stroke-width="5"/><path d="M38 18 30 10m52 8 8-8M60 29v21l15 9" fill="none" stroke="#845e4d" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="49" r="4" fill="#dc8e52"/>',
  "thick-blanket": '<path d="M24 28q36-19 72 0v47q-36-18-72 0Z" fill="#e98969" stroke="#a85a50" stroke-width="4"/><path d="M34 34v33m17-39v39m17-39v39m17-34v34" stroke="#f8c29e" stroke-width="4"/>',
  "cool-cloth": '<path d="M31 24h58v45q0 11-11 11H42q-11 0-11-11Z" fill="#9bd7e6" stroke="#4e91a8" stroke-width="4"/><path d="M31 38h58M43 50h34m-27 9h21" fill="none" stroke="#effcff" stroke-width="4" stroke-linecap="round"/><path d="M46 18q-7-9 0-16m24 16q-7-9 0-16" fill="none" stroke="#70c4d6" stroke-width="3" stroke-linecap="round"/>',
  shirt: '<path d="m42 22 18 8 18-8 19 16-12 15-9-7v37H34V46l-9 7-12-15Z" fill="#9bd7e6" stroke="#4e91a8" stroke-width="4" stroke-linejoin="round"/><path d="M51 29q9 13 18 0" fill="none" stroke="#fff" stroke-width="4"/>',
  syrup: '<rect x="40" y="29" width="40" height="51" rx="9" fill="#e28a64" stroke="#9f5a43" stroke-width="4"/><rect x="47" y="18" width="26" height="14" rx="4" fill="#fff" stroke="#bdc9c8" stroke-width="3"/><rect x="47" y="45" width="27" height="21" rx="5" fill="#fff8df"/><path d="M52 70h18" stroke="#d06a58" stroke-width="3"/><path d="M84 18h16v11H84Z" fill="#d7e8e7" stroke="#71979b" stroke-width="3"/>',
  teddy: '<circle cx="60" cy="49" r="27" fill="#c9905e" stroke="#805a43" stroke-width="4"/><circle cx="39" cy="27" r="12" fill="#dca977" stroke="#805a43" stroke-width="4"/><circle cx="81" cy="27" r="12" fill="#dca977" stroke="#805a43" stroke-width="4"/><circle cx="51" cy="46" r="3" fill="#48382e"/><circle cx="69" cy="46" r="3" fill="#48382e"/><ellipse cx="60" cy="56" rx="9" ry="7" fill="#f5d6ac"/><circle cx="60" cy="54" r="3" fill="#48382e"/>',
  "ice-tub": '<path d="M25 39h70l-8 39H35Z" fill="#a9d9e4" stroke="#548da0" stroke-width="4"/><path d="M33 53q26 8 54 0" fill="none" stroke="#eaffff" stroke-width="4"/><path d="m47 35 10-13 11 13m5 0 8-11 9 11" fill="#fff" stroke="#9ccbd6" stroke-width="3"/><path d="M43 62q17 8 34 0" fill="none" stroke="#67a7b8" stroke-width="3"/>',
  phone: '<rect x="36" y="11" width="48" height="70" rx="9" fill="#31677a" stroke="#174454" stroke-width="4"/><rect x="42" y="20" width="36" height="48" rx="4" fill="#e9f7ef"/><circle cx="60" cy="37" r="9" fill="#eab28e"/><path d="M48 61q2-16 12-16t12 16Z" fill="#4ba183"/><circle cx="60" cy="74" r="3" fill="#d8f0e8"/>',
  fizzy: '<path d="M45 23h30l-3 13 10 9v35H38V45l10-9Z" fill="#f5a85a" stroke="#a96345" stroke-width="4"/><rect x="50" y="15" width="20" height="10" rx="3" fill="#fff" stroke="#a96345" stroke-width="3"/><path d="M43 54h37v16H43Z" fill="#f4dc7b"/><circle cx="51" cy="44" r="3" fill="#fff"/><circle cx="68" cy="40" r="4" fill="#fff"/>',
  "small-cup": '<path d="M38 32h45l-5 48H43Z" fill="#fff" stroke="#6e9dad" stroke-width="4"/><path d="M42 57h37l-3 19H45Z" fill="#8bd2e6"/><path d="M65 30 76 16m-11 14 12-2" stroke="#df8d55" stroke-width="3" stroke-linecap="round"/>',
  snacks: '<ellipse cx="60" cy="61" rx="42" ry="20" fill="#fff" stroke="#6f9ba3" stroke-width="4"/><circle cx="42" cy="54" r="10" fill="#e8a560"/><path d="M55 49q13-12 24 0l-3 12H58Z" fill="#79b875"/><path d="M75 60q11-10 20 0" fill="none" stroke="#df7d5f" stroke-width="7" stroke-linecap="round"/>',
  "warm-blanket": '<path d="M22 27q38-13 76 0v49q-38-14-76 0Z" fill="#eab17b" stroke="#a56c52" stroke-width="4"/><path d="M31 34v34m18-38v39m19-39v39m18-35v35" stroke="#fff0c7" stroke-width="4"/>',
  tablet: '<rect x="29" y="26" width="62" height="49" rx="10" fill="#fff" stroke="#96b8b7" stroke-width="4"/><path d="M60 27v47" stroke="#96b8b7" stroke-width="4"/><path d="M39 40q8-8 16 0v20q-8 8-16 0Z" fill="#f3d7a2"/><path d="M67 40q8-8 16 0v20q-8 8-16 0Z" fill="#e9a8a0"/>',
  "heating-pad": '<rect x="27" y="27" width="65" height="48" rx="12" fill="#ef9c66" stroke="#a65c48" stroke-width="4"/><path d="M42 20q-8-10 0-18m19 18q-8-10 0-18m19 18q-8-10 0-18" fill="none" stroke="#e17857" stroke-width="4" stroke-linecap="round"/><path d="M92 62q18 0 12 13" fill="none" stroke="#657c83" stroke-width="3"/>',
  cushion: '<path d="M32 22h56q12 0 12 12v32q0 12-12 12H32q-12 0-12-12V34q0-12 12-12Z" fill="#f4c86e" stroke="#b98643" stroke-width="4"/><path d="M35 35q25-12 50 0v31q-25-12-50 0Z" fill="#ffe4a2"/>',
  "bare-ice": '<path d="m29 49 15-20 18 8-3 23-22 7Zm39-14 15-16 17 10-1 22-19 9Z" fill="#a8deed" stroke="#579db0" stroke-width="4"/><path d="M30 77q29 14 61 0" fill="none" stroke="#5285a0" stroke-width="4" stroke-dasharray="5 5"/><path d="M52 15 48 8m39 7 5-8" stroke="#6a9bae" stroke-width="3"/>',
  "cold-pack": '<path d="M34 27h52q8 0 8 8v38q0 8-8 8H34q-8 0-8-8V35q0-8 8-8Z" fill="#fff" stroke="#9bbdbf" stroke-width="4"/><path d="M37 34h46v39H37Z" fill="#91d1e5"/><path d="m60 39-9 15h9l-4 13 14-19h-9l5-9Z" fill="#fff"/>',
  shoe: '<path d="M27 57q19-2 26-31l19 8q3 22 27 28 9 2 9 12v8H24q-8-14 3-25Z" fill="#6faac0" stroke="#3d6f84" stroke-width="4"/><path d="M54 42h22m-25 7h23m-28 7h24" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M25 72h82" stroke="#fff3ce" stroke-width="5"/>',
  chair: '<path d="M42 20h37v34H42Zm-7 36h52v8H35Zm5 8-5 20m48-20 5 20M41 24V15m39 9V15" fill="#c48855" stroke="#805a3d" stroke-width="4" stroke-linejoin="round"/><rect x="39" y="52" width="44" height="10" rx="4" fill="#e8b66c"/>'
};

function renderHelpItemArt(art) {
  return `<svg viewBox="0 0 120 96" aria-hidden="true"><ellipse cx="60" cy="86" rx="32" ry="4" fill="#183b58" opacity=".1"/>${HELP_ITEM_DRAWINGS[art] || ""}</svg>`;
}

function helpFaceFeatures(mood, cx, cy) {
  const eyes = mood === "happy"
    ? `<path d="M ${cx - 16} ${cy}q5-7 10 0m12 0q5-7 10 0" fill="none" stroke="#543d36" stroke-width="3" stroke-linecap="round"/>`
    : mood === "uncomfortable"
      ? `<path d="M ${cx - 17} ${cy - 4}l10 4m12-4 10 4" stroke="#543d36" stroke-width="3" stroke-linecap="round"/>`
      : `<path d="M ${cx - 17} ${cy}q5-3 10 0m12 0q5-3 10 0" stroke="#543d36" stroke-width="3" stroke-linecap="round"/>`;
  const mouth = mood === "happy"
    ? `<path d="M ${cx - 8} ${cy + 13}q8 9 16 0" fill="none" stroke="#9e5d56" stroke-width="3" stroke-linecap="round"/>`
    : mood === "uncomfortable"
      ? `<path d="M ${cx - 7} ${cy + 17}q7-7 14 0" fill="none" stroke="#9e5d56" stroke-width="3" stroke-linecap="round"/>`
      : `<path d="M ${cx - 6} ${cy + 15}h12" stroke="#9e5d56" stroke-width="3" stroke-linecap="round"/>`;
  const sweat = mood === "uncomfortable" ? `<path d="M ${cx + 27} ${cy - 17}q-10 11 0 14 10-3 0-14Z" fill="#73c8dd" stroke="#4a9bb2" stroke-width="2"/>` : "";
  return `${eyes}${mouth}${sweat}`;
}

function renderHelpScene(round, mood, grownupArrives, medicineHand) {
  const backgrounds = {
    cold: `<rect width="640" height="360" fill="#e8f3e9"/><rect y="284" width="640" height="76" fill="#eadcc9"/><path d="M0 284h640" stroke="#d5c4af" stroke-width="5"/><rect x="50" y="54" width="135" height="126" rx="10" fill="#fff" stroke="#93c7b4" stroke-width="7"/><path d="M117 59v116M56 116h123" stroke="#93c7b4" stroke-width="5"/><path d="M54 50q27-16 53 0v125q-28-8-53 0Zm127 0q-27-16-53 0v125q28-8 53 0Z" fill="#6db49a"/><circle cx="550" cy="63" r="27" fill="#f4cd73"/><path d="M97 215q0-24 26-24h375q30 0 30 28v66H97Z" fill="#fff" stroke="#bed8ce" stroke-width="6"/><path d="M111 278h405v20H111Z" fill="#9b704f"/><rect x="130" y="210" width="135" height="52" rx="22" fill="#fffaf1" stroke="#e4d7c4" stroke-width="4"/><path d="M468 240h82v38h-82Z" fill="#bb8960"/><path d="M476 229h68v16h-68Z" fill="#d1a276"/><rect x="484" y="221" width="24" height="15" rx="3" fill="#f6ffff" stroke="#8ab9c5" stroke-width="2"/><path d="M506 223h-17v10h17" fill="#a6dbe9"/><rect x="517" y="222" width="20" height="14" rx="4" fill="#fff" stroke="#8ab9c5" stroke-width="2"/><path d="M519 220q2-14 8-5 6-9 8 5" fill="#fff" stroke="#8ab9c5" stroke-width="2"/>`,
    fever: `<rect width="640" height="360" fill="#edf4ed"/><rect y="286" width="640" height="74" fill="#e8dac5"/><rect x="68" y="48" width="128" height="184" rx="8" fill="#d8e9df"/><path d="M87 47v185m90-185v185M75 91h112" stroke="#fff" stroke-width="7"/><rect x="228" y="117" width="310" height="188" rx="16" fill="#fff" stroke="#9dbab0" stroke-width="6"/><path d="M246 154h274m-274 35h274m-274 35h274m-274 35h274" stroke="#94b8aa" stroke-width="7"/><path d="M252 117V304m260-187v187" stroke="#91b5a7" stroke-width="7"/><path d="M552 65v100" stroke="#6e8f96" stroke-width="10" stroke-linecap="round"/><circle cx="552" cy="169" r="15" fill="#e97669"/><path d="M552 76v84" stroke="#e97669" stroke-width="5"/><rect x="526" y="43" width="53" height="25" rx="8" fill="#fff"/><path d="M536 55h31" stroke="#e97669" stroke-width="6" stroke-linecap="round"/><circle cx="548" cy="98" r="8" fill="#e7a663"/><circle cx="565" cy="111" r="6" fill="#e7a663"/>`,
    stomach: `<rect width="640" height="360" fill="#f1eee5"/><rect y="286" width="640" height="74" fill="#dfd0bd"/><rect x="502" y="66" width="94" height="220" rx="5" fill="#a67858"/><rect x="515" y="82" width="68" height="204" fill="#f1e3ca"/><circle cx="571" cy="187" r="5" fill="#815f46"/><path d="M72 197q0-32 35-32h352q35 0 35 32v91H72Z" fill="#72a99c" stroke="#4d8178" stroke-width="6"/><path d="M91 250h390" stroke="#d2eadb" stroke-width="6"/><rect x="78" y="267" width="32" height="53" rx="6" fill="#8a6b50"/><rect x="436" y="267" width="32" height="53" rx="6" fill="#8a6b50"/><path d="M132 147h150v12H132Z" fill="#8a6b50"/><path d="M144 160h123" stroke="#6b543f" stroke-width="6"/><ellipse cx="223" cy="151" rx="34" ry="12" fill="#fff" stroke="#789a94" stroke-width="3"/><circle cx="212" cy="148" r="6" fill="#e9a25c"/><circle cx="230" cy="148" r="6" fill="#d7715d"/><path d="M302 119h21l-2 37h-17Z" fill="#ed9563" stroke="#aa5f4b" stroke-width="3"/><circle cx="308" cy="112" r="5" fill="#fff"/><circle cx="319" cy="106" r="4" fill="#fff"/>`,
    ankle: `<rect width="640" height="360" fill="#e8f1e9"/><rect y="270" width="640" height="90" fill="#d8c8ac"/><path d="M0 270h640M0 296h210" stroke="#b39877" stroke-width="6"/><rect x="426" y="164" width="106" height="73" rx="10" fill="#fff" stroke="#809c91" stroke-width="5"/><path d="M439 237v52m79-52v52" stroke="#8f704f" stroke-width="9"/><rect x="445" y="183" width="68" height="18" rx="9" fill="#dbb26f"/><path d="M58 67q24-28 48 0m-38 14q18-18 36 0" fill="none" stroke="#89b99b" stroke-width="5"/><circle cx="86" cy="56" r="16" fill="#f4cd73"/>`
  };
  let patient = "";
  if (round.id === "cold") {
    const moodFace = helpFaceFeatures(mood, 339, 145);
    patient = `<ellipse cx="339" cy="130" rx="38" ry="40" fill="#eab28e"/><path d="M302 126q5-55 54-40 23 8 22 46-28-21-76-6Z" fill="#574239"/>${moodFace}<path d="M330 145q8 2 16 0" stroke="#dd655f" stroke-width="5" stroke-linecap="round"/><path d="M294 182q45-34 91 0l29 83H265Z" fill="#559c82" stroke="#33745f" stroke-width="5"/><path d="M294 198q-25-22-43 1m125-2q23-17 34 4" fill="none" stroke="#eab28e" stroke-width="13" stroke-linecap="round"/><path d="M369 112q15-13 17 3" fill="none" stroke="#eab28e" stroke-width="8" stroke-linecap="round"/><path d="M265 236q75-25 149 0v34H265Z" fill="#69b499"/><path d="M318 212h42" stroke="#eab28e" stroke-width="10" stroke-linecap="round"/>`;
  } else if (round.id === "fever") {
    const moodFace = helpFaceFeatures(mood === "neutral" ? "uncomfortable" : mood, 350, 192);
    const cryingBaby = mood === "neutral" ? `<path d="M342 226q8-12 16 0" fill="none" stroke="#a65d5d" stroke-width="4" stroke-linecap="round"/><path d="M326 205q-5 9 0 13m49-13q-5 9 0 13" fill="none" stroke="#68bfd0" stroke-width="4" stroke-linecap="round"/>` : "";
    patient = `<ellipse cx="350" cy="190" rx="31" ry="29" fill="#eab28e"/><path d="M321 181q4-40 34-30 22 8 25 32-26-15-59-2Z" fill="#71513e"/>${moodFace}${cryingBaby}<circle cx="328" cy="205" r="8" fill="#ed8c7c"/><circle cx="372" cy="205" r="8" fill="#ed8c7c"/><path d="M330 220q20-17 40 0l21 43h-82Z" fill="#9bc8de"/><path d="M279 246q70-23 140 0v43H279Z" fill="#e8a46e"/><path d="M301 258h96m-84 15h72" stroke="#f6cc92" stroke-width="5"/><path d="M324 174q-8-9 0-16m53 17q8-9 0-16" fill="none" stroke="#68bfd0" stroke-width="4"/>`;
  } else if (round.id === "stomach") {
    const moodFace = helpFaceFeatures(mood, 324, 179);
    patient = `<ellipse cx="324" cy="163" rx="35" ry="36" fill="#d9dfbd"/><path d="M290 158q5-49 48-35 20 8 20 40-29-18-68-5Z" fill="#59463d"/>${moodFace}<path d="M278 205q43-28 88 0l22 65H257Z" fill="#e99e74" stroke="#ba765f" stroke-width="4"/><path d="M278 221q-24 15-15 40m91-39q-5 19-27 23" fill="none" stroke="#d49c7e" stroke-width="12" stroke-linecap="round"/><path d="M303 237q20-13 40 0m-40 10q20-13 40 0" fill="none" stroke="#7aa776" stroke-width="5" stroke-linecap="round"/><path d="M350 175q14-10 19 3" fill="none" stroke="#77a678" stroke-width="4" stroke-linecap="round"/>`;
  } else {
    const moodFace = helpFaceFeatures(mood, 317, 164);
    patient = `<ellipse cx="317" cy="148" rx="36" ry="38" fill="#eab28e"/><path d="M282 144q3-49 46-38 23 7 25 41-28-17-71-3Z" fill="#614834"/>${moodFace}<path d="M280 193q39-28 77 0l18 63h-113Z" fill="#6b9fb4" stroke="#47788a" stroke-width="4"/><path d="M286 207q-20 13-10 31m72-31q18 11 12 27" fill="none" stroke="#eab28e" stroke-width="12" stroke-linecap="round"/><path d="M286 254q34-9 61 5l-3 25h-62Z" fill="#51697b"/><path d="M328 257q28 0 46 16l-7 13-46-5Z" fill="#eab28e"/><ellipse cx="373" cy="274" rx="23" ry="14" fill="#ef9a84" opacity=".8"/><path d="M351 276q23-17 44 1" fill="none" stroke="#c96e64" stroke-width="4"/><path d="M388 289h50" stroke="#607d72" stroke-width="5" stroke-linecap="round"/>`;
  }
  const adult = grownupArrives ? `<g class="help-grownup-in-scene"><circle cx="548" cy="157" r="24" fill="#e7ad83"/><path d="M525 154q4-34 31-24 16 6 16 29-20-13-47-5Z" fill="#574239"/><path d="M520 184q28-17 56 0l19 86h-94Z" fill="#4b9c80"/><path d="M529 200q-17 16-30 26" fill="none" stroke="#e7ad83" stroke-width="11" stroke-linecap="round"/><path d="M558 159q7 6 14 0" fill="none" stroke="#9e5d56" stroke-width="3" stroke-linecap="round"/></g>` : "";
  const adultHand = medicineHand ? `<g class="help-medicine-hand"><path d="M640 207h-74q-13 0-17-12l-12-27q-3-9 5-12 8-2 12 7l8 13-7-33q-2-10 7-12 9-1 11 9l7 26-1-33q0-10 9-10 9 0 9 10l1 31 5-22q2-9 10-7 8 2 6 11l-6 36q-2 15 27 15Z" fill="#e7ad83" stroke="#a96c5a" stroke-width="4" stroke-linejoin="round"/><path d="M568 173h30" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>` : "";
  const heart = mood === "happy" ? `<g class="help-scene-heart-pop" transform="translate(422 116)"><path d="M0 12C-24-3-19-20-7-20q8 0 10 8 4-8 12-8 17 0 9 19L3 21Z" fill="#e85d67" stroke="#a93e53" stroke-width="3"/><path d="M-4-11q-4-4-8-1" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>` : "";
  const ankleMark = round.id === "ankle" ? `<circle cx="373" cy="274" r="27" fill="none" stroke="#ef8172" stroke-width="4" stroke-dasharray="5 5"/><path d="M343 292q12-7 25 0l18 2q10 2 12 12h-54q-8-5-1-14Z" fill="#6faac0" stroke="#3d6f84" stroke-width="4"/><path d="M354 294h18m-14 5h18" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` : "";
  return `<svg viewBox="0 0 640 360" role="img" aria-label="${round.title}: ${round.question}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="helpSceneWall" x2="0" y2="1"><stop stop-color="#f4fbf5"/><stop offset="1" stop-color="#deeee4"/></linearGradient></defs>${backgrounds[round.id]}${patient}${ankleMark}${adult}${adultHand}${heart}</svg>`;
}

function helpSymptomArt(id) {
  const art = {
    runny: '<circle cx="22" cy="20" r="12" fill="#f2c69f"/><path d="M12 18q1-16 14-11 8 3 8 14-10-7-22-2Z" fill="#5a453a"/><path d="M22 18v8" stroke="#a96958" stroke-width="3"/><path d="M30 27q-8 10 0 12 8-2 0-12Z" fill="#62bed4"/>',
    sneeze: '<circle cx="22" cy="23" r="15" fill="#f2c69f"/><path d="M8 19q3-18 20-10 7 4 8 13-14-8-28-2Z" fill="#5a453a"/><path d="M17 25h3m8 0h3m-11 7q4-3 8 0" stroke="#68463d" stroke-width="2.5" stroke-linecap="round"/><path d="M38 15h7m-7 9h9m-9 9h7" stroke="#e2a254" stroke-width="3" stroke-linecap="round"/>',
    headache: '<path d="M11 20q0-11 11-11 7 0 10 7 9 1 8 9-1 8-9 8H17q-9-4-6-13Z" fill="#fff" stroke="#7398a2" stroke-width="3"/><path d="m23 17-4 7h5l-2 6 7-9h-5l2-4Z" fill="#efb85d"/>',
    thermometer: '<rect x="18" y="7" width="12" height="28" rx="6" fill="#fff" stroke="#718e96" stroke-width="3"/><path d="M24 14v17" stroke="#e36c62" stroke-width="4"/><circle cx="24" cy="35" r="7" fill="#e36c62"/><path d="M32 13h5m-5 6h4" stroke="#d87868" stroke-width="2"/>',
    cheeks: '<circle cx="24" cy="23" r="17" fill="#edb08d"/><circle cx="14" cy="27" r="5" fill="#e87572"/><circle cx="34" cy="27" r="5" fill="#e87572"/><path d="M18 21h3m9 0h3m-9 10q4 4 8 0" stroke="#65463a" stroke-width="2.5" stroke-linecap="round"/>',
    sweat: '<path d="M17 11q-12 15 0 20 12-5 0-20Zm17 13q-9 12 0 15 9-3 0-15Z" fill="#70c4d6" stroke="#4a97ae" stroke-width="2"/>',
    tummy: '<path d="M19 8v8q-11 5-8 17 4 12 13 5 9 7 13-5 3-12-8-17V8" fill="#e9ad85" stroke="#aa6e57" stroke-width="3"/><path d="M15 27q9-8 18 0" fill="none" stroke="#79a776" stroke-width="3"/>',
    pale: '<circle cx="24" cy="23" r="17" fill="#dbe1c7"/><path d="M10 19q3-18 20-10 7 4 8 13-14-8-28-2Z" fill="#5a453a"/><path d="M17 24h3m9 0h3m-10 8h6" stroke="#675149" stroke-width="2.5" stroke-linecap="round"/>',
    queasy: '<circle cx="24" cy="23" r="17" fill="#dbe1c7"/><path d="M14 23h5m10 0h5m-10 8q4-4 8 0" stroke="#675149" stroke-width="2.5" stroke-linecap="round"/><path d="M6 12q9 2 3 9 10-1 11-8" fill="none" stroke="#70a56c" stroke-width="3"/>',
    ankle: '<path d="M14 10v16q0 9 11 9h16v-8H27q-4 0-4-5V10Z" fill="#eab08b" stroke="#a86c59" stroke-width="3"/><ellipse cx="28" cy="29" rx="9" ry="7" fill="#f18c7e" opacity=".8"/>',
    pain: '<path d="m24 3 5 11 11-6-3 12 12 4-12 5 5 12-12-4-6 11-3-12-12 5 5-12-11-6 12-3-3-12 11 6Z" fill="#f4c15f" stroke="#d49042" stroke-width="2"/><circle cx="24" cy="25" r="5" fill="#fff"/>',
    walking: '<circle cx="24" cy="8" r="5" fill="#589d83"/><path d="m22 15-6 10 8 5m-8-5-7 8m15-3 7 8m-15-13 11-1" fill="none" stroke="#589d83" stroke-width="4" stroke-linecap="round"/><path d="m8 8 32 32" stroke="#e36a62" stroke-width="4" stroke-linecap="round"/>'
  }[id] || "";
  return `<svg viewBox="0 0 48 48" aria-hidden="true">${art}</svg>`;
}

function initLevel3_1() {
  stopLevel3Games();
  resetAttemptBreakdown();
  helpGame = { score: 0, streak: 0, bestStreak: 0, roundIndex: 0, roundsCompleted: 0, correctInRound: 0, wrongInRound: 0, selected: "", mood: "neutral", grownupArrives: false, medicineHand: false, done: false };
  paintScoreDashboard(0);
  renderHelpRound();
  const dropZone = document.getElementById("helpDropZone");
  dropZone.ondragover = event => { event.preventDefault(); dropZone.classList.add("is-drop-ready"); };
  dropZone.ondragleave = event => { if (!dropZone.contains(event.relatedTarget)) dropZone.classList.remove("is-drop-ready"); };
  dropZone.ondrop = event => {
    event.preventDefault();
    dropZone.classList.remove("is-drop-ready");
    const slot = event.target.closest(".help-item-slot");
    applyHelpItem(event.dataTransfer.getData("text/plain") || helpGame.selected, slot ? Number(slot.dataset.itemSlot) : undefined);
  };
  dropZone.querySelectorAll(".help-item-slot").forEach(slot => {
    slot.onclick = () => applyHelpItem(helpGame.selected, Number(slot.dataset.itemSlot));
    slot.ondragover = event => { event.preventDefault(); slot.classList.add("is-target"); };
    slot.ondragleave = () => slot.classList.remove("is-target");
    slot.ondrop = event => {
      event.preventDefault();
      event.stopPropagation();
      slot.classList.remove("is-target");
      applyHelpItem(event.dataTransfer.getData("text/plain") || helpGame.selected, Number(slot.dataset.itemSlot));
    };
  });
}

function renderHelpRound() {
  hideFeedbackToast();
  const round = HELP_ROUNDS[helpGame.roundIndex];
  helpGame.correctInRound = 0;
  helpGame.wrongInRound = 0;
  helpGame.mood = "neutral";
  helpGame.grownupArrives = false;
  helpGame.medicineHand = false;
  helpGame.selected = "";
  helpGame.done = false;
  document.getElementById("helpRoundTitle").textContent = `ROUND ${helpGame.roundIndex + 1} · ${round.title.toUpperCase()}`;
  document.getElementById("helpQuestionText").textContent = round.question;
  document.getElementById("helpProgress").textContent = `Situation ${helpGame.roundIndex + 1}/4`;
  syncMobileProgress("helpProgress");
  document.getElementById("helpSceneImage").innerHTML = renderHelpScene(round, "neutral", false, false);
  document.getElementById("helpSymptomIcons").innerHTML = round.symptoms.map(([art, label]) => `<span class="help-symptom"><span>${helpSymptomArt(art)}</span><small>${label}</small></span>`).join("");
  document.getElementById("helpComfortMeter").innerHTML = [0, 1, 2].map(index => `<span class="comfort-heart" data-heart="${index}" aria-hidden="true">♥</span>`).join("");
  document.getElementById("helpComfortMeter").setAttribute("aria-label", "Comfort meter: zero of three hearts filled");
  document.getElementById("helpFeedback").textContent = "";
  document.getElementById("helpFeedback").className = "help-feedback";
  document.getElementById("helpGrownupBubble").hidden = true;
  const stars = document.getElementById("helpRoundStars");
  stars.hidden = true;
  stars.classList.remove("is-visible");
  document.querySelectorAll(".help-item-slot").forEach((slot, index) => {
    slot.innerHTML = "";
    slot.disabled = false;
    slot.classList.remove("is-filled", "is-target");
    slot.setAttribute("aria-label", `Empty item spot ${index + 1}`);
  });
  const tray = document.getElementById("helpItemTray");
  tray.innerHTML = `<div class="help-tray-heading"><h3>Helpful items</h3><p>Drag or tap an item to an empty bedside spot.</p></div>` + round.items.map(item => `<button class="help-item" type="button" draggable="true" data-help-id="${item.id}" aria-label="Tap or drag ${item.label} to an empty spot"><span class="help-item-art">${renderHelpItemArt(item.art)}</span><span>${item.label}</span></button>`).join("");
  tray.querySelectorAll(".help-item").forEach(button => {
    button.addEventListener("click", event => {
      if (button.dataset.suppressClick === "true") {
        event.preventDefault();
        delete button.dataset.suppressClick;
        return;
      }
      selectHelpItem(button.dataset.helpId);
    });
    button.addEventListener("pointerdown", event => startHelpItemTouchDrag(button, event));
    button.addEventListener("dragstart", event => {
      selectHelpItem(button.dataset.helpId);
      event.dataTransfer.setData("text/plain", button.dataset.helpId);
      event.dataTransfer.effectAllowed = "move";
    });
  });
}

function startHelpItemTouchDrag(button, event) {
  if (event.pointerType === "mouse" || helpGame?.done || button.disabled) return;
  const itemId = button.dataset.helpId;
  const startX = event.clientX;
  const startY = event.clientY;
  let ghost = null;
  let activeSlot = null;

  const move = moveEvent => {
    if (moveEvent.pointerId !== event.pointerId) return;
    const distance = Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY);
    if (!ghost && distance < 8) return;
    if (!ghost) {
      selectHelpItem(itemId);
      ghost = button.cloneNode(true);
      ghost.className = "help-item-drag-ghost";
      document.body.appendChild(ghost);
    }
    moveEvent.preventDefault();
    ghost.style.left = `${moveEvent.clientX - ghost.offsetWidth / 2}px`;
    ghost.style.top = `${moveEvent.clientY - ghost.offsetHeight / 2}px`;
    const slot = document.elementFromPoint(moveEvent.clientX, moveEvent.clientY)?.closest(".help-item-slot");
    if (activeSlot && activeSlot !== slot) activeSlot.classList.remove("is-target");
    activeSlot = slot;
    activeSlot?.classList.add("is-target");
  };

  const finish = endEvent => {
    if (endEvent.pointerId !== event.pointerId) return;
    document.removeEventListener("pointermove", move);
    document.removeEventListener("pointerup", finish);
    document.removeEventListener("pointercancel", cancel);
    activeSlot?.classList.remove("is-target");
    if (!ghost) return;
    ghost.remove();
    const slot = document.elementFromPoint(endEvent.clientX, endEvent.clientY)?.closest(".help-item-slot");
    if (slot) {
      button.dataset.suppressClick = "true";
      setTimeout(() => delete button.dataset.suppressClick, 500);
      applyHelpItem(itemId, Number(slot.dataset.itemSlot));
    }
  };

  const cancel = cancelEvent => {
    if (cancelEvent.pointerId !== event.pointerId) return;
    document.removeEventListener("pointermove", move);
    document.removeEventListener("pointerup", finish);
    document.removeEventListener("pointercancel", cancel);
    activeSlot?.classList.remove("is-target");
    ghost?.remove();
  };

  document.addEventListener("pointermove", move, { passive: false });
  document.addEventListener("pointerup", finish);
  document.addEventListener("pointercancel", cancel);
}

function selectHelpItem(itemId) {
  if (!helpGame || helpGame.done) return;
  helpGame.selected = itemId;
  document.querySelectorAll(".help-item").forEach(button => button.classList.toggle("is-selected", button.dataset.helpId === itemId));
}

function updateHelpPatient() {
  const round = HELP_ROUNDS[helpGame.roundIndex];
  document.getElementById("helpSceneImage").innerHTML = renderHelpScene(round, helpGame.mood, helpGame.grownupArrives, helpGame.medicineHand);
  document.getElementById("helpDropZone").classList.toggle("has-grownup", helpGame.grownupArrives || helpGame.medicineHand);
}

function applyHelpItem(itemId, slotIndex) {
  if (!helpGame || helpGame.done || !itemId) return;
  const round = HELP_ROUNDS[helpGame.roundIndex];
  const item = round.items.find(candidate => candidate.id === itemId);
  const button = document.querySelector(`.help-item[data-help-id="${itemId}"]`);
  const feedback = document.getElementById("helpFeedback");
  if (!item || !button || button.disabled) return;
  if (!item.helpful) {
    recordLevel3Wrong(helpGame, "helpScore");
    helpGame.wrongInRound += 1;
    helpGame.mood = "uncomfortable";
    button.disabled = true;
    button.classList.add("is-used");
    showFeedbackToast(false, item.label, item.response, LEVEL3_NOTE_DURATION_MS);
    feedback.textContent = "Not a helpful choice. Choose a safer item.";
    feedback.className = "help-feedback is-gentle";
    updateHelpPatient();
    const meter = document.getElementById("helpComfortMeter");
    meter.classList.add("is-dipping");
    setTimeout(() => meter.classList.remove("is-dipping"), 650);
    helpGame.selected = "";
    return;
  }
  const slots = Array.from(document.querySelectorAll(".help-item-slot"));
  const targetSlot = slotIndex === undefined ? slots.find(slot => !slot.classList.contains("is-filled")) : slots[slotIndex];
  if (!targetSlot || targetSlot.classList.contains("is-filled")) return;
  targetSlot.innerHTML = renderHelpItemArt(item.art);
  targetSlot.classList.add("is-filled");
  targetSlot.disabled = true;
  targetSlot.setAttribute("aria-label", `${item.label} placed in spot ${slotIndex === undefined ? slots.indexOf(targetSlot) + 1 : slotIndex + 1}`);
  button.disabled = true;
  button.classList.add("is-used");
  helpGame.selected = "";
  helpGame.correctInRound += 1;
  helpGame.mood = "happy";
  helpGame.grownupArrives = item.callGrownup;
  helpGame.medicineHand = item.adultOnly;
  recordLevel3Correct(helpGame, "helpScore");
  showFeedbackToast(true, item.label, item.response, LEVEL3_NOTE_DURATION_MS);
  feedback.textContent = "Helpful choice!";
  feedback.className = "help-feedback is-helpful";
  updateHelpPatient();
  const comfort = document.getElementById("helpComfortMeter");
  comfort.querySelector(`[data-heart="${helpGame.correctInRound - 1}"]`)?.classList.add("is-filled");
  comfort.setAttribute("aria-label", `Comfort meter: ${helpGame.correctInRound} of three hearts filled`);
  if (item.adultOnly) {
    document.getElementById("helpGrownupBubble").hidden = false;
    document.getElementById("helpGrownupBubble").textContent = "Only grown-ups choose medicine!";
  } else if (item.callGrownup) {
    document.getElementById("helpGrownupBubble").hidden = false;
    document.getElementById("helpGrownupBubble").textContent = "A grown-up is here to help!";
    const bonusHeart = document.createElement("span");
    bonusHeart.className = "help-bonus-heart";
    bonusHeart.textContent = "♥";
    document.getElementById("helpDropZone").appendChild(bonusHeart);
    setTimeout(() => bonusHeart.remove(), 1500);
  } else {
    document.getElementById("helpGrownupBubble").hidden = true;
  }
  if (helpGame.correctInRound === 3) finishHelpRound();
}

function finishHelpRound() {
  helpGame.done = true;
  helpGame.roundsCompleted += 1;
  const starCount = helpGame.wrongInRound === 0 ? 3 : helpGame.wrongInRound === 1 ? 2 : 1;
  const stars = document.getElementById("helpRoundStars");
  stars.innerHTML = Array.from({ length: 3 }, (_, index) => `<span class="${index < starCount ? "is-earned" : ""}">★</span>`).join("");
  stars.hidden = false;
  requestAnimationFrame(() => stars.classList.add("is-visible"));
  document.getElementById("helpFeedback").textContent = `Round complete · ${starCount} ${starCount === 1 ? "star" : "stars"}!`;
  if (helpGame.roundsCompleted === HELP_ROUNDS.length) {
    level3AdvanceTimer = setTimeout(() => showCommonCompletion("3.1", helpGame.score, 135, helpGame.bestStreak, "You helped four family members feel more comfortable. Always ask a grown-up about medicine.", true), 1500);
    return;
  }
  level3AdvanceTimer = setTimeout(() => {
    helpGame.roundIndex += 1;
    renderHelpRound();
  }, 1500);
}

const emergencyRounds = [
  {
    title: "Snake Bite", situation: "A snake bit someone on the leg while hiking.", scene: "snake", note: "Staying still can slow venom spreading. do not try home remedies and take to hospital immediately", options: [
      { label: "Keep them still and calm; take to nearest hospital", art: "snake_still", correct: true },
      { label: "Try to suck out the venom", art: "snake_suck", correct: false, why: "Sucking venom does not help and can cause more harm." },
      { label: "Run around to get help faster", art: "snake_run", correct: false, why: "Movement can make venom spread faster. Stay with them and call a grown-up." },
      { label: "Put ice directly on the bite", art: "snake_ice", correct: false, why: "Ice is not a safe treatment for a snake bite. Get a grown-up urgently." }
    ]
  },
  {
    title: "Choking", situation: "A friend is coughing hard, pointing at their throat, and cannot talk.", scene: "choking", note: "Because no sound means no air is moving — they can't cough it out alone. Back blows jolt it loose; abdominal thrusts push air up to force it out.", options: [
      { label: "Back blows, then abdominal thrusts, repeat until clear. Call for help.", art: "choke_grownup", correct: true },
      { label: "Give them water to wash it down", art: "choke_water", correct: false, why: "Water can make choking worse. Get a grown-up immediately." },
      { label: "Pat their back yourself without an adult", art: "choke_pat", correct: false, why: "A grown-up should guide safe choking help. Call one right away." },
      { label: "Wait and see if it passes", art: "choke_wait", correct: false, why: "Choking can turn serious fast. Tell a grown-up now." }
    ]
  },
  {
    title: "Cut or Scrape", situation: "Someone fell off a bike. Their knee is scraped and bleeding a little.", scene: "scrape", note: "Gentle cleaning helps prevent infection, and a clean bandage protects the scrape while it heals.", options: [
      { label: "Clean gently with water and cover with a bandage", art: "scrape_clean", correct: true },
      { label: "Leave it uncovered and dirty", art: "scrape_dirty", correct: false, why: "Dirt can lead to infection. Ask a grown-up to help clean and cover it." },
      { label: "Pick at the scrape", art: "scrape_pick", correct: false, why: "Picking can hurt the skin and slow healing. Leave it alone and tell a grown-up." },
      { label: "Ignore it completely", art: "scrape_ignore", correct: false, why: "Even a small scrape should be cleaned gently. Ask a grown-up for help." }
    ]
  },
  {
    title: "Burn", situation: "Someone touched a hot pan. Their hand feels hot and looks red.", scene: "burn", note: "Cool running water can soothe a burn. Ice and butter can damage skin; never pop blisters.", options: [
      { label: "Run cool (not icy) water over it and tell a grown-up", art: "burn_cool", correct: true },
      { label: "Put ice directly on it", art: "burn_ice", correct: false, why: "Ice can damage burned skin. Use cool running water and tell a grown-up." },
      { label: "Put butter on it", art: "burn_butter", correct: false, why: "Butter is not a safe burn treatment. Cool the area with running water and tell a grown-up." },
      { label: "Pop any blisters", art: "burn_poke", correct: false, why: "Blisters protect healing skin. Do not pop them; tell a grown-up." }
    ]
  }
];

function level3EmergencyScene(scene) {
  const details = {
    snake: ["#e7f3e8", "#4b956e", "A hiking trail", "M36 142q30-26 59 0t58 0", "M108 126q14-13 24 1t17-2"],
    choking: ["#f5edf0", "#bd7381", "A friend needs help", "M47 144q54-37 108 0", "M115 104q-8-16 0-27"],
    scrape: ["#eef4fb", "#6688b8", "A bike ride", "M37 144h135", "M106 113l17 18m-17 0 17-18"],
    burn: ["#fff1e3", "#e48b53", "A warm kitchen", "M35 144h137", "M120 116q-12-14 0-27 12 13 0 27m18 0q-10-10 0-20 10 10 0 20"]
  }[scene];
  return `<svg class="decision-scene-svg" viewBox="0 0 320 190" role="img" aria-label="Illustration: ${details[2]}"><rect width="320" height="190" fill="${details[0]}"/><circle cx="268" cy="37" r="19" fill="#f2c56f" opacity=".86"/><path d="${details[3]}" fill="none" stroke="#8bb9a7" stroke-width="12" stroke-linecap="round"/><path d="${details[4]}" fill="none" stroke="${details[1]}" stroke-width="7" stroke-linecap="round"/><ellipse cx="142" cy="77" rx="28" ry="29" fill="#eab28e"/><path d="M115 75q7-39 36-27 18 8 20 29-26-13-56-2Z" fill="#594239"/><path d="M128 81h3m23 0h3m-20 12q6 4 12 0" stroke="#69493d" stroke-width="3" stroke-linecap="round"/><path d="M106 116q35-24 70 0l14 47H91Z" fill="${details[1]}"/><path d="M108 120q-23 1-32 24m97-24q24 0 32 24" fill="none" stroke="#eab28e" stroke-width="11" stroke-linecap="round"/><rect x="82" y="20" width="156" height="29" rx="14" fill="#fff" opacity=".78"/><text x="160" y="40" text-anchor="middle" fill="#274753" font-size="12" font-weight="800" font-family="system-ui,sans-serif">${details[2]}</text></svg>`;
}

function initLevel3_2() {
  stopLevel3Games();
  resetAttemptBreakdown();
  emergencyGame = { score: 0, streak: 0, bestStreak: 0, index: 0, correct: 0, locked: false };
  paintScoreDashboard(0);
  renderLevel3EmergencyRound();
}

function renderLevel3EmergencyRound() {
  hideFeedbackToast();
  const round = emergencyRounds[emergencyGame.index];
  emergencyGame.locked = false;
  document.getElementById("emergencyTitle").textContent = round.title;
  document.getElementById("emergencySituation").textContent = round.situation;
  document.getElementById("emergencyScene").innerHTML = level3EmergencyScene(round.scene);
  document.getElementById("emergencyRoundLabel").textContent = `ROUND ${emergencyGame.index + 1} OF ${emergencyRounds.length}`;
  document.getElementById("emergencyProgress").textContent = `Situation ${emergencyGame.index + 1}/${emergencyRounds.length}`;
  syncMobileProgress("emergencyProgress");
  const feedback = document.getElementById("emergencyFeedback");
  feedback.textContent = "Choose the safest first step.";
  feedback.className = "decision-feedback";
  const shuffledOptions = shuffleArray(round.options);
  const wrap = document.getElementById("emergencyOptions");
  wrap.innerHTML = shuffledOptions.map((option, index) => `<button class="decision-opt level3-emergency-opt" type="button" data-option-index="${index}"><span class="opt-cartoon-scene">${level3OptionArt(option.art)}</span><span class="opt-label">${option.label}</span></button>`).join("");
  wrap.querySelectorAll(".decision-opt").forEach((button, index) => button.addEventListener("click", () => answerLevel3Emergency(shuffledOptions[index], button)));
}

function answerLevel3Emergency(option, button) {
  if (emergencyGame.locked) return;
  const round = emergencyRounds[emergencyGame.index];
  const feedback = document.getElementById("emergencyFeedback");
  emergencyGame.locked = true;
  document.querySelectorAll(".level3-emergency-opt").forEach(node => node.disabled = true);
  if (!option.correct) {
    recordLevel3Wrong(emergencyGame, "emergencyScore");
    showFeedbackToast(false, `Try a safer response: ${round.title}`, option.why, LEVEL3_NOTE_DURATION_MS);
    feedback.textContent = "Not the safest choice. Moving to the next situation.";
    feedback.className = "decision-feedback decision-feedback-think";
    level3AdvanceTimer = setTimeout(advanceLevel3Emergency, 1900);
    return;
  }
  emergencyGame.correct += 1;
  button.classList.add("opt-correct");
  recordLevel3Correct(emergencyGame, "emergencyScore");
  showFeedbackToast(true, round.title, round.note, LEVEL3_NOTE_DURATION_MS);
  feedback.textContent = "Safe choice! Moving to the next situation.";
  feedback.className = "decision-feedback decision-feedback-good";
  level3AdvanceTimer = setTimeout(advanceLevel3Emergency, 2200);
}

function advanceLevel3Emergency() {
  emergencyGame.index += 1;
  if (emergencyGame.index === emergencyRounds.length) {
    showCommonCompletion("3.2", emergencyGame.score, 45, emergencyGame.bestStreak, "In an emergency, stay calm and get a grown-up right away.", true);
  } else {
    renderLevel3EmergencyRound();
  }
}

const triageSituations = [
  { title: "A mild cold", detail: "A runny nose and sneezing, but breathing comfortably.", art: "cold", category: "home", note: "Rest and fluids can help with mild symptoms. Tell a grown-up if symptoms get worse." },
  { title: "A small scrape", detail: "A tiny scrape that stops bleeding with gentle pressure.", art: "scrape", category: "home", note: "A grown-up can gently rinse a small scrape and cover it with a clean bandage." },
  { title: "An earache", detail: "An earache that is getting worse and needs medical advice.", art: "earache", category: "doctor", note: "A worsening earache needs advice from a healthcare professional; ask a grown-up to arrange help." },
  { title: "A cut near the eye", detail: "A small cut close to the eye after a fall.", art: "eye-cut", category: "doctor", note: "Injuries near the eye should be checked by a healthcare professional. Tell a grown-up promptly." },
  { title: "A fever that lasts", detail: "A fever that has continued for several days.", art: "fever", category: "doctor", note: "A fever lasting several days needs medical advice. Tell a grown-up so they can contact a clinician." },
  { title: "Trouble breathing", detail: "Someone is struggling to breathe normally.", art: "breathing", category: "emergency", note: "Trouble breathing is an emergency. Get a grown-up and emergency help immediately." },
  { title: "Heavy bleeding", detail: "A deep wound is bleeding heavily and will not stop.", art: "bleeding", category: "emergency", note: "Heavy bleeding needs urgent help. Alert a grown-up and emergency services right away." },
  { title: "Very sleepy with a fever", detail: "A person with a fever is unusually drowsy and hard to wake.", art: "sleepy-fever", category: "emergency", note: "Being difficult to wake with a fever is an emergency. Get a grown-up and urgent medical help now." }
];

function shuffleTriageSituations() {
  for (let attempt = 0; attempt < 40; attempt++) {
    const shuffled = shuffleArray(triageSituations);
    const hasLongRun = shuffled.some((situation, index) =>
      index > 1 && situation.category === shuffled[index - 1].category && situation.category === shuffled[index - 2].category
    );
    if (!hasLongRun) return shuffled;
  }
  return shuffleArray(triageSituations);
}
let triageDeck = [];

function triageSceneArt(scene) {
  const scenes = {
    cold: ["#e6f2f5", '<circle cx="68" cy="37" r="20" fill="#eab28e"/><path d="M48 37q2-29 27-21 15 5 14 25-18-13-41-4Z" fill="#594239"/><path d="M51 63q17-13 34 0l10 28H42Z" fill="#64a7a0"/><path d="M84 51q13-4 17 3m-17 4 13 1" stroke="#8c5b51" stroke-width="3"/><path d="M107 50q10 4 0 9m7-17q10 4 0 9" fill="none" stroke="#7bb9c4" stroke-width="3"/>'],
    scrape: ["#eaf1f5", '<path d="M42 26h45v58H42Z" fill="#eab28e"/><path d="M42 65h45v24H42Z" fill="#548d79"/><path d="m55 69 11-8 12 8-2 13H57Z" fill="#fff" stroke="#54a58e" stroke-width="3"/><path d="M66 64v18m-10-9h20" stroke="#63b89a" stroke-width="3"/>'],
    earache: ["#f4edf0", '<circle cx="68" cy="41" r="25" fill="#eab28e"/><path d="M43 40q4-33 33-25 19 6 18 30-18-14-50-5Z" fill="#594239"/><path d="M88 40q12 2 6 17-5 12-14 5" fill="none" stroke="#b76d62" stroke-width="5"/><path d="M98 41q10 5 0 11m5-20q11 5 1 11" fill="none" stroke="#df8f63" stroke-width="3"/>'],
    "eye-cut": ["#edf2f8", '<circle cx="68" cy="43" r="27" fill="#eab28e"/><path d="M42 41q4-33 34-24 18 5 19 28-20-15-53-5Z" fill="#594239"/><path d="M53 42q6-4 12 0m11 0q6-4 12 0" fill="none" stroke="#594239" stroke-width="3"/><path d="m83 35 12-5m-10 10 12-5" stroke="#d36e63" stroke-width="3" stroke-linecap="round"/><path d="M50 72q18-13 37 0l8 20H42Z" fill="#7199bf"/>'],
    fever: ["#fff1e5", '<circle cx="68" cy="43" r="24" fill="#eab28e"/><path d="M45 42q2-32 29-25 16 4 19 29-20-17-48-4Z" fill="#594239"/><path d="M50 69q18-11 35 0l8 24H43Z" fill="#e39772"/><rect x="107" y="30" width="13" height="44" rx="7" fill="#fff" stroke="#839ca2" stroke-width="3"/><path d="M113 42v27" stroke="#e47766" stroke-width="4"/><circle cx="113" cy="71" r="6" fill="#e47766"/>'],
    breathing: ["#e8f2ed", '<circle cx="68" cy="34" r="19" fill="#eab28e"/><path d="M49 34q4-25 25-19 12 4 14 25-20-11-39-3Z" fill="#594239"/><path d="M48 58q20-14 40 0l11 36H38Z" fill="#5d8ea7"/><path d="M67 59v26m0-15q-15 4-13 17m13-17q15 4 13 17" fill="none" stroke="#d5f1e5" stroke-width="4" stroke-linecap="round"/><path d="M103 49h18m-18 9h13" stroke="#e18268" stroke-width="3" stroke-linecap="round"/>'],
    bleeding: ["#f8ece8", '<path d="M42 31h48v53H42Z" fill="#eab28e"/><path d="M42 63h48v27H42Z" fill="#6085a4"/><path d="m58 57 12-8 13 8v20H58Z" fill="#fff" stroke="#d87a70" stroke-width="3"/><path d="M71 52v30m-12-15h24" stroke="#dc766d" stroke-width="4"/><path d="M107 38q-11 15 0 19 11-4 0-19Zm12 24q-8 11 0 14 8-3 0-14Z" fill="#e37468"/>'],
    "sleepy-fever": ["#f1edf5", '<path d="M40 61q27-16 55 0v31H40Z" fill="#fff"/><circle cx="66" cy="47" r="20" fill="#eab28e"/><path d="M47 46q2-27 25-22 12 4 15 27-18-12-40-5Z" fill="#594239"/><path d="M59 49h5m9 0h5" stroke="#64483e" stroke-width="3" stroke-linecap="round"/><path d="M111 31v35" stroke="#839ca2" stroke-width="8" stroke-linecap="round"/><circle cx="111" cy="70" r="7" fill="#e47766"/><path d="M108 41v27" stroke="#e47766" stroke-width="3"/>']
  };
  const [background, illustration] = scenes[scene] || scenes.cold;
  return `<svg viewBox="0 0 150 105" aria-hidden="true"><rect width="150" height="105" rx="13" fill="${background}"/><circle cx="124" cy="20" r="11" fill="#f2c56f" opacity=".75"/><path d="M11 94h128" stroke="#cadae0" stroke-width="3" stroke-linecap="round"/>${illustration}</svg>`;
}

function initLevel3_3() {
  stopLevel3Games();
  resetAttemptBreakdown();
  triageGame = { score: 0, streak: 0, bestStreak: 0, index: 0, correct: 0, locked: false };
  triageDeck = shuffleTriageSituations();
  paintScoreDashboard(0);
  document.querySelectorAll(".triage-chute").forEach(button => {
    button.onclick = () => handleTriageSort(button.dataset.category);
    button.ondragover = event => { event.preventDefault(); button.classList.add("is-target"); };
    button.ondragleave = () => button.classList.remove("is-target");
    button.ondrop = event => {
      event.preventDefault();
      button.classList.remove("is-target");
      handleTriageSort(button.dataset.category);
    };
  });
  renderTriageCard();
}

function renderTriageCard() {
  hideFeedbackToast();
  const situation = triageDeck[triageGame.index];
  const card = document.getElementById("triageCard");
  triageGame.locked = false;
  document.getElementById("triageProgress").textContent = `Card ${triageGame.index + 1}/${triageDeck.length}`;
  syncMobileProgress("triageProgress");
  card.innerHTML = `<span class="triage-card-art">${triageSceneArt(situation.art)}</span><strong>${situation.title}</strong><span>${situation.detail}</span>`;
  card.ondragstart = event => {
    event.dataTransfer.setData("text/plain", "triage-card");
    event.dataTransfer.effectAllowed = "move";
  };
  const duration = Math.max(8500, 16000 - triageGame.index * 900);
  const deadline = document.getElementById("triageDeadlineBar");
  deadline.style.animation = "none";
  void deadline.offsetWidth;
  deadline.style.animation = `triageDeadline ${duration}ms linear forwards`;
  clearTimeout(triageTimer);
  triageTimer = setTimeout(() => handleTriageSort("", true), duration);
}

function handleTriageSort(category, timedOut = false) {
  if (!triageGame || triageGame.locked) return;
  const situation = triageDeck[triageGame.index];
  const feedback = document.getElementById("triageFeedback");
  const card = document.getElementById("triageCard");
  const categoryLabel = category === "home" ? "Home Care" : category === "doctor" ? "Doctor" : "Emergency";
  clearTimeout(triageTimer);
  triageGame.locked = true;
  if (category !== situation.category) {
    recordLevel3Wrong(triageGame, "triageScore");
    const correctCategory = situation.category === "home" ? "Home Care" : situation.category === "doctor" ? "Doctor" : "Emergency";
    showFeedbackToast(false, `Best fit: ${correctCategory}`, situation.note, LEVEL3_NOTE_DURATION_MS);
    feedback.textContent = timedOut ? "Time is up. Moving to the next situation." : "Not quite. Moving to the next situation.";
    feedback.className = "triage-feedback is-retry";
    card.classList.add("is-missed");
    level3AdvanceTimer = setTimeout(() => {
      advanceTriageCard();
    }, 1700);
    return;
  }
  triageGame.correct += 1;
  recordLevel3Correct(triageGame, "triageScore");
  showFeedbackToast(true, categoryLabel, situation.note, LEVEL3_NOTE_DURATION_MS);
  feedback.textContent = "Correct sort!";
  feedback.className = "triage-feedback is-sorted";
  card.classList.add("is-sorted");
  level3AdvanceTimer = setTimeout(advanceTriageCard, 750);
}

function advanceTriageCard() {
  triageGame.index += 1;
  if (triageGame.index === triageDeck.length) {
    showCommonCompletion("3.3", triageGame.score, 95, triageGame.bestStreak, "You cleared every situation. When unsure, tell a grown-up!", true);
    return;
  }
  const card = document.getElementById("triageCard");
  card.classList.remove("is-sorted", "is-missed");
  renderTriageCard();
  const feedback = document.getElementById("triageFeedback");
  feedback.textContent = "Choose the chute that fits this situation.";
  feedback.className = "triage-feedback";
}

const careMissions = [
  {
    title: "Home from School",
    scene: "school",
    story: "Ravi just burst in with a dusty bag and a rumbling tummy. Get him clean before snack time!",
    question: "What should Ravi do, in order, to get clean before snack time?",
    note: "Dirt stays at the door, and clean hands and clothes keep germs off the sofa, bed and snacks.",
    steps: [
      { id: "shoes", art: "shoes", label: "Take shoes off" },
      { id: "bag", art: "bag", label: "Put bag away" },
      { id: "soap", art: "soap", label: "Wash hands with soap" },
      { id: "towel", art: "towel", label: "Dry with towel" },
      { id: "clothes", art: "shirt", label: "Change clothes" },
      { id: "snack", art: "apple", label: "Sit for snack" }
    ]
  },
  {
    title: "Lunch Is Ready",
    scene: "playtime",
    story: "Arjun just came in from playing and lunch smells amazing. His hands have been everywhere!",
    question: "What should Arjun do, in order, before and while he eats?",
    note: "Washing, rinsing, drying, and using your own clean plate and spoon keep germs away from your meal.",
    steps: [
      { id: "soap", art: "soap", label: "Wash with soap" },
      { id: "rinse", art: "water", label: "Rinse hands" },
      { id: "towel", art: "towel", label: "Dry with towel" },
      { id: "table", art: "chair", label: "Sit at table" },
      { id: "spoon", art: "spoon", label: "Take own plate and spoon" }
    ]
  },
  {
    title: "The Big Sneeze",
    scene: "sneeze",
    story: "Sam's sneeze is about to launch a germ cloud at his friends. Save the day!",
    question: "What should Sam do, in order, when sneezing?",
    note: "The elbow catches the germs, the bin traps them, and washing clears any that remain.",
    steps: [
      { id: "elbow", art: "elbow", label: "Cover with elbow while sneezing" },
      { id: "tissue", art: "tissue", label: "Wipe nose with tissue" },
      { id: "bin", art: "bin", label: "Leave tissue in bin" },
      { id: "soap", art: "soap", label: "Wash with soap" },
      { id: "dry", art: "towel", label: "Dry hands" }
    ]
  },
  {
    title: "Sleepy Bedtime",
    scene: "bedtime",
    story: "The moon is up and Zoya is yawning. Help her get fresh and ready for sweet dreams!",
    question: "What should Zoya do, in order, to get ready for bed?",
    note: "Clean teeth, skin and clothes mean a fresh, healthy sleep.",
    steps: [
      { id: "brush", art: "toothbrush", label: "Brush 2 minutes" },
      { id: "wash", art: "faucet", label: "Wash face and feet" },
      { id: "towel", art: "towel", label: "Dry with towel" },
      { id: "pajamas", art: "shirt", label: "Put on clean pajamas" },
      { id: "lights", art: "lamp", label: "Lights off" }
    ]
  }
];

function careSceneArt(scene) {
  const scenes = {
    school: `<path d="M14 112V39l42-20 42 20v73" fill="#f7d8a8" stroke="#18385b" stroke-width="4" stroke-linejoin="round"/><path d="M30 112V62h52v50" fill="#fff1cf" stroke="#18385b" stroke-width="4"/><path d="M41 83h30" stroke="#18385b" stroke-width="4" stroke-linecap="round"/><path d="M132 104V61q0-22 23-22t23 22v43" fill="#65b6a1" stroke="#18385b" stroke-width="4"/><circle cx="154" cy="25" r="21" fill="#f3c99e" stroke="#18385b" stroke-width="4"/><path d="M134 23q3-25 25-20 15 4 16 22-18-11-41-2" fill="#57423d" stroke="#18385b" stroke-width="3"/><circle cx="147" cy="27" r="2.5" fill="#18385b"/><circle cx="161" cy="27" r="2.5" fill="#18385b"/><path d="M147 35q7 6 14 0" fill="none" stroke="#18385b" stroke-width="2.5" stroke-linecap="round"/><path d="M135 75 117 91m49-16 16 12" fill="none" stroke="#f3c99e" stroke-width="9" stroke-linecap="round"/><path d="M118 91q-7 0-10 7l13 8 10-10" fill="#e8a96c" stroke="#18385b" stroke-width="3"/><path d="M10 118h220" stroke="#8abda8" stroke-width="4" stroke-linecap="round"/>`,
    bathroom: `<path d="M20 31h55v49H20z" fill="#e4f4f4" stroke="#18385b" stroke-width="4"/><path d="M29 42h37v26H29z" fill="#fff" stroke="#18385b" stroke-width="3"/><path d="M75 47h17q9 0 9 9v5" fill="none" stroke="#18385b" stroke-width="4" stroke-linecap="round"/><path d="M91 61q0 10 12 10" fill="none" stroke="#5bb5c8" stroke-width="4" stroke-linecap="round"/><path d="M158 51h37v28q0 13-13 13h-12q-12 0-12-13z" fill="#fff" stroke="#18385b" stroke-width="4"/><path d="M163 92v15m27-15v15m-39 0h50" stroke="#18385b" stroke-width="4" stroke-linecap="round"/><circle cx="137" cy="31" r="20" fill="#f3c99e" stroke="#18385b" stroke-width="4"/><path d="M117 30q3-24 23-20 14 3 17 22-16-12-40-2" fill="#493c42" stroke="#18385b" stroke-width="3"/><circle cx="131" cy="33" r="2.5" fill="#18385b"/><circle cx="144" cy="33" r="2.5" fill="#18385b"/><path d="M131 40q6 5 12 0" fill="none" stroke="#18385b" stroke-width="2.5" stroke-linecap="round"/><path d="M125 55q13-9 26 0l10 39h-47z" fill="#f1bd58" stroke="#18385b" stroke-width="4"/><path d="M126 65 99 72m26 1 17 9" fill="none" stroke="#f3c99e" stroke-width="8" stroke-linecap="round"/><path d="M90 72q7-6 13 0m-10 8q7-6 13 0" fill="none" stroke="#5bb5c8" stroke-width="3" stroke-linecap="round"/><path d="M14 119h212" stroke="#8abda8" stroke-width="4" stroke-linecap="round"/>`,
    playtime: `<path d="M22 105V48q0-12 12-12h35q12 0 12 12v57" fill="#f7d8a8" stroke="#18385b" stroke-width="4"/><path d="M36 105V61h31v44" fill="#fff1cf" stroke="#18385b" stroke-width="4"/><circle cx="160" cy="30" r="20" fill="#f3c99e" stroke="#18385b" stroke-width="4"/><path d="M140 29q2-24 24-20 15 3 17 22-18-12-41-2" fill="#57423d" stroke="#18385b" stroke-width="3"/><circle cx="153" cy="32" r="2.5" fill="#18385b"/><circle cx="167" cy="32" r="2.5" fill="#18385b"/><path d="M153 40q7 6 14 0" fill="none" stroke="#18385b" stroke-width="2.5" stroke-linecap="round"/><path d="M143 55q17-10 33 0l11 51h-57z" fill="#6bb29a" stroke="#18385b" stroke-width="4"/><path d="M144 65 125 81m43-15 15 11" fill="none" stroke="#f3c99e" stroke-width="8" stroke-linecap="round"/><circle cx="111" cy="94" r="15" fill="#f2bd52" stroke="#18385b" stroke-width="4"/><path d="m101 84 20 20m0-20-20 20" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M15 117h214" stroke="#8abda8" stroke-width="4" stroke-linecap="round"/>`,
    sneeze: `<circle cx="58" cy="48" r="23" fill="#f3c99e" stroke="#18385b" stroke-width="4"/><path d="M36 47q2-28 25-23 16 3 19 26-20-13-44-3" fill="#493c42" stroke="#18385b" stroke-width="3"/><circle cx="51" cy="50" r="2.5" fill="#18385b"/><circle cx="66" cy="50" r="2.5" fill="#18385b"/><path d="M52 59q7-5 13 0" fill="none" stroke="#18385b" stroke-width="2.5" stroke-linecap="round"/><path d="M40 76q18-12 36 0l11 39H29z" fill="#ee9775" stroke="#18385b" stroke-width="4"/><path d="m46 84 11 13 13-14" fill="none" stroke="#f3c99e" stroke-width="8" stroke-linecap="round"/><path d="M105 45q14-13 25 0m-27 12q17-10 34 2m-29 8q12-6 24 4" fill="none" stroke="#5bb5c8" stroke-width="4" stroke-linecap="round"/><path d="M159 34q9-8 18 0v14q-9 8-18 0z" fill="#b7dba5" stroke="#18385b" stroke-width="3"/><circle cx="165" cy="40" r="2" fill="#18385b"/><circle cx="172" cy="40" r="2" fill="#18385b"/><path d="M165 45q4 3 8 0" fill="none" stroke="#18385b" stroke-width="2" stroke-linecap="round"/><path d="M17 119h210" stroke="#8abda8" stroke-width="4" stroke-linecap="round"/>`,
    bedtime: `<path d="M28 74h175v42H28z" fill="#d8e7f8" stroke="#18385b" stroke-width="4"/><path d="M38 66h53q10 0 10 10v13H38z" fill="#fff" stroke="#18385b" stroke-width="4"/><path d="M105 76q33-21 69 0v29h-69z" fill="#e9a5a4" stroke="#18385b" stroke-width="4"/><path d="M183 15a24 24 0 1 0 24 35 22 22 0 0 1-24-35" fill="#f2bd52" stroke="#18385b" stroke-width="3"/><circle cx="78" cy="47" r="20" fill="#f3c99e" stroke="#18385b" stroke-width="4"/><path d="M58 47q2-23 23-20 14 3 17 23-17-12-40-3" fill="#57423d" stroke="#18385b" stroke-width="3"/><circle cx="72" cy="49" r="2.5" fill="#18385b"/><circle cx="85" cy="49" r="2.5" fill="#18385b"/><path d="M72 57q6 5 12 0" fill="none" stroke="#18385b" stroke-width="2.5" stroke-linecap="round"/><path d="M64 72q14-8 28 0l7 31H55z" fill="#f1bd58" stroke="#18385b" stroke-width="4"/><path d="M102 28 107 17m18 13 8-9m-2 24 12-2" stroke="#e8a84a" stroke-width="3" stroke-linecap="round"/><path d="M18 119h210" stroke="#8abda8" stroke-width="4" stroke-linecap="round"/>`
  };
  return `<svg class="care-scene-svg" viewBox="0 0 240 132" role="img" aria-label="${scene} hygiene story illustration"><rect x="1.5" y="1.5" width="237" height="129" rx="23" fill="#f3f9f4" stroke="#18385b" stroke-width="3"/>${scenes[scene] || scenes.school}</svg>`;
}

function careBubbleArt(art) {
  const illustrations = {
    shoes: `<path d="M15 36q12 2 19-15l9 4q0 12 10 17l8 4q3 2 2 7H14q-5-2-3-8z" fill="#ed9275"/><path d="m34 25 8 4m-4 3 9 2m-10 2 8 2" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
    soap: `<rect x="18" y="23" width="30" height="32" rx="10" fill="#82cbd0"/><path d="M25 23v-6h16v6m-11-11h6" fill="none"/><path d="M27 38h12" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
    towel: `<path d="M19 15h27q5 0 5 5v31q0 5-5 5H19q-5 0-5-5V20q0-5 5-5" fill="#f4c75b"/><path d="M21 24h23m-23 9h23m-23 9h23" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
    shirt: `<path d="m23 18 9-5 9 5 12 8-7 10-6-4v23H17V32l-6 4-7-10z" fill="#7bb7d6"/><path d="M25 17q7 8 14 0" fill="none"/>`,
    water: `<path d="M32 10Q18 28 18 38a14 14 0 0 0 28 0Q46 28 32 10" fill="#75c8d7"/><path d="M25 39q1 6 7 7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
    cloth: `<path d="m15 17 35 3-4 31-34-4z" fill="#f4c75b"/><path d="m20 25 18 19m4-21-19 19" stroke="#fff" stroke-width="3"/>`,
    bag: `<path d="M17 25h30l4 31H13z" fill="#75b99d"/><path d="M23 25v-6q0-9 9-9t9 9v6m-19 9h27" fill="none"/><path d="M27 41h10" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
    apple: `<path d="M32 24q-17-12-22 5-5 19 17 26h10q22-7 17-26-5-17-22-5" fill="#e8786b"/><path d="M32 24q-1-10 8-14m-8 14q-8-8-15-6" fill="none"/><path d="M35 15q8-9 15-4-4 9-15 8" fill="#79b895"/>`,
    toilet: `<path d="M16 14h25v16H16zM14 31h34v7q0 14-13 14h-7q-14 0-14-14z" fill="#fff"/><path d="M21 52v5m22-5v5m-32 0h43" fill="none"/>`,
    faucet: `<path d="M14 29h32v10H14zm8-10h16q7 0 7 8m-24-8v-7h12v7" fill="#7bb7d6"/><path d="M34 40q-4 6 0 9 4-3 0-9" fill="#75c8d7"/>`,
    timer: `<circle cx="32" cy="35" r="21" fill="#f4c75b"/><path d="M27 9h10m-5 5v5m14 1 4-4" fill="none"/><path d="M32 23v13l9 5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
    chair: `<path d="M20 14h25v22H20zm-4 22h33v8H16zm5 8v9m23-9v9" fill="#e99b63"/>`,
    spoon: `<path d="M32 39v18" fill="none"/><ellipse cx="32" cy="23" rx="10" ry="14" fill="#b9c8d2"/>`,
    tissue: `<path d="M15 25q17-16 34 0v30H15z" fill="#fff"/><path d="M22 26q10-19 20 0m-18 12h16m-16 7h12" fill="none"/>`,
    bowl: `<path d="M12 31h40q-2 22-20 22T12 31" fill="#e99b63"/><path d="M16 28q4-12 9 0 6-15 12 0 6-12 11 0" fill="none" stroke="#79b895" stroke-width="4"/>`,
    elbow: `<path d="M16 19q9-7 17 1l5 10 11 3q7 2 3 10l-8 8q-6 4-11-2l-9-10-10-5q-8-5 2-15" fill="#f3c99e"/><path d="m41 17 4-5m6 10 7-2" fill="none" stroke="#75c8d7" stroke-width="3" stroke-linecap="round"/>`,
    bin: `<path d="M17 21h30l-3 35H20z" fill="#83b9aa"/><path d="M14 16h36m-22-5h9" fill="none"/><path d="M25 29v18m14-18v18" stroke="#fff" stroke-width="3"/>`,
    hand: `<path d="M21 53q-9-9-9-20 0-5 5-5 4 0 5 5V17q0-5 5-5t5 5v12-17q0-5 5-5t5 5v18-12q0-5 5-5t5 5v18q0 18-13 20z" fill="#f3c99e"/>`,
    air: `<path d="M11 24h30q8 0 8-7 0-6-6-6-4 0-6 4M11 34h40q7 0 7 7t-7 7q-4 0-6-4M11 44h19" fill="none" stroke="#75b7cc" stroke-width="5" stroke-linecap="round"/>`,
    pocket: `<path d="M14 15h36v42H14z" fill="#7bb7d6"/><path d="M22 29h20v18H22z" fill="#fff"/><path d="M25 31q7-12 14 0" fill="none"/>`,
    toothbrush: `<path d="M17 48 42 23q5-5 9 0t-1 10L25 58q-5 4-9-1t1-9" fill="#ed9275"/><path d="m39 22 7 7m-3-12 7 7m-14-3 7 7" fill="none"/>`,
    lamp: `<path d="M20 26q0-15 12-15t12 15L38 40H26z" fill="#f4c75b"/><path d="M32 40v13m-9 4h18m-9-44V6m15 14 7-4M17 20l-7-4" fill="none"/>`,
    drink: `<path d="M19 20h27l-3 36H22z" fill="#75c8d7"/><path d="m32 20 10-10m-7 3 10 4" fill="none"/><path d="M24 38h17" stroke="#fff" stroke-width="3"/>`,
    tablet: `<rect x="14" y="9" width="36" height="48" rx="5" fill="#7bb7d6"/><rect x="19" y="15" width="26" height="32" rx="2" fill="#fff"/><circle cx="32" cy="52" r="2" fill="#fff"/>`
  };
  return `<svg class="care-bubble-art" viewBox="0 0 64 64" aria-hidden="true"><g stroke="#18385b" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round">${illustrations[art] || illustrations.water}</g></svg>`;
}

function getCareSlots(count) {
  const isNarrow = window.matchMedia("(max-width:560px)").matches;
  const rx = isNarrow ? 37 : 38;
  const ry = isNarrow ? 38 : 39;
  return Array.from({ length: count }, (_, i) => {
    const angle = (-90 + (i * 360) / count) * (Math.PI / 180);
    const x = (50 + rx * Math.cos(angle)).toFixed(2);
    const y = (50 + ry * Math.sin(angle)).toFixed(2);
    return [x, y];
  });
}

function scrambleSteps(steps) {
  let shuffled = steps.slice();
  for (let attempt = 0; attempt < 30; attempt++) {
    shuffled = shuffleArray(steps.slice());
    const isSequential = shuffled.every((s, i) => s.id === steps[i].id);
    if (!isSequential) break;
  }
  return shuffled;
}

function initLevel3_4() {
  stopLevel3Games();
  resetAttemptBreakdown();
  careGame = {
    score: 0,
    streak: 0,
    bestStreak: 0,
    missionIndex: 0,
    stepIndex: 0,
    correct: 0,
    lives: 3,
    route: [],
    locked: false
  };
  paintScoreDashboard(0);
  const livesEl = document.getElementById("careLives");
  if (livesEl) livesEl.textContent = "3";
  renderCareMission();
}

let careDragActive = false;
let careDragMoved = false;
let careDragStartPos = null;
let careDragStartId = null;

function renderCareMission() {
  hideFeedbackToast();
  const mission = careMissions[careGame.missionIndex];
  const stage = document.getElementById("careStage");
  const options = document.getElementById("careOptions");
  careGame.stepIndex = 0;
  careGame.route = [];
  careGame.locked = false;
  careGame.lives = 3;

  const livesEl = document.getElementById("careLives");
  if (livesEl) livesEl.textContent = "3";
  if (stage) stage.className = "care-stage";

  document.getElementById("careMissionLabel").textContent = `MISSION ${careGame.missionIndex + 1} OF ${careMissions.length}`;
  document.getElementById("careMissionTitle").textContent = mission.title;

  const storyDesktop = document.getElementById("careStory");
  if (storyDesktop) storyDesktop.textContent = mission.story;
  const questionDesktop = document.getElementById("careQuestion");
  if (questionDesktop) questionDesktop.textContent = mission.question;

  const storyMobile = document.getElementById("careStoryMobile");
  if (storyMobile) storyMobile.textContent = mission.story;
  const questionMobile = document.getElementById("careQuestionMobile");
  if (questionMobile) questionMobile.textContent = mission.question;

  document.getElementById("careCharacter").innerHTML = careSceneArt(mission.scene);

  const feedback = document.getElementById("careFeedback");
  if (feedback) {
    feedback.textContent = "Tap or drag the bubbles in the right order!";
    feedback.className = "care-feedback";
  }

  const svg = document.getElementById("carePathSvg");
  if (svg) svg.innerHTML = "";

  const slots = getCareSlots(mission.steps.length);
  const scrambled = scrambleSteps(mission.steps);

  options.innerHTML = scrambled.map((step, index) => {
    const [x, y] = slots[index];
    return `<button class="care-option" type="button" data-care-id="${step.id}" style="--slot-x:${x}%;--slot-y:${y}%" aria-label="${step.label}"><span class="care-option-icon">${careBubbleArt(step.art)}</span><span class="care-option-label">${step.label}</span></button>`;
  }).join("");

  // Pointer drag + tap event handlers
  stage.onpointerdown = (e) => {
    if (careGame.locked || e.button > 0) return;
    const option = e.target.closest(".care-option");
    careDragActive = true;
    careDragMoved = false;
    careDragStartPos = { x: e.clientX, y: e.clientY };
    careDragStartId = option ? option.dataset.careId : null;
    try { stage.setPointerCapture(e.pointerId); } catch { }
  };

  stage.onpointermove = (e) => {
    if (!careDragActive || careGame.locked || !careDragStartPos) return;
    const dist = Math.hypot(e.clientX - careDragStartPos.x, e.clientY - careDragStartPos.y);
    if (dist > 8) {
      careDragMoved = true;
      drawCarePath({ x: e.clientX, y: e.clientY });
    }
  };

  stage.onpointerup = (e) => {
    if (!careDragActive) return;
    careDragActive = false;
    careDragMoved = false;
    try { stage.releasePointerCapture(e.pointerId); } catch { }

    const targetOption = document.elementFromPoint(e.clientX, e.clientY)?.closest(".care-option");
    drawCarePath(); // clear temporary line

    if (targetOption) {
      answerCareOption(targetOption);
    }
  };

  stage.onpointercancel = () => {
    careDragActive = false;
    careDragMoved = false;
    drawCarePath();
  };
}

function playCareSuccessSound() {
  const AudioContextType = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextType) return;
  let context;
  try {
    context = careAudioContext || (careAudioContext = new AudioContextType());
  } catch {
    return;
  }
  if (context.state === "suspended") context.resume().catch(() => { });
  const now = context.currentTime;
  const cheerNotes = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6
  cheerNotes.forEach((freq, idx) => {
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now + idx * 0.045);
    gain.gain.setValueAtTime(0.0001, now + idx * 0.045);
    gain.gain.exponentialRampToValueAtTime(0.065, now + idx * 0.045 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.26);
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start(now + idx * 0.045);
    osc.stop(now + idx * 0.045 + 0.28);
  });
}

function spawnCareBubbleEmojis(button) {
  const rect = button.getBoundingClientRect();
  const emojis = ["👏", "⭐", "✨", "🌟", "🎉", "🧼"];
  for (let i = 0; i < 4; i++) {
    const el = document.createElement("span");
    el.className = "care-popup-emoji";
    el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    const offsetX = (Math.random() - 0.5) * 50;
    const offsetY = (Math.random() - 0.5) * 20;
    el.style.left = `${rect.left + rect.width / 2 + offsetX}px`;
    el.style.top = `${rect.top + offsetY}px`;
    el.style.animationDelay = `${i * 0.07}s`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1200);
  }
}

function drawCarePath(tempPointerPoint) {
  const stage = document.getElementById("careStage");
  const svg = document.getElementById("carePathSvg");
  if (!stage || !svg) return;
  const bounds = stage.getBoundingClientRect();
  svg.setAttribute("viewBox", `0 0 ${bounds.width} ${bounds.height}`);

  const points = (careGame?.route || []).map(id => {
    const bubble = document.querySelector(`.care-option[data-care-id="${id}"]`);
    if (!bubble) return null;
    const bRect = bubble.getBoundingClientRect();
    return {
      x: bRect.left + bRect.width / 2 - bounds.left,
      y: bRect.top + bRect.height / 2 - bounds.top
    };
  }).filter(Boolean);

  if (tempPointerPoint) {
    const tempX = tempPointerPoint.x - bounds.left;
    const tempY = tempPointerPoint.y - bounds.top;
    if (points.length === 0 && careDragStartId) {
      const startBubble = document.querySelector(`.care-option[data-care-id="${careDragStartId}"]`);
      if (startBubble) {
        const sRect = startBubble.getBoundingClientRect();
        points.push({
          x: sRect.left + sRect.width / 2 - bounds.left,
          y: sRect.top + sRect.height / 2 - bounds.top
        });
      }
    }
    if (points.length > 0) {
      points.push({ x: tempX, y: tempY });
    }
  }

  if (points.length < 2) {
    svg.innerHTML = "";
    return;
  }

  const d = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  svg.innerHTML = `<path class="care-path-line" d="${d}" />`;
}

function undoLastCareStep() {
  if (!careGame || careGame.locked || careGame.route.length === 0) return;
  const lastId = careGame.route.pop();
  careGame.stepIndex = Math.max(0, careGame.stepIndex - 1);
  careGame.correct = Math.max(0, careGame.correct - 1);

  const button = document.querySelector(`.care-option[data-care-id="${lastId}"]`);
  if (button) {
    button.classList.remove("is-connected");
    const badge = button.querySelector(".care-badge-number");
    if (badge) badge.remove();
  }

  drawCarePath();
  const feedback = document.getElementById("careFeedback");
  if (feedback) {
    feedback.textContent = `Undone. What should come at step ${careGame.stepIndex + 1}?`;
    feedback.className = "care-feedback";
  }
}

function answerCareOption(button) {
  if (!careGame || careGame.locked) return;
  const mission = careMissions[careGame.missionIndex];
  const clickedId = button.dataset.careId;

  // Tapping the last numbered bubble again undoes it
  const lastId = careGame.route[careGame.route.length - 1];
  if (clickedId === lastId) {
    undoLastCareStep();
    return;
  }

  // If already connected earlier in route
  if (careGame.route.includes(clickedId)) {
    const num = careGame.route.indexOf(clickedId) + 1;
    const feedback = document.getElementById("careFeedback");
    if (feedback) {
      feedback.textContent = `Step ${num} is connected. Tap step ${careGame.route.length} to undo.`;
      feedback.className = "care-feedback";
    }
    return;
  }

  const expectedStep = mission.steps[careGame.stepIndex];
  if (clickedId !== expectedStep.id) {
    // WRONG ORDER
    button.classList.remove("is-wrong");
    void button.offsetWidth;
    button.classList.add("is-wrong");
    setTimeout(() => button.classList.remove("is-wrong"), 550);

    // Deduct 5 points
    recordLevel3Wrong(careGame, "careScore");

    // Deduct 1 life (3 lives per question)
    careGame.lives = Math.max(0, careGame.lives - 1);
    const livesEl = document.getElementById("careLives");
    if (livesEl) livesEl.textContent = careGame.lives;

    const feedback = document.getElementById("careFeedback");
    if (feedback) {
      feedback.textContent = "Hmm, what comes first?";
      feedback.className = "care-feedback is-gentle-error";
    }

    // When clicking wrong options 3 times the game must end!
    if (careGame.lives === 0) {
      careGame.locked = true;
      if (feedback) {
        feedback.textContent = "Game Over! You used all 3 lives.";
        feedback.className = "care-feedback is-gentle-error";
      }
      setTimeout(() => {
        const totalSteps = careMissions.reduce((acc, m) => acc + m.steps.length, 0);
        showCommonCompletion(
          "3.4",
          careGame.score,
          totalSteps * 10 + 15,
          careGame.bestStreak,
          "You used all 3 lives. Good hygiene takes practice! Review the routine steps and try connecting them in order.",
          false
        );
      }, 1400);
      return;
    }
    return;
  }

  // CORRECT NEXT STEP!
  const stepNumber = careGame.stepIndex + 1;
  careGame.route.push(clickedId);
  button.classList.add("is-connected");

  // Number badge appears next to it instead of tick
  const badge = document.createElement("span");
  badge.className = "care-badge-number";
  badge.textContent = stepNumber;
  button.appendChild(badge);

  playCareSuccessSound();
  spawnCareBubbleEmojis(button);
  recordLevel3Correct(careGame, "careScore");
  careGame.stepIndex += 1;
  careGame.correct += 1;
  drawCarePath();

  const feedback = document.getElementById("careFeedback");
  if (feedback) {
    feedback.textContent = careGame.stepIndex === mission.steps.length
      ? "Routine complete!"
      : `Step ${stepNumber} connected! Find step ${stepNumber + 1}.`;
    feedback.className = "care-feedback is-gentle-good";
  }

  if (careGame.stepIndex === mission.steps.length) {
    finishCareMission();
  }
}

function finishCareMission() {
  careGame.locked = true;
  const mission = careMissions[careGame.missionIndex];
  const stage = document.getElementById("careStage");
  if (stage) stage.classList.add("is-finished");

  showFeedbackToast(true, mission.title, mission.note, LEVEL3_NOTE_DURATION_MS);
  const feedback = document.getElementById("careFeedback");
  if (feedback) {
    feedback.textContent = "Routine complete!";
    feedback.className = "care-feedback is-gentle-good";
  }
  const character = document.getElementById("careCharacter");
  if (character) character.classList.add("care-replay");

  level3AdvanceTimer = setTimeout(() => {
    if (character) character.classList.remove("care-replay");
    careGame.missionIndex += 1;
    if (careGame.missionIndex === careMissions.length) {
      const totalSteps = careMissions.reduce((acc, m) => acc + m.steps.length, 0);
      showCommonCompletion(
        "3.4",
        careGame.score,
        totalSteps * 10 + 15,
        careGame.bestStreak,
        "Good hygiene can limit germ spread. Wash with soap, cover coughs with your elbow, and keep a regular bedtime routine.",
        true
      );
    } else {
      renderCareMission();
    }
  }, LEVEL3_NOTE_DURATION_MS);
}

window.addEventListener("resize", () => {
  if (careGame && careGame.route && careGame.route.length >= 2) {
    drawCarePath();
  }
});

// =====================================================
// LEVEL 4 SUBLEVEL LOGIC
// =====================================================

// Level 4.1
let S41_State = {
  currentRoundIdx: 0,
  currentStep: 1,     // 1 = Dot-to-dot, 2 = Note, 3 = Quiz
  nextDotIdx: 1,
  connectedDots: [],
  score: 0,
  currentQuizIdx: 0,
  displayedOptions: [],
  quizAnswered: false
};

function initLevel4_1() {
  S41_State.currentRoundIdx = 0;
  S41_State.score = 0;
  resetAttemptBreakdown();
  document.getElementById("s41Hud").hidden = true;
  document.getElementById("s41Intro").hidden = false;
  updateScore4_1();
  startRound4_1(0);
  setInstructionHeaderLevel("screen4_1", 4);
}

function startLevel4_1() {
  document.getElementById("s41Intro").hidden = true;
  document.getElementById("s41Hud").hidden = false;
  restoreInstructionHeaderTitle("screen4_1");
}

function startRound4_1(roundIdx) {
  S41_State.currentRoundIdx = roundIdx;
  S41_State.currentStep = 1;
  S41_State.nextDotIdx = 1;
  S41_State.connectedDots = [];
  S41_State.currentQuizIdx = 0;
  S41_State.quizAnswered = false;

  updateStageHeader4_1();
  showStepView4_1(1);
  setupDotToDotStage();
}

function updateScore4_1() {
  const scoreEl = document.getElementById("s41ScoreDisplay");
  if (scoreEl) scoreEl.textContent = S41_State.score;
  paintScoreDashboard(S41_State.score);
}

function updateStageHeader4_1() {
  const round = LEVEL_4_1_ROUNDS[S41_State.currentRoundIdx];
  const roundProgressEl = document.getElementById("s41RoundProgressPill");
  if (roundProgressEl) {
    roundProgressEl.textContent = `Round ${round.roundNum} of 3`;
  }
  const roundTitleEl = document.getElementById("s41StageTitle");
  if (roundTitleEl) roundTitleEl.textContent = "Dot-to-Dot Health Explorer";
}

function showStepView4_1(stepNum) {
  S41_State.currentStep = stepNum;
  const view1 = document.getElementById("s41Step1_DotToDot");
  const view2 = document.getElementById("s41Step2_Note");
  const view3 = document.getElementById("s41Step3_Quiz");

  if (view1) view1.style.display = stepNum === 1 ? "block" : "none";
  if (view2) view2.style.display = stepNum === 2 ? "block" : "none";
  if (view3) view3.style.display = stepNum === 3 ? "block" : "none";
}

// =====================================================
// STEP 1: DOT-TO-DOT MECHANIC
// =====================================================
// =====================================================
// STEP 1: DOT-TO-DOT MECHANIC (Tap-to-connect & Drag-to-connect)
// =====================================================
let s41IsDragging = false;

function setupDotToDotStage() {
  const round = LEVEL_4_1_ROUNDS[S41_State.currentRoundIdx];
  const svg = document.getElementById("s41SvgStage");
  const dotsGroup = document.getElementById("s41DotsGroup");
  const drawnPath = document.getElementById("s41DrawnPath");
  const guidePath = document.getElementById("s41GuidePath");
  const revealIllustration = document.getElementById("s41IllustrationReveal");
  const revealCard = document.getElementById("s41RevealCard");

  if (!svg || !dotsGroup || !drawnPath) return;

  svg.setAttribute("viewBox", round.viewBox || "0 0 200 200");
  dotsGroup.innerHTML = "";
  dotsGroup.style.opacity = "1";
  drawnPath.setAttribute("d", "");
  if (guidePath) guidePath.style.display = "none";
  revealIllustration.style.opacity = "0";
  revealIllustration.style.transform = "scale(0.85)";
  revealIllustration.innerHTML = "";
  revealCard.style.display = "none";

  // Create preview line for drag feedback
  let previewLine = document.getElementById("s41PreviewLine");
  if (previewLine) previewLine.remove();
  previewLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
  previewLine.setAttribute("id", "s41PreviewLine");
  previewLine.setAttribute("class", "s41-preview-line");
  previewLine.setAttribute("style", "display:none;");
  svg.insertBefore(previewLine, dotsGroup);

  // Create SVG dots and label overlays (Small, Stationary, Visible numbers)
  round.dots.forEach(dot => {
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("class", "s41-dot-node");
    g.setAttribute("id", `s41_dot_${dot.id}`);
    g.setAttribute("data-dot-id", dot.id);
    g.onpointerdown = (e) => {
      e.stopPropagation();
      s41IsDragging = true;
      handleDotClick(dot.id);
    };

    // Main Dot Circle
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", dot.x);
    circle.setAttribute("cy", dot.y);
    circle.setAttribute("r", "4");
    circle.setAttribute("class", "dot-circle");

    // Dot Number Text
    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", dot.x);
    text.setAttribute("y", dot.y + 3);
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("class", "dot-number");
    text.textContent = dot.id;

    g.appendChild(circle);
    g.appendChild(text);
    dotsGroup.appendChild(g);
  });

  // Attach SVG container pointer listeners for drag-to-connect
  svg.onpointerdown = (e) => {
    s41IsDragging = true;
    checkPointerHitDot(e);
  };

  svg.onpointermove = (e) => {
    if (!s41IsDragging) return;
    checkPointerHitDot(e);
    updatePreviewLine(e);
  };

  const stopDrag = () => {
    s41IsDragging = false;
    const pl = document.getElementById("s41PreviewLine");
    if (pl) pl.style.display = "none";
  };

  svg.onpointerup = stopDrag;
  svg.onpointercancel = stopDrag;
}

function getSVGCoords(svg, clientX, clientY) {
  const pt = svg.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  const ctm = svg.getScreenCTM();
  if (!ctm) return { x: 0, y: 0 };
  return pt.matrixTransform(ctm.inverse());
}

function checkPointerHitDot(e) {
  const round = LEVEL_4_1_ROUNDS[S41_State.currentRoundIdx];
  if (S41_State.nextDotIdx > round.dots.length) return;

  const targetDot = round.dots.find(d => d.id === S41_State.nextDotIdx);
  if (!targetDot) return;

  const svg = document.getElementById("s41SvgStage");
  if (!svg) return;

  const coords = getSVGCoords(svg, e.clientX, e.clientY);
  const dist = Math.hypot(coords.x - targetDot.x, coords.y - targetDot.y);

  if (dist <= 22) {
    handleDotClick(targetDot.id);
  }
}

function updatePreviewLine(e) {
  const round = LEVEL_4_1_ROUNDS[S41_State.currentRoundIdx];
  if (S41_State.connectedDots.length === 0 || S41_State.nextDotIdx > round.dots.length) {
    const pl = document.getElementById("s41PreviewLine");
    if (pl) pl.style.display = "none";
    return;
  }

  const svg = document.getElementById("s41SvgStage");
  const pl = document.getElementById("s41PreviewLine");
  if (!svg || !pl) return;

  const lastDotId = S41_State.connectedDots[S41_State.connectedDots.length - 1];
  const lastDot = round.dots.find(d => d.id === lastDotId);
  if (!lastDot) return;

  const coords = getSVGCoords(svg, e.clientX, e.clientY);
  pl.setAttribute("x1", lastDot.x);
  pl.setAttribute("y1", lastDot.y);
  pl.setAttribute("x2", coords.x);
  pl.setAttribute("y2", coords.y);
  pl.style.display = "block";
}

function handleDotClick(dotId) {
  const round = LEVEL_4_1_ROUNDS[S41_State.currentRoundIdx];
  if (dotId !== S41_State.nextDotIdx) return; // Only connect in numerical order (wrong dot does not reset)

  // Mark clicked dot as connected
  S41_State.connectedDots.push(dotId);
  const dotNode = document.getElementById(`s41_dot_${dotId}`);
  if (dotNode) dotNode.classList.add("connected");

  // Update drawn line path
  updateDrawnPath();

  // Advance to next dot
  S41_State.nextDotIdx++;
  if (S41_State.nextDotIdx <= round.dots.length) {
  } else {
    // Last dot connected! Hide preview line
    s41IsDragging = false;
    const pl = document.getElementById("s41PreviewLine");
    if (pl) pl.style.display = "none";

    if (round.isClosed) {
      // Connect back to dot 1 to close shape
      const firstDot = round.dots[0];
      const drawnPath = document.getElementById("s41DrawnPath");
      let d = drawnPath.getAttribute("d") || "";
      d += ` L ${firstDot.x} ${firstDot.y}`;
      drawnPath.setAttribute("d", d);
    }
    triggerShapeCompleteReveal();
  }
}

function updateDrawnPath() {
  const round = LEVEL_4_1_ROUNDS[S41_State.currentRoundIdx];
  const drawnPath = document.getElementById("s41DrawnPath");
  if (!drawnPath) return;

  let d = "";
  S41_State.connectedDots.forEach((id, idx) => {
    const dot = round.dots.find(d => d.id === id);
    if (!dot) return;
    if (idx === 0) {
      d += `M ${dot.x} ${dot.y}`;
    } else {
      d += ` L ${dot.x} ${dot.y}`;
    }
  });
  drawnPath.setAttribute("d", d);
}

function triggerShapeCompleteReveal() {
  const round = LEVEL_4_1_ROUNDS[S41_State.currentRoundIdx];
  const revealIllustration = document.getElementById("s41IllustrationReveal");
  const revealCard = document.getElementById("s41RevealCard");
  const dotsGroup = document.getElementById("s41DotsGroup");
  const guidePath = document.getElementById("s41GuidePath");
  const svgStage = document.getElementById("s41SvgStage");

  // Play squash & burst animation
  if (svgStage) {
    svgStage.classList.add("s41-squash-anim");
    setTimeout(() => svgStage.classList.remove("s41-squash-anim"), 800);
  }

  // Sparkle Burst
  triggerSparkleBurst(window.innerWidth / 2, 280);
  if (typeof spawnAnswerEmojis === "function") spawnAnswerEmojis(true);
  if (guidePath) guidePath.style.display = "none";

  // Fade out dot nodes, reveal full flat SVG illustration
  setTimeout(() => {
    if (dotsGroup) dotsGroup.style.opacity = "0.2";
    if (revealIllustration) {
      revealIllustration.innerHTML = getSVGIllustrationHTML(round.shapeType);
      revealIllustration.style.opacity = "1";
      revealIllustration.style.transform = "scale(1)";
    }
    if (revealCard) {
      document.getElementById("s41RevealTitle").textContent = round.revealTitle;
      revealCard.style.display = "block";
    }
  }, 400);
}

// Particle Sparkle Burst system
function triggerSparkleBurst(x, y) {
  const container = document.getElementById("s41ParticleContainer") || document.body;
  const particles = ["✨", "🌟", "⭐", "💚", "💫", "🎉", "💙", "💛"];
  for (let i = 0; i < 24; i++) {
    const p = document.createElement("span");
    p.className = "s41-sparkle-particle";
    p.textContent = particles[Math.floor(Math.random() * particles.length)];
    const angle = Math.random() * Math.PI * 2;
    const distance = 80 + Math.random() * 140;
    p.style.setProperty("--tx", `${Math.cos(angle) * distance}px`);
    p.style.setProperty("--ty", `${Math.sin(angle) * distance}px`);
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    container.appendChild(p);
    setTimeout(() => p.remove(), 1200);
  }
}

// SVG Full Illustrations for ECG, Bone, Tooth
function getSVGIllustrationHTML(shapeType) {
  if (shapeType === "ECG") {
    return `
      <g class="s41-svg-ecg-reveal">
        <rect x="10" y="30" width="180" height="140" rx="14" fill="#f4f8f8" stroke="#91b8ba" stroke-width="3"/>
        <path d="M 10 60 H 190 M 10 100 H 190 M 10 140 H 190 M 55 30 V 170 M 100 30 V 170 M 145 30 V 170" stroke="#d5e4e5" stroke-width="1" stroke-dasharray="3,3"/>
        <path d="M 10 100 L 35 100 L 50 85 L 65 100 L 80 100 L 90 140 L 100 50 L 110 100 L 130 100 L 145 88 L 160 100 L 190 100"
              fill="none" stroke="#168b68" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" class="ecg-glow-line"/>
        <circle cx="100" cy="50" r="5" fill="#168b68" class="ecg-pulse-dot"/>
        <text x="22" y="52" fill="#315f62" font-family="sans-serif" font-size="10" font-weight="bold">72 BPM</text>
        <text x="178" y="52" text-anchor="end" fill="#315f62" font-family="sans-serif" font-size="9" font-weight="bold">NORMAL RHYTHM</text>
      </g>
    `;
  } else if (shapeType === "Bone") {
    return `
      <g class="s41-svg-bone-reveal">
        <path d="M55 92C43 90 35 83 28 73C21 63 10 64 5 76C0 88 6 102 23 110C7 119 2 132 8 144C14 158 31 160 42 150C49 144 53 133 61 127C69 122 82 123 100 123C118 123 131 122 139 127C147 133 151 144 158 150C170 160 187 158 193 144C199 132 194 119 177 110C194 102 200 88 195 76C190 64 179 63 172 73C165 83 157 90 145 92C134 95 118 94 100 94C82 94 66 95 55 92Z"
          fill="url(#boneGradient)" stroke="#17130e" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" class="bone-body-glow"/>
        <defs>
          <linearGradient id="boneGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fff1ca"/>
            <stop offset="55%" stop-color="#efd39c"/>
            <stop offset="100%" stop-color="#dcb978"/>
          </linearGradient>
        </defs>
        <ellipse cx="22" cy="77" rx="7" ry="4" transform="rotate(-38 22 77)" fill="#fff8e6" opacity=".78"/>
        <ellipse cx="174" cy="77" rx="7" ry="4" transform="rotate(-38 174 77)" fill="#fff8e6" opacity=".72"/>
        <path d="M67 100C91 102 111 102 133 101M66 107C91 109 111 109 134 108" fill="none" stroke="#dfc18e" stroke-width="2" stroke-linecap="round" opacity=".68"/>
        <path d="M33 123q4 7 10 8m-28 2q3 6 8 8m137-18q-4 7-10 8m28 2q-3 6-8 8M63 100l2-3m-4 7 2-2m74-2 2-2m-1 7 2-2" fill="none" stroke="#292118" stroke-width="1.8" stroke-linecap="round"/>
      </g>
    `;
  } else if (shapeType === "Tooth") {
    return `
      <g class="s41-svg-tooth-reveal">
        <path d="M66 53Q55 51 50 43Q45 35 48 27Q52 16 63 13Q76 10 87 20Q100 14 113 20Q124 10 137 13Q149 17 153 28Q156 37 151 45Q146 52 134 56Q132 71 127 89Q123 109 115 122Q109 131 102 123Q97 116 96 99Q94 91 90 90Q86 95 83 108Q79 126 72 130Q64 132 61 118Q57 100 61 81Q63 66 66 53Z"
          fill="url(#toothGradient)" stroke="#637f95" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" class="tooth-body-glow"/>
        <defs>
          <linearGradient id="toothGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="68%" stop-color="#f2f8fa"/>
            <stop offset="100%" stop-color="#dce8ed"/>
          </linearGradient>
        </defs>
        <path d="M78 25Q87 32 99 29Q112 32 122 25M100 33Q100 49 99 67M99 67Q85 69 73 63M100 67Q115 69 128 63"
          fill="none" stroke="#c4d5de" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M70 25Q76 19 83 21" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
      </g>
    `;
  }
  return "";
}

// =====================================================
// STEP 2: EDUCATIONAL NOTE MECHANIC
// =====================================================
function proceedToStep2_Note() {
  const round = LEVEL_4_1_ROUNDS[S41_State.currentRoundIdx];
  showStepView4_1(2);

  document.getElementById("s41NoteIcon").textContent = round.icon;
  document.getElementById("s41NoteTitle").textContent = round.noteTitle;
  document.getElementById("s41NoteText").textContent = round.noteText;

  // Soft progress delay (~5s ring animation)
  const ringCircle = document.getElementById("s41ProgressRingCircle");
  if (ringCircle) {
    ringCircle.style.transition = "none";
    ringCircle.style.strokeDashoffset = "100";
    setTimeout(() => {
      ringCircle.style.transition = "stroke-dashoffset 5s linear";
      ringCircle.style.strokeDashoffset = "0";
    }, 50);
  }
}

// =====================================================
// STEP 3: QUIZ MECHANIC (3 Questions per round)
// =====================================================
function proceedToStep3_Quiz() {
  showStepView4_1(3);
  S41_State.currentQuizIdx = 0;
  loadQuizQuestion4_1();
}

function loadQuizQuestion4_1() {
  const round = LEVEL_4_1_ROUNDS[S41_State.currentRoundIdx];
  const qObj = round.quiz[S41_State.currentQuizIdx];
  S41_State.displayedOptions = qObj.options.map((text, originalIdx) => ({ text, originalIdx }));
  for (let i = S41_State.displayedOptions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [S41_State.displayedOptions[i], S41_State.displayedOptions[j]] = [S41_State.displayedOptions[j], S41_State.displayedOptions[i]];
  }
  S41_State.quizAnswered = false;

  document.getElementById("s41QuizCounter").textContent = `Question ${S41_State.currentQuizIdx + 1} of ${round.quiz.length}`;
  document.getElementById("s41QuizQuestion").textContent = qObj.question;

  const optionsGrid = document.getElementById("s41QuizOptions");
  const feedbackBox = document.getElementById("s41QuizFeedback");
  const nextBtn = document.getElementById("s41QuizNextBtn");

  if (feedbackBox) feedbackBox.style.display = "none";
  if (nextBtn) nextBtn.style.display = "none";

  if (optionsGrid) {
    optionsGrid.innerHTML = S41_State.displayedOptions.map(({ text }, idx) => `
      <button type="button" class="s41-mcq-btn" onclick="handleQuizAnswer4_1(${idx})">
        <span class="mcq-badge">${String.fromCharCode(65 + idx)}</span>
        <span class="mcq-text">${text}</span>
      </button>
    `).join("");
  }
}

function handleQuizAnswer4_1(selectedIdx) {
  if (S41_State.quizAnswered) return;
  S41_State.quizAnswered = true;

  const round = LEVEL_4_1_ROUNDS[S41_State.currentRoundIdx];
  const qObj = round.quiz[S41_State.currentQuizIdx];
  const correctDisplayIdx = S41_State.displayedOptions.findIndex(({ originalIdx }) => originalIdx === qObj.correct);
  const isCorrect = S41_State.displayedOptions[selectedIdx]?.originalIdx === qObj.correct;

  const btns = document.querySelectorAll(".s41-mcq-btn");
  btns.forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === correctDisplayIdx) {
      btn.classList.add("correct");
    } else if (idx === selectedIdx && !isCorrect) {
      btn.classList.add("wrong");
    }
  });

  if (isCorrect) {
    S41_State.score += 10;
    currentAttemptBreakdown.correct += 10;
    updateScore4_1();
    showFloatingScore("+10 pts", true, window.innerWidth / 2, 150);
    triggerSparkleBurst(window.innerWidth / 2, 220);
    if (typeof spawnAnswerEmojis === "function") spawnAnswerEmojis(true);
  }

  showFeedbackToast(isCorrect, isCorrect ? "Correct!" : "Good Try!", qObj.explanation);

  // Feedback box
  const feedbackBox = document.getElementById("s41QuizFeedback");
  const feedbackIcon = document.getElementById("s41FeedbackIcon");
  const feedbackTitle = document.getElementById("s41FeedbackTitle");
  const feedbackText = document.getElementById("s41FeedbackText");
  const nextBtn = document.getElementById("s41QuizNextBtn");

  if (feedbackBox) {
    feedbackIcon.textContent = isCorrect ? "✅" : "💡";
    feedbackTitle.textContent = isCorrect ? "Correct!" : "Good Try!";
    feedbackText.textContent = qObj.explanation;
    feedbackBox.className = `s41-quiz-feedback ${isCorrect ? "fb-correct" : "fb-wrong"}`;
    feedbackBox.style.display = "flex";
  }

  const isLastQuestionInRound = S41_State.currentQuizIdx >= round.quiz.length - 1;
  const isLastRoundInSublevel = S41_State.currentRoundIdx >= LEVEL_4_1_ROUNDS.length - 1;

  if (nextBtn) {
    if (isLastQuestionInRound) {
      if (isLastRoundInSublevel) {
        nextBtn.innerHTML = `Complete Challenge! <i class="bi bi-trophy-fill"></i>`;
      } else {
        nextBtn.innerHTML = `Continue to Next Round <i class="bi bi-arrow-right"></i>`;
      }
    } else {
      nextBtn.innerHTML = `Next Question <i class="bi bi-arrow-right"></i>`;
    }
    nextBtn.style.display = "inline-flex";
  }
}

function handleQuizNext4_1() {
  const round = LEVEL_4_1_ROUNDS[S41_State.currentRoundIdx];
  if (S41_State.currentQuizIdx < round.quiz.length - 1) {
    S41_State.currentQuizIdx++;
    loadQuizQuestion4_1();
  } else {
    // Finished round quiz!
    if (S41_State.currentRoundIdx < LEVEL_4_1_ROUNDS.length - 1) {
      // Automatically advance to next round
      startRound4_1(S41_State.currentRoundIdx + 1);
    } else {
      // Finished all 3 rounds -> Show single 4.1 completion badge screen!
      showSublevel4_1CompleteScreen();
    }
  }
}

// =====================================================
// SINGLE 4.1 COMPLETION BADGE SCREEN
// =====================================================
function showSublevel4_1CompleteScreen() {
  const maxScore = LEVEL_4_1_ROUNDS.reduce((total, round) => total + round.quiz.length * 10, 0);
  showCommonCompletion(
    "4.1",
    S41_State.score,
    maxScore,
    3,
    "You traced ECG waves, explored bone structures, and discovered how teeth protect your body."
  );
}

function goBackToLevel4SubLevels() {
  showScreen("level4SublevelScreen");
  renderLevel4SubLevelMap();
}


// Level 4.2
let L42 = null;

function initLevel4_2() {
  stopLevel4_2();
  const stage = document.getElementById("l42Stage");
  const world = document.getElementById("l42World");
  if (!stage || !world) return;
  const mobile = window.matchMedia("(max-width: 700px)").matches;
  const stageAxis = stage.clientWidth || 800;

  world.replaceChildren();
  document.getElementById("l42FxLayer").replaceChildren();
  const cameo = document.getElementById("l42Cameo");
  cameo.classList.remove("is-visible");
  cameo.replaceChildren();
  document.getElementById("l42Announcement").textContent = "";
  document.getElementById("l42Cell").classList.remove("l42-hit", "l42-stumbling");
  document.getElementById("screen4_2").classList.remove("l42-running");
  document.getElementById("screen4_2").classList.add("l42-instructions-open");
  setInstructionHeaderLevel("screen4_2", 4);
  document.getElementById("l42Intro").style.display = "flex";
  L42 = {
    active: false,
    frame: 0,
    lastTime: 0,
    lastFrame: 0,
    mobile,
    stageWidth: stage.clientWidth || 800,
    stageHeight: stage.clientHeight || 420,
    playerX: (stage.clientWidth || 800) * 0.18,
    travel: 0,
    elapsed: 0,
    baseSpeed: 185,
    lane: 1,
    score: 0,
    lives: 3,
    organsPassed: 0,
    cellHealth: 100,
    spawnIndex: 0,
    spawnDeck: [],
    hazardDeck: [],
    oxygenSpawnedWorlds: [],
    cargo: 0,
    delivered: 0,
    combo: 0,
    bestCombo: 0,
    organs: L42_ORGANS.map(organ => ({ ...organ, health: 70 })),
    items: [],
    checkpoints: [],
    nextSpawn: stageAxis * 0.62,
    nextCheckpoint: stageAxis * 1.55,
    routeEnd: 0,
    checkpointIndex: 0,
    cameoUntil: 0,
    stumbleUntil: 0,
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches
  };
  document.getElementById("l42Left").setAttribute("aria-label", mobile ? "Move to top lane" : "Move left one lane");
  document.getElementById("l42Right").setAttribute("aria-label", mobile ? "Move to bottom lane" : "Move right one lane");

  updateLevel4_2Hud();
  paintLevel4_2Cell();
}

function startLevel4_2() {
  if (!L42 || L42.active) return;
  document.getElementById("l42Intro").style.display = "none";
  document.getElementById("screen4_2").classList.remove("l42-instructions-open");
  restoreInstructionHeaderTitle("screen4_2");
  document.getElementById("screen4_2").classList.add("l42-running");
  L42.active = true;
  L42.lastTime = 0;
  L42.frame = requestAnimationFrame(updateLevel4_2);
}

function retryLevel4_2() {
  initLevel4_2();
  startLevel4_2();
}

function stopLevel4_2() {
  if (!L42) return;
  L42.active = false;
  cancelAnimationFrame(L42.frame);
}

function goBackFromLevel4_2() {
  stopLevel4_2();
  goBackToLevel4SubLevels();
}

function moveLevel4_2Lane(direction) {
  if (!L42?.active) return;
  L42.lane = Math.max(0, Math.min(2, L42.lane + direction));
  const cell = document.getElementById("l42Cell");
  cell.style.top = `${[29, 50, 71][L42.lane]}%`;
}

document.getElementById("l42Left")?.addEventListener("click", () => moveLevel4_2Lane(-1));
document.getElementById("l42Right")?.addEventListener("click", () => moveLevel4_2Lane(1));
document.addEventListener("keydown", event => {
  if (!L42?.active || !document.getElementById("screen4_2")?.classList.contains("active")) return;
  if (L42.mobile && event.key === "ArrowUp") {
    event.preventDefault();
    moveLevel4_2Lane(-1);
  } else if (L42.mobile && event.key === "ArrowDown") {
    event.preventDefault();
    moveLevel4_2Lane(1);
  } else if (!L42.mobile && event.key === "ArrowLeft") {
    event.preventDefault();
    moveLevel4_2Lane(-1);
  } else if (!L42.mobile && event.key === "ArrowRight") {
    event.preventDefault();
    moveLevel4_2Lane(1);
  }
});

function updateLevel4_2(timestamp) {
  if (!L42?.active || !document.getElementById("screen4_2")?.classList.contains("active")) return;
  if (L42.lastFrame && timestamp - L42.lastFrame < 1000 / 30) {
    L42.frame = requestAnimationFrame(updateLevel4_2);
    return;
  }
  L42.lastFrame = timestamp;
  const stage = document.getElementById("l42Stage");
  const width = stage.clientWidth || L42.stageWidth;
  const delta = Math.min(0.05, L42.lastTime ? (timestamp - L42.lastTime) / 1000 : 0);
  L42.lastTime = timestamp;
  L42.elapsed += delta;
  L42.stageWidth = width;
  L42.stageHeight = stage.clientHeight || L42.stageHeight;
  L42.playerX = width * 0.18;
  const ramp = Math.pow(1.02, Math.floor(L42.elapsed / 15));
  const speed = L42.baseSpeed * ramp * (0.5 + 0.5 * L42.cellHealth / 100);
  L42.travel += speed * delta;
  stage.style.setProperty("--flow-offset", `${-(L42.travel % 320)}px`);

  const axisSize = L42.mobile ? L42.stageHeight : width;
  while (L42.nextSpawn < L42.travel + axisSize + 80 && (!L42.routeEnd || L42.nextSpawn <= L42.routeEnd)) spawnLevel4_2Item();
  while (L42.checkpointIndex < L42.organs.length && L42.nextCheckpoint < L42.travel + axisSize + 180) spawnLevel4_2Checkpoint();
  updateLevel4_2Items();
  if (!L42.active) return;
  updateLevel4_2Checkpoints(timestamp);
  if (!L42.active) return;
  paintLevel4_2Cell(timestamp);
  updateLevel4_2Cameo(timestamp);
  L42.frame = requestAnimationFrame(updateLevel4_2);
}

function spawnLevel4_2Item() {
  const nextOrgan = L42.organs[L42.checkpointIndex % L42.organs.length];
  const spawnIndex = L42.spawnIndex++;
  if (!L42.spawnDeck.length) {
    L42.spawnDeck = shuffleArray([
      "oxygen", "oxygen",
      "hazard", "hazard", "hazard", "hazard", "hazard",
      "food", "food", "food"
    ]);
  }
  const upcomingCheckpoint = L42.checkpoints.find(checkpoint =>
    !checkpoint.processed && checkpoint.world > L42.nextSpawn
  )?.world ?? L42.nextCheckpoint;
  const checkpointInterval = L42.stageWidth * 1.55;
  const intervalStart = Math.max(0, upcomingCheckpoint - checkpointInterval);
  const oxygenAlreadySpawned = L42.oxygenSpawnedWorlds.some(world =>
    world > intervalStart && world < upcomingCheckpoint
  );
  const oxygenDue = !oxygenAlreadySpawned
    && L42.nextSpawn + widthSafeGap() >= upcomingCheckpoint;
  const scheduledType = L42.spawnDeck.pop();
  const spawnType = oxygenDue ? "oxygen" : scheduledType;
  let item;
  if (spawnType === "oxygen") {
    item = { type: "oxygen", label: "O₂" };
    L42.oxygenSpawnedWorlds.push(L42.nextSpawn);
  } else if (spawnType === "hazard") {
    if (!L42.hazardDeck.length) L42.hazardDeck = shuffleArray(["plaque", "puddle", "clot"]);
    const nearLungs = nextOrgan.key === "lungs" && L42.nextCheckpoint - L42.nextSpawn < 430;
    const hazard = L42.hazardDeck.pop();
    item = { type: "hazard", label: nearLungs && Math.random() < 0.5 ? "smoke" : hazard };
  } else {
    const [icon, name] = L42_HEALTHY_FOOD[Math.floor(Math.random() * L42_HEALTHY_FOOD.length)];
    item = { type: "food", icon, label: name };
  }
  item.world = L42.nextSpawn;
  item.travelAtSpawn = L42.travel;
  item.speedMultiplier = item.type === "oxygen" || item.type === "hazard" ? 1.18 : 1;
  item.lane = spawnIndex === 0 ? L42.lane : L42_LANES[Math.floor(Math.random() * L42_LANES.length)];
  item.el = document.createElement("div");
  item.el.className = `l42-item l42-item-${item.type}${item.label === "smoke" ? " l42-item-smoke" : ""}`;
  item.el.setAttribute("aria-label", item.type === "oxygen" ? "Oxygen cargo" : item.type === "food" ? item.label : `${item.label} hazard`);
  item.el.innerHTML = item.type === "oxygen"
    ? '<span class="l42-o2-icon" aria-hidden="true">O₂</span>'
    : item.type === "food"
      ? `<span aria-hidden="true">${item.icon}</span>`
      : `<span aria-hidden="true">${{ plaque: "◆", puddle: "∿", smoke: "☁", clot: "✦" }[item.label]}</span>`;
  item.el.style.top = `${[29, 50, 71][item.lane]}%`;
  document.getElementById("l42World").appendChild(item.el);
  L42.items.push(item);
  L42.nextSpawn += widthSafeGap();
}

function widthSafeGap() {
  const ramp = Math.pow(1.02, Math.floor(L42.elapsed / 15));
  const speed = L42.baseSpeed * ramp * (0.5 + 0.5 * L42.cellHealth / 100);
  return Math.max(220, L42.stageWidth * 0.4, speed * 1.5);
}

function updateLevel4_2Items() {
  for (let index = L42.items.length - 1; index >= 0; index -= 1) {
    const item = L42.items[index];
    const extraTravel = (L42.travel - item.travelAtSpawn) * (item.speedMultiplier - 1);
    const x = item.world - L42.travel - extraTravel;
    item.el.style.left = `${(x / L42.stageWidth) * 100}%`;
    if (item.lane === L42.lane && Math.abs(x - L42.playerX) < 42) {
      if (item.type === "hazard") hitLevel4_2Hazard(item);
      else collectLevel4_2Item(item);
      item.el.remove();
      L42.items.splice(index, 1);
      if (!L42.active) return;
      continue;
    }
    if (x < L42.playerX - 55) {
      item.el.remove();
      L42.items.splice(index, 1);
    }
  }
}

function collectLevel4_2Item(item) {
  if (item.type === "oxygen") {
    L42.cargo = Math.min(5, L42.cargo + 1);
    L42.score += 5;
    announceLevel4_2(`Oxygen collected. ${L42.cargo} carried.`);
  } else {
    L42.cellHealth = Math.min(100, L42.cellHealth + 10);
    L42.score += 5;
    announceLevel4_2(`${item.label} fuel collected. Cell health restored.`);
  }
  updateLevel4_2Hud();
  paintLevel4_2Cell();
  burstLevel4_2(L42.playerX + 12, laneYpx(L42.lane), true, true);
}

function hitLevel4_2Hazard(item) {
  L42.lives = Math.max(0, L42.lives - 1);
  L42.cellHealth = Math.max(0, L42.cellHealth - 25);
  const lostCargo = Math.min(1, L42.cargo);
  L42.cargo -= lostCargo;
  L42.stumbleUntil = performance.now() + 500;
  const cell = document.getElementById("l42Cell");
  cell.classList.remove("l42-hit");
  void cell.offsetWidth;
  cell.classList.add("l42-hit");
  if (lostCargo) scatterLevel4_2Cargo(lostCargo);
  burstLevel4_2(L42.playerX, laneYpx(L42.lane), false, false);
  announceLevel4_2(`Hazard hit. ${L42.lives} lives remain.${lostCargo ? " One oxygen lost." : ""}`);
  updateLevel4_2Hud();
  paintLevel4_2Cell();
  if (L42.lives === 0) finishLevel4_2();
}

function spawnLevel4_2Checkpoint() {
  const checkpointIndex = L42.checkpointIndex;
  const organ = L42.organs[checkpointIndex];
  const checkpoint = { world: L42.nextCheckpoint, organ, index: checkpointIndex, processed: false };
  const arch = document.createElement("div");
  arch.className = "l42-checkpoint";
  arch.style.left = `${((checkpoint.world - L42.travel) / L42.stageWidth) * 100}%`;
  arch.style.setProperty("--organ-color", organ.color);
  const organArt = organ.key === "muscles" ? '<span class="l42-muscle-art" aria-hidden="true">💪</span>' : renderOrganArt(organ.key);
  arch.innerHTML = `<div class="l42-arch-top"><span class="l42-arch-art">${organArt}</span><b>${organ.name}</b></div><div class="l42-arch-opening"><div class="l42-organ-tank"><span class="l42-tank-cap"></span><div class="l42-tank-body"><i class="l42-tank-level" style="height:${organ.health}%"></i><b>O₂</b></div><small>OXYGEN</small></div></div><div class="l42-arch-health"><i style="width:${organ.health}%;background:${tissueColorForLevel4_2(organ)}"></i></div>`;
  checkpoint.el = arch;
  document.getElementById("l42World").appendChild(arch);
  L42.checkpoints.push(checkpoint);
  L42.checkpointIndex += 1;
  L42.nextCheckpoint += L42.stageWidth * 1.55;
  if (checkpointIndex === L42.organs.length - 1) L42.routeEnd = checkpoint.world + L42.stageWidth * 0.4;
}

function updateLevel4_2Checkpoints(timestamp) {
  for (let index = L42.checkpoints.length - 1; index >= 0; index -= 1) {
    const checkpoint = L42.checkpoints[index];
    const x = checkpoint.world - L42.travel;
    checkpoint.el.style.left = `${(x / L42.stageWidth) * 100}%`;
    if (!checkpoint.processed && x <= L42.playerX) {
      checkpoint.processed = true;
      deliverLevel4_2(checkpoint, timestamp);
      if (!L42.active) return;
    }
    if (x < -170) {
      checkpoint.el.remove();
      L42.checkpoints.splice(index, 1);
    }
  }
}

function deliverLevel4_2(checkpoint, timestamp) {
  const organ = checkpoint.organ;
  L42.organsPassed += 1;
  if (L42.cargo > 0) {
    L42.cargo -= 1;
    organ.health = Math.min(100, organ.health + 20);
    L42.delivered += 1;
    L42.score += 25;
    L42.combo += 1;
    L42.bestCombo = Math.max(L42.bestCombo, L42.combo);
    showLevel4_2Float("Delivered!", true, L42.playerX + 20, laneYpx(L42.lane));
    burstLevel4_2(L42.playerX + 50, L42.stageHeight / 2, true, false);
    announceLevel4_2(`Oxygen delivered to ${organ.name}. Organ health ${organ.health} percent.`);
    checkpoint.el.classList.add("l42-delivered");
  } else {
    organ.health = Math.max(0, organ.health - 15);
    L42.combo = 0;
    showLevel4_2Float("Missed delivery", false, L42.playerX + 20, laneYpx(L42.lane));
    announceLevel4_2(`Missed delivery to ${organ.name}. Organ health ${organ.health} percent.`);
    checkpoint.el.classList.add("l42-missed");
  }
  const bar = checkpoint.el.querySelector(".l42-arch-health i");
  if (bar) {
    bar.style.width = `${organ.health}%`;
    bar.style.background = tissueColorForLevel4_2(organ);
  }
  const tankLevel = checkpoint.el.querySelector(".l42-tank-level");
  if (tankLevel) tankLevel.style.height = `${organ.health}%`;
  updateLevel4_2Hud();
  showLevel4_2Cameo(organ, timestamp);
  if (checkpoint.index === L42.organs.length - 1) finishLevel4_2(L42.delivered === L42.organs.length);
}

function showLevel4_2Cameo(organ, timestamp) {
  const cameo = document.getElementById("l42Cameo");
  const isMuscle = organ.key === "muscles";
  const art = isMuscle ? '<span class="l42-cameo-muscle" aria-hidden="true">💪</span>' : renderOrganArt(organ.key);
  const mood = organ.health >= 60 ? "happy" : "sad";
  cameo.innerHTML = `<span class="l42-cameo-label">${organ.name} · ${organ.health}%</span><div class="l42-cameo-art" style="--organ-color:${tissueColorForLevel4_2(organ)}">${art}<span class="l42-organ-face l42-face-${mood}" aria-hidden="true"><i></i><i></i><b></b></span></div>`;
  cameo.classList.add("is-visible");
  L42.cameoUntil = timestamp + 1000;
}

function updateLevel4_2Cameo(timestamp) {
  if (L42.cameoUntil && timestamp >= L42.cameoUntil) {
    document.getElementById("l42Cameo").classList.remove("is-visible");
    L42.cameoUntil = 0;
  }
}

function tissueColorForLevel4_2(organ) {
  const muted = [147, 119, 119];
  const healthy = hexToRgb(organ.color);
  const ratio = Math.max(0, Math.min(1, organ.health / 100));
  return `rgb(${healthy.map((channel, index) => Math.round(muted[index] + (channel - muted[index]) * ratio)).join(",")})`;
}

function hexToRgb(hex) {
  return [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16));
}

function paintLevel4_2Cell(timestamp = 0) {
  if (!L42) return;
  const cell = document.getElementById("l42Cell");
  const ratio = L42.cellHealth / 100;
  const healthy = [240, 55, 68];
  const dull = [113, 58, 62];
  const color = healthy.map((channel, index) => Math.round(dull[index] + (channel - dull[index]) * ratio));
  cell.style.setProperty("--cell-color", `rgb(${color.join(",")})`);
  cell.style.top = `${[29, 50, 71][L42.lane]}%`;
  cell.classList.toggle("l42-stumbling", timestamp < L42.stumbleUntil);
  const mouth = document.getElementById("l42CellMouth");
  mouth.style.setProperty("--mouth-offset", `${(50 - L42.cellHealth) * 0.08}px`);
  mouth.classList.toggle("is-sad", L42.cellHealth < 40);
  const cargo = document.getElementById("l42OrbitCargo");
  const cargoPositions = [[12, 3], [30, 0], [50, -2], [70, 0], [88, 3]];
  cargo.innerHTML = cargoPositions.slice(0, L42.cargo).map(([left, top]) => `<i style="left:${left}%;top:${top}px"></i>`).join("");
  cell.setAttribute("aria-label", `Blood cell carrying ${L42.cargo} oxygen, health ${L42.cellHealth} percent`);
}

function updateLevel4_2Hud() {
  if (!L42) return;
  document.getElementById("l42Score").textContent = L42.score;
  document.getElementById("l42CargoSlots").innerHTML = Array.from({ length: 5 }, (_, index) => `<span class="l42-cargo-slot ${index < L42.cargo ? "is-filled" : ""}" aria-hidden="true"><i>O₂</i></span>`).join("");
  document.getElementById("l42CargoSlots").setAttribute("aria-label", `${L42.cargo} of 5 oxygen carried`);
  document.getElementById("l42Lives").textContent = L42.lives;
  document.getElementById("l42Lives").setAttribute("aria-label", `${L42.lives} lives remaining`);
  const organsLeft = L42.organs.length - L42.organsPassed;
  document.getElementById("l42OrgansLeft").textContent = organsLeft;
  document.getElementById("l42OrgansLeft").setAttribute("aria-label", `${organsLeft} organs left to supply with oxygen`);
  document.getElementById("l42CellHealthBar").style.width = `${L42.cellHealth}%`;
  document.getElementById("l42CellHealthValue").textContent = L42.cellHealth;
  document.getElementById("l42CellHealthBar").style.background = L42.cellHealth > 50 ? "#21a67a" : L42.cellHealth > 25 ? "#e8a33b" : "#d94950";
  if (typeof paintScoreDashboard === "function") paintScoreDashboard(L42.score);
}

function burstLevel4_2(x, y, good, small) {
  const host = document.createElement("span");
  host.className = `l42-burst-host${small ? " l42-burst-small" : ""}`;
  host.style.left = `${x}px`;
  host.style.top = `${y}px`;
  document.getElementById("l42FxLayer").appendChild(host);
  if (typeof spawnParticles === "function") spawnParticles(good, host);
  setTimeout(() => host.remove(), 1000);
}

function scatterLevel4_2Cargo(count) {
  const host = document.getElementById("l42FxLayer");
  for (let index = 0; index < count; index += 1) {
    const dot = document.createElement("i");
    dot.className = "l42-falling-cargo";
    dot.style.left = `${L42.playerX + 30}px`;
    dot.style.top = `${laneYpx(L42.lane)}px`;
    dot.style.setProperty("--fall-x", `${(Math.random() - 0.5) * 70}px`);
    host.appendChild(dot);
    setTimeout(() => dot.remove(), 700);
  }
}

function showLevel4_2Float(text, positive, x, y) {
  if (typeof showFloatingScore === "function") {
    showFloatingScore(text, positive, document.getElementById("l42Stage").getBoundingClientRect().left + x, document.getElementById("l42Stage").getBoundingClientRect().top + y, 1100);
  }
}

function announceLevel4_2(text) {
  const node = document.getElementById("l42Announcement");
  if (node) node.textContent = text;
}

function laneYpx(lane) {
  return (document.getElementById("l42Stage").clientHeight || 420) * [0.29, 0.5, 0.71][lane];
}

function finishLevel4_2(hasWon = false) {
  L42.active = false;
  cancelAnimationFrame(L42.frame);
  document.getElementById("screen4_2").classList.remove("l42-running");
  if (typeof resetAttemptBreakdown === "function") resetAttemptBreakdown();
  currentAttemptBreakdown.correct = L42.score;
  showCommonCompletion(
    "4.2",
    L42.score,
    L42.organs.length * 25 + L42.spawnIndex * 5,
    L42.bestCombo,
    "Red blood cells carry oxygen. Body cells use oxygen to release energy.",
    hasWon
  );
  const bonus = Number(document.getElementById("lcScore").textContent) - L42.score;
  document.getElementById("lcBreakdown").innerHTML = [
    ["Oxygen deliveries", `${L42.delivered}/${L42.organs.length}`],
    ["Run score", `+${L42.score}`],
    ["Sublevel bonus", `+${bonus}`]
  ].map(([label, value]) => `<div><span>${label}</span><strong>${value}</strong></div>`).join("") +
    `<div class="lc-breakdown-total"><span>Total</span><strong>${document.getElementById("lcScore").textContent}</strong></div>`;
}


// Level 4.3
const L43_FACTS_SHOWN = new Set();
let L43 = null;
let L43FactTimer = 0;

function initLevel4_3() {
  stopLevel4_3();
  document.getElementById("l43Hud").hidden = true;
  setInstructionHeaderLevel("screen4_3", 4);
  const stage = document.getElementById("l43Stage");
  if (!stage) return;
  const svg = stage.querySelector(".l43-track-svg");
  const path = document.getElementById("l43TrackCenter");
  if (!svg || !path) return;

  document.getElementById("screen4_3").classList.remove("l43-running");
  document.getElementById("screen4_3").classList.add("l43-instructions-open");
  document.getElementById("l43World").replaceChildren();
  document.getElementById("l43FxLayer").replaceChildren();
  document.getElementById("l43Cameo").replaceChildren();
  document.getElementById("l43Cameo").classList.remove("is-visible");
  document.getElementById("l43Summary").hidden = true;
  document.getElementById("l43Summary").replaceChildren();
  document.getElementById("l43Announcement").textContent = "";
  clearTimeout(L43FactTimer);
  const factToast = document.getElementById("l43FactToast");
  factToast.hidden = true;
  factToast.textContent = "";
  factToast.classList.remove("is-visible");
  document.getElementById("l43Racer").classList.remove("l43-hit", "l43-stumbling");
  document.querySelector("#l43Racer .l43-racer-art").innerHTML = renderOrganArt("kidneys");

  const pathLength = path.getTotalLength();
  L43 = {
    active: false,
    frame: 0,
    lastTime: 0,
    lastFrame: 0,
    elapsed: 0,
    stageWidth: stage.clientWidth || 800,
    stageHeight: stage.clientHeight || 420,
    path,
    pathLength,
    lapLength: pathLength,
    distance: 0,
    lap: 0,
    lapElapsed: 0,
    lapTimes: [],
    laneOffset: 0,
    heldDirections: new Set(),
    health: 100,
    toxin: 0,
    goodCount: 0,
    itemCounts: { water: 0, apple: 0, broccoli: 0, electrolytes: 0, salt: 0, soda: 0, alcohol: 0, pills: 0 },
    goodStreak: 0,
    comboBonuses: 0,
    badCount: 0,
    stonesDodged: 0,
    stonesHit: 0,
    stoneLaps: [],
    spawnTypeDeck: [],
    goodItemDeck: [],
    badItemDeck: [],
    items: [],
    stone: null,
    nextSpawnDistance: pathLength * 0.1,
    speedBoostUntil: 0,
    stumbleUntil: 0,
    cameoUntil: 0,
    calloutSlowUntil: 0,
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches
  };
  L43.lapLength = pathLength;
  L43.nextSpawnDistance = L43.lapLength * 0.1;
  paintScoreDashboard(0);
  updateLevel4_3Hud();
  updateLevel4_3Racer(0);
  document.getElementById("l43Intro").style.display = "flex";
}

function startLevel4_3() {
  if (!L43 || L43.active) return;
  document.getElementById("l43Hud").hidden = false;
  document.getElementById("l43RouteStatus").hidden = false;
  restoreInstructionHeaderTitle("screen4_3");
  document.getElementById("l43Intro").style.display = "none";
  document.getElementById("screen4_3").classList.remove("l43-instructions-open");
  document.getElementById("screen4_3").classList.add("l43-running");
  L43.active = true;
  L43.lastTime = 0;
  L43.frame = requestAnimationFrame(updateLevel4_3);
}

function retryLevel4_3() {
  initLevel4_3();
  startLevel4_3();
}

function stopLevel4_3() {
  if (!L43) return;
  L43.active = false;
  document.getElementById("l43RouteStatus").hidden = true;
  L43.heldDirections.clear();
  document.querySelectorAll(".l43-controls button[aria-pressed='true']").forEach(button => {
    button.setAttribute("aria-pressed", "false");
  });
  cancelAnimationFrame(L43.frame);
}

function goBackFromLevel4_3() {
  stopLevel4_3();
  goBackToLevel4SubLevels();
}

function goToNextLevel4_3() {
  stopLevel4_3();
  selectSubLevel("4.4");
}

function setLevel4_3Direction(direction, pressed) {
  if (!L43) return;
  if (pressed && !L43.active) return;
  if (pressed) L43.heldDirections.add(direction);
  else L43.heldDirections.delete(direction);
  document.querySelector(`[data-l43-direction="${direction}"]`)?.setAttribute("aria-pressed", String(pressed));
}

document.querySelectorAll("[data-l43-direction]").forEach(button => {
  const direction = button.dataset.l43Direction;
  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    setLevel4_3Direction(direction, true);
  });
  button.addEventListener("pointerup", () => setLevel4_3Direction(direction, false));
  button.addEventListener("pointercancel", () => setLevel4_3Direction(direction, false));
  button.addEventListener("lostpointercapture", () => setLevel4_3Direction(direction, false));
});

const L43_ARROW_DIRECTIONS = {
  ArrowLeft: "inner",
  ArrowRight: "outer"
};
document.addEventListener("keydown", event => {
  if (!L43?.active || !document.getElementById("screen4_3")?.classList.contains("active")) return;
  const direction = L43_ARROW_DIRECTIONS[event.key];
  if (direction) {
    event.preventDefault();
    setLevel4_3Direction(direction, true);
  }
});
document.addEventListener("keyup", event => {
  const direction = L43_ARROW_DIRECTIONS[event.key];
  if (direction) setLevel4_3Direction(direction, false);
});
window.addEventListener("blur", () => {
  L43?.heldDirections.clear();
  document.querySelectorAll(".l43-controls button[aria-pressed='true']").forEach(button => {
    button.setAttribute("aria-pressed", "false");
  });
});

function updateLevel4_3(timestamp) {
  if (!L43?.active || !document.getElementById("screen4_3")?.classList.contains("active")) return;
  if (L43.lastFrame && timestamp - L43.lastFrame < 1000 / 30) {
    L43.frame = requestAnimationFrame(updateLevel4_3);
    return;
  }
  L43.lastFrame = timestamp;
  const stage = document.getElementById("l43Stage");
  const delta = Math.min(0.05, L43.lastTime ? (timestamp - L43.lastTime) / 1000 : 0);
  L43.lastTime = timestamp;
  L43.elapsed += delta;
  L43.lapElapsed += delta;
  L43.stageWidth = stage.clientWidth || L43.stageWidth;
  L43.stageHeight = stage.clientHeight || L43.stageHeight;

  const boost = L43.elapsed < L43.speedBoostUntil ? 1.05 : 1;
  const calloutSlowdown = L43.elapsed < L43.calloutSlowUntil ? 0.3 : 1;
  const speed = L43_BASE_SPEED * (0.5 + 0.5 * L43.health / 100) * boost * calloutSlowdown;
  updateLevel4_3Movement(delta);
  L43.distance += speed * delta;
  if (L43.health > 70) L43.toxin = Math.max(0, L43.toxin - 2 * delta);

  updateLevel4_3Items();
  if (!L43.active) return;
  updateLevel4_3Stone();
  updateLevel4_3Laps();
  if (!L43.active) return;
  spawnLevel4_3Items();
  updateLevel4_3Racer(timestamp);
  updateLevel4_3Cameo();
  updateLevel4_3Hud();
  L43.frame = requestAnimationFrame(updateLevel4_3);
}

function spawnLevel4_3Items() {
  while (
    L43.nextSpawnDistance < L43.distance + L43.lapLength * 0.35 &&
    L43.nextSpawnDistance < L43.lapLength * L43_LAP_COUNT
  ) {
    if (!L43.spawnTypeDeck.length) L43.spawnTypeDeck = shuffleArray([true, true, true, false, false]);
    const good = L43.spawnTypeDeck.pop();
    const choices = good ? L43_GOOD_ITEMS : L43_BAD_ITEMS;
    const deckKey = good ? "goodItemDeck" : "badItemDeck";
    if (!L43[deckKey].length) L43[deckKey] = shuffleArray([...choices]);
    const choice = L43[deckKey].pop();
    const offset = getLevel4_3RandomTrackOffset(L43.nextSpawnDistance, 44, 51);
    const item = {
      distance: L43.nextSpawnDistance,
      offsetX: offset.x,
      offsetY: offset.y,
      good,
      key: choice.key,
      label: choice.label,
      name: choice.name,
      el: document.createElement("div")
    };
    item.el.className = `l43-item ${good ? "l43-item-good" : "l43-item-bad"}`;
    item.el.setAttribute("aria-label", `${good ? "Healthy" : "Harmful"} item: ${choice.name}`);
    item.el.innerHTML = `<span class="l43-item-icon" aria-hidden="true">${choice.icon}</span><small class="l43-item-label">${choice.label}</small>`;
    document.getElementById("l43World").appendChild(item.el);
    L43.items.push(item);
    L43.nextSpawnDistance += L43.lapLength * (0.09 + Math.random() * 0.035);
  }
}

function updateLevel4_3Items() {
  const items = L43.items;
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const item = items[index];
    positionLevel4_3Object(item.el, item.distance, item.offsetX, item.offsetY);
    const difference = item.distance - L43.distance;
    const racerPosition = getLevel4_3RacerPosition();
    const itemPosition = getLevel4_3TrackPosition(item.distance, item.offsetX, item.offsetY);
    const closeEnough = Math.hypot(racerPosition.x - itemPosition.x, racerPosition.y - itemPosition.y) < 39;
    if (Math.abs(difference) < 150 && closeEnough) {
      if (item.good) collectLevel4_3Item(item);
      else hitLevel4_3Hazard(item, "bad");
      removeLevel4_3Item(index);
      continue;
    }

    if (difference < -45) removeLevel4_3Item(index);
  }
}

function updateLevel4_3Movement(delta) {
  if (!L43) return;
  const steer = Number(L43.heldDirections.has("outer")) - Number(L43.heldDirections.has("inner"));
  if (!steer) return;
  const racer = document.getElementById("l43Racer");
  const safeOffset = Math.max(0, L43_CORRIDOR_HALF_WIDTH - Math.max(racer.offsetWidth, racer.offsetHeight) / 2 - 4);
  L43.laneOffset = Math.max(-safeOffset, Math.min(safeOffset, L43.laneOffset + steer * L43_STEER_SPEED * delta));
}

function collectLevel4_3Item(item) {
  L43.health = Math.min(100, L43.health + 8);
  L43.speedBoostUntil = L43.elapsed + 2;
  L43.lapElapsed = Math.max(0, L43.lapElapsed - 0.5);
  L43.goodCount += 1;
  L43.itemCounts[item.key] += 1;
  L43.goodStreak += 1;
  if (L43.goodStreak >= 3) {
    L43.comboBonuses += 1;
    L43.goodStreak = 0;
    showLevel4_3Float("+20 combo", true);
  }
  showLevel4_3Fact(item.key, item.el);
  showLevel4_3Float("-0.5s", true);
  burstLevel4_3(true, true);
  announceLevel4_3(`${item.name} collected. Kidney health ${Math.round(L43.health)} percent. Half a second off this lap.`);
}

function hitLevel4_3Hazard(item, type) {
  L43.health = Math.max(0, L43.health - 18);
  L43.toxin = Math.min(100, L43.toxin + (type === "stone" ? 20 : 30));
  L43.lapElapsed += 0.5;
  if (type !== "stone") L43.badCount += 1;
  if (type !== "stone") L43.itemCounts[item.key] += 1;
  L43.goodStreak = 0;
  if (type !== "stone") showLevel4_3Fact(item.key, item.el);
  L43.stumbleUntil = L43.elapsed + 0.55;
  const racer = document.getElementById("l43Racer");
  racer.classList.remove("l43-hit");
  void racer.offsetWidth;
  racer.classList.add("l43-hit");
  showLevel4_3Float("+0.5s", false);
  burstLevel4_3(false, false);
  announceLevel4_3(`${type === "stone" ? "Kidney stone" : item.name} hit. Kidney health ${Math.round(L43.health)} percent. Half a second added to this lap.`);
}

function removeLevel4_3Item(index) {
  const [item] = L43.items.splice(index, 1);
  item.el.remove();
}

function updateLevel4_3Stone() {
  if (L43.stone && L43.elapsed >= L43.stone.expiresAt) {
    L43.stone.el.remove();
    L43.stonesDodged += 1;
    L43.stone = null;
  }
  if (L43.toxin >= 100 && !L43.stone) {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.random() * L43_CORRIDOR_HALF_WIDTH * 0.55;
    const distance = L43.distance + L43.lapLength * 0.12;
    const el = document.createElement("div");
    el.className = "l43-stone";
    el.setAttribute("aria-label", "Kidney stone obstacle in the tube");
    el.innerHTML = '<span class="l43-item-icon" aria-hidden="true">◆</span><small class="l43-item-label">Stone</small>';
    document.getElementById("l43World").appendChild(el);
    L43.stone = {
      offsetX: Math.cos(angle) * radius,
      offsetY: Math.sin(angle) * radius,
      distance,
      el,
      expiresAt: L43.elapsed + 3.6
    };
    L43.toxin = 45;
    const lapNumber = Math.min(L43_LAP_COUNT, Math.floor(L43.distance / L43.lapLength) + 1);
    if (!L43.stoneLaps.includes(lapNumber)) L43.stoneLaps.push(lapNumber);
    announceLevel4_3(`Toxin built up into a kidney stone on lap ${lapNumber}. Steer around it.`);
  }
  if (!L43.stone) return;
  positionLevel4_3Object(L43.stone.el, L43.stone.distance, L43.stone.offsetX, L43.stone.offsetY);
  const racerPosition = getLevel4_3RacerPosition();
  const stonePosition = getLevel4_3TrackPosition(L43.stone.distance, L43.stone.offsetX, L43.stone.offsetY);
  if (Math.abs(L43.stone.distance - L43.distance) < 150
    && Math.hypot(racerPosition.x - stonePosition.x, racerPosition.y - stonePosition.y) < 40) {
    const stone = L43.stone;
    L43.stone = null;
    showLevel4_3Fact("stone", stone.el);
    stone.el.remove();
    L43.stonesHit += 1;
    hitLevel4_3Hazard({ name: "Kidney stone" }, "stone");
  } else if (L43.stone.distance < L43.distance - 45) {
    L43.stone.el.remove();
    L43.stonesDodged += 1;
    L43.stone = null;
  }
}

function updateLevel4_3Laps() {
  const completedLaps = Math.floor(L43.distance / L43.lapLength);
  while (L43.lap < completedLaps && L43.lap < L43_LAP_COUNT) {
    L43.lapTimes.push(L43.lapElapsed);
    L43.lap += 1;
    if (L43.lap >= L43_LAP_COUNT) {
      finishLevel4_3();
      return;
    }
    L43.lapElapsed = 0;
    showLevel4_3Cameo();
    announceLevel4_3(`Lap ${L43.lap} of ${L43_LAP_COUNT} started. Kidney health ${Math.round(L43.health)} percent.`);
  }
}

function getLevel4_3TrackPosition(distance, offsetX = 0, offsetY = 0) {
  const progress = ((distance % L43.lapLength) + L43.lapLength) % L43.lapLength;
  const point = L43.path.getPointAtLength(progress);
  return {
    x: point.x / 1000 * L43.stageWidth + offsetX,
    y: getLevel4_3TrackY(point.y) / 500 * L43.stageHeight + offsetY
  };
}

function positionLevel4_3Object(element, distance, offsetX, offsetY) {
  const position = getLevel4_3TrackPosition(distance, offsetX, offsetY);
  element.style.left = `${position.x}px`;
  element.style.top = `${position.y}px`;
}

function getLevel4_3TrackY(y) {
  return y * 0.7 + 75;
}

function getLevel4_3TrackNormal(distance) {
  const progress = ((distance % L43.pathLength) + L43.pathLength) % L43.pathLength;
  const point = L43.path.getPointAtLength(progress);
  const next = L43.path.getPointAtLength((progress + 2) % L43.pathLength);
  const dx = (next.x - point.x) / 1000 * L43.stageWidth;
  const dy = (getLevel4_3TrackY(next.y) - getLevel4_3TrackY(point.y)) / 500 * L43.stageHeight;
  const magnitude = Math.hypot(dx, dy) || 1;
  return {
    x: -(dy / magnitude),
    y: dx / magnitude
  };
}

function getLevel4_3RacerPosition() {
  const progress = ((L43.distance % L43.lapLength) + L43.lapLength) % L43.lapLength;
  const point = L43.path.getPointAtLength(progress);
  const center = {
    x: point.x / 1000 * L43.stageWidth,
    y: getLevel4_3TrackY(point.y) / 500 * L43.stageHeight
  };
  const normal = getLevel4_3TrackNormal(progress);
  return {
    x: center.x + normal.x * L43.laneOffset,
    y: center.y + normal.y * L43.laneOffset
  };
}

function getLevel4_3RandomTrackOffset(distance, minOffset, maxOffset) {
  const offsetMagnitude = minOffset + Math.random() * (maxOffset - minOffset);
  const lateralOffset = offsetMagnitude * (Math.random() < 0.5 ? -1 : 1);
  const normal = getLevel4_3TrackNormal(distance);
  return {
    x: normal.x * lateralOffset,
    y: normal.y * lateralOffset
  };
}

function updateLevel4_3Racer() {
  const racer = document.getElementById("l43Racer");
  const position = getLevel4_3RacerPosition();
  racer.style.left = `${position.x}px`;
  racer.style.top = `${position.y}px`;
  racer.style.setProperty("--kidney-color", tissueColorForLevel4_3(L43.health));
  racer.style.filter = `saturate(${0.45 + L43.health / 100 * 0.55}) brightness(${0.64 + L43.health / 100 * 0.36})`;
  racer.classList.toggle("l43-stumbling", L43.elapsed < L43.stumbleUntil);
  racer.setAttribute("aria-label", `Kidneys, health ${Math.round(L43.health)} percent`);
  updateFaceLevel4_3(racer.querySelector(".l43-face"), L43.health);
}

function tissueColorForLevel4_3(health) {
  const healthy = [199, 98, 85];
  const dim = [122, 88, 91];
  const ratio = Math.max(0, Math.min(1, health / 100));
  const color = healthy.map((channel, index) => Math.round(dim[index] + (channel - dim[index]) * ratio));
  return `rgb(${color.join(",")})`;
}

function updateFaceLevel4_3(face, health) {
  if (!face) return;
  face.style.setProperty("--mouth-offset", `${mouthOffsetLevel4_3(health)}px`);
  face.classList.toggle("l42-face-sad", health < 60);
}

function mouthOffsetLevel4_3(health) {
  return (50 - health) * 0.08;
}

function updateLevel4_3Hud() {
  if (!L43) return;
  const lapShown = Math.min(L43.lap + 1, L43_LAP_COUNT);
  const score = Math.max(0,
    L43.goodCount * 10
    - L43.badCount * 15
    - L43.stonesHit * 25
  );
  document.getElementById("l43Lap").textContent = `Lap ${lapShown} of ${L43_LAP_COUNT}`;
  document.getElementById("l43LapTimer").textContent = formatLevel4_3Time(L43.lapElapsed);
  document.getElementById("l43ToxinValue").textContent = `${Math.round(L43.toxin)}%`;
  document.getElementById("l43ToxinFill").style.height = `${L43.toxin}%`;
  document.getElementById("l43ToxinTube").setAttribute("aria-label", `Toxin ${Math.round(L43.toxin)} percent`);
  document.getElementById("l43HealthValue").textContent = `${Math.round(L43.health)}%`;
  const healthBar = document.getElementById("l43HealthBar");
  healthBar.style.width = `${L43.health}%`;
  healthBar.style.background = L43.health > 60 ? "#25a77b" : L43.health > 30 ? "#e5a13c" : "#d74b50";
  document.getElementById("l43ScoreValue").textContent = String(score);
  document.querySelector("#screen4_3 .js-total-score").textContent =
    getPlayerLevelTotalScore(AppState.userName, "4.3", score);
}

function formatLevel4_3Time(seconds) {
  const safeSeconds = Math.max(0, seconds);
  const minutes = Math.floor(safeSeconds / 60);
  const remaining = (safeSeconds % 60).toFixed(1).padStart(4, "0");
  return `${minutes}:${remaining}`;
}

function showLevel4_3Cameo() {
  const cameo = document.getElementById("l43Cameo");
  const mood = L43.health >= 60 ? "happy" : "sad";
  cameo.innerHTML = `<span class="l43-cameo-label">Lap ${L43.lap} · Kidney health ${Math.round(L43.health)}%</span><div class="l43-cameo-art" style="--kidney-color:${tissueColorForLevel4_3(L43.health)}">${renderOrganArt("kidneys")}<span class="l42-organ-face l43-face ${mood === "sad" ? "l42-face-sad" : ""}" aria-hidden="true"><i></i><i></i><b></b></span></div>`;
  updateFaceLevel4_3(cameo.querySelector(".l43-face"), L43.health);
  cameo.classList.add("is-visible");
  L43.cameoUntil = L43.elapsed + 1.1;
}

function updateLevel4_3Cameo() {
  if (L43.cameoUntil && L43.elapsed >= L43.cameoUntil) {
    document.getElementById("l43Cameo").classList.remove("is-visible");
    L43.cameoUntil = 0;
  }
}

function burstLevel4_3(good, small) {
  const racer = document.getElementById("l43Racer");
  const bounds = document.getElementById("l43Stage").getBoundingClientRect();
  const rect = racer.getBoundingClientRect();
  const host = document.createElement("span");
  host.className = `l43-burst-host${small ? " l43-burst-small" : ""}`;
  host.style.left = `${rect.left + rect.width / 2 - bounds.left}px`;
  host.style.top = `${rect.top + rect.height / 2 - bounds.top}px`;
  document.getElementById("l43FxLayer").appendChild(host);
  if (typeof spawnParticles === "function") spawnParticles(good, host);
  window.setTimeout(() => host.remove(), 1000);
}

function showLevel4_3Float(text, positive) {
  if (typeof showFloatingScore !== "function") return;
  const bounds = document.getElementById("l43Stage").getBoundingClientRect();
  const racer = document.getElementById("l43Racer").getBoundingClientRect();
  showFloatingScore(text, positive, racer.left + racer.width / 2, bounds.top + (racer.top - bounds.top) - 12, 950);
}

function announceLevel4_3(message) {
  document.getElementById("l43Announcement").textContent = message;
}

function showLevel4_3Fact(key, anchor) {
  if (L43_FACTS_SHOWN.has(key)) return;
  const fact = L43_ITEM_FACTS[key];
  if (!fact) return;
  L43_FACTS_SHOWN.add(key);
  const toast = document.getElementById("l43FactToast");
  clearTimeout(L43FactTimer);
  toast.textContent = fact;
  const stage = document.getElementById("l43Stage");
  const stageBounds = stage.getBoundingClientRect();
  const anchorBounds = anchor.getBoundingClientRect();
  const x = anchorBounds.left - stageBounds.left + anchorBounds.width / 2;
  const y = anchorBounds.top - stageBounds.top;
  const toastHalfWidth = Math.min(140, Math.max(0, (stage.clientWidth - 16) / 2));
  toast.style.left = `${Math.max(toastHalfWidth + 8, Math.min(stage.clientWidth - toastHalfWidth - 8, x))}px`;
  toast.style.top = `${Math.max(65, Math.min(stage.clientHeight - 64, y - 8))}px`;
  toast.hidden = false;
  toast.classList.remove("is-visible");
  void toast.offsetWidth;
  toast.classList.add("is-visible");
  L43.calloutSlowUntil = Math.max(L43.calloutSlowUntil, L43.elapsed + 0.9);
  L43FactTimer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
    toast.hidden = true;
    toast.textContent = "";
  }, 1100);
}

function getLevel4_3BestTimes() {
  const stored = localStorage.getItem(L43_BEST_TIME_KEY);
  if (!stored) return {};
  try {
    const bestTimes = JSON.parse(stored);
    return bestTimes && typeof bestTimes === "object" && !Array.isArray(bestTimes) ? bestTimes : {};
  } catch (error) {
    console.warn("Could not read Nephron Race best times:", error);
    return {};
  }
}

function saveLevel4_3BestTime(playerName, time) {
  const bestTimes = getLevel4_3BestTimes();
  bestTimes[playerName] = time;
  try {
    localStorage.setItem(L43_BEST_TIME_KEY, JSON.stringify(bestTimes));
  } catch (error) {
    console.error("Could not save Nephron Race best time:", error);
  }
}

function finishLevel4_3() {
  if (!L43?.active) return;
  L43.active = false;
  document.getElementById("l43Hud").hidden = true;
  cancelAnimationFrame(L43.frame);
  document.getElementById("screen4_3").classList.remove("l43-running");
  document.getElementById("screen4_3").classList.remove("l43-instructions-open");
  document.getElementById("l43Intro").style.display = "none";
  clearTimeout(L43FactTimer);
  const factToast = document.getElementById("l43FactToast");
  factToast.hidden = true;
  factToast.classList.remove("is-visible");
  const totalTime = L43.lapTimes.reduce((sum, time) => sum + time, 0);
  const playerName = AppState.userName || "Player";
  const bestTimes = getLevel4_3BestTimes();
  const previousBestTime = Number(bestTimes[playerName]);
  const isNewBestTime = !Number.isFinite(previousBestTime) || totalTime < previousBestTime;
  if (isNewBestTime) saveLevel4_3BestTime(playerName, totalTime);
  const runScore = L43.goodCount * 10
    - L43.badCount * 15
    - L43.stonesHit * 25;
  const healthBonus = Math.round(L43.health);
  const marksBeforeRecord = runScore
    + L43.comboBonuses * 20
    + L43.stonesDodged * 15
    + L43.lapTimes.length * 50
    + healthBonus;
  const personalBestBonus = isNewBestTime ? 50 : 0;
  const totalMarks = marksBeforeRecord + personalBestBonus;
  const completion = onSessionComplete("4.3", totalMarks, L43.comboBonuses, true);
  paintScoreDashboard(completion.total);
  const badItemHits = L43.itemCounts.salt + L43.itemCounts.soda + L43.itemCounts.alcohol + L43.itemCounts.pills;
  const goodItemCatches = L43.itemCounts.water + L43.itemCounts.apple + L43.itemCounts.broccoli;
  const otherItemCounts = Object.entries(L43.itemCounts)
    .filter(([key]) => key !== "water")
    .map(([, count]) => count);
  const finishFact = L43.stoneLaps.length > 0
    ? "That stone formed because waste built up — drinking more water helps prevent that."
    : badItemHits > goodItemCatches
      ? "Too much salt and sugar makes your kidneys filter harder than they need to."
      : L43.itemCounts.water > 0 && L43.itemCounts.water > Math.max(0, ...otherItemCounts)
        ? "Great hydration — that's one of the easiest ways to protect your kidneys."
        : L43.health >= 85 && badItemHits === 0
          ? "Clean filtration all three laps — this is roughly how a healthy kidney keeps up."
          : "Every bit of water and good food you catch makes filtering easier on your kidneys.";
  const bestTimeMessage = isNewBestTime
    ? "New best!"
    : `Best: ${formatLevel4_3Time(previousBestTime)}s`;
  const markRows = [
    ["Good catches", `${L43.goodCount} × 10`, L43.goodCount * 10],
    ["Combo bonuses", `${L43.comboBonuses} × 20`, L43.comboBonuses * 20],
    ["Bad hits", `${L43.badCount} × −15`, -L43.badCount * 15],
    ["Stones dodged", `${L43.stonesDodged} × 15`, L43.stonesDodged * 15],
    ["Stones hit", `${L43.stonesHit} × −25`, -L43.stonesHit * 25],
    ["Laps completed", `${L43.lapTimes.length} × 50`, L43.lapTimes.length * 50],
    ["Kidney health bonus", `${healthBonus}%`, healthBonus],
    ["New personal best", isNewBestTime ? "+50" : "+0", personalBestBonus],
    ["Level completion bonus", `+${completion.sublevelBonus}`, completion.sublevelBonus]
  ];
  const finalScore = completion.total;
  const summary = document.getElementById("l43Summary");
  const levelTotalScore = getPlayerLevelTotalScore(AppState.userName, "4.3", completion.total);
  summary.innerHTML = `<div class="l43-summary-card scorecard-surface">
    <div class="l43-summary-trophy" aria-hidden="true">🏆</div>
    <h2 id="l43SummaryTitle">Nephron Race</h2>
    <p class="l43-total-time">Total race time <strong>${formatLevel4_3Time(totalTime)}</strong></p>
    <p class="l43-best-time ${isNewBestTime ? "is-new-best" : ""}">${bestTimeMessage}</p>
    <div class="l43-score-pair">
      <div class="l43-score-box"><span>LEVEL SCORE</span><strong>${finalScore.toLocaleString()}</strong></div>
      <div class="l43-score-box l43-total-score-box"><span>TOTAL SCORE</span><strong>${levelTotalScore.toLocaleString()}</strong></div>
    </div>
    <div class="l43-marks-breakdown">${markRows.map(([label, calculation, value]) => `<div><span>${label}<small>${calculation}</small></span><strong>${value > 0 ? "+" : ""}${value}</strong></div>`).join("")}<div class="l43-marks-total"><span>Total</span><strong>${finalScore}</strong></div></div>
    <div class="l43-lap-breakdown">${L43.lapTimes.map((time, index) => `<div><span>Lap ${index + 1}</span><strong>${formatLevel4_3Time(time)}</strong></div>`).join("")}</div>
    <p class="l43-final-health">Final kidney health <strong>${Math.round(L43.health)}%</strong></p>
    <p class="l43-summary-message">${finishFact}</p>
    <div class="lc-actions l43-summary-actions"><button class="btn-primary" type="button" onclick="goToNextLevel4_3()"><i class="bi bi-arrow-right" aria-hidden="true"></i><span>Next Level</span></button><button class="btn-secondary" type="button" onclick="goBackToHub()"><i class="bi bi-house" aria-hidden="true"></i><span>Home</span></button><button class="btn-learn-more" type="button" onclick="openMedindiaHealth()"><i class="bi bi-book-half" aria-hidden="true"></i><span>Learn More</span></button></div>
    ${scorecardShareMarkup()}
  </div>`;
  summary.hidden = false;
  announceLevel4_3(`Race complete. Total time ${formatLevel4_3Time(totalTime)}. Final kidney health ${Math.round(L43.health)} percent. ${finishFact}`);
}


// Level 4.4
let L44 = null;

function initLevel4_4() {
  stopLevel4_4();
  L44 = {
    active: false,
    frame: 0,
    phase: "intro",
    stage: 1,
    round: 0,
    attempt: 0,
    successes: 0,
    total: 13,
    results: [0, 0, 0, 0, 0],
    attemptedByStage: [0, 0, 0, 0, 0],
    stagePoints: [0, 0, 0, 0, 0],
    totalScore: 0,
    timeBonus: 0,
    noteStage: 0,
    noteDeadline: 0,
    floatIndex: 0,
    signals: [],
    deadline: 0,
    timerStartedAt: 0,
    phaseUntil: 0,
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    obstacleBlocked: false,
    obstacleElapsed: 0,
    lastTimestamp: 0
  };
  const screen = document.getElementById("screen4_4");
  screen.classList.remove("l44-running");
  document.getElementById("l44NeuralHud").hidden = true;
  document.querySelector(".l44-header-status").hidden = true;
  document.getElementById("l44Intro").hidden = false;
  setInstructionHeaderLevel("screen4_4", 4);
  document.getElementById("l44Game").hidden = true;
  document.getElementById("l44Summary").hidden = true;
  document.getElementById("l44Announcement").textContent = "";
  document.getElementById("l44MomentStatus").textContent = "Stage 1 of 5";
  document.getElementById("l44StageProgress").textContent = "Stage 1 of 5";
  document.getElementById("l44ScoreValue").textContent = "0";
  document.getElementById("l44RoutedValue").textContent = "0/13";
  document.getElementById("l44SendSignal").disabled = false;
  document.getElementById("l44NoteCard").hidden = true;
  document.getElementById("l44FloatLayer").replaceChildren();
  document.getElementById("l44NoteContinue").disabled = true;
  document.getElementById("l44Game").removeAttribute("aria-hidden");
  document.getElementById("l44Brain").querySelector(".l44-brain-art").innerHTML = renderOrganArt("brain");
  updateLevel4_4Score();
  updateLevel4_4Face();
}

function startLevel4_4() {
  if (!L44 || L44.active) return;
  L44.active = true;
  L44.phase = "demo";
  document.getElementById("l44NeuralHud").hidden = false;
  document.querySelector(".l44-header-status").hidden = false;
  document.getElementById("l44Intro").hidden = true;
  restoreInstructionHeaderTitle("screen4_4");
  document.getElementById("l44Game").hidden = false;
  document.getElementById("screen4_4").classList.add("l44-running");
  setupLevel4_4Stage(1);
}

function retryLevel4_4() {
  initLevel4_4();
  startLevel4_4();
}

function stopLevel4_4() {
  if (!L44) return;
  L44.active = false;
  cancelAnimationFrame(L44.frame);
  clearTimeout(L44.phaseTimer);
  clearInterval(L44.noteTimer);
}

function goBackFromLevel4_4() {
  stopLevel4_4();
  goBackToLevel4SubLevels();
}

function setupLevel4_4Stage(stage) {
  if (!L44?.active) return;
  L44.stage = stage;
  L44.round = 0;
  L44.attempt = 0;
  L44.signals = [];
  L44.phase = "ready";
  L44.obstacleElapsed = 0;
  L44.obstacleBlocked = false;
  document.getElementById("l44MomentStatus").textContent = `Stage ${stage} of 5`;
  document.getElementById("l44StageProgress").textContent = `Stage ${stage} of 5`;
  document.getElementById("l44Feedback").textContent = "";
  document.getElementById("l44Prompt").textContent = "";
  document.getElementById("l44Timer").hidden = true;
  document.getElementById("l44SendSignal").hidden = stage !== 1;
  document.getElementById("l44Controls").replaceChildren();
  document.getElementById("l44Board").classList.remove("l44-memory-hidden");

  const descriptions = {
    1: ["LEARN THE PATHWAY", "Tap Send Signal to watch one signal travel to the Hand.", "Signals travel from your brain, through nerves, to your muscles — that's how you move."],
    2: ["NAVIGATE", "Route 3 signals, one at a time. Each signal has 8 seconds.", "At each junction, tap the branch that connects to the same-colored highlighted route. A wrong choice misses that signal."],
    3: ["MEMORY", "Study the highlighted route for 3 seconds, then repeat its two turns within 12 seconds.", "The path is hidden now. Tap the branches that continue the route you memorized. Wrong taps leave the signal here so you can try again."],
    4: ["MULTITASK", "Route 2 signals together in each of 2 rounds. Each pair shares 14 seconds.", "Use the controls labeled for the destination of each signal waiting at a junction. Follow that signal's colored route."],
    5: ["OVERLOAD", "Route the Hand, Leg, and Eye signals together before the shared 20-second timer ends.", "Choose each signal's branch by following its colored route. A greyed-out upper branch is blocked; wait for it to clear."]
  }[stage];
  document.getElementById("l44StageKicker").textContent = `STAGE ${stage} · ${descriptions[0]}`;
  document.getElementById("l44StageTitle").textContent = [
    "Learn the Pathway", "Navigate", "Memory", "Multitask", "Overload"
  ][stage - 1];
  document.getElementById("l44StageInstruction").textContent = descriptions[1];
  document.getElementById("l44Prompt").textContent = descriptions[2];
  if (stage === 1) {
    renderLevel4_4Demo();
    return;
  }
  if (stage === 2) {
    L44.attempt = 0;
    beginLevel4_4Attempt();
  } else if (stage === 3) {
    L44.attempt = 0;
    beginLevel4_4Attempt(true);
  } else if (stage === 4) {
    L44.round = 0;
    beginLevel4_4PairRound();
  } else {
    beginLevel4_4Overload();
  }
}

function showLevel4_4Note(stage) {
  if (!L44?.active || !L44_STAGE_NOTES[stage]) return;
  clearTimeout(L44.phaseTimer);
  clearInterval(L44.noteTimer);
  L44.phase = "note";
  L44.noteStage = stage;
  L44.noteDeadline = performance.now() + L44_NOTE_DURATION;
  document.getElementById("l44NoteTitle").textContent = `Before Stage ${stage} · ${["", "", "Navigate", "Memory", "Multitask", "Overload"][stage]}`;
  document.getElementById("l44NoteText").textContent = L44_STAGE_NOTES[stage];
  document.getElementById("l44NoteContinue").disabled = true;
  document.getElementById("l44NoteCountdown").textContent = "Continue available in 5 seconds.";
  document.getElementById("l44NoteRing").style.strokeDashoffset = "100";
  document.getElementById("l44StageProgress").textContent = `Stage ${stage} of 5`;
  document.getElementById("l44Game").setAttribute("aria-hidden", "true");
  document.getElementById("l44NoteCard").hidden = false;
  L44.noteTimer = window.setInterval(updateLevel4_4NoteProgress, 100);
  updateLevel4_4NoteProgress();
}

function updateLevel4_4NoteProgress() {
  if (!L44?.active || L44.phase !== "note") return;
  const remaining = Math.max(0, L44.noteDeadline - performance.now());
  const progress = 1 - remaining / L44_NOTE_DURATION;
  document.getElementById("l44NoteRing").style.strokeDashoffset = String(100 * (1 - progress));
  if (remaining > 0) {
    document.getElementById("l44NoteCountdown").textContent = `Continue available in ${Math.ceil(remaining / 1000)} seconds.`;
    return;
  }
  clearInterval(L44.noteTimer);
  L44.noteTimer = 0;
  document.getElementById("l44NoteCountdown").textContent = "You can continue when you're ready.";
  document.getElementById("l44NoteContinue").disabled = false;
}

function continueLevel4_4Note() {
  if (!L44?.active || L44.phase !== "note" || performance.now() < L44.noteDeadline) return;
  const stage = L44.noteStage;
  clearInterval(L44.noteTimer);
  document.getElementById("l44NoteCard").hidden = true;
  document.getElementById("l44Game").removeAttribute("aria-hidden");
  setupLevel4_4Stage(stage);
}

function renderLevel4_4Demo() {
  document.getElementById("l44Targets").innerHTML = `<div class="l44-target-chip" data-destination="hand">${L44_DESTINATIONS.hand.icon}<span>Hand</span></div>`;
  const board = document.getElementById("l44Board");
  board.className = "l44-board l44-demo-board";
  board.innerHTML = `<svg viewBox="0 0 760 100" role="img" aria-label="Brain to nerve to muscle to hand pathway">
    <path class="l44-path-line" d="M0 50H760"/><circle class="l44-path-node" cx="160" cy="50" r="8"/><circle class="l44-path-node" cx="390" cy="50" r="8"/>
    <text class="l44-node-label" x="16" y="82">Brain</text><text class="l44-node-label" x="160" y="82" text-anchor="middle">Nerve</text><text class="l44-node-label" x="390" y="82" text-anchor="middle">Muscle</text>
    <circle id="l44DemoSignal" class="l44-signal-dot" cx="0" cy="50" r="9"/>
  </svg>`;
}

function sendLevel4_4Demo() {
  if (!L44?.active || L44.phase !== "ready" || L44.stage !== 1) return;
  L44.phase = "demo-moving";
  document.getElementById("l44SendSignal").disabled = true;
  const signal = document.getElementById("l44DemoSignal");
  const started = performance.now();
  const duration = 1700;
  const move = now => {
    if (!L44?.active || L44.phase !== "demo-moving") return;
    const progress = Math.min(1, (now - started) / duration);
    signal.setAttribute("cx", String(progress * 760));
    if (progress < 1) {
      L44.frame = requestAnimationFrame(move);
      return;
    }
    L44.results[0] = 1;
    updateLevel4_4Score();
    updateLevel4_4Face();
    spawnLevel4_4Particles(document.getElementById("l44PlayArea"));
    document.getElementById("l44Feedback").textContent = "Signal reached the hand. The pathway is ready for the next stage.";
    showLevel4_4Float("🎉", "Pathway learned!");
    showLevel4_4Note(2);
  };
  L44.frame = requestAnimationFrame(move);
}

function beginLevel4_4Attempt(memoryPreview = false) {
  const destination = chooseLevel4_4Target();
  const correct = [Math.floor(Math.random() * 2), Math.floor(Math.random() * 2)];
  const signal = createLevel4_4Signal(destination, correct, 0);
  L44.signals = [signal];
  L44.phase = memoryPreview ? "preview" : "playing";
  renderLevel4_4Board();
  if (memoryPreview) {
    setLevel4_4PathVisibility(true);
    document.getElementById("l44Prompt").textContent = "Watch the glowing path carefully.";
    L44.phaseUntil = performance.now() + 3000;
    ensureLevel4_4Loop();
  } else {
    startLevel4_4Timer(8000);
    moveLevel4_4Signal(signal, "decision1");
    ensureLevel4_4Loop();
  }
}

function beginLevel4_4PairRound() {
  const destinations = Object.keys(L44_DESTINATIONS).sort(() => Math.random() - 0.5).slice(0, 2);
  L44.signals = destinations.map((destination, index) =>
    createLevel4_4Signal(destination, [Math.floor(Math.random() * 2), Math.floor(Math.random() * 2)], index)
  );
  L44.phase = "playing";
  renderLevel4_4Board();
  startLevel4_4Timer(14000);
  L44.signals.forEach(signal => moveLevel4_4Signal(signal, "decision1"));
  ensureLevel4_4Loop();
}

function beginLevel4_4Overload() {
  L44.signals = ["hand", "leg", "eye"].map((destination, index) =>
    createLevel4_4Signal(destination, [Math.floor(Math.random() * 2), Math.floor(Math.random() * 2)], index)
  );
  L44.phase = "playing";
  renderLevel4_4Board();
  startLevel4_4Timer(20000);
  L44.signals.forEach(signal => moveLevel4_4Signal(signal, "decision1"));
  ensureLevel4_4Loop();
}

function createLevel4_4Signal(destination, correctChoices, index) {
  if (L44.stage > 1) L44.attemptedByStage[L44.stage - 1]++;
  return {
    destination,
    correctChoices,
    index,
    color: L44_COLORS[index % L44_COLORS.length],
    choiceIndex: 0,
    phase: "moving",
    x: 0,
    y: 50,
    motion: null,
    completed: false,
    missed: false
  };
}

function chooseLevel4_4Target() {
  const destinations = Object.keys(L44_DESTINATIONS);
  return destinations[Math.floor(Math.random() * destinations.length)];
}

function renderLevel4_4Board() {
  const targets = document.getElementById("l44Targets");
  const board = document.getElementById("l44Board");
  targets.innerHTML = L44.signals.map(signal =>
    `<div class="l44-target-chip" style="--signal-color:${signal.color}">${L44_DESTINATIONS[signal.destination].icon}<span>${L44_DESTINATIONS[signal.destination].label}</span></div>`
  ).join("");
  board.className = `l44-board l44-route-board l44-stage-${L44.stage}`;
  board.innerHTML = L44.signals.map(signal => renderLevel4_4Lane(signal)).join("");
  if (L44.stage === 5) board.classList.add("l44-crossing-board");
  if (L44.stage === 3 && L44.phase === "preview") board.classList.add("l44-preview-board");
  renderLevel4_4Controls();
  updateLevel4_4Face();
  updateLevel4_4BranchStates();
}

function renderLevel4_4Lane(signal) {
  const palette = signal.color;
  return `<article class="l44-signal-lane" data-signal-index="${signal.index}" data-first-choice="${signal.correctChoices[0]}" data-second-choice="${signal.correctChoices[1]}" style="--signal-color:${palette}">
    <svg viewBox="0 0 760 120" preserveAspectRatio="none" role="img" aria-label="${L44_DESTINATIONS[signal.destination].label} signal pathway">
      <path class="l44-path-line" d="M0 50H175"/>
      <path class="l44-branch-line l44-branch-one l44-branch-zero l44-first-upper" d="M175 50 330 22"/>
      <path class="l44-branch-line l44-branch-one l44-branch-one-alt l44-first-lower" d="M175 50 330 78"/>
      <path class="l44-path-line l44-after-first" d="M330 ${signal.correctChoices[0] ? 78 : 22} 465 50"/>
      <path class="l44-branch-line l44-branch-two l44-branch-zero l44-second-upper" d="M465 50 620 22"/>
      <path class="l44-branch-line l44-branch-two l44-branch-one-alt l44-second-lower" d="M465 50 620 78"/>
      <path class="l44-path-line l44-after-second" d="M620 ${signal.correctChoices[1] ? 78 : 22} 755 50"/>
      <circle class="l44-path-node" cx="175" cy="50" r="8"/><circle class="l44-path-node" cx="465" cy="50" r="8"/>
      <circle class="l44-path-node l44-choice-node" cx="330" cy="22" r="6"/><circle class="l44-path-node l44-choice-node" cx="330" cy="78" r="6"/>
      <circle class="l44-path-node l44-choice-node" cx="620" cy="22" r="6"/><circle class="l44-path-node l44-choice-node" cx="620" cy="78" r="6"/>
      <text class="l44-node-label l44-origin-node-label" x="28" y="111">Brain</text>
      <text class="l44-node-label l44-nerve-node-label" x="175" y="111" text-anchor="middle">Nerve</text>
      <text class="l44-node-label l44-spinal-node-label" x="465" y="111" text-anchor="middle">Spinal Cord</text>
      <text class="l44-node-label l44-spine-node-label" x="465" y="111" text-anchor="middle">Spine</text>
      <text class="l44-node-label l44-muscle-node-label" x="705" y="111" text-anchor="middle">Muscle</text>
      ${L44.stage === 5 ? `<path class="l44-crossing-path" d="M205 85C315 2 515 98 710 14"/><path class="l44-crossing-path" d="M205 14C365 100 545 0 710 85"/>` : ""}
      <circle class="l44-signal-dot" cx="0" cy="50" r="8"/>
      ${L44.stage === 5 ? `<circle class="l44-obstacle" cx="260" cy="34" r="8"/>` : ""}
    </svg>
    <div class="l44-lane-target" data-destination="${signal.destination}">${L44_DESTINATIONS[signal.destination].icon}<span>${L44_DESTINATIONS[signal.destination].label}</span></div>
  </article>`;
}

function renderLevel4_4Controls() {
  const controls = document.getElementById("l44Controls");
  controls.innerHTML = L44.signals.map(signal => {
    if (signal.completed || signal.missed || signal.phase !== "decision1" && signal.phase !== "decision2") return "";
    const branch = signal.phase === "decision1" ? 0 : 1;
    const choices = [
      { index: 0, label: "Upper branch" },
      { index: 1, label: "Lower branch" }
    ];
    return `<div class="l44-choice-group" data-choice-signal="${signal.index}" style="--signal-color:${signal.color}">
      <span>${L44_DESTINATIONS[signal.destination].label} signal · Junction ${branch + 1}</span>
      <div>${choices.map(choice =>
      `<button class="l44-branch-choice" type="button" data-signal="${signal.index}" data-branch="${choice.index}" aria-label="${choice.label} for ${L44_DESTINATIONS[signal.destination].label} signal">${choice.label}</button>`
    ).join("")}</div>
    </div>`;
  }).join("");
  controls.querySelectorAll(".l44-branch-choice").forEach(button => {
    button.addEventListener("click", () => chooseLevel4_4Branch(Number(button.dataset.signal), Number(button.dataset.branch)));
  });
  updateLevel4_4BranchStates();
}

function chooseLevel4_4Branch(signalIndex, branchIndex) {
  if (!L44?.active || L44.phase !== "playing") return;
  const signal = L44.signals.find(item => item.index === signalIndex);
  if (!signal || signal.phase !== "decision1" && signal.phase !== "decision2") return;
  if (L44.stage === 5 && signal.phase === "decision1" && branchIndex === 0 && L44.obstacleBlocked) {
    document.getElementById("l44Prompt").textContent = "That branch is temporarily blocked. Wait for the moving obstacle to clear.";
    return;
  }
  const correct = signal.correctChoices[signal.choiceIndex] === branchIndex;
  if (!correct && L44.stage === 3) {
    applyLevel4_4SignalPenalty();
    document.getElementById("l44Prompt").textContent = "That was not the remembered route. Try the other branch.";
    document.getElementById("l44Announcement").textContent = "Incorrect branch. The signal stays at this junction.";
    showLevel4_4Float("💫", "TRY AGAIN");
    return;
  }
  if (!correct) {
    const atSecondJunction = signal.phase === "decision2";
    applyLevel4_4SignalPenalty();
    showLevel4_4Float("💫", "TRY AGAIN");
    signal.phase = "fizzling";
    signal.motion = {
      from: { x: atSecondJunction ? 465 : 175, y: 50 },
      to: { x: atSecondJunction ? 620 : 330, y: branchIndex === 0 ? 22 : 78 },
      started: performance.now(),
      duration: 310,
      after: "miss"
    };
    signal.chosenWrong = true;
    renderLevel4_4Controls();
    return;
  }
  const wasSecond = signal.phase === "decision2";
  const branchStart = wasSecond ? 465 : 175;
  const branchEndX = wasSecond ? 620 : 330;
  const branchEndY = branchIndex === 0 ? 22 : 78;
  signal.phase = "moving";
  signal.motion = {
    from: { x: branchStart, y: 50 },
    to: { x: branchEndX, y: branchEndY },
    started: performance.now(),
    duration: 520,
    after: wasSecond ? "target" : "connector"
  };
  signal.chosenBranch = branchIndex;
  if (wasSecond) signal.chosenSecond = branchIndex;
  else signal.chosenFirst = branchIndex;
  updateLevel4_4LanePath(signal);
  showLevel4_4Float("⚡", "Path correct");
  renderLevel4_4Controls();
}

function moveLevel4_4Signal(signal, destination) {
  const destinations = {
    decision1: { x: 175, y: 50 },
    decision2: { x: 465, y: 50 },
    target: { x: 755, y: 50 }
  };
  const start = signal.phase === "ready" ? { x: 0, y: 50 } : { x: signal.x, y: signal.y };
  signal.phase = "moving";
  signal.motion = {
    from: start,
    to: destinations[destination],
    started: performance.now(),
    duration: 420,
    after: destination
  };
  ensureLevel4_4Loop();
}

function ensureLevel4_4Loop() {
  if (!L44?.active || L44.loopRunning) return;
  L44.loopRunning = true;
  L44.lastTimestamp = 0;
  L44.frame = requestAnimationFrame(updateLevel4_4);
}

function updateLevel4_4(timestamp) {
  if (!L44?.active) return;
  const delta = L44.lastTimestamp ? Math.min(0.05, (timestamp - L44.lastTimestamp) / 1000) : 0;
  L44.lastTimestamp = timestamp;
  if (L44.phase === "preview" && timestamp >= L44.phaseUntil) {
    L44.phase = "playing";
    setLevel4_4PathVisibility(false);
    document.getElementById("l44Prompt").textContent = "Now reproduce the two branches from memory.";
    startLevel4_4Timer(12000);
    moveLevel4_4Signal(L44.signals[0], "decision1");
  }
  if (L44.phase === "playing" || L44.phase === "demo-moving") {
    if (L44.stage === 5) {
      L44.obstacleElapsed += delta;
      const cycle = L44.reducedMotion ? 4.8 : 3.2;
      const blocked = L44.obstacleElapsed % cycle < (L44.reducedMotion ? 1.35 : 1.05);
      if (blocked !== L44.obstacleBlocked) {
        L44.obstacleBlocked = blocked;
        updateLevel4_4BranchStates();
      }
    }
    for (const signal of L44.signals) updateLevel4_4SignalMotion(signal, timestamp);
    updateLevel4_4Timer(timestamp);
    if (L44.stage === 5) updateLevel4_4Obstacle();
  }
  if (L44.active) {
    L44.frame = requestAnimationFrame(updateLevel4_4);
  } else {
    L44.loopRunning = false;
  }
}

function updateLevel4_4SignalMotion(signal, timestamp) {
  if (!signal.motion) return;
  const motion = signal.motion;
  const progress = Math.min(1, (timestamp - motion.started) / motion.duration);
  signal.x = motion.from.x + (motion.to.x - motion.from.x) * progress;
  signal.y = motion.from.y + (motion.to.y - motion.from.y) * progress;
  const dot = document.querySelector(`.l44-signal-lane[data-signal-index="${signal.index}"] .l44-signal-dot`);
  if (dot) {
    dot.setAttribute("cx", String(signal.x));
    dot.setAttribute("cy", String(signal.y));
  }
  if (progress < 1) return;
  signal.motion = null;
  if (motion.after === "decision1") {
    signal.phase = "decision1";
  } else if (motion.after === "decision2") {
    signal.phase = "decision2";
  } else if (motion.after === "connector") {
    signal.choiceIndex = 1;
    signal.phase = "moving";
    signal.motion = {
      from: { x: signal.x, y: signal.y },
      to: { x: 465, y: 50 },
      started: timestamp,
      duration: 420,
      after: "decision2"
    };
  } else if (motion.after === "target") {
    if (signal.chosenWrong) {
      markLevel4_4SignalMiss(signal, "Signal fizzled at a dead end.");
    } else {
      markLevel4_4SignalSuccess(signal);
    }
  } else if (motion.after === "miss") {
    markLevel4_4SignalMiss(signal, "Signal fizzled at a dead end.");
  }
  if (L44.stage !== 1) {
    renderLevel4_4Controls();
    updateLevel4_4LanePath(signal);
  }
}

function updateLevel4_4LanePath(signal) {
  const lane = document.querySelector(`.l44-signal-lane[data-signal-index="${signal.index}"]`);
  if (!lane) return;
  lane.style.setProperty("--signal-color", signal.color);
  lane.classList.toggle("l44-route-first-chosen", signal.choiceIndex > 0);
  lane.classList.toggle("l44-route-second-chosen", signal.chosenSecond !== undefined);
  lane.classList.toggle("l44-awaiting-first", signal.phase === "decision1");
  lane.classList.toggle("l44-awaiting-second", signal.phase === "decision2");
  lane.dataset.firstChoice = String(signal.correctChoices[0]);
  lane.dataset.secondChoice = String(signal.correctChoices[1]);
  if (signal.chosenFirst !== undefined) lane.dataset.selectedFirst = String(signal.chosenFirst);
  if (signal.chosenSecond !== undefined) lane.dataset.selectedSecond = String(signal.chosenSecond);
  lane.classList.toggle("l44-signal-complete", signal.completed);
  lane.classList.toggle("l44-signal-missed", signal.missed);
}

function applyLevel4_4SignalPenalty() {
  if (L44.stage <= 1) return;
  L44.totalScore -= 5;
  L44.stagePoints[L44.stage - 1] -= 5;
  showLevel4_4Float("⚠️", "-5 PTS", "negative");
  updateLevel4_4Score();
}

function scorecardShareMarkup() {
  return `<div class="lc-share scorecard-share">
    <p class="share-label">Challenge your friends</p>
    <div class="share-icons">
      <button class="share-btn" type="button" onclick="shareWhatsApp()" title="Share on WhatsApp" aria-label="Share on WhatsApp"><i class="bi bi-whatsapp"></i></button>
      <button class="share-btn" type="button" onclick="shareTwitter()" title="Share on X" aria-label="Share on X"><i class="bi bi-twitter-x"></i></button>
      <button class="share-btn" type="button" onclick="shareFacebook()" title="Share on Facebook" aria-label="Share on Facebook"><i class="bi bi-facebook"></i></button>
      <button class="share-btn" type="button" onclick="shareMessage()" title="Share" aria-label="Share"><i class="bi bi-chat-dots"></i></button>
    </div>
  </div>`;
}

function markLevel4_4SignalSuccess(signal) {
  if (signal.completed || signal.missed) return;
  signal.completed = true;
  signal.phase = "done";
  L44.successes++;
  L44.results[L44.stage - 1]++;
  const basePoints = L44_STAGE_POINTS[L44.stage - 1];
  const timeBonus = L44.stage > 1 && L44.timeLimit && performance.now() - L44.timerStartedAt < L44.timeLimit / 2 ? 5 : 0;
  if (L44.stage > 1) {
    L44.totalScore += basePoints + timeBonus;
    L44.stagePoints[L44.stage - 1] += basePoints + timeBonus;
    L44.timeBonus += timeBonus;
    showLevel4_4Float("🎉", "Delivered!");
    showLevel4_4Float("⚡", `+10 PTS`);
    if (timeBonus) showLevel4_4Float("⏱️", "+5 Bonus!");
  }
  updateLevel4_4Score();
  updateLevel4_4Face();
  updateLevel4_4LanePath(signal);
  spawnLevel4_4Particles(document.querySelector(`.l44-signal-lane[data-signal-index="${signal.index}"]`));
  document.getElementById("l44Announcement").textContent = `${L44_DESTINATIONS[signal.destination].label} signal reached its destination.`;
  checkLevel4_4RoundComplete();
}

function markLevel4_4SignalMiss(signal, message) {
  if (signal.completed || signal.missed) return;
  signal.missed = true;
  signal.phase = "missed";
  signal.motion = null;
  updateLevel4_4LanePath(signal);
  document.getElementById("l44Feedback").textContent = message;
  document.getElementById("l44Announcement").textContent = `${L44_DESTINATIONS[signal.destination].label} signal missed its destination.`;
  checkLevel4_4RoundComplete();
}

function showLevel4_4Float(emoji, text, kind = "positive") {
  const layer = document.getElementById("l44FloatLayer");
  if (!layer || !L44) return;
  const popup = document.createElement("span");
  popup.className = `l44-float-popup is-${kind}`;
  popup.style.setProperty("--float-lane", String(L44.floatIndex++ % 5));
  popup.setAttribute("role", "status");
  popup.innerHTML = `<span aria-hidden="true">${emoji}</span><strong>${text}</strong>`;
  layer.appendChild(popup);
  window.setTimeout(() => popup.remove(), 1500);
}

function checkLevel4_4RoundComplete() {
  if (L44.signals.some(signal => !signal.completed && !signal.missed)) return;
  L44.deadline = 0;
  document.getElementById("l44Timer").hidden = true;
  if (L44.stage === 2 || L44.stage === 3) {
    L44.attempt++;
    const count = 3;
    if (L44.attempt < count) {
      L44.phase = "intermission";
      L44.phaseTimer = window.setTimeout(() => beginLevel4_4Attempt(L44.stage === 3), 600);
    } else {
      completeLevel4_4Stage();
    }
  } else if (L44.stage === 4) {
    L44.round++;
    if (L44.round < 2) {
      L44.phase = "intermission";
      L44.phaseTimer = window.setTimeout(beginLevel4_4PairRound, 650);
    } else {
      completeLevel4_4Stage();
    }
  } else if (L44.stage === 5) {
    completeLevel4_4Stage();
  }
}

function startLevel4_4Timer(seconds) {
  L44.deadline = performance.now() + seconds;
  L44.timeLimit = seconds;
  L44.timerStartedAt = performance.now();
  const timer = document.getElementById("l44Timer");
  timer.hidden = false;
  timer.setAttribute("aria-valuenow", "100");
  document.getElementById("l44TimerFill").style.width = "100%";
}

function updateLevel4_4Timer(timestamp) {
  if (!L44.deadline || L44.phase !== "playing") return;
  const remaining = Math.max(0, L44.deadline - timestamp);
  const percent = Math.max(0, remaining / L44.timeLimit * 100);
  document.getElementById("l44TimerFill").style.width = `${percent}%`;
  document.getElementById("l44Timer").setAttribute("aria-valuenow", String(Math.round(percent)));
  if (remaining > 0) return;
  L44.deadline = 0;
  L44.signals.forEach(signal => {
    if (!signal.completed && !signal.missed) markLevel4_4SignalMiss(signal, "Time ran out for this signal. Keep going.");
  });
}

function setLevel4_4PathVisibility(visible) {
  document.getElementById("l44Board").classList.toggle("l44-memory-hidden", !visible);
  if (!visible) {
    document.getElementById("l44Board").classList.add("l44-memory-hidden");
  } else {
    document.getElementById("l44Board").classList.remove("l44-memory-hidden");
  }
}

function updateLevel4_4BranchStates() {
  const controls = document.getElementById("l44Controls");
  controls.querySelectorAll(".l44-branch-choice").forEach(button => {
    const signal = L44.signals.find(item => item.index === Number(button.dataset.signal));
    const blocked = L44.stage === 5 && signal?.phase === "decision1" && Number(button.dataset.branch) === 0 && L44.obstacleBlocked;
    button.disabled = blocked || !signal || signal.phase !== "decision1" && signal.phase !== "decision2";
    button.classList.toggle("is-blocked", blocked);
  });
  document.getElementById("l44Board").classList.toggle("l44-obstacle-blocked", L44.obstacleBlocked);
  if (L44.stage === 5 && L44.obstacleBlocked) {
    document.getElementById("l44Prompt").textContent = "A moving obstacle is blocking the upper branch. Wait for it to clear.";
  }
}

function updateLevel4_4Obstacle() {
  const obstacles = document.querySelectorAll(".l44-obstacle");
  const speed = L44.reducedMotion ? 1.1 : 2.6;
  obstacles.forEach((obstacle, index) => {
    const position = (L44.obstacleElapsed * speed + index * 0.42) % 1;
    obstacle.setAttribute("cx", String(215 + position * 145));
    obstacle.setAttribute("cy", String(47 - position * 25));
  });
}

function completeLevel4_4Stage() {
  if (!L44?.active) return;
  L44.phase = "stage-complete";
  L44.deadline = 0;
  document.getElementById("l44Timer").hidden = true;
  document.getElementById("l44Controls").replaceChildren();
  if (L44.stage === 5) {
    showLevel4_4StageCelebration();
    L44.phaseTimer = window.setTimeout(finishLevel4_4, 1500);
    return;
  }
  const next = L44.stage + 1;
  document.getElementById("l44Feedback").textContent = `Stage ${L44.stage} complete. Stage ${next} is ready.`;
  showLevel4_4StageCelebration();
  L44.phaseTimer = window.setTimeout(() => showLevel4_4Note(next), 1500);
}

function updateLevel4_4Score() {
  document.getElementById("l44ScoreValue").textContent = String(L44.totalScore);
  document.getElementById("l44RoutedValue").textContent = `${L44.successes}/${L44.total}`;
  paintScoreDashboard(L44.totalScore);
  updateLevel4_4Face();
}

function showLevel4_4StageCelebration() {
  const max = [0, 0, 3, 3, 4, 3][L44.stage];
  showLevel4_4Float("🌟", "Stage Clear!");
  if (L44.results[L44.stage - 1] === max) showLevel4_4Float("🏆", "Perfect!");
}

function updateLevel4_4Face() {
  const brain = document.getElementById("l44Brain");
  if (!brain || !L44) return;
  const currentStageTotal = [1, 3, 3, 4, 3][Math.max(0, L44.stage - 1)];
  const currentStageAccuracy = currentStageTotal ? L44.results[L44.stage - 1] / currentStageTotal : 0;
  const performance = L44.stage === 1 && L44.results[0] === 0
    ? L44.successes / Math.max(1, L44.successes + 1)
    : currentStageAccuracy || (L44.phase === "ready" || L44.phase === "preview" ? 0.55 : 0);
  brain.style.setProperty("--brain-brightness", String(0.7 + performance * 0.3));
  brain.querySelector(".l44-brain-art").style.setProperty("--brain-tissue", tissueColorForLevel4_3(performance * 100));
  if (typeof updateFaceLevel4_3 === "function") {
    updateFaceLevel4_3(brain.querySelector(".l44-brain-face"), performance * 100);
  }
  brain.classList.toggle("is-dim", performance < 0.35);
}

function spawnLevel4_4Particles(host) {
  if (typeof spawnParticles !== "function" || !host) return;
  const particleHost = document.createElement("span");
  particleHost.className = "l44-success-particles";
  particleHost.style.left = host.classList.contains("l44-signal-lane") ? "calc(100% - 18px)" : "92%";
  particleHost.style.top = "50%";
  host.appendChild(particleHost);
  spawnParticles(true, particleHost);
  window.setTimeout(() => particleHost.remove(), 950);
}

function finishLevel4_4() {
  if (!L44?.active) return;
  L44.active = false;
  L44.phase = "complete";
  cancelAnimationFrame(L44.frame);
  document.getElementById("screen4_4").classList.remove("l44-running");
  document.getElementById("l44MomentStatus").textContent = "Complete";
  document.getElementById("l44Announcement").textContent = "Neural Signal Rush complete. Level 5 unlocked.";
  const completion = onSessionComplete("4.4", L44.totalScore, 0, true);
  paintScoreDashboard(completion.total);
  renderLevel4_4Summary(completion);
}

function renderLevel4_4Summary(completion) {
  const summary = document.getElementById("l44Summary");
  const stageNames = ["Navigate", "Memory", "Multitask", "Overload"];
  const attempted = L44.attemptedByStage.reduce((sum, count) => sum + count, 0);
  const accuracy = attempted ? L44.successes / attempted : 0;
  const stars = accuracy >= 0.85 ? 5 : accuracy >= 0.7 ? 4 : accuracy >= 0.5 ? 3 : accuracy >= 0.3 ? 2 : 1;
  const breakdown = stageNames.map((name, index) =>
    `<div class="l44-stage-chip"><span>${name}</span><strong>${L44.results[index + 1]}/${L44.attemptedByStage[index + 1]} · ${L44.stagePoints[index + 1]} pts</strong></div>`
  ).join("");
  const finalScore = completion.total;
  const levelTotalScore = getPlayerLevelTotalScore(AppState.userName, "4.4", finalScore);
  summary.innerHTML = `<div class="l44-summary-card scorecard-surface">
    <div class="l44-summary-trophy" aria-hidden="true"><i class="bi bi-award-fill"></i></div>
    <h2 id="l44SummaryTitle" class="l44-scorecard-title">Neural Signal Rush</h2>
    <div class="lc-stars l44-scorecard-stars" role="img" aria-label="Performance: ${stars} out of 5 stars">
      ${Array.from({ length: 5 }, (_, index) => `<span class="lc-star ${index < stars ? "filled" : ""}" aria-hidden="true">★</span>`).join("")}
    </div>
    <div class="l44-score-pair">
      <div class="l44-level-score"><span>LEVEL SCORE</span><strong>${finalScore.toLocaleString()}</strong></div>
      <div class="l44-level-score l44-total-score-box"><span>TOTAL SCORE</span><strong>${levelTotalScore.toLocaleString()}</strong></div>
    </div>
    <div class="l44-breakdown" aria-label="Stage marks">${breakdown}</div>
    <div class="lc-actions l44-summary-actions">
      ${AppState.subLevelStars["4.4"] === 1 ? `<button class="btn-primary final-scorecard-action" type="button" onclick="showFinalScorecard()"><i class="bi bi-trophy-fill" aria-hidden="true"></i><span>VIEW FINAL SCORECARD</span></button>` : ""}
      <button class="btn-secondary" type="button" onclick="goBackToHub()"><i class="bi bi-house" aria-hidden="true"></i><span>HOME</span></button>
      <button class="btn-learn-more" type="button" onclick="openMedindiaHealth()"><i class="bi bi-book-half" aria-hidden="true"></i><span>LEARN MORE</span></button>
    </div>
    ${scorecardShareMarkup()}
  </div>`;
  summary.hidden = false;
}
