let organData = [];
let plateFoodsList = [];
let level1_3Questions = [];
let classificationFoodsList = [];
let cuisineFoods = {};
let cuisineFoodsLoadError = false;

async function loadGameData() {
  const response = await fetch("/MedGames/data/game-data.json", { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Unable to load game data (${response.status})`);
  }

  const data = await response.json();
  organData = data.organData || [];
  plateFoodsList = data.plateFoodsList || [];
  level1_3Questions = data.level1_3Questions || [];
  classificationFoodsList = data.classificationFoodsList || [];

  try {
    const foodsRes = await fetch("/MedGames/data/foods.json", { cache: "no-store" });
    if (foodsRes.ok) {
      const foodsData = await foodsRes.json();
      const hasMealData = foodsData && typeof foodsData === "object" && !Array.isArray(foodsData)
        && ["Asian", "Indian", "International"].every(cuisine =>
          Array.isArray(foodsData[cuisine])
          && ["breakfast", "snacks", "lunch"].every(mealType =>
            foodsData[cuisine].some(food => food.mealType === mealType)
          )
        );
      if (!hasMealData) {
        throw new Error("Cuisine food data is incomplete");
      }
      cuisineFoods = foodsData;
      cuisineFoodsLoadError = false;
    } else {
      cuisineFoodsLoadError = true;
      console.warn(`Could not load cuisine foods (${foodsRes.status})`);
    }
  } catch (err) {
    cuisineFoodsLoadError = true;
    console.warn("Could not load cuisine foods:", err);
  }
}

// LEVEL 4 DATA - shared by the Level 4 sublevel logic in game.js

// =====================================================
// LEVEL 4.1 — DOT-TO-DOT HEALTH EXPLORER
// Round 1: ECG Waveform | Round 2: Bone Shape | Round 3: Tooth Crown
// Gameplay Flow per round: Step 1 (Dot-to-Dot) -> Step 2 (Educational Note) -> Step 3 (3-Question Quiz)
// After Round 3 Quiz -> Single "4.1 Complete" Badge Screen -> Unlock 4.2
// =====================================================

const LEVEL_4_1_ROUNDS = [
  {
    roundNum: 1,
    title: "ECG Waveform",
    icon: "🫀",
    shapeType: "ECG",
    viewBox: "0 0 200 200",
    dots: [
      { id: 1, x: 10, y: 100 },
      { id: 2, x: 35, y: 100 },
      { id: 3, x: 50, y: 85 },
      { id: 4, x: 65, y: 100 },
      { id: 5, x: 80, y: 100 },
      { id: 6, x: 90, y: 140 },
      { id: 7, x: 100, y: 50 },
      { id: 8, x: 110, y: 100 },
      { id: 9, x: 130, y: 100 },
      { id: 10, x: 145, y: 88 },
      { id: 11, x: 160, y: 100 },
      { id: 12, x: 190, y: 100 }
    ],
    isClosed: false,
    revealTitle: "ECG Heart Rhythm Discovered!",
    noteTitle: "Heart Electrical Signals",
    noteText: "An ECG traces the heart's electrical signal with every beat. The sharp spike is the heart's main pumping motion. A resting heart usually beats 60–100 times a minute.",
    quiz: [
      {
        question: "What does the sharp spike on an ECG line show?",
        options: [
          "The heart's main pumping motion",
          "Oxygen filling the lungs",
          "Brain sending nerve signals",
          "Muscle resting in veins"
        ],
        correct: 0,
        explanation: "The sharp QRS spike represents the heart's main pumping contraction!"
      },
      {
        question: "A resting heart beats roughly how many times a minute?",
        options: [
          "60–100",
          "20–40",
          "150–200",
          "10–30"
        ],
        correct: 0,
        explanation: "A healthy resting heart typically beats between 60 and 100 times per minute."
      },
      {
        question: "What does an ECG line trace?",
        options: [
          "The heart's electrical signal",
          "Air movement in the chest",
          "Stomach digestion waves",
          "Body temperature changes"
        ],
        correct: 0,
        explanation: "An ECG records the electrical signals produced by your heart with every single beat."
      }
    ]
  },
  {
    roundNum: 2,
    title: "Bone Structure",
    icon: "🦴",
    shapeType: "Bone",
    viewBox: "0 0 200 200",
    dots: [
      { id: 1, x: 55, y: 92 },
      { id: 2, x: 40, y: 86 },
      { id: 3, x: 29, y: 75 },
      { id: 4, x: 18, y: 68 },
      { id: 5, x: 8, y: 76 },
      { id: 6, x: 6, y: 89 },
      { id: 7, x: 12, y: 102 },
      { id: 8, x: 24, y: 110 },
      { id: 9, x: 12, y: 120 },
      { id: 10, x: 7, y: 132 },
      { id: 11, x: 14, y: 146 },
      { id: 12, x: 27, y: 153 },
      { id: 13, x: 41, y: 148 },
      { id: 14, x: 52, y: 135 },
      { id: 15, x: 61, y: 126 },
      { id: 16, x: 77, y: 122 },
      { id: 17, x: 122, y: 122 },
      { id: 18, x: 139, y: 126 },
      { id: 19, x: 150, y: 139 },
      { id: 20, x: 160, y: 150 },
      { id: 21, x: 174, y: 153 },
      { id: 22, x: 188, y: 145 },
      { id: 23, x: 194, y: 132 },
      { id: 24, x: 188, y: 119 },
      { id: 25, x: 176, y: 110 },
      { id: 26, x: 188, y: 100 },
      { id: 27, x: 194, y: 87 },
      { id: 28, x: 190, y: 74 },
      { id: 29, x: 178, y: 68 },
      { id: 30, x: 164, y: 78 },
      { id: 31, x: 153, y: 88 },
      { id: 32, x: 145, y: 92 },
      { id: 33, x: 123, y: 94 },
      { id: 34, x: 100, y: 94 },
      { id: 35, x: 77, y: 94 }
    ],
    isClosed: true,
    revealTitle: "Strong Bone Discovered!",
    noteTitle: "Bones & Calcium Strength",
    noteText: "Bones support the body and protect organs like the heart and brain. Calcium, found in foods like milk and leafy greens, is what keeps bones strong.",
    quiz: [
      {
        question: "What gives bones their strength?",
        options: [
          "Calcium",
          "Sugar",
          "Iron",
          "Pure water"
        ],
        correct: 0,
        explanation: "Calcium is the essential mineral that builds and maintains strong, dense bones!"
      },
      {
        question: "Which food helps build strong bones?",
        options: [
          "Milk or leafy greens",
          "Candy and chocolate",
          "Potato chips",
          "Soda drinks"
        ],
        correct: 0,
        explanation: "Milk and leafy green vegetables are rich sources of calcium for healthy bones."
      },
      {
        question: "What do bones protect inside the human body?",
        options: [
          "Vital organs like heart and brain",
          "Hair follicles and nails",
          "External skin layers",
          "Teeth enamel coating"
        ],
        correct: 0,
        explanation: "Bones form protective cages (like the skull and ribcage) around sensitive organs!"
      }
    ]
  },
  {
    roundNum: 3,
    title: "Tooth & Enamel",
    icon: "🦷",
    shapeType: "Tooth",
    viewBox: "0 0 200 200",
    dots: [
      { id: 1, x: 66, y: 53 },
      { id: 2, x: 54, y: 49 },
      { id: 3, x: 48, y: 39 },
      { id: 4, x: 50, y: 26 },
      { id: 5, x: 59, y: 17 },
      { id: 6, x: 73, y: 15 },
      { id: 7, x: 87, y: 21 },
      { id: 8, x: 100, y: 18 },
      { id: 9, x: 113, y: 21 },
      { id: 10, x: 127, y: 15 },
      { id: 11, x: 141, y: 17 },
      { id: 12, x: 150, y: 27 },
      { id: 13, x: 152, y: 39 },
      { id: 14, x: 146, y: 49 },
      { id: 15, x: 134, y: 54 },
      { id: 16, x: 130, y: 72 },
      { id: 17, x: 124, y: 91 },
      { id: 18, x: 117, y: 111 },
      { id: 19, x: 109, y: 120 },
      { id: 20, x: 102, y: 113 },
      { id: 21, x: 99, y: 95 },
      { id: 22, x: 94, y: 87 },
      { id: 23, x: 89, y: 99 },
      { id: 24, x: 82, y: 117 },
      { id: 25, x: 74, y: 122 },
      { id: 26, x: 67, y: 113 },
      { id: 27, x: 63, y: 94 },
      { id: 28, x: 64, y: 73 }
    ],
    isClosed: true,
    revealTitle: "Shiny Tooth Discovered!",
    noteTitle: "Enamel & Dental Care",
    noteText: "Enamel is the hard outer layer that protects teeth. Sugar left on teeth feeds bacteria, and that bacteria produces the acid that causes cavities. Brushing twice a day clears it away before it can do damage.",
    quiz: [
      {
        question: "What's the hard outer layer of a tooth called?",
        options: [
          "Enamel",
          "Dentin",
          "Calcium shell",
          "Gum tissue"
        ],
        correct: 0,
        explanation: "Enamel is the tough, outer protective layer covering every tooth!"
      },
      {
        question: "How often should you brush your teeth?",
        options: [
          "Twice a day",
          "Once a week",
          "Only on weekends",
          "Once a month"
        ],
        correct: 0,
        explanation: "Brushing twice a day clears away bacteria and cavity-causing acid!"
      },
      {
        question: "What produces the acid that causes cavities?",
        options: [
          "Bacteria feeding on sugar",
          "Drinking cold water",
          "Chewing fresh apples",
          "Brushing with toothpaste"
        ],
        correct: 0,
        explanation: "Bacteria feed on leftover food sugar and secrete acid that weakens enamel."
      }
    ]
  }
];

const L42_ORGANS = [
	{ key: "heart", name: "Heart", color: "#ed4d4e" },
	{ key: "lungs", name: "Lungs", color: "#ee727d" },
	{ key: "brain", name: "Brain", color: "#eea393" },
	{ key: "muscles", name: "Muscles", color: "#d86667" },
	{ key: "stomach", name: "Gut", color: "#efa85f" },
	{ key: "kidneys", name: "Kidneys", color: "#c76255" }
];
const L42_HEALTHY_FOOD = [
	["🍎", "Apple"], ["🐟", "Salmon"], ["🥦", "Broccoli"], ["💧", "Water"]
];
const L42_LANES = [0, 1, 2];

const L43_LAP_COUNT = 3;
const L43_BEST_TIME_KEY = "hbg_l43_best_times";
const L43_ITEM_FACTS = {
  water: "Water helps your kidneys flush waste out.",
  apple: "Fruit gives your kidneys nutrients they can use.",
  broccoli: "Nutrients like this support healthy filtering.",
  salt: "Too much salt makes your kidneys work harder.",
  soda: "Sugary drinks add extra strain to filtering.",
  alcohol: "Alcohol makes it harder for kidneys to filter well.",
  pills: "Overusing pain pills can stress the kidneys over time.",
  stone: "This is a kidney stone — it forms when waste builds up instead of flushing out.",
  electrolytes: "Electrolytes help your kidneys control the balance of water and minerals in your blood."
};
const L43_BASE_SPEED = 185;
const L43_CORRIDOR_HALF_WIDTH = 54;
const L43_STEER_SPEED = 72;
const L43_GOOD_ITEMS = [
  { key: "water", icon: "💧", label: "Water", name: "Water" },
  { key: "apple", icon: "🍎", label: "Fruit", name: "Apple" },
  { key: "broccoli", icon: "🥦", label: "Nutrients", name: "Broccoli" },
  { key: "electrolytes", icon: "⚡", label: "Electrolytes", name: "Electrolytes" }
];
const L43_BAD_ITEMS = [
  { key: "salt", icon: "🧂", label: "Salt", name: "Salt" },
  { key: "soda", icon: "🥤", label: "Soda", name: "Sugary soda" },
  { key: "alcohol", icon: "🍷", label: "Alcohol", name: "Alcohol" },
  { key: "pills", icon: "💊", label: "Overused Pills", name: "Medicine overuse" }
];

const L44_DESTINATIONS = {
  hand: {
    label: "Hand",
    icon: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M19 34V17a4 4 0 0 1 8 0v13-18a4 4 0 0 1 8 0v18-15a4 4 0 0 1 8 0v16-10a4 4 0 0 1 8 0v19c0 11-7 18-18 18h-5c-7 0-12-4-16-10l-7-11a4 4 0 0 1 7-4l7 8" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  },
  leg: {
    label: "Leg",
    icon: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M25 8c-2 9 1 17 6 25l7 11-2 8c-1 4 2 6 7 6h13c4 0 5-4 2-7l-8-7-5-14c-2-7-2-14 0-22M25 8h19" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="m35 33 11-4" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg>`
  },
  eye: {
    label: "Eye",
    icon: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M6 32s9-16 26-16 26 16 26 16-9 16-26 16S6 32 6 32Z" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="32" r="8" fill="none" stroke="currentColor" stroke-width="3.2"/><circle cx="32" cy="32" r="3" fill="currentColor"/></svg>`
  }
};

const L44_COLORS = ["#d87563", "#287eb7", "#0b1f3a"];
const L44_STAGE_POINTS = [0, 10, 10, 10, 10];
const L44_STAGE_NOTES = {
  2: "Nerves carry messages at incredible speed — some signals travel faster than a race car moves. Route the signal correctly before time runs out.",
  3: "Your brain doesn't just send signals — it also stores and recalls patterns. This is how memory works: see it, store it, use it later.",
  4: "Your brain handles many signals at once without you even noticing — breathing, blinking, and balance are all happening right now while you read this.",
  5: "When too many signals arrive at once, even a healthy brain can feel overloaded. This is why focus and rest matter."
};
const L44_NOTE_DURATION = 5000;
