let worldLevels = [];
let subLevels = [];
let level2SubLevels = [];
let level3SubLevels = [];
let level4SubLevels = [];

async function loadLevelData() {
  const response = await fetch("/MedGames/data/levels.json", { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Unable to load level data (${response.status})`);
  }

  const data = await response.json();
  worldLevels = data.worldLevels || [];
  subLevels = data.subLevels || [];
  level2SubLevels = data.level2SubLevels || [];
  level3SubLevels = data.level3SubLevels || [];
  level4SubLevels = data.level4SubLevels || [];
}