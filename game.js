"use strict";

/*
  RPG do General — protótipo da arena
  -----------------------------------
  Objetivo deste código: testar a ideia central, não ser o jogo final.

  Ideia central:
  - Você movimenta só o general.
  - Dois guerreiros contratados lutam ao lado com IA simples de posicionamento.
  - Cada personagem tem 2 skills. Você comanda as 6 sem abrir menu.
  - Skill de área/alvo entra em "modo foco": o tempo desacelera, você mira,
    confirma com o botão de ataque e o controle volta para o general.

  Tudo é Canvas + JavaScript puro, sem dependência. Dá para abrir o
  index.html direto ou servir a pasta e acessar pelo celular na rede local.
*/

const canvas = document.getElementById("game");
const spriteSheet = new Image();
spriteSheet.src = window.SPRITES_DATA_URL || ""; // grade 4x4 gerada pra este jogo
const ctx = canvas.getContext("2d");
const W = canvas.width;
const H = canvas.height;
const ARENA = { x: 54, y: 76, w: W - 108, h: H - 132 };

const CONFIG = {
  focusTimeScale: 0.3,       // velocidade do mundo enquanto mira uma magia
  heartsStart: 3,
  companionBasicDamageScale: 0.65,
  bossName: "Groth, o Quebra-Bandeiras",
};

const CLASSES = {
  knight: {
    label: "Knight",
    icon: "🛡️",
    hp: 155,
    speed: 218,
    range: 58,
    lightDamage: 18,
    heavyDamage: 34,
    attackCooldown: 0.38,
    projectileSpeed: 0,
    color: "#7fb2ff",
    accent: "#dbeafe",
    skills: ["taunt", "whirlwind"],
  },
  archer: {
    label: "Arqueiro",
    icon: "🏹",
    hp: 105,
    speed: 242,
    range: 330,
    lightDamage: 15,
    heavyDamage: 30,
    attackCooldown: 0.42,
    projectileSpeed: 560,
    color: "#8ee6a0",
    accent: "#dcfce7",
    skills: ["mark", "arrowRain"],
  },
  healer: {
    label: "Healer",
    icon: "✨",
    hp: 112,
    speed: 228,
    range: 285,
    lightDamage: 12,
    heavyDamage: 24,
    attackCooldown: 0.48,
    projectileSpeed: 470,
    color: "#ffd166",
    accent: "#fff7cc",
    skills: ["healArea", "blessing"],
  },
  mage: {
    label: "Mago",
    icon: "🔮",
    hp: 92,
    speed: 224,
    range: 320,
    lightDamage: 16,
    heavyDamage: 34,
    attackCooldown: 0.52,
    projectileSpeed: 500,
    color: "#b07fe8",
    accent: "#e5d4ff",
    skills: ["frostNova", "meteor"],
  },
  rogue: {
    label: "Ladino",
    icon: "🗡️",
    hp: 108,
    speed: 268,
    range: 52,
    lightDamage: 14,
    heavyDamage: 30,
    attackCooldown: 0.28,
    projectileSpeed: 0,
    color: "#9aa7b8",
    accent: "#e2e8f0",
    skills: ["venom", "bladeDance"],
  },
};

const SKILLS = {
  taunt: {
    name: "Provocar",
    icon: "📣",
    short: "Provocar",
    color: "#7fb2ff",
    mana: 18,
    cooldown: 9,
    aimed: false,
    description: "Skill 1 · controle: inimigos focam o knight, ele ganha escudo.",
  },
  whirlwind: {
    name: "Giro do General",
    icon: "🌀",
    short: "Giro",
    color: "#dbeafe",
    mana: 24,
    cooldown: 8,
    aimed: false,
    description: "Skill 2 · área: puxa inimigos, gira forte, empurra e ganha escudo.",
  },
  mark: {
    name: "Flecha Marcante",
    icon: "🎯",
    short: "Marcar",
    color: "#ffd166",
    mana: 16,
    cooldown: 7,
    aimed: true,
    radius: 72,
    description: "Skill 1 · controle: área marcada recebe +60% de dano.",
  },
  arrowRain: {
    name: "Chuva de Flechas",
    icon: "🌧️",
    short: "Chuva",
    color: "#8ee6a0",
    mana: 34,
    cooldown: 13,
    aimed: true,
    radius: 104,
    description: "Skill 2 · área: chuva forte que também desacelera quem estiver dentro.",
  },
  healArea: {
    name: "Círculo de Cura",
    icon: "💚",
    short: "Cura",
    color: "#69db7c",
    mana: 30,
    cooldown: 11,
    aimed: true,
    radius: 112,
    description: "Skill 1 · suporte: cura quem estiver no círculo.",
  },
  blessing: {
    name: "Bênção do General",
    icon: "☀️",
    short: "Bênção",
    color: "#fff7cc",
    mana: 28,
    cooldown: 16,
    aimed: false,
    description: "Skill 2 · suporte: cura forte, escudo, buff e levanta caídos.",
  },
  frostNova: {
    name: "Nova de Gelo", icon: "❄️", short: "Gelo", color: "#a5f3fc",
    mana: 20, cooldown: 9, aimed: true, radius: 104,
    description: "Skill 1 · controle: congela e desacelera a área.",
  },
  meteor: {
    name: "Meteoro", icon: "☄️", short: "Meteoro", color: "#fda4af",
    mana: 36, cooldown: 15, aimed: true, radius: 122,
    description: "Skill 2 · área: dano enorme no círculo, com tremida.",
  },
  venom: {
    name: "Lâmina Venenosa", icon: "🧪", short: "Veneno", color: "#a3e635",
    mana: 16, cooldown: 8, aimed: true, radius: 84,
    description: "Skill 1 · controle: veneno contínuo e marca na área.",
  },
  bladeDance: {
    name: "Dança das Lâminas", icon: "🌪️", short: "Dança", color: "#e2e8f0",
    mana: 28, cooldown: 13, aimed: false,
    description: "Skill 2 · área: gira cortando tudo ao redor e fica intocável por instantes.",
  },
};

// Facções: regra do jogo — guerreiro só contrata gente da própria facção.
// O trio inteiro nasce da facção escolhida no menu; as classes se complementam.
const FACTIONS = {
  human:     { label: "Humano",     icon: "🧑", passive: "Formação", passiveDesc: "mana regenera 40% mais rápido", hpMul: 1.0,  speedMul: 1.0,  names: ["Lia", "Niko", "Rui", "Marta"] },
  orc:       { label: "Orc",        icon: "👹", passive: "Fúria", passiveDesc: "+15% de dano com vida abaixo da metade", hpMul: 1.15, speedMul: 0.92, names: ["Ghor", "Urzha", "Mok", "Zarga"] },
  monkey:    { label: "Macaco",     icon: "🐒", passive: "Agilidade", passiveDesc: "rolar custa metade da stamina", hpMul: 0.92, speedMul: 1.12, names: ["Kiko", "Bento", "Lila", "Tico"] },
  elf:       { label: "Elfo",       icon: "🧝", passive: "Olho élfico", passiveDesc: "15% de chance de crítico (dano x1,6)", hpMul: 0.95, speedMul: 1.05, names: ["Lia", "Thalor", "Aerin", "Fael"] },
  dwarf:     { label: "Anão",       icon: "🧔", passive: "Pele de pedra", passiveDesc: "recebe 15% menos dano", hpMul: 1.2,  speedMul: 0.88, names: ["Borin", "Hilda", "Dain", "Greta"] },
  draconian: { label: "Draconiano", icon: "🐉", passive: "Sangue de dragão", passiveDesc: "skills causam +15% de dano", hpMul: 1.08, speedMul: 0.97, names: ["Kael", "Syrra", "Vrax", "Nyssa"] },
};

// Classes dos dois contratados conforme a classe do general.
const COMPANION_CLASSES = {
  knight: ["archer", "healer"],
  archer: ["knight", "healer"],
  healer: ["knight", "archer"],
  mage: ["knight", "rogue"],
  rogue: ["knight", "mage"],
};

let selectedFaction = "human";

function buildParty(generalClass, factionId) {
  const faction = FACTIONS[factionId] || FACTIONS.human;
  const [first, second] = COMPANION_CLASSES[generalClass];
  return [
    { name: "Você", faction: faction.label, factionId, classId: generalClass, role: "main" },
    { name: faction.names[0], faction: faction.label, factionId, classId: first, role: "companion" },
    { name: faction.names[1], faction: faction.label, factionId, classId: second, role: "companion" },
  ];
}

const state = {
  mode: "menu", // menu | prep | playing | dead | victory
  time: 0,
  wave: 0,
  hearts: CONFIG.heartsStart,
  party: [],
  enemies: [],
  projectiles: [],
  particles: [],
  floaters: [],
  zones: [],
  telegraphs: [],
  focus: null, // { caster, skillId, x, y }
  message: "",
  messageUntil: 0,
  shake: 0,
  paused: false,
  pauseIndex: 0,
  menuFocusIndex: 0,
  formationFacing: -Math.PI / 2, // direção da formação, gira devagar (IA calma)
  effects: [], // anéis/arcos que mostram o que cada poder fez
  hitstop: 0,
  scene: "village", // village | arena
  gold: 100,
  candidates: [], // guerreiros da facção esperando contrato na praça
  generalClass: "knight",
  factionId: "human",
  contractTier: 1, // 1 fácil, 2 médio, 3 difícil (quadro de contratos troca)
  contractsWon: 0,
  reputation: 0,
  potions: 1,
  manaPotions: 1,
  achievements: [],
  camera: { x: 0, y: 0 },
  dying: [],
  mainTargetId: null,
  mapOpen: false,
};

const REGION = {
  w: 1920, h: 1080,
  villageGate: { x: 960, y: 1010 },
  arenaGate: { x: 960, y: 70 },
  camp: { x: 420, y: 620 },
};

const TALENTS = {
  forte: { label: "💪 Forte", desc: "+12% dano" },
  resistente: { label: "🧱 Resistente", desc: "+20% vida" },
  rapido: { label: "💨 Rápido", desc: "+12% velocidade" },
  sabio: { label: "🧠 Sábio", desc: "+60% mana" },
};
const RANKS = [
  { min: 0, label: "🥉 Bronze" }, { min: 3, label: "🥈 Prata" },
  { min: 7, label: "🥇 Ouro" }, { min: 12, label: "💎 Diamante" },
  { min: 20, label: "👑 Lendário" },
];
function reputationRank() {
  return [...RANKS].reverse().find((r) => state.contractsWon >= r.min) || RANKS[0];
}
function unlockAchievement(id, label) {
  if (state.achievements.includes(id)) return;
  state.achievements.push(id);
  toast(`🏆 Conquista: ${label}`, 5);
  playTone(990, 0.25, "triangle", 0.06);
}

const CONTRACTS = {
  // O antigo Difícil virou o novo Fácil: soulslike não perdoa.
  1: { label: "Fácil", reward: 160, xp: 100, scale: 2 },
  2: { label: "Médio", reward: 270, xp: 175, scale: 2.9 },
  3: { label: "Difícil", reward: 430, xp: 270, scale: 4.1 },
};

const npc = {
  name: "Ferreiro Borin",
  x: ARENA.x + 58,
  y: ARENA.y + ARENA.h - 54,
  color: "#c98b5e",
  icon: "⚒️",
};

const input = {
  keys: new Set(),
  mouse: { x: W / 2, y: H / 2, down: false, rightDown: false },
  touchMove: { x: 0, y: 0 },
  gamepadPrevious: [],
  chargeStartedAt: 0,
  rollPressedAt: 0,
};

// ---------- utilidades ----------
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angleTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const rand = (min, max) => min + Math.random() * (max - min);

function normalize(x, y) {
  const length = Math.hypot(x, y);
  if (!length) return { x: 0, y: 0 };
  return { x: x / length, y: y / length };
}

function toast(text, seconds = 2) {
  const el = document.getElementById("toast");
  el.textContent = text;
  el.classList.remove("hidden");
  state.message = text;
  state.messageUntil = performance.now() + seconds * 1000;
}

function hideToastIfExpired() {
  if (state.message && performance.now() > state.messageUntil) {
    document.getElementById("toast").classList.add("hidden");
    state.message = "";
  }
}

function addFloater(x, y, text, color = "#fff", size = 15) {
  state.floaters.push({ x, y, text, color, size, life: size > 18 ? 1.25 : 0.9, vy: -42 });
}

function addEffect(effect) {
  state.effects.push({ life: 0.32, maxLife: 0.32, ...effect });
}

function burst(x, y, color, amount = 14, speed = 180) {
  for (let i = 0; i < amount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = rand(speed * 0.25, speed);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      life: rand(0.25, 0.65),
      maxLife: 0.65,
      radius: rand(2, 5),
      color,
    });
  }
}

function mainCharacter() {
  return state.party[0];
}

function aliveParty() {
  return state.party.filter((member) => member.hp > 0);
}

function aliveEnemies() {
  return state.enemies.filter((enemy) => enemy.hp > 0);
}

function nearestEnemy(from, maxDistance = Infinity) {
  let best = null;
  let bestDistance = maxDistance;
  for (const enemy of aliveEnemies()) {
    if (state.scene === "region" && !enemy.aggro && maxDistance !== Infinity) continue;
    const d = dist(from, enemy);
    if (d < bestDistance) {
      best = enemy;
      bestDistance = d;
    }
  }
  return best;
}

// ---------- criação do trio e das ondas ----------
function createMember(recipe, index) {
  const data = CLASSES[recipe.classId];
  const faction = FACTIONS[recipe.factionId] || FACTIONS.human;
  const maxHp = Math.round(data.hp * faction.hpMul);
  return {
    id: `party-${index}`,
    name: recipe.name,
    faction: recipe.faction,
    factionId: recipe.factionId,
    speedMul: faction.speedMul,
    classId: recipe.classId,
    role: recipe.role,
    x: W / 2 - 90 + index * 90,
    y: H - 150 + (index % 2) * 34,
    z: 0,
    vz: 0,
    radius: 22,
    hp: maxHp,
    maxHp,
    baseMaxHp: maxHp,
    level: recipe.level || 1,
    xp: recipe.xp || 0,
    weapon: recipe.weapon || 0,
    armor: recipe.armor || 0,
    talent: recipe.talent || null,
    mana: 100,
    maxMana: 100,
    stamina: 100,
    facing: -Math.PI / 2,
    attackTimer: 0,
    attackAnim: 0,
    airAttackUsed: false,
    moving: false,
    hurtTimer: 0,
    rollTimer: 0,
    rollDirection: { x: 0, y: -1 },
    shield: 0,
    buffUntil: 0,
    downed: false,
    skillCooldowns: [0, 0],
    vx: 0,
    vy: 0,
    color: data.color,
    accent: data.accent,
  };
}

// ---------- progressão e save ----------
function memberDamageScale(member) {
  return (1 + 0.10 * (member.level - 1)) * (1 + 0.15 * member.weapon)
    * (member.talent === "forte" ? 1.12 : 1);
}

function applyMemberStats(member, healFull = false) {
  const ratio = member.maxHp > 0 ? member.hp / member.maxHp : 1;
  member.maxHp = Math.round((member.baseMaxHp * (1 + 0.12 * (member.level - 1)) + member.armor * 18)
    * (member.talent === "resistente" ? 1.2 : 1));
  member.hp = healFull ? member.maxHp : clamp(Math.round(member.maxHp * ratio), member.hp > 0 ? 1 : 0, member.maxHp);
}

function gainXp(member, amount) {
  member.xp += amount;
  let leveled = false;
  while (member.xp >= member.level * 100) {
    member.xp -= member.level * 100;
    member.level += 1;
    leveled = true;
  }
  if (leveled) {
    applyMemberStats(member, true);
    addFloater(member.x, member.y - 78, `⭐ Nv. ${member.level}!`, "#ffd166", 20);
    burst(member.x, member.y, "#ffd166", 34, 260);
    playTone(880, 0.22, "triangle", 0.06);
  }
  return leveled;
}

const SAVE_KEY = "rpg-general-save-v1";

function saveGame() {
  if (!state.party.length) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      factionId: state.factionId,
      generalClass: state.generalClass,
      gold: state.gold,
      hearts: state.hearts,
      contractTier: state.contractTier,
      contractsWon: state.contractsWon,
      reputation: state.reputation,
      potions: state.potions,
      manaPotions: state.manaPotions,
      achievements: state.achievements,
      party: state.party.map((m) => ({
        name: m.name, classId: m.classId, role: m.role,
        level: m.level, xp: m.xp, weapon: m.weapon, armor: m.armor, talent: m.talent,
      })),
    }));
  } catch {}
}

function loadSave() {
  try {
    const save = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    return save?.party?.length ? save : null;
  } catch {
    return null;
  }
}

function continueGame() {
  const save = loadSave();
  if (!save) return;
  const faction = FACTIONS[save.factionId] || FACTIONS.human;
  state.factionId = save.factionId;
  state.generalClass = save.generalClass;
  state.gold = save.gold ?? 100;
  state.hearts = save.hearts ?? CONFIG.heartsStart;
  state.contractTier = save.contractTier || 1;
  state.contractsWon = save.contractsWon || 0;
  state.reputation = save.reputation || 0;
  state.potions = save.potions ?? 1;
  state.manaPotions = save.manaPotions ?? 1;
  state.achievements = save.achievements || [];
  state.party = save.party.map((saved, index) => {
    const member = createMember({
      name: saved.name, faction: faction.label, factionId: save.factionId,
      classId: saved.classId, role: saved.role,
      level: saved.level, xp: saved.xp, weapon: saved.weapon, armor: saved.armor, talent: saved.talent,
    }, index);
    applyMemberStats(member, true);
    return member;
  });
  state.enemies = [];
  state.projectiles = [];
  state.particles = [];
  state.floaters = [];
  state.zones = [];
  state.telegraphs = [];
  state.effects = [];
  state.focus = null;
  state.wave = 0;
  state.scene = "village";
  state.mode = "village";
  state.paused = false;
  setupVillage();
  document.getElementById("menu").classList.add("hidden");
  document.getElementById("death").classList.add("hidden");
  toast(`Save carregado: trio Nv. ${state.party[0].level}, ${state.gold} ouro. Portão pra lutar.`, 5);
}


function startGame(generalClass, factionId = selectedFaction) {
  state.generalClass = generalClass;
  state.factionId = factionId;
  state.party = [createMember(buildParty(generalClass, factionId)[0], 0)];
  state.enemies = [];
  state.projectiles = [];
  state.particles = [];
  state.floaters = [];
  state.zones = [];
  state.telegraphs = [];
  state.effects = [];
  state.focus = null;
  state.wave = 0;
  state.hearts = CONFIG.heartsStart;
  state.gold = 100;
  state.contractTier = 1;
  state.contractsWon = 0;
  state.reputation = 0;
  state.potions = 1;
  state.manaPotions = 1;
  state.achievements = [];
  try { localStorage.removeItem(SAVE_KEY); } catch {}
  state.scene = "village";
  state.mode = "village";
  state.paused = false;
  setupVillage();
  document.getElementById("menu").classList.add("hidden");
  document.getElementById("death").classList.add("hidden");
  saveGame();
  toast("Vila da tua facção: contrata 2 guerreiros na praça e entra pelo portão.", 5);
}

// Praça da vila: 4 candidatos da mesma facção, classes variadas.
const VILLAGE = {
  gate: { x: W / 2, y: 92 },
  board: { x: W / 2 - 250, y: 150 },
  blacksmith: { x: 150, y: 430 },
  well: { x: W / 2, y: 320 },
  houses: [
    { x: 70, y: 110, w: 150, h: 92 },
    { x: W - 220, y: 110, w: 150, h: 92 },
    { x: 70, y: 300, w: 130, h: 84 },
    { x: W - 200, y: 300, w: 130, h: 84 },
  ],
};

function setupVillage() {
  const faction = FACTIONS[state.factionId];
  const classes = ["knight", "mage", "rogue", "healer"];
  const spots = [
    { x: W / 2 - 170, y: 300 }, { x: W / 2 - 60, y: 390 },
    { x: W / 2 + 70, y: 390 }, { x: W / 2 + 180, y: 300 },
  ];
  const generalLevel = state.party[0]?.level || 1;
  state.candidates = classes.map((classId, i) => {
    const level = Math.max(1, generalLevel + (i === 3 ? 1 : 0));
    const talent = Object.keys(TALENTS)[Math.floor(Math.random() * 4)];
    const member = createMember(
      { name: faction.names[i], faction: faction.label, factionId: state.factionId, classId, role: "companion", level, talent }, i + 1);
    applyMemberStats(member, true);
    member.x = spots[i].x;
    member.y = spots[i].y;
    member.facing = Math.PI / 2;
    member.cost = 30 + 15 * (level - 1) + 10;
    member.hired = false;
    return member;
  });
  const main = mainCharacter();
  main.x = W / 2;
  main.y = 470;
  main.facing = -Math.PI / 2;
}

function hireCandidate(candidate) {
  if (state.party.length >= 3) {
    toast("Trio completo. Entra pelo portão quando estiver pronto.");
    return;
  }
  if (state.gold < candidate.cost) {
    toast(`Sem ouro: ${candidate.name} pede ${candidate.cost}.`);
    return;
  }
  state.gold -= candidate.cost;
  candidate.hired = true;
  state.party.push(candidate);
  burst(candidate.x, candidate.y, "#e8b84b", 26, 220);
  addFloater(candidate.x, candidate.y - 62, `${candidate.name} entrou!`, "#e8b84b", 18);
  playTone(660, 0.16, "triangle", 0.05);
  saveGame();
  toast(state.party.length >= 3
    ? "Trio montado! Portão ao norte pra lutar."
    : `${candidate.name} contratado. Falta ${3 - state.party.length} guerreiro.`);
}

function enterRegion() {
  state.scene = "region";
  state.mode = "playing";
  state.wave = 0;
  state.enemies = [
    createEnemy("wolf", 760, 760), createEnemy("goblin", 1160, 700),
    createEnemy("goblinArcher", 560, 420), createEnemy("orc", 1320, 430),
    createEnemy("shieldOrc", 960, 300), createEnemy("shaman", 1480, 640),
  ];
  state.party.forEach((member, index) => {
    member.x = REGION.villageGate.x - 80 + index * 80;
    member.y = REGION.villageGate.y - 90;
    member.hp = member.maxHp;
    member.downed = false;
  });
  toast("🌲 Estrada da Floresta: segue a estrada ao norte pra arena. Acampamento a oeste cura. M abre o mapa.", 6);
}

function backToVillage() {
  state.scene = "village";
  state.mode = "village";
  state.enemies = [];
  setupVillage();
  state.party.forEach((member, index) => {
    member.x = W / 2 - 80 + index * 80;
    member.y = 150;
  });
  saveGame();
  toast("De volta à vila.");
}

function enterArena() {
  state.scene = "arena";
  state.mode = "prep";
  state.wave = 0;
  state.enemies = [];
  state.party.forEach((member, index) => {
    member.x = W / 2 - 90 + index * 90;
    member.y = H - 150 + (index % 2) * 34;
    member.hp = member.maxHp;
    member.mana = member.maxMana;
    member.downed = false;
  });
  toast(state.party.length < 3
    ? "Tu entraste sem trio completo. Boa sorte, general."
    : "Arena: Leve/Enter começa a onda 1. Ferreiro cura no canto.", 4.5);
}

function returnToVillage() {
  const contract = CONTRACTS[state.contractTier];
  const salaries = state.party.slice(1).reduce((sum, m) => sum + 10 + 5 * m.level, 0);
  state.contractsWon += 1;
  state.reputation += state.contractTier;
  const rankBonus = Math.round(contract.reward * 0.08 * RANKS.indexOf(reputationRank()));
  const reward = Math.max(0, contract.reward + rankBonus - salaries);
  if (state.contractsWon === 1) unlockAchievement("primeiro-contrato", "Primeiro contrato cumprido");
  if (state.contractsWon === 5) unlockAchievement("cinco-contratos", "Nome conhecido na vila");
  if (state.contractTier === 3) unlockAchievement("contrato-dificil", "Contrato difícil no bolso");
  if (state.party[0].level >= 5) unlockAchievement("general-nv5", "General de respeito (Nv. 5)");
  state.gold += reward;
  for (const member of state.party) {
    gainXp(member, member.hp <= 0 ? Math.round(contract.xp / 2) : contract.xp);
  }
  state.scene = "village";
  state.mode = "village";
  state.enemies = [];
  state.telegraphs = [];
  state.party.forEach((member, index) => {
    member.hp = member.maxHp;
    member.mana = member.maxMana;
    member.downed = false;
    member.x = W / 2 - 80 + index * 80;
    member.y = 470;
  });
  burst(W / 2, 430, "#e8b84b", 60, 300);
  saveGame();
  toast(`Vitória ${contract.label}! +${reward} ouro (salários ${salaries}, bônus ${reputationRank().label} +${rankBonus}) e +${contract.xp} XP. Contratos: ${state.contractsWon}.`, 6);
}

function createEnemy(type, x, y) {
  const base = {
    goblin: { name: "Goblin", hp: 72, speed: 118, radius: 20, damage: 13, range: 48, color: "#78c850", icon: "👺" },
    orc: { name: "Orc Brutal", hp: 145, speed: 88, radius: 27, damage: 22, range: 62, color: "#4d9b57", icon: "👹" },
    shaman: { name: "Xamã Orc", hp: 82, speed: 92, radius: 21, damage: 16, range: 300, color: "#b07fe8", icon: "🔮" },
    wolf: { name: "Lobo", hp: 58, speed: 168, radius: 19, damage: 15, range: 46, color: "#9aa7b8", icon: "🐺" },
    goblinArcher: { name: "Goblin Arqueiro", hp: 66, speed: 104, radius: 20, damage: 14, range: 310, color: "#a3e635", icon: "🏹" },
    shieldOrc: { name: "Orc Escudeiro", hp: 230, speed: 66, radius: 30, damage: 20, range: 62, color: "#5b8c5a", icon: "🛡️" },
    boss: { name: CONFIG.bossName, hp: 760, speed: 76, radius: 48, damage: 34, range: 92, color: "#d95d5d", icon: "👹" },
  }[type];

  // Cada contrato vencido deixa o mundo mais perigoso; cada onda aperta mais.
  const stageScale = 1 + state.contractsWon * 0.10
    + (state.scene === "arena" ? Math.max(0, state.wave - 1) * 0.12 : 0);
  const scale = (CONTRACTS[state.contractTier]?.scale || 1) * stageScale;
  return {
    id: `enemy-${Math.random().toString(36).slice(2)}`,
    type,
    name: base.name,
    x,
    y,
    homeX: x,
    homeY: y,
    aggro: false,
    aggroRange: Math.round((type === "wolf" ? 340 : type === "goblinArcher" || type === "shaman" ? 380 : 300) * Math.min(1.4, 1 + state.contractsWon * 0.03)),
    wanderAngle: rand(0, Math.PI * 2),
    wanderTimer: rand(1, 3),
    z: 0,
    radius: base.radius,
    hp: Math.round(base.hp * scale),
    maxHp: Math.round(base.hp * scale),
    speed: Math.round(base.speed * Math.min(1.55, 1 + (scale - 1) * 0.10)),
    damage: Math.round(base.damage * (1 + (scale - 1) * 0.6)),
    range: base.range,
    color: base.color,
    icon: base.icon,
    facing: Math.PI / 2,
    attackTimer: rand(0.4, 1.1),
    windup: 0,
    hurtTimer: 0,
    markedUntil: 0,
    stunUntil: 0,
    slowUntil: 0,
    tauntedBy: null,
    tauntUntil: 0,
    bossPhase: 1,
    slamTimer: 3.2,
    bossState: "chase",
    bossTimer: 1.4,
    bossStep: 0,
    bossDir: { x: 0, y: 1 },
    bossTarget: { x: 0, y: 0 },
    bossHitDone: new Set(),
    tiredUntil: 0,
    summoned: false,
  };
}

function spawnWave(wave) {
  state.wave = wave;
  state.mode = "playing";
  state.projectiles = state.projectiles.filter((p) => p.friendly);
  state.telegraphs = [];

  if (wave === 1) {
    state.enemies = [
      createEnemy("goblin", W / 2 - 190, 150),
      createEnemy("wolf", W / 2, 118),
      createEnemy("goblin", W / 2 + 190, 150),
    ];
    if (state.contractTier >= 2) state.enemies.push(createEnemy("goblinArcher", W / 2 + 260, 120));
    toast("Onda 1: goblins e um lobo rápido. Teste RB/RT e as skills dos contratados.");
  } else if (wave === 2) {
    state.enemies = [
      createEnemy("shieldOrc", W / 2 - 230, 155),
      createEnemy("shaman", W / 2, 112),
      createEnemy("orc", W / 2 + 230, 155),
      createEnemy("goblinArcher", W / 2 + 90, 205),
    ];
    if (state.contractTier >= 3) state.enemies.push(createEnemy("wolf", W / 2 - 90, 215));
    toast("Onda 2: escudeiro bloqueia de frente — bate pelas costas ou usa área.");
  } else if (wave === 3) {
    const boss = createEnemy("boss", W / 2, 150);
    if (state.contractTier >= 3) {
      boss.name = "Groth, o Devorador de Bandeiras";
      boss.speed = 88;
    }
    state.enemies = [boss];
    toast(`👹 ${boss.name}. Lê o vermelho, rola, e pune quando ele cansar.`);
  }

  // Contratado caído levanta no começo da próxima onda com 35% de vida.
  for (const member of state.party.slice(1)) {
    if (member.hp <= 0) {
      member.hp = Math.round(member.maxHp * 0.35);
      member.downed = false;
      addFloater(member.x, member.y - 42, "levantou!", "#8ee6a0");
    }
  }
}

function nextWaveOrVictory() {
  if (state.wave >= 3) {
    returnToVillage();
    return;
  }
  state.mode = "prep";
  toast(`Onda ${state.wave} limpa. Enter/A começa a próxima. Ferreiro cura o trio.`, 4.5);
}

// ---------- som curto de feedback ----------
let audioCtx = null;
function playTone(freq, seconds = 0.08, type = "triangle", volume = 0.05) {
  if (!settings.sound) return;
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + seconds);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + seconds);
  } catch {}
}

// ---------- dano, cura e ataques básicos ----------
function damageEnemy(enemy, amount, source = null, options = {}) {
  if (enemy.hp <= 0) return;
  enemy.aggro = true;
  const marked = state.time < enemy.markedUntil;
  let multiplier = marked ? 1.6 : 1;
  let critical = false;
  if (source?.factionId === "orc" && source.hp < source.maxHp * 0.5) multiplier *= 1.15; // Fúria
  if (source?.factionId === "draconian" && options.skill) multiplier *= 1.15; // Sangue de dragão
  if (source?.factionId === "elf" && Math.random() < 0.15) { multiplier *= 1.6; critical = true; } // Olho élfico
  if (enemy.type === "boss" && state.time < enemy.tiredUntil) multiplier *= 1.5; // janela de punição
  if (options.skill && source?.level) multiplier *= memberDamageScale(source);
  let finalAmount = Math.round(amount * multiplier);
  if (enemy.type === "shieldOrc" && source) {
    const toSource = normalize(source.x - enemy.x, source.y - enemy.y);
    const frontal = toSource.x * Math.cos(enemy.facing) + toSource.y * Math.sin(enemy.facing) > 0.45;
    if (frontal) {
      finalAmount = Math.round(finalAmount * 0.3);
      addFloater(enemy.x, enemy.y - enemy.radius - 30, "🛡️ bloqueou", "#cbd5e1", 14);
    }
  }
  enemy.hp -= finalAmount;
  enemy.hurtTimer = 0.16;
  addFloater(enemy.x + rand(-12, 12), enemy.y - enemy.radius - 12,
    critical ? `${finalAmount}!` : String(finalAmount),
    critical || marked ? "#ffd166" : "#ffffff", critical ? 21 : 15);
  if (options.skill || critical) state.hitstop = Math.max(state.hitstop, 0.035);
  burst(enemy.x, enemy.y, enemy.color, 7, 150);

  if (source && enemy.type !== "boss") {
    const push = normalize(enemy.x - source.x, enemy.y - source.y);
    enemy.x += push.x * 10;
    enemy.y += push.y * 10;
  }

  if (enemy.hp <= 0 && !enemy.deathCounted) {
    enemy.deathCounted = true;
    state.dying.push({ x: enemy.x, y: enemy.y, radius: enemy.radius, color: enemy.color,
      icon: enemy.icon, name: enemy.name, t: 0, boss: enemy.type === "boss" });
    burst(enemy.x, enemy.y, "#e8b84b", enemy.type === "boss" ? 70 : 24, 260);
    playTone(196, 0.22, "triangle", 0.05);
    const killXp = { goblin: 8, orc: 14, shaman: 12, wolf: 10, goblinArcher: 12, shieldOrc: 20, boss: 50 }[enemy.type] || 8;
    for (const member of state.party) if (member.hp > 0) gainXp(member, killXp);
    addFloater(enemy.x, enemy.y - 58, `⭐ +${killXp} XP pra equipe`, "#8ee6a0", 16);
    const drop = enemy.type === "boss" ? 40 : 4 + Math.floor(Math.random() * 9);
    state.gold += drop;
    addFloater(enemy.x, enemy.y - 84, `🪙 +${drop} ouro`, "#e8b84b", 16);
    if (enemy.type === "boss") unlockAchievement("primeiro-boss", "Quebra-Bandeiras quebrado");
    saveGame();
    if (aliveEnemies().length === 0 && state.mode === "playing" && state.scene === "arena") {
      setTimeout(nextWaveOrVictory, 650);
    }
  }
}

function damageParty(member, amount) {
  if (member.hp <= 0 || state.mode !== "playing") return;
  if (member.role === "main" && member.rollTimer > 0) {
    addFloater(member.x, member.y - 44, "esquivou!", "#bfe3ff");
    return;
  }

  let remaining = (member.factionId === "dwarf" ? amount * 0.85 : amount)
    * Math.max(0.55, 1 - 0.08 * (member.armor || 0)); // Pele de pedra + armadura
  if (member.shield > 0) {
    const absorbed = Math.min(member.shield, remaining);
    member.shield -= absorbed;
    remaining -= absorbed;
  }

  member.hp -= remaining;
  member.hurtTimer = 0.2;
  state.shake = Math.max(state.shake, member.role === "main" ? 5 : 2);
  if (member.role === "main" && settings.vibrate) navigator.vibrate?.(35);
  addFloater(member.x, member.y - 44, `-${Math.round(remaining)}`, "#ff9a9a");
  if (member.role === "main") playTone(140, 0.12, "sawtooth", 0.04);
  burst(member.x, member.y, "#d95d5d", 9, 170);

  if (member.hp <= 0) {
    member.hp = 0;
    member.downed = true;
    if (member.role === "main") showDeath();
    else toast(`${member.name} caiu. Ele levanta na próxima onda ou com cura em área.`);
  }
}

function healMember(member, amount) {
  if (member.hp <= 0 && amount < 40) return; // cura pequena não levanta; círculo de cura levanta
  const wasDown = member.hp <= 0;
  member.hp = clamp(member.hp + amount, 0, member.maxHp);
  if (member.hp > 0) member.downed = false;
  addFloater(member.x, member.y - 46, wasDown ? "levantou!" : `+${Math.round(amount)}`, "#8ee6a0");
  burst(member.x, member.y, "#8ee6a0", 12, 130);
}

function performBasicAttack(member, heavy = false, charge = 0) {
  const data = CLASSES[member.classId];
  if (member.hp <= 0 || member.attackTimer > 0) return;

  const airborne = member.role === "main" && member.z > 24;
  if (airborne && member.airAttackUsed) return;

  const staminaCost = heavy ? 32 : 10;
  if (member.role === "main") {
    if (member.stamina < staminaCost) {
      addFloater(member.x, member.y - 56, "sem stamina", "#e8b84b");
      playTone(170, 0.07, "square", 0.025);
      return;
    }
    member.stamina -= staminaCost;
  }
  if (airborne) member.airAttackUsed = true;

  member.attackTimer = data.attackCooldown * (heavy ? 1.7 : 1);
  if (member.role === "main") {
    const reach = Math.max(data.range + 120, 260);
    const target = nearestEnemy(member, reach);
    if (target) {
      member.facing = angleTo(member, target);
      state.mainTargetId = target.id;
      if (!data.projectileSpeed && dist(member, target) > data.range + target.radius) {
        const step = normalize(target.x - member.x, target.y - member.y);
        const lunge = Math.min(90, dist(member, target) - data.range - target.radius + 12);
        member.x += step.x * lunge;
        member.y += step.y * lunge;
      }
    }
  }
  member.attackAnim = heavy ? 0.34 : 0.24;
  if (member.role === "main") playTone(heavy ? 190 : 330, heavy ? 0.14 : 0.07, "triangle", heavy ? 0.06 : 0.035);
  const buff = state.time < member.buffUntil ? 1.25 : 1;
  const companionScale = member.role === "main" ? 1 : CONFIG.companionBasicDamageScale;
  // Pesado bate bem mais forte; no ar, o golpe ganha bônus de queda.
  const damage = (heavy ? data.heavyDamage * 1.35 : data.lightDamage)
    * (1 + charge * 1.1) * (airborne ? (heavy ? 1.45 : 1.25) : 1) * buff * companionScale
    * memberDamageScale(member);
  const direction = { x: Math.cos(member.facing), y: Math.sin(member.facing) };

  // Combo de pulo + pesado: cada vocação tem sua queda especial.
  if (airborne && heavy) {
    member.vz = Math.min(member.vz, -260); // despenca
    if (member.classId === "knight") {
      // Queda do Meteoro: pouso em área que atordoa.
      const impact = { x: member.x + direction.x * 54, y: member.y + direction.y * 54 };
      addEffect({ kind: "ring", x: impact.x, y: impact.y, radius: 118, color: "#dbeafe", life: 0.42, maxLife: 0.42 });
      addFloater(member.x, member.y - 70, "☄️ Queda do Meteoro", "#dbeafe", 18);
      for (const enemy of aliveEnemies()) {
        if (Math.hypot(enemy.x - impact.x, enemy.y - impact.y) <= 118 + enemy.radius) {
          damageEnemy(enemy, damage, member);
          if (enemy.type !== "boss") enemy.stunUntil = state.time + 1.1;
        }
      }
      state.shake = Math.max(state.shake, 7);
      state.hitstop = Math.max(state.hitstop, 0.06);
      burst(impact.x, impact.y, "#dbeafe", 36, 300);
      return;
    }
    if (member.classId === "archer") {
      // Leque Celeste: 5 flechas em leque do alto.
      addFloater(member.x, member.y - 70, "🏹 Leque Celeste", "#8ee6a0", 18);
      for (let i = -2; i <= 2; i++) {
        const angle = member.facing + i * 0.17;
        state.projectiles.push({
          x: member.x, y: member.y - member.z * 0.4,
          vx: Math.cos(angle) * data.projectileSpeed * 1.1,
          vy: Math.sin(angle) * data.projectileSpeed * 1.1,
          radius: 7, damage: damage * 0.62, friendly: true, owner: member,
          color: member.accent, life: 1.1, pierce: true,
        });
      }
      return;
    }
    // Nova Radiante do healer: dano ao redor e cura no trio.
    addEffect({ kind: "ring", x: member.x, y: member.y, radius: 132, color: "#ffd166", life: 0.45, maxLife: 0.45 });
    addFloater(member.x, member.y - 70, "☀️ Nova Radiante", "#ffd166", 18);
    for (const enemy of aliveEnemies()) {
      if (dist(member, enemy) <= 132 + enemy.radius) damageEnemy(enemy, damage, member);
    }
    for (const ally of aliveParty()) healMember(ally, 18);
    state.shake = Math.max(state.shake, 4);
    return;
  }

  if (data.projectileSpeed > 0) {
    // Combo de pulo + leve: tiro mergulhante, mais rápido e forte.
    const speed = data.projectileSpeed * (airborne ? 1.35 : 1);
    state.projectiles.push({
      x: member.x + direction.x * 26,
      y: member.y + direction.y * 26 - (airborne ? member.z * 0.4 : 0),
      vx: direction.x * speed,
      vy: direction.y * speed,
      radius: heavy ? 10 : 6,
      damage,
      friendly: true,
      owner: member,
      color: member.accent,
      life: 1.15,
      pierce: heavy,
      // Pesado de cada vocação faz algo a mais ao acertar:
      explosive: heavy && member.classId === "archer", // flecha explode em área
      healOnHit: heavy && member.classId === "healer", // raio cura o trio
    });
    if (airborne) addFloater(member.x, member.y - 70, member.classId === "archer" ? "🏹 Tiro Mergulhante" : "✨ Raio Mergulhante", member.accent, 16);
  } else {
    // Knight: leve em arco; pesado é pancada que atordoa; no ar, corte mergulhante avança.
    if (airborne) {
      member.x += direction.x * 74;
      member.y += direction.y * 74;
      member.vz = Math.min(member.vz, -180);
      addFloater(member.x, member.y - 70, "🗡️ Corte Mergulhante", "#dbeafe", 16);
    }
    const reach = data.range + (heavy ? 34 : 0) + (airborne ? 22 : 0);
    let hitAny = false;
    for (const enemy of aliveEnemies()) {
      const toEnemy = normalize(enemy.x - member.x, enemy.y - member.y);
      const facingDot = toEnemy.x * direction.x + toEnemy.y * direction.y;
      if (dist(member, enemy) <= reach + enemy.radius && facingDot > (heavy ? -0.1 : 0.25)) {
        damageEnemy(enemy, damage, member);
        if (heavy && enemy.type !== "boss") enemy.stunUntil = state.time + 0.85;
        const push = normalize(enemy.x - member.x, enemy.y - member.y);
        enemy.x += push.x * (heavy ? 34 : 8);
        enemy.y += push.y * (heavy ? 34 : 8);
        hitAny = true;
      }
    }
    addEffect({ kind: "arc", x: member.x, y: member.y, radius: reach, facing: member.facing, color: heavy ? "#e8b84b" : member.accent, life: heavy ? 0.3 : 0.18, maxLife: heavy ? 0.3 : 0.18 });
    burst(member.x + direction.x * reach * 0.65, member.y + direction.y * reach * 0.65, member.accent, hitAny ? (heavy ? 30 : 16) : 6, heavy ? 300 : 190);
    if (hitAny && heavy) {
      state.hitstop = Math.max(state.hitstop, 0.065);
      state.shake = Math.max(state.shake, 6);
      playTone(120, 0.16, "sawtooth", 0.05);
    }
  }
}

// ---------- skills e modo foco ----------
function worldBounds() {
  return state.scene === "region"
    ? { x: 30, y: 30, w: REGION.w - 60, h: REGION.h - 60 }
    : ARENA;
}

const HELP_SKILLS = new Set(["healArea", "blessing"]);

function focusTargetInfo() {
  if (!state.focus) return null;
  const { x, y, skillId } = state.focus;
  const skill = SKILLS[skillId];
  if (HELP_SKILLS.has(skillId)) {
    const ally = state.party
      .filter((member) => Math.hypot(member.x - x, member.y - y) <= skill.radius + member.radius)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    return ally ? { kind: "ally", entity: ally } : null;
  }
  const enemy = aliveEnemies()
    .filter((candidate) => Math.hypot(candidate.x - x, candidate.y - y) <= skill.radius + candidate.radius)
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  return enemy ? { kind: "enemy", entity: enemy } : null;
}

// Magnetismo: perto de um alvo válido, a mira gruda nele.
function snapFocus() {
  if (!state.focus) return;
  const skill = SKILLS[state.focus.skillId];
  const pool = HELP_SKILLS.has(state.focus.skillId)
    ? state.party.filter((member) => member.hp < member.maxHp || member.downed)
    : aliveEnemies();
  let best = null;
  let bestDist = 110;
  for (const entity of pool) {
    const d = Math.hypot(entity.x - state.focus.x, entity.y - state.focus.y);
    if (d < bestDist) { best = entity; bestDist = d; }
  }
  if (best) {
    state.focus.x = best.x;
    state.focus.y = best.y;
  }
}

function tryUseSkill(memberIndex, skillIndex) {
  if (state.mode !== "playing" || state.focus) return;
  const member = state.party[memberIndex];
  if (!member || member.hp <= 0) return;

  const skillId = CLASSES[member.classId].skills[skillIndex];
  const skill = SKILLS[skillId];

  if (member.skillCooldowns[skillIndex] > 0) {
    addFloater(member.x, member.y - 56, `${skill.icon} ${member.skillCooldowns[skillIndex].toFixed(1)}s`, "#ffb3b3");
    playTone(180, 0.07, "square", 0.025);
    return;
  }
  if (member.mana < skill.mana) {
    addFloater(member.x, member.y - 56, `${skill.icon} sem mana`, "#74c0fc");
    playTone(180, 0.07, "square", 0.025);
    return;
  }

  if (skill.aimed) {
    // Nasce no alvo certo: mob mais perto do conjurador; magia de ajuda
    // nasce no companheiro mais machucado.
    const target = HELP_SKILLS.has(skillId)
      ? [...state.party].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]
      : nearestEnemy(member) || mainCharacter();
    const bounds = worldBounds();
    state.focus = {
      memberIndex,
      skillIndex,
      skillId,
      x: clamp(target.x, bounds.x, bounds.x + bounds.w),
      y: clamp(target.y, bounds.y, bounds.y + bounds.h),
    };
    document.getElementById("touch-confirm").classList.remove("hidden");
    toast(`Mirando ${skill.name} de ${member.name}. Ataque confirma, B/Esc cancela.`, 3.5);
    return;
  }

  castSkill(memberIndex, skillIndex, member.x, member.y);
}

function cancelFocus() {
  state.focus = null;
  document.getElementById("touch-confirm").classList.add("hidden");
}

function confirmFocus() {
  if (!state.focus) return;
  const { memberIndex, skillIndex, x, y } = state.focus;
  cancelFocus();
  castSkill(memberIndex, skillIndex, x, y);
}

function castSkill(memberIndex, skillIndex, targetX, targetY) {
  const member = state.party[memberIndex];
  const skillId = CLASSES[member.classId].skills[skillIndex];
  const skill = SKILLS[skillId];
  member.mana -= skill.mana;
  member.skillCooldowns[skillIndex] = skill.cooldown * Math.max(0.6, 1 - 0.06 * (member.level - 1));
  member.facing = Math.atan2(targetY - member.y, targetX - member.x);
  // Nome do poder na tela, na cor dele: tu sempre sabes o que acabou de sair.
  addFloater(member.x, member.y - 64, `${skill.icon} ${skill.name}`, skill.color, 20);
  addEffect({ kind: "ring", x: skill.aimed ? targetX : member.x, y: skill.aimed ? targetY : member.y,
    radius: skill.radius || 92, color: skill.color, life: 0.4, maxLife: 0.4 });
  playTone(skillIndex === 0 ? 520 : 392, 0.14, "triangle", 0.05);

  if (skillId === "taunt") {
    member.shield += 55;
    for (const enemy of aliveEnemies()) {
      enemy.aggro = true;
      enemy.tauntedBy = member;
      enemy.tauntUntil = state.time + 4;
    }
    burst(member.x, member.y, "#7fb2ff", 34, 240);
  }

  if (skillId === "whirlwind") {
    // Puxa quem está perto, gira forte, empurra pra longe e ganha escudo.
    for (const enemy of aliveEnemies()) {
      const d = dist(member, enemy);
      if (d <= 190 + enemy.radius && enemy.type !== "boss") {
        const pull = normalize(member.x - enemy.x, member.y - enemy.y);
        enemy.x += pull.x * Math.max(0, d - 92);
        enemy.y += pull.y * Math.max(0, d - 92);
      }
    }
    for (const enemy of aliveEnemies()) {
      if (dist(member, enemy) <= 132 + enemy.radius) {
        damageEnemy(enemy, 68, member, { skill: true });
        const push = normalize(enemy.x - member.x, enemy.y - member.y);
        enemy.x += push.x * 46;
        enemy.y += push.y * 46;
        if (enemy.type !== "boss") enemy.stunUntil = state.time + 0.6;
      }
    }
    member.shield += 40;
    burst(member.x, member.y, "#dbeafe", 56, 340);
    state.shake = Math.max(state.shake, 7);
    state.hitstop = Math.max(state.hitstop, 0.05);
  }

  if (skillId === "mark") {
    let marked = 0;
    for (const enemy of aliveEnemies()) {
      if (Math.hypot(enemy.x - targetX, enemy.y - targetY) <= skill.radius + enemy.radius) {
        enemy.markedUntil = state.time + 6;
        damageEnemy(enemy, 14, member, { skill: true });
        marked++;
      }
    }
    burst(targetX, targetY, "#ffd166", 28, 220);
    addFloater(targetX, targetY - 42, marked ? `${marked} marcado(s)` : "errou", "#ffd166");
  }

  if (skillId === "arrowRain") {
    state.zones.push({ kind: "arrowRain", x: targetX, y: targetY, radius: skill.radius + 18, life: 4.2, tick: 0, owner: member });
  }

  if (skillId === "healArea") {
    state.zones.push({ kind: "heal", x: targetX, y: targetY, radius: skill.radius, life: 0.55, tick: 0, owner: member, healed: new Set() });
    for (const ally of state.party) {
      if (Math.hypot(ally.x - targetX, ally.y - targetY) <= skill.radius + ally.radius) {
        healMember(ally, 52);
      }
    }
  }

  if (skillId === "frostNova") {
    for (const enemy of aliveEnemies()) {
      if (Math.hypot(enemy.x - targetX, enemy.y - targetY) <= skill.radius + enemy.radius) {
        damageEnemy(enemy, 24, member, { skill: true });
        enemy.slowUntil = state.time + 3;
        if (enemy.type !== "boss") enemy.stunUntil = state.time + 0.9;
      }
    }
    burst(targetX, targetY, "#a5f3fc", 44, 280);
  }

  if (skillId === "meteor") {
    for (const enemy of aliveEnemies()) {
      if (Math.hypot(enemy.x - targetX, enemy.y - targetY) <= skill.radius + enemy.radius) {
        damageEnemy(enemy, 88, member, { skill: true });
        if (enemy.type !== "boss") enemy.stunUntil = state.time + 0.7;
      }
    }
    burst(targetX, targetY, "#fda4af", 70, 380);
    state.shake = Math.max(state.shake, 10);
    state.hitstop = Math.max(state.hitstop, 0.07);
  }

  if (skillId === "venom") {
    state.zones.push({ kind: "venom", x: targetX, y: targetY, radius: skill.radius, life: 4, tick: 0, owner: member });
    for (const enemy of aliveEnemies()) {
      if (Math.hypot(enemy.x - targetX, enemy.y - targetY) <= skill.radius + enemy.radius) {
        enemy.markedUntil = state.time + 4;
      }
    }
    burst(targetX, targetY, "#a3e635", 34, 240);
  }

  if (skillId === "bladeDance") {
    const danceTarget = classTarget(member) || nearestEnemy(member);
    if (danceTarget) {
      burst(member.x, member.y, "#e2e8f0", 22, 240);
      const dir = normalize(member.x - danceTarget.x, member.y - danceTarget.y);
      member.x = danceTarget.x + dir.x * (danceTarget.radius + 34);
      member.y = danceTarget.y + dir.y * (danceTarget.radius + 34);
      member.facing = angleTo(member, danceTarget);
      addFloater(member.x, member.y - 70, "🗡️ pra cima dele!", "#e2e8f0", 15);
    }
    member.rollTimer = Math.max(member.rollTimer, 0.7); // intocável durante a dança
    for (const enemy of aliveEnemies()) {
      if (dist(member, enemy) <= 126 + enemy.radius) {
        damageEnemy(enemy, 58, member, { skill: true });
        const push = normalize(enemy.x - member.x, enemy.y - member.y);
        enemy.x += push.x * 30;
        enemy.y += push.y * 30;
      }
    }
    burst(member.x, member.y, "#e2e8f0", 54, 340);
    state.shake = Math.max(state.shake, 5);
  }

  if (skillId === "blessing") {
    for (const ally of state.party) {
      ally.buffUntil = state.time + 10;
      ally.shield += 35;
      if (ally.hp <= 0) {
        ally.hp = Math.round(ally.maxHp * 0.35);
        ally.downed = false;
        addFloater(ally.x, ally.y - 58, "levantou!", "#fff7cc", 18);
      } else {
        healMember(ally, 42);
      }
    }
    burst(member.x, member.y, "#fff7cc", 60, 320);
    state.shake = Math.max(state.shake, 3);
  }
}

function updateZones(dt) {
  for (const zone of state.zones) {
    zone.life -= dt;
    zone.tick -= dt;
    if (zone.kind === "arrowRain" && zone.tick <= 0) {
      zone.tick = 0.45;
      for (const enemy of aliveEnemies()) {
        if (Math.hypot(enemy.x - zone.x, enemy.y - zone.y) <= zone.radius + enemy.radius) {
          damageEnemy(enemy, zone.kind === "venom" ? 9 : 19, zone.owner, { skill: true });
          enemy.slowUntil = state.time + 0.8;
        }
      }
      burst(zone.x + rand(-zone.radius, zone.radius) * 0.7, zone.y + rand(-zone.radius, zone.radius) * 0.7, "#dcfce7", 8, 120);
    }
  }
  state.zones = state.zones.filter((zone) => zone.life > 0);
}

// ---------- morte / corações (fluxo fake) ----------
function showDeath() {
  state.mode = "dead";
  cancelFocus();
  document.getElementById("death-text").textContent = `Corações: ${"❤️".repeat(state.hearts) || "nenhum"}`;
  document.getElementById("death").classList.remove("hidden");
}

function reviveMain(full = true) {
  const main = mainCharacter();
  main.hp = Math.round(main.maxHp * (full ? 0.75 : 0.5));
  main.downed = false;
  main.rollTimer = 0.7; // breve invulnerabilidade ao levantar
  state.mode = "playing";
  document.getElementById("death").classList.add("hidden");
  burst(main.x, main.y, "#e8b84b", 42, 280);
}

document.getElementById("revive-heart").addEventListener("click", () => {
  if (state.hearts <= 0) {
    toast("Sem corações. Use o anúncio fake ou volte ao checkpoint.");
    return;
  }
  state.hearts--;
  reviveMain(true);
});

document.getElementById("revive-ad").addEventListener("click", (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  button.textContent = "Anúncio fake rodando... 2s";
  setTimeout(() => {
    state.hearts++;
    button.disabled = false;
    button.textContent = "Assistir anúncio premiado (fake) +1 coração";
    toast("Anúncio fake concluído: +1 coração. Agora use o coração para reviver.");
    document.getElementById("death-text").textContent = `Corações: ${"❤️".repeat(state.hearts)}`;
  }, 2000);
});

document.getElementById("revive-checkpoint").addEventListener("click", () => {
  const wave = Math.max(1, state.wave);
  for (const member of state.party) {
    member.hp = member.maxHp;
    member.mana = member.maxMana;
    member.downed = false;
    member.x = W / 2 - 90 + state.party.indexOf(member) * 90;
    member.y = H - 150;
  }
  document.getElementById("death").classList.add("hidden");
  spawnWave(wave);
});

// ---------- atualização da simulação ----------
function keepInArena(entity) {
  if (state.scene === "region") {
    entity.x = clamp(entity.x, 40 + entity.radius, REGION.w - 40 - entity.radius);
    entity.y = clamp(entity.y, 40 + entity.radius, REGION.h - 40 - entity.radius);
    return;
  }
  entity.x = clamp(entity.x, ARENA.x + entity.radius, ARENA.x + ARENA.w - entity.radius);
  entity.y = clamp(entity.y, ARENA.y + entity.radius, ARENA.y + ARENA.h - entity.radius);
}

function updateTimers(dt) {
  for (const corpse of state.dying) corpse.t += dt;
  state.dying = state.dying.filter((corpse) => corpse.t < 0.9);
  for (const member of state.party) {
    member.attackTimer = Math.max(0, member.attackTimer - dt);
    member.attackAnim = Math.max(0, (member.attackAnim || 0) - dt);
    member.hurtTimer = Math.max(0, member.hurtTimer - dt);
    member.rollTimer = Math.max(0, member.rollTimer - dt);
    member.mana = clamp(member.mana + dt * 7 * (member.factionId === "human" ? 1.4 : 1)
        * (member.talent === "sabio" ? 1.6 : 1) * (1 + 0.05 * (member.level - 1)), 0, member.maxMana);
    member.skillCooldowns = member.skillCooldowns.map((value) => Math.max(0, value - dt));
    if (member.z > 0 || member.vz !== 0) {
      member.z += member.vz * dt;
      member.vz -= 1500 * dt;
      if (member.z <= 0) {
        member.z = 0;
        member.vz = 0;
      }
    }
  }
  for (const enemy of state.enemies) {
    enemy.attackTimer = Math.max(0, enemy.attackTimer - dt);
    enemy.hurtTimer = Math.max(0, enemy.hurtTimer - dt);
  }
}

// IA dos contratados: formação estável ao redor do general, sem correria.
// - A formação gira devagar atrás do general, não a cada mudança de mira.
// - Knight fica entre o general e o inimigo mais próximo dele, com coleira.
// - Arqueiro/healer mantêm distância e recuam se um mob encostar.
// - Todos focam o mesmo alvo do general e se separam para não empilhar.
// Cada classe escolhe seu alvo do seu jeito.
function classTarget(member) {
  const main = mainCharacter();
  const pool = aliveEnemies().filter((enemy) =>
    (state.scene !== "region" || enemy.aggro)
    && Math.hypot(enemy.x - main.x, enemy.y - main.y) <= 640);
  if (!pool.length) return null;
  const byDistToMain = [...pool].sort((a, b) => dist(a, main) - dist(b, main));
  if (member.classId === "knight") return byDistToMain[0]; // ameaça mais perto do general
  if (member.classId === "rogue") {
    // Caça quem atira de longe; senão finaliza quem tá quase morrendo.
    return pool.find((e) => e.type === "shaman" || e.type === "goblinArcher")
      || [...pool].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  }
  if (member.classId === "archer") {
    return pool.find((e) => state.time < e.markedUntil)
      || [...pool].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  }
  if (member.classId === "mage") {
    // Prefere o mob com mais vizinhos (área rende mais).
    return [...pool].sort((a, b) => {
      const near = (e) => pool.filter((o) => o !== e && dist(e, o) < 130).length;
      return near(b) - near(a) || dist(a, main) - dist(b, main);
    })[0];
  }
  return byDistToMain[0]; // healer bate no alvo do general
}


function companionAnchor(member, index) {
  const main = mainCharacter();
  const facing = state.formationFacing;
  const back = { x: -Math.cos(facing), y: -Math.sin(facing) };
  const side = { x: -back.y, y: back.x };
  const sideSign = index === 1 ? -1 : 1;

  const target = classTarget(member);
  member.targetId = target?.id || null;
  if (target && (member.classId === "knight" || member.classId === "rogue")) {
    // Melee cola no alvo: knight de frente, ladino pelas costas.
    const behind = member.classId === "rogue" ? -1 : 1;
    const dir = normalize(target.x - main.x, target.y - main.y);
    return {
      x: target.x - dir.x * (target.radius + 30) * behind,
      y: target.y - dir.y * (target.radius + 30) * behind,
    };
  }
  if (target) {
    // Ranged fica a distância de tiro do alvo, do lado do general.
    const range = CLASSES[member.classId].range * 0.72;
    const dir = normalize(member.x - target.x, member.y - target.y);
    const point = { x: target.x + dir.x * range, y: target.y + dir.y * range };
    if (Math.hypot(point.x - main.x, point.y - main.y) <= 380) return point;
  }
  if (member.classId === "knight") {
    return { x: main.x - back.x * 66 + side.x * 46 * sideSign, y: main.y - back.y * 66 + side.y * 46 * sideSign };
  }

  const distanceBack = member.classId === "healer" ? 104 : 88;
  return {
    x: main.x + back.x * distanceBack + side.x * 64 * sideSign,
    y: main.y + back.y * distanceBack + side.y * 64 * sideSign,
  };
}


function updateCompanions(dt) {
  const main = mainCharacter();
  if (!main) return;

  // Formação acompanha a direção do general com atraso suave.
  let angleDiff = main.facing - state.formationFacing;
  while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
  while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
  state.formationFacing += angleDiff * Math.min(1, dt * 2.2);

  // Alvo compartilhado: o inimigo mais perto do general.
  const focusTarget = nearestEnemy(main, 520);

  state.party.slice(1).forEach((member, companionIndex) => {
    if (member.hp <= 0) return;
    const index = companionIndex + 1;
    const anchor = companionAnchor(member, index);
    let desired = { x: anchor.x - member.x, y: anchor.y - member.y };
    const anchorDistance = Math.hypot(desired.x, desired.y);

    // Sai de área vermelha rolando ou pulando: a IA não pode ser suicida.
    const danger = state.telegraphs.find((t) => Math.hypot(member.x - t.x, member.y - t.y) < t.radius + 18);
    member.dodgeTimer = Math.max(0, (member.dodgeTimer || 0) - dt);
    const windingEnemy = aliveEnemies().find((e) => e.windup > 0.12 && dist(member, e) < e.range + 46);
    if ((danger || windingEnemy) && member.dodgeTimer <= 0 && member.z <= 0) {
      member.dodgeTimer = rand(1.1, 1.9);
      const threat = danger || windingEnemy;
      const away = normalize(member.x - threat.x, member.y - threat.y);
      const deepInside = danger && Math.hypot(member.x - danger.x, member.y - danger.y) < danger.radius * 0.55;
      if (deepInside || member.classId === "rogue" || member.classId === "mage") {
        member.vz = 620; // pula por cima do golpe de chão
        addFloater(member.x, member.y - 58, "⬆️ pulou!", "#bfe3ff", 13);
      } else {
        member.rollTimer = 0.34; // rola pra fora, intocável no rolamento
        member.vx = away.x * 430;
        member.vy = away.y * 430;
        addFloater(member.x, member.y - 58, "🌀 rolou!", "#bfe3ff", 13);
      }
      burst(member.x, member.y + 16, "#d8d3c3", 10, 130);
    }
    if (danger) {
      const away = normalize(member.x - danger.x, member.y - danger.y);
      desired = { x: away.x * 220, y: away.y * 220 };
    } else if (member.classId !== "knight" && member.classId !== "rogue") {
      // Arqueiro/healer/mago recuam se um mob encostar neles.
      const close = nearestEnemy(member, 132);
      if (close) {
        const away = normalize(member.x - close.x, member.y - close.y);
        desired = { x: desired.x + away.x * 170, y: desired.y + away.y * 170 };
      }
    }

    // Separação: ninguém fica em cima do outro.
    for (const other of state.party) {
      if (other === member || other.hp <= 0) continue;
      const d = dist(member, other);
      if (d > 0 && d < 54) {
        const push = normalize(member.x - other.x, member.y - other.y);
        desired.x += push.x * (54 - d) * 2.4;
        desired.y += push.y * (54 - d) * 2.4;
      }
    }

    // Movimento com aceleração e freio ao chegar (chegar = parar, não orbitar).
    const maxSpeed = CLASSES[member.classId].speed * member.speedMul * (state.time < member.buffUntil ? 1.15 : 1);
    const desiredDistance = Math.hypot(desired.x, desired.y);
    const targetSpeed = danger ? maxSpeed : maxSpeed * clamp(anchorDistance / 90, 0, 1);
    const desiredVelocity = desiredDistance > 4
      ? { x: (desired.x / desiredDistance) * targetSpeed, y: (desired.y / desiredDistance) * targetSpeed }
      : { x: 0, y: 0 };
    const blend = Math.min(1, dt * 6);
    member.vx += (desiredVelocity.x - member.vx) * blend;
    member.vy += (desiredVelocity.y - member.vy) * blend;
    member.x += member.vx * dt;
    member.y += member.vy * dt;
    member.moving = Math.hypot(member.vx, member.vy) > 26;
    if (state.scene === "village") {
      member.x = clamp(member.x, 34, W - 34);
      member.y = clamp(member.y, 84, H - 30);
    } else keepInArena(member);

    // Ataque básico automático no alvo compartilhado, se estiver no alcance.
    const range = CLASSES[member.classId].range;
    const classTgt = classTarget(member);
    const target = classTgt && dist(member, classTgt) <= range + classTgt.radius + 30
      ? classTgt
      : nearestEnemy(member, range + 40);
    if (target) {
      member.facing = angleTo(member, target);
      if (state.mode === "playing" && dist(member, target) <= range + target.radius) {
        performBasicAttack(member, false);
      }
    } else if (Math.hypot(member.vx, member.vy) > 24) {
      member.facing = Math.atan2(member.vy, member.vx);
    }
  });
}

function enemyTarget(enemy) {
  if (enemy.tauntedBy && state.time < enemy.tauntUntil && enemy.tauntedBy.hp > 0) return enemy.tauntedBy;
  let best = null;
  let bestScore = Infinity;
  for (const member of aliveParty()) {
    // Boss prefere o general um pouco mais; mobs comuns vão no mais perto.
    const score = dist(enemy, member) - (enemy.type === "boss" && member.role === "main" ? 55 : 0);
    if (score < bestScore) {
      best = member;
      bestScore = score;
    }
  }
  return best;
}

// ---- Boss: padrão legível, janela de punição, fase 2 ----
function memberInTelegraph(member, t) {
  if (member.z > 46) return false; // pulo bem timed escapa
  if (t.kind === "wedge") {
    const d = Math.hypot(member.x - t.x, member.y - t.y);
    if (d > t.radius + member.radius * 0.4) return false;
    const dir = normalize(member.x - t.x, member.y - t.y);
    return dir.x * Math.cos(t.facing) + dir.y * Math.sin(t.facing) > 0.35;
  }
  if (t.kind === "line") {
    const along = (member.x - t.x) * t.dir.x + (member.y - t.y) * t.dir.y;
    const side = Math.abs((member.x - t.x) * -t.dir.y + (member.y - t.y) * t.dir.x);
    return along > -20 && along < t.length && side < t.width / 2 + member.radius * 0.4;
  }
  return Math.hypot(member.x - t.x, member.y - t.y) <= t.radius + member.radius * 0.4;
}

function bossTelegraph(enemy, t) {
  state.telegraphs.push({ owner: enemy, done: false, ...t });
}

function bossTired(enemy, seconds) {
  enemy.bossState = "tired";
  enemy.bossTimer = seconds;
  enemy.tiredUntil = state.time + seconds;
  addFloater(enemy.x, enemy.y - enemy.radius - 44, "💨 cansado — pune!", "#ffd166", 19);
}

function updateBoss(enemy, target, distance, dt) {
  // Fase 2: rugido, mais rápido, chama goblins e libera o giro.
  if (enemy.bossPhase === 1 && enemy.hp < enemy.maxHp * 0.5) {
    enemy.bossPhase = 2;
    enemy.speed = 96;
    state.shake = Math.max(state.shake, 10);
    burst(enemy.x, enemy.y, "#ff7b7b", 60, 340);
    addFloater(enemy.x, enemy.y - enemy.radius - 52, "👹 GROTH ENFURECEU!", "#ff7b7b", 24);
    playTone(90, 0.5, "sawtooth", 0.09);
    if (!enemy.summoned) {
      enemy.summoned = true;
      const summon = state.contractTier >= 3 ? "wolf" : "goblin";
      state.enemies.push(createEnemy(summon, enemy.x - 130, enemy.y + 30));
      state.enemies.push(createEnemy(summon, enemy.x + 130, enemy.y + 30));
    }
    enemy.bossState = "chase";
    enemy.bossTimer = 1.0;
  }

  const phase2 = enemy.bossPhase === 2;
  enemy.bossTimer -= dt;
  const dirToTarget = normalize(target.x - enemy.x, target.y - enemy.y);

  if (enemy.bossState === "chase") {
    enemy.facing = angleTo(enemy, target);
    if (distance > 86) {
      enemy.x += dirToTarget.x * enemy.speed * dt;
      enemy.y += dirToTarget.y * enemy.speed * dt;
    }
    if (enemy.bossTimer <= 0) {
      // Escolhe pelo alcance: perto combo/giro, longe investida/salto.
      const roll = Math.random();
      if (distance < 150) {
        if (phase2 && roll < 0.35) startBossSpin(enemy);
        else startBossCombo(enemy, target);
      } else if (roll < 0.5) startBossCharge(enemy, target);
      else startBossJump(enemy, target);
    }
    return;
  }

  if (enemy.bossState === "comboWindup") {
    if (enemy.bossTimer <= 0) {
      // Golpe cai: avança um passo e o próximo vem mais rápido.
      enemy.x += Math.cos(enemy.facing) * 46;
      enemy.y += Math.sin(enemy.facing) * 46;
      enemy.attackAnim = 0.3;
      state.shake = Math.max(state.shake, 5);
      playTone(110, 0.14, "sawtooth", 0.06);
      enemy.bossStep += 1;
      const total = phase2 ? 4 : 3;
      if (enemy.bossStep >= total) bossTired(enemy, phase2 ? 1.6 : 2.0);
      else {
        enemy.facing = angleTo(enemy, target);
        enemy.bossState = "comboWindup";
        enemy.bossTimer = phase2 ? 0.5 : 0.58;
        bossTelegraph(enemy, {
          kind: "wedge", x: enemy.x, y: enemy.y, radius: 138, facing: enemy.facing,
          life: enemy.bossTimer, maxLife: enemy.bossTimer, damage: phase2 ? 30 : 26,
        });
      }
    }
    return;
  }

  if (enemy.bossState === "chargeWindup") {
    if (enemy.bossTimer <= 0) {
      enemy.bossState = "charging";
      enemy.bossTimer = 0.85;
      enemy.bossHitDone = new Set();
      playTone(140, 0.3, "sawtooth", 0.07);
    }
    return;
  }

  if (enemy.bossState === "charging") {
    enemy.x += enemy.bossDir.x * 520 * dt;
    enemy.y += enemy.bossDir.y * 520 * dt;
    burst(enemy.x, enemy.y + 30, "#d8d3c3", 2, 120);
    for (const member of aliveParty()) {
      if (!enemy.bossHitDone.has(member.id) && dist(enemy, member) < enemy.radius + member.radius) {
        enemy.bossHitDone.add(member.id);
        damageParty(member, phase2 ? 38 : 32);
      }
    }
    const hitWall = enemy.x <= 92 || enemy.x >= W - 92 || enemy.y <= 112 || enemy.y >= H - 76;
    if (hitWall) {
      state.shake = Math.max(state.shake, 12);
      burst(enemy.x, enemy.y, "#ffd166", 40, 300);
      addFloater(enemy.x, enemy.y - enemy.radius - 44, "💥 bateu na parede!", "#ffd166", 20);
      bossTired(enemy, 2.6);
    } else if (enemy.bossTimer <= 0) bossTired(enemy, 1.5);
    return;
  }

  if (enemy.bossState === "jumpWindup") {
    // O círculo persegue devagar, depois trava: sair dele é a leitura.
    if (enemy.bossTimer > 0.45) {
      enemy.bossTarget.x += (target.x - enemy.bossTarget.x) * dt * 2.2;
      enemy.bossTarget.y += (target.y - enemy.bossTarget.y) * dt * 2.2;
      const t = state.telegraphs.find((x) => x.kind === "circle" && x.owner === enemy);
      if (t) { t.x = enemy.bossTarget.x; t.y = enemy.bossTarget.y; }
    }
    if (enemy.bossTimer <= 0) {
      enemy.bossState = "jumping";
      enemy.bossTimer = 0.55;
      enemy.bossFrom = { x: enemy.x, y: enemy.y };
    }
    return;
  }

  if (enemy.bossState === "jumping") {
    const progress = 1 - Math.max(0, enemy.bossTimer) / 0.55;
    enemy.x = enemy.bossFrom.x + (enemy.bossTarget.x - enemy.bossFrom.x) * progress;
    enemy.y = enemy.bossFrom.y + (enemy.bossTarget.y - enemy.bossFrom.y) * progress;
    enemy.z = Math.sin(progress * Math.PI) * 150;
    if (enemy.bossTimer <= 0) {
      enemy.z = 0;
      state.shake = Math.max(state.shake, 11);
      bossTired(enemy, phase2 ? 1.7 : 2.1);
    }
    return;
  }

  if (enemy.bossState === "spinWindup") {
    if (enemy.bossTimer <= 0) {
      enemy.bossState = "spinning";
      enemy.bossTimer = 0.9;
      enemy.bossHitDone = new Set();
    }
    return;
  }

  if (enemy.bossState === "spinning") {
    enemy.facing += dt * 14;
    enemy.x += dirToTarget.x * 60 * dt;
    enemy.y += dirToTarget.y * 60 * dt;
    burst(enemy.x, enemy.y, "#ff7b7b", 3, 220);
    for (const member of aliveParty()) {
      if (!enemy.bossHitDone.has(member.id) && dist(enemy, member) < 128 + member.radius * 0.4 && member.z <= 46) {
        enemy.bossHitDone.add(member.id);
        damageParty(member, 30);
      }
    }
    if (enemy.bossTimer <= 0) bossTired(enemy, 2.0);
    return;
  }

  if (enemy.bossState === "tired") {
    if (enemy.bossTimer <= 0) {
      enemy.bossState = "chase";
      enemy.bossTimer = phase2 ? 0.8 : 1.15;
    }
  }
}

function startBossCombo(enemy, target) {
  enemy.bossState = "comboWindup";
  enemy.bossStep = 0;
  enemy.facing = angleTo(enemy, target);
  enemy.bossTimer = enemy.bossPhase === 2 ? 0.55 : 0.65;
  addFloater(enemy.x, enemy.y - enemy.radius - 44, "🪓 combo!", "#ff7b7b", 18);
  bossTelegraph(enemy, {
    kind: "wedge", x: enemy.x, y: enemy.y, radius: 138, facing: enemy.facing,
    life: enemy.bossTimer, maxLife: enemy.bossTimer, damage: enemy.bossPhase === 2 ? 30 : 26,
  });
}

function startBossCharge(enemy, target) {
  enemy.bossState = "chargeWindup";
  enemy.bossTimer = 0.75;
  enemy.bossDir = normalize(target.x - enemy.x, target.y - enemy.y);
  enemy.facing = Math.atan2(enemy.bossDir.y, enemy.bossDir.x);
  addFloater(enemy.x, enemy.y - enemy.radius - 44, "🐂 investida!", "#ff7b7b", 18);
  bossTelegraph(enemy, {
    kind: "line", x: enemy.x, y: enemy.y, dir: enemy.bossDir, length: 560, width: 92,
    life: 0.75, maxLife: 0.75, damage: 0, harmless: true,
  });
}

function startBossJump(enemy, target) {
  enemy.bossState = "jumpWindup";
  enemy.bossTimer = 1.15;
  enemy.bossTarget = { x: target.x, y: target.y };
  addFloater(enemy.x, enemy.y - enemy.radius - 44, "☄️ salto esmagador!", "#ff7b7b", 18);
  bossTelegraph(enemy, {
    kind: "circle", x: target.x, y: target.y, radius: enemy.bossPhase === 2 ? 128 : 114,
    life: 1.7, maxLife: 1.7, damage: enemy.bossPhase === 2 ? 42 : 36,
  });
}

function startBossSpin(enemy) {
  enemy.bossState = "spinWindup";
  enemy.bossTimer = 0.7;
  addFloater(enemy.x, enemy.y - enemy.radius - 44, "🌀 giro devastador!", "#ff7b7b", 18);
  bossTelegraph(enemy, {
    kind: "circle", x: enemy.x, y: enemy.y, radius: 128,
    life: 0.7, maxLife: 0.7, damage: 0, harmless: true,
  });
}


function updateEnemies(dt) {
  if (state.mode !== "playing") return;

  for (const enemy of aliveEnemies()) {
    if (state.time < enemy.stunUntil) continue;
    const target = enemyTarget(enemy);
    if (!target) continue;
    const distance = dist(enemy, target);

    if (state.scene === "region" && enemy.type !== "boss") {
      if (!enemy.aggro && distance <= enemy.aggroRange) {
        enemy.aggro = true;
        addFloater(enemy.x, enemy.y - enemy.radius - 44, "❗", "#ff7b7b", 22);
      }
      // Perdeu o trio de vista: desaggra e volta pra casa.
      if (enemy.aggro && distance > 720) enemy.aggro = false;
      if (!enemy.aggro) {
        enemy.wanderTimer -= dt;
        if (enemy.wanderTimer <= 0) {
          enemy.wanderTimer = rand(1.4, 3.2);
          enemy.wanderAngle = rand(0, Math.PI * 2);
        }
        const homeDist = Math.hypot(enemy.homeX - enemy.x, enemy.homeY - enemy.y);
        const dir = homeDist > 130
          ? normalize(enemy.homeX - enemy.x, enemy.homeY - enemy.y)
          : { x: Math.cos(enemy.wanderAngle), y: Math.sin(enemy.wanderAngle) };
        enemy.x += dir.x * enemy.speed * 0.28 * dt;
        enemy.y += dir.y * enemy.speed * 0.28 * dt;
        enemy.facing = Math.atan2(dir.y, dir.x);
        keepInArena(enemy);
        continue;
      }
    }
    enemy.facing = angleTo(enemy, target);

    if (enemy.type === "boss") {
      updateBoss(enemy, target, distance, dt);
      keepInArena(enemy);
      continue;
    }

    if (enemy.windup > 0) {
      enemy.windup -= dt;
      if (enemy.windup <= 0) {
        if (enemy.type === "shaman" || enemy.type === "goblinArcher") {
          const direction = normalize(target.x - enemy.x, target.y - enemy.y);
          state.projectiles.push({
            x: enemy.x,
            y: enemy.y,
            vx: direction.x * 330,
            vy: direction.y * 330,
            radius: 8,
            damage: enemy.damage,
            friendly: false,
            color: "#d8b4fe",
            life: 2.4,
          });
        } else if (distance <= enemy.range + target.radius + 18) {
          damageParty(target, enemy.damage);
        }
        enemy.attackTimer = enemy.type === "boss" ? 1.15 : rand(0.95, 1.45);
      }
      continue;
    }

    const desiredRange = enemy.type === "shaman" || enemy.type === "goblinArcher" ? 255 : enemy.range;
    const speedScale = state.time < enemy.slowUntil ? 0.45 : 1;
    if (distance > desiredRange) {
      const direction = normalize(target.x - enemy.x, target.y - enemy.y);
      enemy.x += direction.x * enemy.speed * speedScale * dt;
      enemy.y += direction.y * enemy.speed * speedScale * dt;
    } else if ((enemy.type === "shaman" || enemy.type === "goblinArcher") && distance < 165) {
      const direction = normalize(enemy.x - target.x, enemy.y - target.y);
      enemy.x += direction.x * enemy.speed * 0.75 * dt;
      enemy.y += direction.y * enemy.speed * 0.75 * dt;
    } else if (enemy.attackTimer <= 0) {
      enemy.windup = enemy.type === "boss" ? 0.55 : 0.42;
    }
    keepInArena(enemy);
  }

  // Áreas vermelhas do boss acertam quando o tempo acaba.
  for (const telegraph of state.telegraphs) {
    telegraph.life -= dt;
    if (telegraph.life <= 0 && !telegraph.done) {
      telegraph.done = true;
      state.shake = Math.max(state.shake, 8);
      burst(telegraph.x, telegraph.y, "#d95d5d", 42, 300);
      for (const member of aliveParty()) {
        if (!telegraph.harmless && memberInTelegraph(member, telegraph)) damageParty(member, telegraph.damage);
      }
    }
  }
  state.telegraphs = state.telegraphs.filter((t) => !t.done);
}

function updateProjectiles(dt) {
  for (const corpse of state.dying) {
    const progress = corpse.t / 0.9;
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.translate(corpse.x, corpse.y + progress * 14);
    ctx.rotate(progress * 1.35); // cai de lado
    const shrink = 1 - progress * 0.45;
    ctx.fillStyle = corpse.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, corpse.radius * shrink, corpse.radius * 0.82 * shrink, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.4)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = `${Math.round(corpse.radius * 1.1)}px system-ui`;
    ctx.textAlign = "center";
    ctx.fillText("💀", 0, -corpse.radius * 0.7);
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  for (const projectile of state.projectiles) {
    projectile.x += projectile.vx * dt;
    projectile.y += projectile.vy * dt;
    projectile.life -= dt;

    if (projectile.friendly) {
      for (const enemy of aliveEnemies()) {
        if (Math.hypot(projectile.x - enemy.x, projectile.y - enemy.y) <= projectile.radius + enemy.radius) {
          damageEnemy(enemy, projectile.damage, projectile.owner || mainCharacter());
          if (projectile.explosive) {
            addEffect({ kind: "ring", x: projectile.x, y: projectile.y, radius: 86, color: "#8ee6a0", life: 0.36, maxLife: 0.36 });
            burst(projectile.x, projectile.y, "#8ee6a0", 30, 280);
            state.shake = Math.max(state.shake, 5);
            for (const other of aliveEnemies()) {
              if (other !== enemy && Math.hypot(other.x - projectile.x, other.y - projectile.y) <= 86 + other.radius) {
                damageEnemy(other, projectile.damage * 0.55, projectile.owner);
              }
            }
            projectile.life = 0;
          }
          if (projectile.healOnHit) {
            for (const ally of aliveParty()) healMember(ally, 12);
            projectile.healOnHit = false;
          }
          if (!projectile.pierce) projectile.life = 0;
          break;
        }
      }
    } else {
      for (const member of aliveParty()) {
        if (Math.hypot(projectile.x - member.x, projectile.y - member.y) <= projectile.radius + member.radius) {
          damageParty(member, projectile.damage);
          projectile.life = 0;
          break;
        }
      }
    }
  }
  state.projectiles = state.projectiles.filter((p) => p.life > 0 && p.x > -40 && p.x < W + 40 && p.y > -40 && p.y < H + 40);
}

function updateParticles(dt) {
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.9;
    particle.vy *= 0.9;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  for (const floater of state.floaters) {
    floater.y += floater.vy * dt;
    floater.life -= dt;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);

  for (const effect of state.effects) effect.life -= dt;
  state.effects = state.effects.filter((e) => e.life > 0);
}


// ---------- configurações de controle (menu ⚙️, salvo no aparelho) ----------
const DEFAULT_SETTINGS = {
  mode: "auto", // auto | touch | keyboard | gamepad
  autoAim: true,
  vibrate: true,
  sound: true,
  touchSize: 100,
  touchOpacity: 85,
  lefty: false,
  keys: { light: "j", heavy: "k", jump: " ", roll: "shift", interact: "f", skill1: "q", skill2: "e", mod1: "1", mod2: "2" },
  pad: { light: 5, heavy: 7, roll: 1, jump: 0, skill1: 2, skill2: 3, mod1: 4, mod2: 6 },
};
const KEY_LABELS = { light: "Ataque leve", heavy: "Ataque pesado", jump: "Pular", roll: "Rolar/correr", interact: "Interagir", skill1: "Skill 1", skill2: "Skill 2", mod1: "Segurar p/ contratado 1", mod2: "Segurar p/ contratado 2" };
const PAD_LABELS = { light: "Ataque leve", heavy: "Ataque pesado", roll: "Rolar/correr", jump: "Pular", skill1: "Skill 1", skill2: "Skill 2", mod1: "Segurar p/ contratado 1", mod2: "Segurar p/ contratado 2" };
const PAD_NAMES = ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "Select", "Start", "L3", "R3", "↑", "↓", "←", "→"];

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem("rpg-general-settings-v1") || "{}");
    return {
      ...DEFAULT_SETTINGS, ...saved,
      keys: { ...DEFAULT_SETTINGS.keys, ...(saved.keys || {}) },
      pad: { ...DEFAULT_SETTINGS.pad, ...(saved.pad || {}) },
    };
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}
let settings = loadSettings();
let capturing = null; // { kind: "keys" | "pad", action }

function saveSettings() {
  try { localStorage.setItem("rpg-general-settings-v1", JSON.stringify(settings)); } catch {}
}

let lastInputKind = null; // "touch" | "keyboard" | "gamepad"
function noteInput(kind) {
  if (lastInputKind === kind) return;
  lastInputKind = kind;
  if (settings.mode !== "auto") return; // modo forçado no ⚙️ continua mandando
  document.body.classList.toggle("touch", kind === "touch");
}

function applySettings() {
  document.documentElement.style.setProperty("--touch-scale", settings.touchSize / 100);
  document.documentElement.style.setProperty("--touch-opacity", settings.touchOpacity / 100);
  document.body.classList.toggle("lefty", settings.lefty);
  if (settings.mode === "touch") document.body.classList.add("touch");
  if (settings.mode === "keyboard" || settings.mode === "gamepad") document.body.classList.remove("touch");
  if (settings.mode === "auto" && lastInputKind) document.body.classList.toggle("touch", lastInputKind === "touch");
}

function currentInputKind() {
  if (settings.mode !== "auto") return settings.mode;
  return lastInputKind || (document.body.classList.contains("touch") ? "touch" : "keyboard");
}

function inputLabel(action) {
  if (currentInputKind() === "gamepad") return PAD_NAMES[settings.pad[action]] || "?";
  return keyName(settings.keys[action]);
}

function skillInputLabels() {
  const s1 = inputLabel("skill1");
  const s2 = inputLabel("skill2");
  const m1 = inputLabel("mod1");
  const m2 = inputLabel("mod2");
  return [s1, s2, `${m1}+${s1}`, `${m1}+${s2}`, `${m2}+${s1}`, `${m2}+${s2}`];
}

function keyName(key) {
  return key === " " ? "Espaço" : key === "shift" ? "Shift" : key.toUpperCase();
}

function renderBindings() {
  const keyBox = document.getElementById("key-bindings");
  keyBox.innerHTML = "";
  for (const [action, label] of Object.entries(KEY_LABELS)) {
    const button = document.createElement("button");
    button.innerHTML = `<span>${label}</span><b>${capturing?.kind === "keys" && capturing.action === action ? "aperte..." : keyName(settings.keys[action])}</b>`;
    button.classList.toggle("capturing", capturing?.kind === "keys" && capturing.action === action);
    button.addEventListener("click", () => { capturing = { kind: "keys", action }; renderBindings(); });
    keyBox.appendChild(button);
  }
  const padBox = document.getElementById("pad-bindings");
  padBox.innerHTML = "";
  for (const [action, label] of Object.entries(PAD_LABELS)) {
    const button = document.createElement("button");
    button.innerHTML = `<span>${label}</span><b>${capturing?.kind === "pad" && capturing.action === action ? "aperte..." : PAD_NAMES[settings.pad[action]] || settings.pad[action]}</b>`;
    button.classList.toggle("capturing", capturing?.kind === "pad" && capturing.action === action);
    button.addEventListener("click", () => { capturing = { kind: "pad", action }; renderBindings(); });
    padBox.appendChild(button);
  }
}

function syncSettingsUi() {
  document.getElementById("set-mode").value = settings.mode;
  document.getElementById("set-autoaim").checked = settings.autoAim;
  document.getElementById("set-vibrate").checked = settings.vibrate;
  document.getElementById("set-sound").checked = settings.sound;
  document.getElementById("set-touch-size").value = settings.touchSize;
  document.getElementById("set-touch-opacity").value = settings.touchOpacity;
  document.getElementById("set-lefty").checked = settings.lefty;
  renderBindings();
}

function setupSettings() {
  const panel = document.getElementById("settings");
  document.getElementById("settings-btn").addEventListener("click", () => {
    syncSettingsUi();
    panel.classList.remove("hidden");
    state.paused = true;
  });
  document.getElementById("settings-close").addEventListener("click", () => {
    panel.classList.add("hidden");
    capturing = null;
    state.paused = false;
  });
  document.getElementById("settings-reset").addEventListener("click", () => {
    settings = structuredClone(DEFAULT_SETTINGS);
    saveSettings();
    applySettings();
    syncSettingsUi();
  });
  const bind = (id, event, apply) => document.getElementById(id).addEventListener(event, (e) => {
    apply(e.target);
    saveSettings();
    applySettings();
  });
  bind("set-mode", "change", (el) => settings.mode = el.value);
  bind("set-autoaim", "change", (el) => settings.autoAim = el.checked);
  bind("set-vibrate", "change", (el) => settings.vibrate = el.checked);
  bind("set-sound", "change", (el) => settings.sound = el.checked);
  bind("set-touch-size", "input", (el) => settings.touchSize = Number(el.value));
  bind("set-touch-opacity", "input", (el) => settings.touchOpacity = Number(el.value));
  bind("set-lefty", "change", (el) => settings.lefty = el.checked);
  applySettings();
}
setupSettings();

// ---------- entrada: teclado, mouse, touch e controle ----------
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener("mousemove", (event) => {
  const point = canvasPoint(event);
  input.mouse.x = point.x;
  input.mouse.y = point.y;
  if (state.focus) {
    state.focus.x = point.x + state.camera.x;
    state.focus.y = point.y + state.camera.y;
    snapFocus();
  }
});

canvas.addEventListener("mousedown", (event) => {
  if (state.mode === "menu" || state.mode === "dead") return;
  if (state.focus) {
    if (event.button === 0) confirmFocus();
    if (event.button === 2) cancelFocus();
    return;
  }
  if (event.button === 0) actionLight();
  if (event.button === 2) startHeavyCharge();
});

window.addEventListener("pointerdown", (event) => { if (event.pointerType === "mouse" || event.pointerType === "pen") noteInput("keyboard"); });
window.addEventListener("mouseup", (event) => {
  if (event.button === 2) releaseHeavyCharge();
});
canvas.addEventListener("contextmenu", (event) => event.preventDefault());

window.addEventListener("keydown", (event) => {
  noteInput("keyboard");
  const key = event.key.toLowerCase();
  if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) event.preventDefault();

  // Remapeando no menu ⚙️: a próxima tecla vira o novo botão da ação.
  if (capturing?.kind === "keys") {
    if (key !== "escape") {
      settings.keys[capturing.action] = key;
      saveSettings();
    }
    capturing = null;
    renderBindings();
    return;
  }

  if (event.repeat) return;
  input.keys.add(key);
  const keys = settings.keys;

  if (key === "p" || key === "escape") {
    if (state.focus) cancelFocus();
    else if (!document.getElementById("settings").classList.contains("hidden")) closeSettings();
    else { state.paused = !state.paused; state.pauseIndex = 0; }
    return;
  }
  if (uiOpen()) {
    if (state.paused && state.mode !== "menu") {
      if (key === "arrowup" || key === "w") state.pauseIndex = (state.pauseIndex + 2) % 3;
      if (key === "arrowdown" || key === "s") state.pauseIndex = (state.pauseIndex + 1) % 3;
      if (key === "enter" || key === " ") pauseOption();
    }
    return;
  }
  if (key === "r") usePotion();
  if (key === "t") useManaPotion();
  if (key === "m") state.mapOpen = !state.mapOpen;
  if (key === "enter" && state.mode === "prep") spawnWave(state.wave + 1);
  if (key === keys.interact) interact();
  if (key === keys.jump) actionJump();
  if (key === keys.roll) actionRoll();
  if (key === keys.light) actionLight();
  if (key === keys.heavy) { startHeavyCharge(); setTimeout(releaseHeavyCharge, 180); }

  // Skill 1/2 do general; segurar o modificador transforma nas skills do contratado.
  if (key === keys.skill1 && state.mode === "village") interact();
  else if (key === keys.skill1 || key === keys.skill2) {
    const skillIndex = key === keys.skill1 ? 0 : 1;
    if (input.keys.has(keys.mod1)) tryUseSkill(1, skillIndex);
    else if (input.keys.has(keys.mod2)) tryUseSkill(2, skillIndex);
    else tryUseSkill(0, skillIndex);
  }
});

window.addEventListener("keyup", (event) => {
  input.keys.delete(event.key.toLowerCase());
});

const continueButton = document.getElementById("continue-game");
if (continueButton) {
  const save = loadSave();
  if (save) {
    continueButton.classList.remove("hidden");
    continueButton.textContent = `▶ Continuar — trio Nv. ${save.party[0].level}, ${save.gold} ouro`;
  }
  continueButton.addEventListener("click", continueGame);
}

document.querySelectorAll(".faction-card").forEach((button) => {
  button.addEventListener("click", () => {
    selectedFaction = button.dataset.faction;
    document.querySelectorAll(".faction-card").forEach((card) =>
      card.classList.toggle("selected", card === button));
  });
});

document.querySelectorAll(".class-card").forEach((button) => {
  button.addEventListener("click", () => {
    // No celular, começar já entra em tela cheia (some a barra do navegador).
    if (document.body.classList.contains("touch")) enterFullscreen();
    startGame(button.dataset.class);
  });
});

// Tela cheia: Fullscreen API + travar em paisagem quando o aparelho permite.
async function enterFullscreen() {
  try {
    if (!document.fullscreenElement) {
      await document.getElementById("stage").requestFullscreen({ navigationUI: "hide" });
    }
    await screen.orientation?.lock?.("landscape").catch(() => {});
  } catch {
    toast("Este navegador não liberou tela cheia. No iPhone, adicione à Tela de Início.");
  }
}

async function toggleFullscreen() {
  if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
  else await enterFullscreen();
}

document.getElementById("fullscreen-btn").addEventListener("click", toggleFullscreen);
document.getElementById("fullscreen-menu").addEventListener("click", enterFullscreen);

function actionLight() {
  if (state.focus) return confirmFocus();
  if (state.mode === "prep") return spawnWave(state.wave + 1);
  if (state.mode !== "playing") return;
  performBasicAttack(mainCharacter(), false);
}

function startHeavyCharge() {
  if (state.mode !== "playing" || state.focus) return;
  input.chargeStartedAt = performance.now();
}

function releaseHeavyCharge() {
  if (!input.chargeStartedAt || state.mode !== "playing") return;
  const charge = clamp((performance.now() - input.chargeStartedAt) / 900, 0, 1);
  input.chargeStartedAt = 0;
  performBasicAttack(mainCharacter(), true, charge);
}

function actionJump() {
  const main = mainCharacter();
  if (!main || main.hp <= 0 || main.z > 0) return;
  const jumpCost = main.factionId === "monkey" ? 14 : 24;
  if (main.stamina < jumpCost) {
    addFloater(main.x, main.y - 56, "sem stamina", "#e8b84b");
    return;
  }
  main.stamina -= jumpCost;
  main.vz = 640;
  main.airAttackUsed = false;
  burst(main.x, main.y + 18, "#d8d3c3", 8, 110);
}

function actionRoll() {
  const main = mainCharacter();
  const rollCost = main?.factionId === "monkey" ? 15 : 30;
  if (!main || main.hp <= 0 || main.rollTimer > 0 || main.stamina < rollCost) return;
  const move = currentMoveVector();
  main.rollDirection = move.x || move.y ? move : { x: Math.cos(main.facing), y: Math.sin(main.facing) };
  main.rollTimer = 0.34;
  main.stamina -= rollCost;
  burst(main.x, main.y, "#bfe3ff", 10, 130);
}

function useManaPotion() {
  if (state.mode !== "playing" && state.scene !== "arena") return;
  if (state.manaPotions <= 0) {
    toast("Sem frasco de mana. Compra no poço da vila quando o de vida estiver cheio.");
    return;
  }
  state.manaPotions -= 1;
  for (const member of state.party) member.mana = Math.min(member.maxMana, member.mana + 60);
  addFloater(mainCharacter().x, mainCharacter().y - 84, "🔷 mana!", "#74c0fc", 19);
  playTone(660, 0.16, "sine", 0.05);
  saveGame();
}

function usePotion() {
  if (state.mode !== "playing" && state.scene !== "arena") return;
  if (state.potions <= 0) {
    toast("Sem poção. Compra no poço da vila por 25 ouro.");
    return;
  }
  state.potions -= 1;
  for (const member of state.party) healMember(member, Math.round(member.maxHp * 0.4));
  addFloater(mainCharacter().x, mainCharacter().y - 84, "🧪 poção!", "#8ee6a0", 19);
  saveGame();
}

function interact() {
  const main = mainCharacter();
  if (!main) return;

  if (state.scene === "village") {
    const candidate = state.candidates.find((c) => !c.hired && dist(main, c) < 78);
    if (candidate) return hireCandidate(candidate);
    if (Math.hypot(main.x - VILLAGE.gate.x, main.y - VILLAGE.gate.y) < 92) return enterRegion();
    if (Math.hypot(main.x - VILLAGE.board.x, main.y - VILLAGE.board.y) < 82) {
      const next = state.contractTier % 3 + 1;
      const required = next === 2 ? 2 : next === 3 ? 4 : 1;
      if (main.level < required) {
        toast(`Contrato ${CONTRACTS[next].label} pede general Nv. ${required} (tu és Nv. ${main.level}). Fica no ${CONTRACTS[state.contractTier].label}.`, 5);
        return;
      }
      state.contractTier = next;
      const contract = CONTRACTS[state.contractTier];
      saveGame();
      toast(`Contrato ${contract.label}: 3 ondas, recompensa ${contract.reward} ouro e ${contract.xp} XP. Rank ${reputationRank().label} · ${state.contractsWon} contratos.`, 5);
      return;
    }
    if (Math.hypot(main.x - VILLAGE.well.x, main.y - VILLAGE.well.y) < 78) {
      if (state.potions >= 3 && state.manaPotions >= 3) toast("Mochila cheia: 3 de vida e 3 de mana.");
      else if (state.potions >= 3) {
        if (state.gold < 25) toast("Frasco de mana custa 25 ouro no poço da vila.");
        else {
          state.gold -= 25;
          state.manaPotions += 1;
          saveGame();
          toast(`🔷 Frasco de mana comprado (${state.manaPotions}/3). Seta pra baixo no controle, T no teclado: +60 mana pro trio.`, 5);
        }
      }
      else if (state.gold < 25) toast("Poção custa 25 ouro no poço da vila.");
      else {
        state.gold -= 25;
        state.potions += 1;
        saveGame();
        toast(`🧪 Poção comprada (${state.potions}/3). Usa com seta pra cima no controle, R no teclado ou botão 🧪: cura 40% do trio.`, 5);
      }
      return;
    }
    if (Math.hypot(main.x - VILLAGE.blacksmith.x, main.y - VILLAGE.blacksmith.y) < 86) {
      for (const member of state.party) healMember(member, 999);
      const weaponLevel = Math.min(...state.party.map((m) => m.weapon));
      const armorLevel = Math.min(...state.party.map((m) => m.armor));
      const kind = weaponLevel <= armorLevel ? "weapon" : "armor";
      const nextLevel = (kind === "weapon" ? weaponLevel : armorLevel) + 1;
      if (nextLevel > 5) {
        toast("Ferreiro: “Teu trio já tá no melhor que eu faço (+5).”");
        return;
      }
      const cost = 50 + 40 * (nextLevel - 1);
      if (state.gold >= cost) {
        state.gold -= cost;
        for (const member of state.party) {
          member[kind] = Math.max(member[kind], nextLevel);
          applyMemberStats(member);
        }
        saveGame();
        toast(`Ferreiro: ${kind === "weapon" ? "⚔️ armas" : "🛡️ armaduras"} do trio +${nextLevel} por ${cost} ouro. Interage de novo pra próxima.`, 5);
      } else {
        toast(`Ferreiro: trio curado. Próxima melhoria (${kind === "weapon" ? "⚔️ armas" : "🛡️ armaduras"} +${nextLevel}) custa ${cost} ouro.`, 5);
      }
      return;
    }
    toast("Chega perto de um guerreiro, do quadro ou do portão e aperta ➡️ (seta pra direita).");
    return;
  }

  if (state.scene === "region") {
    if (Math.hypot(main.x - REGION.arenaGate.x, main.y - REGION.arenaGate.y) < 96) return enterArena();
    if (Math.hypot(main.x - REGION.villageGate.x, main.y - REGION.villageGate.y) < 96) return backToVillage();
    if (Math.hypot(main.x - REGION.camp.x, main.y - REGION.camp.y) < 110) {
      for (const member of state.party) healMember(member, 999);
      toast("🏕️ Acampamento: trio descansado e curado.");
      return;
    }
    toast("Segue a estrada: norte = arena do contrato, sul = vila, oeste = acampamento.");
    return;
  }

  if (Math.hypot(main.x - npc.x, main.y - npc.y) < 86) {
    for (const member of state.party) healMember(member, 999);
    toast("Ferreiro: “Trio remendado. Não morre de bobeira, general.”");
    return;
  }
  if (state.mode === "prep") spawnWave(state.wave + 1);
}

function currentMoveVector() {
  let x = input.touchMove.x;
  let y = input.touchMove.y;
  if (input.keys.has("a") || input.keys.has("arrowleft")) x -= 1;
  if (input.keys.has("d") || input.keys.has("arrowright")) x += 1;
  if (input.keys.has("w") || input.keys.has("arrowup")) y -= 1;
  if (input.keys.has("s") || input.keys.has("arrowdown")) y += 1;

  const gamepad = navigator.getGamepads?.()[0];
  if (gamepad) {
    const gx = Math.abs(gamepad.axes[0]) > 0.18 ? gamepad.axes[0] : 0;
    const gy = Math.abs(gamepad.axes[1]) > 0.18 ? gamepad.axes[1] : 0;
    x += gx;
    y += gy;
  }
  return normalize(x, y);
}

function updatePlayer(dt) {
  const main = mainCharacter();
  if (!main || main.hp <= 0 || state.mode === "menu" || state.mode === "dead") return;

  const move = currentMoveVector();
  const gamepad = navigator.getGamepads?.()[0];
  const sprinting = input.keys.has(settings.keys.roll) || gamepad?.buttons[settings.pad.roll]?.pressed;
  const speed = CLASSES[main.classId].speed * main.speedMul * (state.time < main.buffUntil ? 1.15 : 1);

  if (main.rollTimer > 0) {
    main.x += main.rollDirection.x * 520 * dt;
    main.y += main.rollDirection.y * 520 * dt;
  } else if (!state.focus) {
    const sprintScale = sprinting && main.stamina > 0 && (move.x || move.y) ? 1.45 : 1;
    main.x += move.x * speed * sprintScale * dt;
    main.y += move.y * speed * sprintScale * dt;
    if (sprintScale > 1) main.stamina = clamp(main.stamina - 32 * dt, 0, 100);
    else main.stamina = clamp(main.stamina + 19 * dt, 0, 100);
  }

  main.moving = Boolean(move.x || move.y) || main.rollTimer > 0;
  if (state.scene === "village") {
    main.x = clamp(main.x, 34, W - 34);
    main.y = clamp(main.y, 84, H - 30);
    // Colisão simples com casas e poço: empurra pra fora.
    for (const house of VILLAGE.houses) {
      if (main.x > house.x - 18 && main.x < house.x + house.w + 18 &&
          main.y > house.y - 10 && main.y < house.y + house.h + 22) {
        main.y = main.y < house.y + house.h / 2 ? house.y - 12 : house.y + house.h + 24;
      }
    }
    const wellDist = Math.hypot(main.x - VILLAGE.well.x, main.y - VILLAGE.well.y);
    if (wellDist < 52 && wellDist > 0) {
      main.x = VILLAGE.well.x + (main.x - VILLAGE.well.x) / wellDist * 52;
      main.y = VILLAGE.well.y + (main.y - VILLAGE.well.y) / wellDist * 52;
    }
  } else {
    keepInArena(main);
  }

  // Olhar: segue o movimento e, ao parar, mantém a última direção.
  // Só o analógico direito (mira explícita) ou o modo foco mudam isso.
  if (move.x || move.y) {
    main.facing = Math.atan2(move.y, move.x);
  }
  if (gamepad && (Math.abs(gamepad.axes[2]) > 0.25 || Math.abs(gamepad.axes[3]) > 0.25)) {
    if (state.focus) {
      const bounds = worldBounds();
      state.focus.x = clamp(state.focus.x + gamepad.axes[2] * 560 * dt, bounds.x, bounds.x + bounds.w);
      state.focus.y = clamp(state.focus.y + gamepad.axes[3] * 560 * dt, bounds.y, bounds.y + bounds.h);
      snapFocus();
    } else if (!move.x && !move.y) {
      main.facing = Math.atan2(gamepad.axes[3], gamepad.axes[2]);
    }
  }
}

// Controle: mapeamento definido no menu ⚙️ (padrão Xbox: A0 B1 X2 Y3 LB4 RB5 LT6 RT7).
// Menus navegáveis no controle: D-pad/analógico move, A confirma, B volta.
// Enquanto menu/pause/settings estão abertos, comando nenhum vaza pro jogo.
function uiOpen() {
  return state.mode === "menu" || state.paused
    || !document.getElementById("settings").classList.contains("hidden")
    || !document.getElementById("death").classList.contains("hidden");
}

function visibleUiButtons() {
  const roots = ["settings", "death", "menu"]
    .map((id) => document.getElementById(id))
    .filter((el) => el && !el.classList.contains("hidden"));
  const buttons = [];
  for (const root of roots) {
    root.querySelectorAll("button, select, input").forEach((el) => {
      if (!el.classList.contains("hidden") && el.offsetParent !== null) buttons.push(el);
    });
  }
  return buttons;
}

function moveUiFocus(delta) {
  const buttons = visibleUiButtons();
  if (!buttons.length) return;
  state.menuFocusIndex = (state.menuFocusIndex + delta + buttons.length) % buttons.length;
  buttons[state.menuFocusIndex].focus();
}

function confirmUiFocus() {
  const buttons = visibleUiButtons();
  const el = buttons[state.menuFocusIndex] || buttons[0];
  if (!el) return;
  if (el.tagName === "SELECT") {
    el.selectedIndex = (el.selectedIndex + 1) % el.options.length;
    el.dispatchEvent(new Event("change"));
  } else if (el.type === "checkbox") {
    el.checked = !el.checked;
    el.dispatchEvent(new Event("change"));
  } else if (el.type === "range") {
    el.value = Number(el.value) + Number(el.step || 1);
    el.dispatchEvent(new Event("input"));
  } else el.click();
}

function closeSettings() {
  document.getElementById("settings").classList.add("hidden");
  capturing = null;
  if (state.mode !== "menu") state.paused = false;
}

function pauseOption() {
  if (state.pauseIndex === 0) state.paused = false;
  else if (state.pauseIndex === 1) {
    syncSettingsUi();
    document.getElementById("settings").classList.remove("hidden");
  } else {
    saveGame();
    location.reload();
  }
}


function pollGamepad() {
  const gamepad = navigator.getGamepads?.()[0];
  if (!gamepad) return;
  const pressed = gamepad.buttons.map((button) => button.pressed || button.value > 0.45);
  if (pressed.some(Boolean) || gamepad.axes.some((axis) => Math.abs(axis) > 0.35)) noteInput("gamepad");
  const justPressed = (index) => pressed[index] && !input.gamepadPrevious[index];
  const justReleased = (index) => !pressed[index] && input.gamepadPrevious[index];
  const pad = settings.pad;

  // Remapeando no menu ⚙️: o próximo botão apertado vira o novo botão da ação.
  if (capturing?.kind === "pad") {
    const button = pressed.findIndex((isPressed, index) => isPressed && !input.gamepadPrevious[index]);
    if (button >= 0) {
      settings.pad[capturing.action] = button;
      saveSettings();
      capturing = null;
      renderBindings();
    }
    input.gamepadPrevious = pressed;
    return;
  }

  const settingsOpen = !document.getElementById("settings").classList.contains("hidden");
  if (justPressed(9) && state.mode !== "menu" && !settingsOpen) { // Start: pause
    state.paused = !state.paused;
    state.pauseIndex = 0;
    input.gamepadPrevious = pressed;
    return;
  }
  if (uiOpen()) {
    const stickY = gamepad.axes[1] || 0;
    const stickX = gamepad.axes[0] || 0;
    if (state.paused && !settingsOpen && state.mode !== "menu") {
      if (justPressed(12) || (stickY < -0.6 && !input.stickUp)) state.pauseIndex = (state.pauseIndex + 2) % 3;
      if (justPressed(13) || (stickY > 0.6 && !input.stickDown)) state.pauseIndex = (state.pauseIndex + 1) % 3;
      if (justPressed(pad.jump)) pauseOption();
      if (justPressed(pad.roll)) state.paused = false;
    } else {
      if (justPressed(12) || justPressed(14) || (stickY < -0.6 && !input.stickUp) || (stickX < -0.6 && !input.stickLeft)) moveUiFocus(-1);
      if (justPressed(13) || justPressed(15) || (stickY > 0.6 && !input.stickDown) || (stickX > 0.6 && !input.stickRight)) moveUiFocus(1);
      if (justPressed(pad.jump)) confirmUiFocus();
      if (justPressed(pad.roll) && settingsOpen) closeSettings();
    }
    input.stickUp = stickY < -0.6;
    input.stickDown = stickY > 0.6;
    input.stickLeft = stickX < -0.6;
    input.stickRight = stickX > 0.6;
    input.gamepadPrevious = pressed;
    return; // comando de menu não vaza pro jogo
  }
  if (state.mode === "prep" && justPressed(pad.jump)) spawnWave(state.wave + 1);

  if (justPressed(12)) usePotion(); // D-pad cima: frasco de vida
  if (justPressed(13)) useManaPotion(); // D-pad baixo: frasco de mana
  if (justPressed(15)) interact(); // D-pad direita: interagir (X fica só magia)
  if (justPressed(8)) state.mapOpen = !state.mapOpen; // Select
  if (justPressed(pad.light)) actionLight();
  if (justPressed(pad.heavy)) startHeavyCharge();
  if (justReleased(pad.heavy)) releaseHeavyCharge();
  if (justPressed(pad.roll)) {
    if (state.focus) cancelFocus();
    else actionRoll();
  }
  if (justPressed(pad.jump) && state.mode === "playing") actionJump();

  // Skill 1/2: sem modificador = general; mod1 = contratado 1; mod2 = contratado 2.
  for (const [button, skillIndex] of [[pad.skill1, 0], [pad.skill2, 1]]) {
    if (!justPressed(button)) continue;
    if (pressed[pad.mod1]) tryUseSkill(1, skillIndex);
    else if (pressed[pad.mod2]) tryUseSkill(2, skillIndex);
    else tryUseSkill(0, skillIndex);
  }

  input.gamepadPrevious = pressed;
}

// Touch: joystick virtual + botões. Arrastar na arena move a mira do modo foco.
function setupTouch() {
  const joystick = document.getElementById("joystick");
  const stick = document.getElementById("stick");
  let joystickId = null;

  const enableTouch = () => {
    if (settings.mode === "auto") noteInput("touch");
    else if (settings.mode === "touch") document.body.classList.add("touch");
  };
  window.addEventListener("touchstart", enableTouch, { passive: true });
  if (window.matchMedia("(pointer: coarse)").matches && settings.mode === "auto" && !lastInputKind) {
    document.body.classList.add("touch");
  }

  joystick.addEventListener("pointerdown", (event) => {
    joystickId = event.pointerId;
    joystick.setPointerCapture(event.pointerId);
  });
  joystick.addEventListener("pointermove", (event) => {
    if (event.pointerId !== joystickId) return;
    const rect = joystick.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const vector = normalize(dx, dy);
    const magnitude = clamp(Math.hypot(dx, dy) / (rect.width / 2), 0, 1);
    input.touchMove = { x: vector.x * magnitude, y: vector.y * magnitude };
    stick.style.transform = `translate(calc(-50% + ${vector.x * magnitude * 34}px), calc(-50% + ${vector.y * magnitude * 34}px))`;
  });
  const resetJoystick = () => {
    joystickId = null;
    input.touchMove = { x: 0, y: 0 };
    stick.style.transform = "translate(-50%, -50%)";
  };
  joystick.addEventListener("pointerup", resetJoystick);
  joystick.addEventListener("pointercancel", resetJoystick);

  canvas.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "touch") return;
    const point = canvasPoint(event);
    if (state.focus) {
      state.focus.x = point.x + state.camera.x;
      state.focus.y = point.y + state.camera.y;
      snapFocus();
    }
  });
  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "touch" || !state.focus) return;
    const point = canvasPoint(event);
    state.focus.x = point.x + state.camera.x;
    state.focus.y = point.y + state.camera.y;
    snapFocus();
  });

  const actions = {
    light: actionLight,
    heavy: () => { startHeavyCharge(); setTimeout(releaseHeavyCharge, 180); },
    jump: actionJump,
    roll: actionRoll,
    interact: () => interact(),
    potion: usePotion,
    manaPotion: useManaPotion,
    map: () => { state.mapOpen = !state.mapOpen; },
    skill1: () => tryUseSkill(0, 0),
    skill2: () => tryUseSkill(0, 1),
    companion1Skill1: () => tryUseSkill(1, 0),
    companion1Skill2: () => tryUseSkill(1, 1),
    companion2Skill1: () => tryUseSkill(2, 0),
    companion2Skill2: () => tryUseSkill(2, 1),
  };
  document.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      actions[button.dataset.action]?.();
    });
  });
  document.getElementById("touch-confirm").addEventListener("click", confirmFocus);
}
setupTouch();

const TOUCH_SKILL_BUTTONS = {
  skill1: [0, 0], skill2: [0, 1],
  companion1Skill1: [1, 0], companion1Skill2: [1, 1],
  companion2Skill1: [2, 0], companion2Skill2: [2, 1],
};
function refreshTouchButtons() {
  if (!document.body.classList.contains("touch") || !state.party.length) return;
  document.querySelectorAll("[data-action]").forEach((button) => {
    const slot = TOUCH_SKILL_BUTTONS[button.dataset.action];
    if (!slot) return;
    const member = state.party[slot[0]];
    if (!member) return;
    const skill = SKILLS[CLASSES[member.classId].skills[slot[1]]];
    const cooldown = member.skillCooldowns[slot[1]];
    const ready = cooldown <= 0 && member.mana >= skill.mana && member.hp > 0;
    const label = cooldown > 0 ? `${skill.icon} ${cooldown.toFixed(0)}s` : `${skill.icon} ${skill.short}`;
    if (button.textContent !== label) button.textContent = label;
    button.title = `${member.name}: ${skill.name} — ${skill.description}`;
    button.style.opacity = ready ? "1" : "0.45";
    button.style.borderColor = ready ? skill.color : "rgba(255,255,255,0.25)";
  });
}

// ---------- desenho ----------
function roundRect(x, y, w, h, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
}

// Arte do mapa no mesmo pixel art elaborado dos personagens.
function seeded(a, b) { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }
function grassTiles(x0, y0, w, h, tile = 32) {
  for (let ty = y0; ty < y0 + h; ty += tile) for (let tx = x0; tx < x0 + w; tx += tile) {
    const n = seeded(tx, ty);
    ctx.fillStyle = n > 0.66 ? "#33512f" : n > 0.33 ? "#2c472b" : "#263f27";
    ctx.fillRect(tx, ty, tile, tile);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.fillRect(tx, ty, tile, 3);
    // tufos e flores em pixels
    for (let i = 0; i < 5; i++) {
      const gx = tx + seeded(tx+i, ty)*tile, gy = ty + seeded(tx, ty+i)*tile;
      ctx.fillStyle = i ? "#477a3d" : "#5c9448";
      ctx.fillRect(gx, gy, 2, 6); ctx.fillRect(gx+3, gy+2, 2, 5); ctx.fillRect(gx-3, gy+3, 2, 4);
    }
    if (n > 0.86) { ctx.fillStyle = n > 0.94 ? "#e8b84b" : "#d98cb3";
      ctx.fillRect(tx+tile*0.6, ty+tile*0.4, 4, 4); ctx.fillStyle="#fff3c4";
      ctx.fillRect(tx+tile*0.6+1, ty+tile*0.4+1, 2, 2); }
  }
}
function cobbleArea(x0, y0, w, h, tile = 34) {
  for (let ty = y0; ty < y0 + h; ty += tile) for (let tx = x0; tx < x0 + w; tx += tile) {
    const n = seeded(tx*2, ty*2);
    ctx.fillStyle = n > 0.6 ? "#7d6a4e" : n > 0.3 ? "#71603f" : "#665636";
    ctx.beginPath(); ctx.ellipse(tx+tile/2, ty+tile/2, tile*0.46, tile*0.38, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "rgba(255,240,200,0.16)";
    ctx.beginPath(); ctx.ellipse(tx+tile*0.38, ty+tile*0.36, tile*0.2, tile*0.12, -0.4, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = "rgba(30,22,14,0.35)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(tx+tile/2, ty+tile/2, tile*0.46, tile*0.38, 0, 0, Math.PI*2); ctx.stroke();
  }
}
function stoneFloor(x0, y0, w, h, tile = 46) {
  for (let ty = y0; ty < y0 + h; ty += tile) for (let tx = x0; tx < x0 + w; tx += tile) {
    const n = seeded(tx, ty*3);
    ctx.fillStyle = n > 0.62 ? "#3d4a44" : n > 0.3 ? "#35423d" : "#2d3834";
    ctx.fillRect(tx+1, ty+1, tile-2, tile-2);
    ctx.fillStyle = "rgba(255,255,255,0.07)"; ctx.fillRect(tx+1, ty+1, tile-2, 4);
    ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.fillRect(tx+1, ty+tile-6, tile-2, 5);
    if (n > 0.78) { ctx.strokeStyle="rgba(0,0,0,0.4)"; ctx.lineWidth=1.6;
      ctx.beginPath(); ctx.moveTo(tx+8, ty+tile-8); ctx.lineTo(tx+tile*0.5, ty+tile*0.55);
      ctx.lineTo(tx+tile-10, ty+tile*0.7); ctx.stroke(); }
    if (n < 0.16) { ctx.fillStyle="rgba(90,140,80,0.5)";
      ctx.fillRect(tx+6, ty+tile-12, 12, 5); ctx.fillRect(tx+10, ty+tile-17, 5, 6); }
  }
}
function pixelTorch(x, y) {
  const flick = Math.sin(state.time*11 + x)*2;
  ctx.fillStyle = "rgba(245,158,11,0.20)";
  ctx.beginPath(); ctx.arc(x, y-16, 34+flick, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = "#4a3826"; ctx.fillRect(x-3, y-8, 6, 22);
  ctx.fillStyle = "#6b4a2f"; ctx.fillRect(x-6, y-13, 12, 7);
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath(); ctx.moveTo(x-7, y-12); ctx.quadraticCurveTo(x+flick, y-34, x+7, y-12);
  ctx.quadraticCurveTo(x, y-6, x-7, y-12); ctx.fill();
  ctx.fillStyle = "#fde68a";
  ctx.beginPath(); ctx.moveTo(x-3.4, y-12); ctx.quadraticCurveTo(x+flick*0.6, y-25, x+3.4, y-12);
  ctx.quadraticCurveTo(x, y-8, x-3.4, y-12); ctx.fill();
}
function pixelBanner(x, y, color) {
  ctx.fillStyle = "#3d2c1c"; ctx.fillRect(x-2, y-34, 4, 68);
  const wave = Math.sin(state.time*3 + x)*3;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x+2, y-32); ctx.lineTo(x+30+wave, y-27);
  ctx.lineTo(x+30+wave, y+8); ctx.lineTo(x+16, y+1); ctx.lineTo(x+2, y+10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(x+2, y-32, 26+wave, 5);
  ctx.fillStyle = "#e8b84b"; ctx.beginPath(); ctx.arc(x+15+wave*0.5, y-12, 6, 0, Math.PI*2); ctx.fill();
}


function drawArena() {
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, "#24382f");
  gradient.addColorStop(1, "#16241f");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  // Chão em grade inclinada simples: dá leitura de profundidade 2.5D.
  ctx.save();
  ctx.beginPath();
  ctx.rect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  ctx.clip();
  stoneFloor(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  ctx.strokeStyle = "rgba(255,255,255,0.07)";
  ctx.lineWidth = 1;
  for (let x = ARENA.x - ARENA.h; x < ARENA.x + ARENA.w; x += 54) {
    ctx.beginPath();
    ctx.moveTo(x, ARENA.y + ARENA.h);
    ctx.lineTo(x + ARENA.h * 0.45, ARENA.y);
    ctx.stroke();
  }
  for (let y = ARENA.y; y <= ARENA.y + ARENA.h; y += 42) {
    ctx.beginPath();
    ctx.moveTo(ARENA.x, y);
    ctx.lineTo(ARENA.x + ARENA.w, y);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = "rgba(232,184,75,0.75)";
  ctx.lineWidth = 4;
  roundRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h, 22);
  ctx.stroke();

  // Emblema central gasto no piso.
  ctx.strokeStyle = "rgba(232,184,75,0.30)"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(W/2, H/2+10, 74, 0, Math.PI*2); ctx.stroke();
  ctx.beginPath(); ctx.arc(W/2, H/2+10, 52, 0, Math.PI*2); ctx.stroke();
  ctx.fillStyle = "rgba(232,184,75,0.20)";
  ctx.beginPath(); ctx.moveTo(W/2, H/2-34); ctx.lineTo(W/2+13, H/2+10);
  ctx.lineTo(W/2, H/2+54); ctx.lineTo(W/2-13, H/2+10); ctx.closePath(); ctx.fill();
  pixelBanner(ARENA.x+36, ARENA.y+52, "#7a2e35");
  pixelBanner(ARENA.x+ARENA.w-66, ARENA.y+52, "#315a9e");
  for (const [x, y] of [[ARENA.x + 22, ARENA.y + 34], [ARENA.x + ARENA.w - 22, ARENA.y + 34], [ARENA.x + 22, ARENA.y + ARENA.h - 22], [ARENA.x + ARENA.w - 22, ARENA.y + ARENA.h - 22]]) pixelTorch(x, y);
}


function drawTree(x, y, scale = 1) {
  ctx.fillStyle = "rgba(0,0,0,0.30)";
  ctx.beginPath(); ctx.ellipse(x+6*scale, y+30*scale, 34*scale, 11*scale, 0, 0, Math.PI*2); ctx.fill();
  // tronco com raízes e casca
  ctx.fillStyle = "#4a3421";
  ctx.beginPath(); ctx.moveTo(x-8*scale, y+30*scale); ctx.lineTo(x-4*scale, y-8*scale);
  ctx.lineTo(x+5*scale, y-8*scale); ctx.lineTo(x+9*scale, y+30*scale);
  ctx.lineTo(x+15*scale, y+34*scale); ctx.lineTo(x-15*scale, y+34*scale); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#6b4a2f"; ctx.fillRect(x-3*scale, y-6*scale, 4*scale, 36*scale);
  ctx.strokeStyle = "#3a2817"; ctx.lineWidth = 2*scale;
  ctx.beginPath(); ctx.moveTo(x, y-4*scale); ctx.lineTo(x-16*scale, y-22*scale);
  ctx.moveTo(x+2*scale, y-6*scale); ctx.lineTo(x+18*scale, y-26*scale); ctx.stroke();
  // copa em camadas com luz
  const sway = Math.sin(state.time*1.4 + x*0.05)*1.6*scale;
  for (const [dx, dy, r, color] of [[0,-36,36,"#27512f"],[-24,-18,25,"#2f6138"],[24,-18,25,"#2b5833"],
      [-13,-48,24,"#357544"],[14,-50,23,"#3a7d46"],[0,-62,21,"#459552"]]) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x+(dx+sway)*scale, y+dy*scale, r*scale, 0, Math.PI*2); ctx.fill();
  }
  for (let i=0;i<14;i++) {
    const lx = x + (seeded(x+i,y)-0.5)*62*scale, ly = y - (24+seeded(x,y+i)*48)*scale;
    ctx.fillStyle = i%3 ? "rgba(140,210,120,0.5)" : "rgba(255,220,130,0.55)";
    ctx.fillRect(lx, ly, 4*scale, 3*scale);
  }
}

function drawRegion() {
  const gradient = ctx.createLinearGradient(0, 0, 0, REGION.h);
  gradient.addColorStop(0, "#2c4a34");
  gradient.addColorStop(1, "#1e3828");
  grassTiles(0, 0, REGION.w, REGION.h, 40);
  // Manchas de grama determinísticas.
  for (let i = 0; i < 90; i++) {
    const x = (i * 373) % REGION.w;
    const y = (i * 541) % REGION.h;
    ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.08)";
    ctx.beginPath();
    ctx.ellipse(x, y, 70 + (i % 5) * 22, 26 + (i % 3) * 10, i, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rio a leste.
  ctx.strokeStyle = "rgba(96,165,250,0.55)";
  ctx.lineWidth = 54;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(1620, -40);
  ctx.bezierCurveTo(1480, 300, 1760, 620, 1580, REGION.h + 40);
  ctx.stroke();
  ctx.strokeStyle = "rgba(191,219,254,0.5)";
  ctx.lineWidth = 8;
  ctx.stroke();
  // Estrada norte-sul.
  cobbleArea(REGION.w / 2 - 64, 0, 128, REGION.h, 36);
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  for (let y = 20; y < REGION.h; y += 74) ctx.fillRect(REGION.w / 2 - 64, y, 128, 8);
  ctx.fillStyle = "#a68a64";
  ctx.fillRect(REGION.w / 2 - 46, 0, 92, REGION.h);
  // Floresta dos dois lados.
  for (let i = 0; i < 64; i++) {
    const side = i % 2 ? 1 : -1;
    const x = REGION.w / 2 + side * (190 + (i * 137) % 640);
    const y = 60 + (i * 173) % (REGION.h - 120);
    if (Math.hypot(x - REGION.camp.x, y - REGION.camp.y) < 170) continue;
    drawTree(x, y, 0.85 + (i % 4) * 0.16);
  }
  // Acampamento.
  const camp = REGION.camp;
  ctx.fillStyle = "#7c5a3a";
  ctx.beginPath();
  ctx.moveTo(camp.x - 74, camp.y + 34);
  ctx.lineTo(camp.x, camp.y - 62);
  ctx.lineTo(camp.x + 74, camp.y + 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#5d422a";
  ctx.beginPath();
  ctx.moveTo(camp.x - 24, camp.y + 34);
  ctx.lineTo(camp.x, camp.y - 18);
  ctx.lineTo(camp.x + 24, camp.y + 34);
  ctx.closePath();
  ctx.fill();
  const flame = 12 + Math.sin(state.time * 9) * 3;
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.arc(camp.x + 96, camp.y + 26, flame, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fde68a";
  ctx.beginPath();
  ctx.arc(camp.x + 96, camp.y + 22, flame * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "900 19px system-ui";
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "rgba(0,0,0,0.7)";
  ctx.lineWidth = 4;
  ctx.strokeText("🏕️ Acampamento · cura", camp.x, camp.y - 84);
  ctx.fillText("🏕️ Acampamento · cura", camp.x, camp.y - 84);
  // Portões.
  for (const [gate, label] of [[REGION.arenaGate, "⚔️ Arena do contrato"], [REGION.villageGate, "🏠 Vila"]]) {
    ctx.fillStyle = "#4b3a28";
    ctx.fillRect(gate.x - 86, gate.y - 18, 18, 74);
    ctx.fillRect(gate.x + 68, gate.y - 18, 18, 74);
    ctx.fillRect(gate.x - 92, gate.y - 34, 184, 20);
    ctx.font = "900 20px system-ui";
    ctx.strokeText(label, gate.x, gate.y - 52);
    ctx.fillText(label, gate.x, gate.y - 52);
  }
}


function drawVillage() {
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, "#33482e");
  gradient.addColorStop(1, "#22331f");
  grassTiles(0, 0, W, H, 32);
  // Praça de paralelepípedo e caminho até o portão.
  ctx.save();
  ctx.beginPath(); ctx.ellipse(W / 2, 340, 300, 150, 0, 0, Math.PI * 2); ctx.clip();
  cobbleArea(W/2-300, 190, 600, 300, 34);
  ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(W/2-52, 70, 104, 300); ctx.clip();
  cobbleArea(W/2-52, 70, 104, 300, 34); ctx.restore();
  ctx.strokeStyle = "rgba(40,30,18,0.5)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(W / 2, 340, 300, 150, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  for (let i = 0; i < 26; i++) {
    ctx.beginPath();
    ctx.ellipse(W / 2 + Math.sin(i * 37.7) * 270, 340 + Math.cos(i * 23.3) * 130, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Casas com telhado.
  for (const house of VILLAGE.houses) {
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath(); ctx.ellipse(house.x+house.w/2+8, house.y+house.h+8, house.w*0.58, 13, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "#8a7358";
    roundRect(house.x, house.y + 26, house.w, house.h - 26, 8);
    ctx.fill();
    ctx.fillStyle = "rgba(255,244,214,0.35)";
    ctx.fillRect(house.x+4, house.y+30, house.w-8, 8);
    ctx.strokeStyle = "#5d422a"; ctx.lineWidth = 5;
    ctx.strokeRect(house.x+3, house.y+29, house.w-6, house.h-32);
    ctx.beginPath(); ctx.moveTo(house.x+3, house.y+house.h-4); ctx.lineTo(house.x+house.w-3, house.y+32);
    ctx.moveTo(house.x+house.w-3, house.y+house.h-4); ctx.lineTo(house.x+3, house.y+32); ctx.stroke();
    ctx.fillStyle = "#8c4a3a";
    ctx.beginPath();
    ctx.moveTo(house.x - 10, house.y + 34);
    ctx.lineTo(house.x + house.w / 2, house.y - 16);
    ctx.lineTo(house.x + house.w + 10, house.y + 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#3d2c1c";
    ctx.fillRect(house.x + house.w / 2 - 15, house.y + house.h - 44, 30, 44);
    for (const wx of [house.x + 18, house.x + house.w - 42]) {
      ctx.fillStyle = "#3d2c1c"; ctx.fillRect(wx-3, house.y+43, 30, 28);
      ctx.fillStyle = "#ffd98a"; ctx.fillRect(wx, house.y+46, 24, 22);
      ctx.fillStyle = "#fff3c4"; ctx.fillRect(wx+3, house.y+49, 8, 7);
      ctx.strokeStyle = "#3d2c1c"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(wx+12, house.y+46); ctx.lineTo(wx+12, house.y+68);
      ctx.moveTo(wx, house.y+57); ctx.lineTo(wx+24, house.y+57); ctx.stroke();
      ctx.fillStyle = "#7a2e35"; ctx.fillRect(wx-4, house.y+69, 32, 6);
      ctx.fillStyle = "#d98cb3"; ctx.fillRect(wx+2, house.y+66, 5, 5); ctx.fillRect(wx+16, house.y+66, 5, 5);
    }
    // telhas
    ctx.strokeStyle = "rgba(60,28,20,0.55)"; ctx.lineWidth = 2.4;
    for (let i=1;i<5;i++) { ctx.beginPath();
      ctx.moveTo(house.x-10+i*4, house.y+34-i*8); ctx.lineTo(house.x+house.w+10-i*4, house.y+34-i*8); ctx.stroke(); }
  }

  // Árvores.
  for (const [x, y] of [[52, 250], [W - 52, 250], [120, 500], [W - 120, 500], [300, 96], [W - 300, 96]]) drawTree(x, y, 0.82);

  // Poço no centro da praça.
  ctx.fillStyle = "#7d7d84";
  ctx.beginPath();
  ctx.ellipse(VILLAGE.well.x, VILLAGE.well.y, 42, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2c4a66";
  ctx.beginPath();
  ctx.ellipse(VILLAGE.well.x, VILLAGE.well.y - 4, 32, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Quadro de contratos.
  ctx.fillStyle = "#5a4230";
  ctx.fillRect(VILLAGE.board.x - 42, VILLAGE.board.y - 34, 84, 62);
  ctx.fillStyle = "#e8dcc0";
  ctx.fillRect(VILLAGE.board.x - 34, VILLAGE.board.y - 26, 68, 46);
  ctx.font = "22px system-ui";
  ctx.textAlign = "center";
  ctx.fillText("📜", VILLAGE.board.x, VILLAGE.board.y + 4);
  ctx.font = "800 13px system-ui";
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "rgba(0,0,0,0.7)";
  ctx.lineWidth = 3;
  ctx.strokeText("Contratos", VILLAGE.board.x, VILLAGE.board.y - 46);
  ctx.fillText("Contratos", VILLAGE.board.x, VILLAGE.board.y - 46);

  // Ferreiro.
  ctx.font = "30px system-ui";
  ctx.fillText("⚒️", VILLAGE.blacksmith.x, VILLAGE.blacksmith.y);
  ctx.font = "800 13px system-ui";
  ctx.strokeText("Ferreiro · cura", VILLAGE.blacksmith.x, VILLAGE.blacksmith.y - 30);
  ctx.fillText("Ferreiro · cura", VILLAGE.blacksmith.x, VILLAGE.blacksmith.y - 30);

  // Portão da arena ao norte.
  ctx.fillStyle = "#4a3826";
  ctx.fillRect(VILLAGE.gate.x - 78, 38, 20, 96);
  ctx.fillRect(VILLAGE.gate.x + 58, 38, 20, 96);
  ctx.fillRect(VILLAGE.gate.x - 88, 30, 176, 20);
  ctx.font = "26px system-ui";
  ctx.fillText("⚔️", VILLAGE.gate.x, 78);
  ctx.font = "900 16px system-ui";
  ctx.fillStyle = "#e8b84b";
  ctx.strokeText("PORTÃO DA ARENA", VILLAGE.gate.x, 24);
  ctx.fillText("PORTÃO DA ARENA", VILLAGE.gate.x, 24);

  // Candidatos esperando contrato, com preço e skills.
  const main = mainCharacter();
  for (const candidate of state.candidates) {
    if (candidate.hired) continue;
    drawCharacter(candidate, false);
    const near = main && dist(main, candidate) < 78;
    ctx.font = "800 13px system-ui";
    ctx.textAlign = "center";
    ctx.fillStyle = near ? "#e8b84b" : "#fff";
    const skills = CLASSES[candidate.classId].skills.map((id) => SKILLS[id].icon).join(" ");
    const text = near
      ? `X contratar ${candidate.name} · ${candidate.cost} ouro`
      : `${candidate.cost} ouro · ${skills}`;
    ctx.strokeStyle = "rgba(0,0,0,0.75)";
    ctx.lineWidth = 3;
    ctx.strokeText(text, candidate.x, candidate.y + 52);
    ctx.fillText(text, candidate.x, candidate.y + 52);
  }
}

function drawBar(x, y, w, h, value, max, color) {
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(x, y, w * clamp(value / max, 0, 1), h, h / 2);
  ctx.fill();
}

// Sprite de verdade: grade 4x4 em assets/sprites.png.
function spriteCell(entity, isEnemy) {
  if (isEnemy) {
    return { goblin: [1,2], orc: [2,2], shaman: [3,2], wolf: [0,3],
      goblinArcher: [1,3], shieldOrc: [2,3], boss: [3,3] }[entity.type] || [1,2];
  }
  const byClass = { knight: [0,0], archer: [1,0], healer: [2,0], mage: [3,0], rogue: [0,1] };
  if (entity.factionId === "elf" && entity.classId === "archer") return [1,1];
  if (entity.factionId === "dwarf" && entity.classId === "knight") return [2,1];
  if (entity.factionId === "draconian" && entity.classId === "mage") return [3,1];
  if (entity.factionId === "monkey" && entity.classId === "rogue") return [0,2];
  return byClass[entity.classId] || [0,0];
}


// Renderiza pixel art original com animação: andar (pernas/braços), atacar,
// rolar, pular e piscar ao apanhar. Paleta muda por facção/classe.
function drawPixelSprite(entity, isEnemy, r, scale, dirX, moving) {
  const key = isEnemy
    ? ({ goblin:"goblin", orc:"orc", shaman:"shaman", wolf:"wolf",
         goblinArcher:"goblin", shieldOrc:"shieldOrc", boss:"boss" })[entity.type]
    : entity.classId;
  const map = window.PIXEL_SPRITES?.[key] || window.PIXEL_SPRITES?.knight;
  if (!map) return false;
  const skin = { human:"#e8b48c", orc:"#7fae5a", monkey:"#b08968", elf:"#f2d5b8",
    dwarf:"#e0a878", draconian:"#c06a7a" }[entity.factionId] || (isEnemy ? "#7fae5a" : "#e8b48c");
  const cloth = { knight:"#315a9e", archer:"#3f7a3a", healer:"#e8e2d0", mage:"#5b3a8c",
    rogue:"#334155" }[entity.classId] || entity.color || "#6b4a2f";
  const palette = { K:"#17131f", S:skin, H:entity.classId==="mage"?"#5b3a8c":"#2f4632",
    C:cloth, A:entity.type==="wolf"?"#7d8798":"#aeb9c9", G:"#e8b84b", W:"#f4f1e6",
    B:"#6b4a2f", E:"#17131f", R:"#b83a3a", P:"#b07fe8" };
  if (entity.hurtTimer > 0) for (const k in palette) if (k !== "K") palette[k] = "#ffffff";
  const height = r * (entity.type === "boss" ? 3.6 : entity.type === "wolf" ? 2.5 : 3.9) * scale;
  const px = height / map.length;
  const frame = moving ? Math.floor(state.time * 9 + entity.x * 0.08) % 4 : 0;
  const legShift = [0, 1, 0, -1][frame];
  const armShift = [0, -1, 0, 1][frame];
  const attack = entity.attackAnim > 0
    ? Math.sin((0.24 - entity.attackAnim) / 0.24 * Math.PI) : 0;
  ctx.save();
  ctx.translate(entity.x, entity.y - (entity.z || 0) + r * 0.92);
  if (entity.rollTimer > 0) ctx.rotate((0.34 - entity.rollTimer) / 0.34 * Math.PI * 2);
  ctx.rotate((dirX >= 0 ? 1 : -1) * attack * 0.18);
  ctx.scale(dirX < -0.18 ? -1 : 1, 1);
  ctx.imageSmoothingEnabled = false;
  map.forEach((row, rowIndex) => {
    const isLeg = rowIndex >= map.length - 4;
    const isArm = rowIndex >= 7 && rowIndex <= 10;
    const offsetX = (isLeg ? legShift : isArm ? armShift : 0) * px * 0.7
      + attack * px * (rowIndex < 11 ? 1.2 : 0.3);
    const bobY = moving && !isLeg ? -Math.abs(Math.sin(state.time * 9 + entity.x * 0.08)) * px * 0.45 : 0;
    [...row].forEach((ch, colIndex) => {
      if (ch === "." || ch === " ") return;
      ctx.fillStyle = palette[ch] || "#fff";
      ctx.fillRect(-8 * px + colIndex * px + offsetX,
        -height + rowIndex * px + bobY, px + 0.6, px + 0.6);
    });
  });
  // Traços de facção em pixel: orelha, barba, chifre, cauda, presas.
  ctx.fillStyle = skin;
  const u = px;
  if (entity.factionId === "elf") { ctx.fillRect(-9*u,-height+3*u,2*u,u); ctx.fillRect(7*u,-height+3*u,2*u,u); }
  if (entity.factionId === "dwarf") { ctx.fillStyle="#a85f32"; ctx.fillRect(-3*u,-height+5*u,6*u,4*u); }
  if (entity.factionId === "draconian") { ctx.fillStyle="#e8dcc0"; ctx.fillRect(-6*u,-height-u,u,3*u); ctx.fillRect(5*u,-height-u,u,3*u); }
  if (entity.factionId === "monkey" || entity.factionId === "draconian") {
    ctx.fillStyle = entity.factionId === "monkey" ? "#8a6a4a" : "#7a4a8c";
    ctx.fillRect(-10*u,-height+10*u,3*u,u); ctx.fillRect(-11*u,-height+8*u,u,3*u);
  }
  if (attack > 0.25) { // arco do golpe em pixels
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    for (let i = 0; i < 5; i++) ctx.fillRect((7 + i) * u, -height + (5 + i) * u, u, u);
  }
  ctx.restore();
  return true;
}


function drawCharacter(entity, isEnemy = false) {
  const moving = entity.moving || (isEnemy && state.mode === "playing" && entity.windup <= 0);
  const bob = moving ? Math.abs(Math.sin(state.time * 11 + entity.x * 0.05)) * 3 : Math.sin(state.time * 2.4 + entity.x) * 1;
  const y = entity.y - (entity.z || 0) - bob;
  const r = entity.radius;
  const scale = entity.factionId === "orc" ? 1.14 : entity.factionId === "dwarf" ? 0.86 : 1;
  const bodyR = r * scale;
  const facing = entity.facing ?? Math.PI / 2;
  const dirX = Math.cos(facing);
  const dirY = Math.sin(facing);

  // Sombra no chão.
  ctx.fillStyle = "rgba(0,0,0,0.34)";
  ctx.beginPath();
  ctx.ellipse(entity.x, entity.y + r * 0.86, r * 0.92, r * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  if (entity.hp <= 0) ctx.globalAlpha = 0.45;
  if (entity.hurtTimer > 0) ctx.globalAlpha = 0.72;

  if (window.drawDetailedSprite?.(ctx, entity, isEnemy, r, scale, dirX, moving)) {
    // pixel art nosso desenhado
  } else {
  ctx.save();
  ctx.translate(entity.x, y);
  if (entity.rollTimer > 0) ctx.rotate((0.34 - entity.rollTimer) / 0.34 * Math.PI * 2);

  // Pernas alternando ao andar.
  const legSwing = moving ? Math.sin(state.time * 11 + entity.x * 0.05) * 7 : 0;
  ctx.strokeStyle = "rgba(30,26,22,0.9)";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-6, bodyR * 0.55);
  ctx.lineTo(-6 + legSwing, bodyR * 0.55 + 13);
  ctx.moveTo(6, bodyR * 0.55);
  ctx.lineTo(6 - legSwing, bodyR * 0.55 + 13);
  ctx.stroke();

  // Cauda do macaco / draconiano.
  if (entity.factionId === "monkey" || entity.factionId === "draconian") {
    ctx.strokeStyle = entity.factionId === "monkey" ? "#8a6a4a" : "#7a4a8c";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-dirX * bodyR * 0.7, bodyR * 0.4);
    ctx.quadraticCurveTo(-dirX * bodyR * 1.5, bodyR * 0.7, -dirX * bodyR * 1.4, bodyR * 0.1 + Math.sin(state.time * 5) * 4);
    ctx.stroke();
  }

  // Capa atrás do corpo.
  if (!isEnemy) {
    ctx.fillStyle = "rgba(20,24,38,0.85)";
    ctx.beginPath();
    ctx.moveTo(-bodyR * 0.72, -bodyR * 0.4);
    ctx.quadraticCurveTo(0, bodyR * 1.55 + Math.sin(state.time * 6 + entity.x) * 4, bodyR * 0.72, -bodyR * 0.4);
    ctx.closePath();
    ctx.fill();
  }

  // Tronco/armadura na cor da classe (inimigo na cor dele).
  ctx.fillStyle = entity.color;
  ctx.beginPath();
  ctx.ellipse(0, bodyR * 0.18, bodyR * 0.82, bodyR * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = entity.role === "main" ? 4 : 2;
  ctx.strokeStyle = entity.role === "main" ? "#e8b84b" : "rgba(255,255,255,0.65)";
  ctx.stroke();
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath();
  ctx.ellipse(0, bodyR * 0.52, bodyR * 0.62, bodyR * 0.42, 0, 0, Math.PI);
  ctx.fill();

  // Cabeça com traços da facção.
  const skin = { human: "#e8b48c", orc: "#7fae5a", monkey: "#b08968", elf: "#f2d5b8", dwarf: "#e0a878", draconian: "#9a6ab8" }[entity.factionId] || entity.color;
  const headY = -bodyR * 0.78;
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(dirX * 3, headY, bodyR * 0.52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
  if (entity.factionId === "elf") { // orelhas pontudas
    ctx.fillStyle = skin;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * bodyR * 0.45, headY - 4);
      ctx.lineTo(side * bodyR * 0.95, headY - bodyR * 0.42);
      ctx.lineTo(side * bodyR * 0.5, headY + 6);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (entity.factionId === "dwarf") { // barba
    ctx.fillStyle = "#a85f32";
    ctx.beginPath();
    ctx.ellipse(dirX * 3, headY + bodyR * 0.34, bodyR * 0.44, bodyR * 0.42, 0, 0, Math.PI);
    ctx.fill();
  }
  if (entity.factionId === "draconian" || entity.type === "boss") { // chifres
    ctx.strokeStyle = "#e8dcc0";
    ctx.lineWidth = 4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * bodyR * 0.34, headY - bodyR * 0.4);
      ctx.quadraticCurveTo(side * bodyR * 0.72, headY - bodyR * 0.78, side * bodyR * 0.5, headY - bodyR * 1.02);
      ctx.stroke();
    }
  }
  if (entity.factionId === "orc") { // presas
    ctx.fillStyle = "#fff";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dirX * 3 + side * 7, headY + bodyR * 0.34);
      ctx.lineTo(dirX * 3 + side * 10, headY + bodyR * 0.08);
      ctx.lineTo(dirX * 3 + side * 13, headY + bodyR * 0.34);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Chapéu/capuz/elmo por classe.
  const headR = bodyR * 0.52;
  if (!isEnemy && entity.classId === "mage") {
    ctx.fillStyle = "#5b3a8c";
    ctx.beginPath();
    ctx.moveTo(dirX * 3 - headR * 1.25, headY - headR * 0.35);
    ctx.lineTo(dirX * 3 + headR * 0.25, headY - headR * 2.1);
    ctx.lineTo(dirX * 3 + headR * 1.25, headY - headR * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#7c4dff";
    ctx.beginPath();
    ctx.ellipse(dirX * 3, headY - headR * 0.35, headR * 1.3, headR * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (!isEnemy && entity.classId === "rogue") {
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.arc(dirX * 3, headY - headR * 0.18, headR * 1.08, Math.PI, Math.PI * 2);
    ctx.fill();
  } else if (!isEnemy && entity.classId === "knight") {
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(dirX * 3, headY - headR * 0.25, headR * 1.02, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  }

  // Olhos na direção da mira.
  ctx.fillStyle = "#1c1c22";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(dirX * 7 - dirY * side * 6, headY + dirY * 5 + dirX * side * 6, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Arma por classe, girando no ataque.
  const swing = entity.attackAnim > 0 ? Math.sin((0.24 - entity.attackAnim) / 0.24 * Math.PI) * 1.5 : 0;
  const weaponAngle = facing + 0.55 - swing;
  const handX = Math.cos(facing) * bodyR * 0.72 - Math.sin(facing) * bodyR * 0.42;
  const handY = bodyR * 0.12 + Math.sin(facing) * bodyR * 0.5 + Math.cos(facing) * bodyR * 0.42;
  ctx.lineCap = "round";
  if (isEnemy) {
    ctx.strokeStyle = "#d8d3c3";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.lineTo(handX + Math.cos(weaponAngle) * bodyR * 1.15, handY + Math.sin(weaponAngle) * bodyR * 1.15);
    ctx.stroke();
  } else if (entity.classId === "knight") {
    // Escudo de um lado, espada do outro.
    ctx.fillStyle = "#5a6b8c";
    ctx.beginPath();
    ctx.ellipse(-handX * 0.9, handY, bodyR * 0.42, bodyR * 0.58, facing, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#dbeafe";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = "#e8edf5";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.lineTo(handX + Math.cos(weaponAngle) * bodyR * 1.45, handY + Math.sin(weaponAngle) * bodyR * 1.45);
    ctx.stroke();
    ctx.strokeStyle = "#8a6a3a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(handX - Math.cos(weaponAngle) * 7, handY - Math.sin(weaponAngle) * 7);
    ctx.lineTo(handX + Math.cos(weaponAngle) * 5, handY + Math.sin(weaponAngle) * 5);
    ctx.stroke();
  } else if (entity.classId === "archer") {
    ctx.strokeStyle = "#8a5a34";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(handX + dirX * 8, handY + dirY * 8, bodyR * 0.78, facing - 1.25, facing + 1.25);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(handX + dirX * 8 + Math.cos(facing - 1.25) * bodyR * 0.78, handY + dirY * 8 + Math.sin(facing - 1.25) * bodyR * 0.78);
    ctx.lineTo(handX + dirX * 8 + Math.cos(facing + 1.25) * bodyR * 0.78, handY + dirY * 8 + Math.sin(facing + 1.25) * bodyR * 0.78);
    ctx.stroke();
  } else if (entity.classId === "rogue") {
    // Duas adagas curtas.
    ctx.strokeStyle = "#e8edf5";
    ctx.lineWidth = 4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(handX * side, handY);
      ctx.lineTo(handX * side + Math.cos(weaponAngle + side * 0.5) * bodyR * 0.85,
        handY + Math.sin(weaponAngle + side * 0.5) * bodyR * 0.85);
      ctx.stroke();
    }
  } else if (entity.classId === "healer" || entity.classId === "mage") {
    ctx.strokeStyle = "#8a6a3a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(handX, handY + bodyR * 0.55);
    ctx.lineTo(handX + dirX * 10, handY - bodyR * 1.05);
    ctx.stroke();
    ctx.fillStyle = entity.classId === "mage" ? "#b07fe8" : "#ffd166";
    ctx.beginPath();
    ctx.arc(handX + dirX * 10, handY - bodyR * 1.12, 7 + Math.sin(state.time * 4) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  }

  ctx.globalAlpha = 1;
  ctx.font = "700 12px system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "rgba(0,0,0,0.7)";
  ctx.lineWidth = 3;
  const label = isEnemy ? entity.name
    : entity.cost && !entity.hired
      ? `${entity.name} Nv.${entity.level} ${TALENTS[entity.talent]?.label || ""} · 🪙${entity.cost}`
      : `${entity.name} · ${entity.faction} ${CLASSES[entity.classId].label}`;
  if (!isEnemy && entity.role === "main") ctx.fillStyle = "#e8b84b";
  ctx.strokeText(label, entity.x, y - bodyR - 34);
  ctx.fillText(label, entity.x, y - bodyR - 34);
  if (!isEnemy && entity.role === "main") {
    const bounce = Math.sin(state.time * 5) * 3;
    const arrowY = y - bodyR - 58 + bounce;
    ctx.fillStyle = "#e8b84b";
    ctx.beginPath();
    ctx.moveTo(entity.x - 9, arrowY);
    ctx.lineTo(entity.x + 9, arrowY);
    ctx.lineTo(entity.x, arrowY + 13);
    ctx.closePath();
    ctx.fill();
    ctx.font = "900 11px system-ui";
    ctx.fillText("VOCÊ", entity.x, arrowY - 9);
  }
  if (state.scene === "arena" || isEnemy) {
    drawBar(entity.x - 34, y - bodyR - 27, 68, 7, Math.max(0, entity.hp), entity.maxHp, isEnemy ? "#ff7b7b" : "#69db7c");
  }

  if (!isEnemy && entity.shield > 0) {
    ctx.font = "13px system-ui";
    ctx.fillText(`🛡️${Math.round(entity.shield)}`, entity.x, y + bodyR + 24);
  }
  if (isEnemy && state.time < entity.markedUntil) {
    ctx.font = "18px system-ui";
    ctx.fillText("🎯", entity.x, y - bodyR - 52);
  }
  if (isEnemy && state.time < entity.stunUntil) {
    ctx.font = "20px system-ui";
    ctx.fillText("💫", entity.x, y - bodyR - 58);
  } else if (isEnemy && entity.windup > 0) {
    ctx.font = "24px system-ui";
    ctx.fillText("❗", entity.x, y - bodyR - 58);
  }
}

function drawNpc() {
  ctx.fillStyle = "rgba(0,0,0,0.34)";
  ctx.beginPath();
  ctx.ellipse(npc.x, npc.y + 18, 24, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = npc.color;
  ctx.beginPath();
  ctx.arc(npc.x, npc.y, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = "27px system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(npc.icon, npc.x, npc.y);
  ctx.font = "700 12px system-ui";
  ctx.fillStyle = "#fff";
  ctx.fillText("Ferreiro · F/X cura", npc.x, npc.y - 38);
}

function drawZonesAndTelegraphs() {
  for (const zone of state.zones) {
    ctx.fillStyle = zone.kind === "heal" ? "rgba(105,219,124,0.24)"
      : zone.kind === "venom" ? "rgba(163,230,53,0.22)" : "rgba(220,252,231,0.20)";
    ctx.strokeStyle = zone.kind === "heal" ? "#69db7c" : zone.kind === "venom" ? "#a3e635" : "#dcfce7";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  for (const telegraph of state.telegraphs) {
    const progress = 1 - telegraph.life / telegraph.maxLife;
    ctx.fillStyle = "rgba(217,93,93,0.22)";
    ctx.strokeStyle = "#ff7b7b";
    ctx.lineWidth = 4;
    if (telegraph.kind === "wedge") {
      ctx.beginPath();
      ctx.moveTo(telegraph.x, telegraph.y);
      ctx.arc(telegraph.x, telegraph.y, telegraph.radius, telegraph.facing - 1.15, telegraph.facing + 1.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,80,80,0.38)";
      ctx.beginPath();
      ctx.moveTo(telegraph.x, telegraph.y);
      ctx.arc(telegraph.x, telegraph.y, telegraph.radius * progress, telegraph.facing - 1.15, telegraph.facing + 1.15);
      ctx.closePath();
      ctx.fill();
    } else if (telegraph.kind === "line") {
      const endX = telegraph.x + telegraph.dir.x * telegraph.length;
      const endY = telegraph.y + telegraph.dir.y * telegraph.length;
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(217,93,93,0.30)";
      ctx.lineWidth = telegraph.width;
      ctx.beginPath();
      ctx.moveTo(telegraph.x, telegraph.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,80,80,0.55)";
      ctx.lineWidth = telegraph.width * progress;
      ctx.beginPath();
      ctx.moveTo(telegraph.x, telegraph.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.lineCap = "butt";
    } else {
      ctx.beginPath();
      ctx.arc(telegraph.x, telegraph.y, telegraph.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,80,80,0.38)";
      ctx.beginPath();
      ctx.arc(telegraph.x, telegraph.y, telegraph.radius * progress, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (state.focus) {
    const skill = SKILLS[state.focus.skillId];
    const caster = state.party[state.focus.memberIndex];
    const targetInfo = focusTargetInfo();
    const aimColor = targetInfo?.kind === "enemy" ? "#ff5d5d"
      : targetInfo?.kind === "ally" ? "#69db7c" : "#e8b84b";
    ctx.strokeStyle = aimColor;
    ctx.fillStyle = targetInfo?.kind === "enemy" ? "rgba(255,93,93,0.28)"
      : targetInfo?.kind === "ally" ? "rgba(105,219,124,0.28)" : "rgba(232,184,75,0.20)";
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(state.focus.x, state.focus.y, skill.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = aimColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(caster.x, caster.y);
    ctx.lineTo(state.focus.x, state.focus.y);
    ctx.stroke();
    ctx.font = "800 18px system-ui";
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    const targetLabel = targetInfo
      ? ` ${targetInfo.kind === "enemy" ? "🎯" : "💚"} ${targetInfo.entity.name}` : "";
    ctx.fillText(`${skill.icon} ${skill.name}${targetLabel} — ataque confirma`, state.focus.x, state.focus.y - skill.radius - 14);
  }
}

function drawEffects() {
  // Quem é quem no trio, sem precisar ler nome no meio da luta.
  state.party.forEach((member, index) => {
    if (member.hp <= 0) return;
    const isMain = member.role === "main";
    const isFocus = state.focus?.memberIndex === index;
    const pulse = 1 + Math.sin(state.time * 5) * 0.07;
    ctx.strokeStyle = isFocus ? "#d8b4fe" : isMain ? "#e8b84b" : "rgba(160,200,255,0.55)";
    ctx.lineWidth = isMain || isFocus ? 4 : 2;
    ctx.beginPath();
    ctx.ellipse(member.x, member.y + member.radius * 0.86,
      member.radius * (isMain ? 1.28 : 1.05) * (isMain ? pulse : 1),
      member.radius * 0.46 * (isMain ? pulse : 1), 0, 0, Math.PI * 2);
    ctx.stroke();
    if (isMain) {
      ctx.strokeStyle = "rgba(232,184,75,0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(member.x, member.y + member.radius * 0.86,
        member.radius * 1.5 * pulse, member.radius * 0.56 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  // Target do general: losango vermelho sobre o mob.
  const mainTarget = aliveEnemies().find((e) => e.id === state.mainTargetId);
  if (mainTarget) {
    const bounce = Math.sin(state.time * 7) * 3;
    ctx.fillStyle = "#ff5d5d";
    ctx.save();
    ctx.translate(mainTarget.x, mainTarget.y - mainTarget.radius - 30 + bounce);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();
    ctx.strokeStyle = "rgba(255,93,93,0.75)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(mainTarget.x, mainTarget.y + mainTarget.radius * 0.86,
      mainTarget.radius * 1.25, mainTarget.radius * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Segurando LB/LT: anel roxo pulsante e seta no guerreiro selecionado.
  const selectedIndex = selectedCompanionIndex();
  if (selectedIndex && state.party[selectedIndex]) {
    const member = state.party[selectedIndex];
    const pulse = 1 + Math.sin(state.time * 8) * 0.12;
    ctx.strokeStyle = "#b07fe8";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(member.x, member.y + member.radius * 0.86,
      member.radius * 1.45 * pulse, member.radius * 0.58 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    const bounce = Math.sin(state.time * 7) * 4;
    ctx.font = "900 17px system-ui";
    ctx.textAlign = "center";
    ctx.fillStyle = "#e5d4ff";
    ctx.strokeStyle = "rgba(0,0,0,0.75)";
    ctx.lineWidth = 4;
    const modLabel = currentInputKind() === "keyboard"
      ? settings.keys[selectedIndex === 1 ? "mod1" : "mod2"].toUpperCase()
      : PAD_NAMES[settings.pad[selectedIndex === 1 ? "mod1" : "mod2"]];
    const label = `▼ ${modLabel} · ${member.name}`;
    ctx.strokeText(label, member.x, member.y - member.radius - 52 + bounce);
    ctx.fillText(label, member.x, member.y - member.radius - 52 + bounce);
  }

  // Cunha sutil mostrando pra onde o general está mirando.
  const main = mainCharacter();
  if (main && main.hp > 0 && (state.mode === "playing" || state.mode === "prep")) {
    const reach = CLASSES[main.classId].range;
    ctx.fillStyle = input.chargeStartedAt ? "rgba(232,184,75,0.20)" : "rgba(255,255,255,0.06)";
    ctx.beginPath();
    ctx.moveTo(main.x, main.y);
    ctx.arc(main.x, main.y, Math.min(reach, 130), main.facing - 0.42, main.facing + 0.42);
    ctx.closePath();
    ctx.fill();
  }

  for (const effect of state.effects) {
    const progress = 1 - effect.life / effect.maxLife;
    ctx.globalAlpha = clamp(effect.life / effect.maxLife, 0, 1);
    ctx.strokeStyle = effect.color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    if (effect.kind === "arc") {
      ctx.arc(effect.x, effect.y, effect.radius * (0.55 + progress * 0.45), effect.facing - 0.75, effect.facing + 0.75);
    } else {
      ctx.arc(effect.x, effect.y, effect.radius * (0.35 + progress * 0.65), 0, Math.PI * 2);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// Mapa-múndi: regiões e cidades das facções; o resto abre com nível/rank.
const WORLD_REGIONS = [
  { id: "vila", label: "🏠 Tua Vila", x: 480, y: 400, faction: null, unlock: "aberta" },
  { id: "floresta", label: "🌲 Estrada da Floresta", x: 480, y: 300, faction: null, unlock: "aberta" },
  { id: "arena", label: "⚔️ Arena de Groth", x: 480, y: 205, faction: null, unlock: "aberta" },
  { id: "humanos", label: "🧑 Capital Humana", x: 250, y: 180, faction: "human", unlock: "Nv. 3" },
  { id: "elfos", label: "🧝 Bosque Élfico", x: 715, y: 165, faction: "elf", unlock: "Nv. 3" },
  { id: "orcs", label: "👹 Terras Orcs", x: 205, y: 360, faction: "orc", unlock: "Nv. 5" },
  { id: "anoes", label: "🧔 Montanha Anã", x: 745, y: 345, faction: "dwarf", unlock: "Nv. 5" },
  { id: "macacos", label: "🐒 Selva dos Macacos", x: 320, y: 470, faction: "monkey", unlock: "Nv. 7" },
  { id: "draconianos", label: "🐉 Vulcão Draconiano", x: 650, y: 465, faction: "draconian", unlock: "Nv. 9" },
];

function drawWorldMap() {
  ctx.fillStyle = "rgba(8,10,16,0.78)";
  ctx.fillRect(0, 0, W, H);
  const panel = { x: 90, y: 46, w: W - 180, h: H - 92 };
  ctx.fillStyle = "#e8dcc0";
  roundRect(panel.x, panel.y, panel.w, panel.h, 22);
  ctx.fill();
  ctx.strokeStyle = "#8a7355";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#4b3a28";
  ctx.font = "900 27px system-ui";
  ctx.fillText("🗺️ Mapa do Mundo", W / 2, panel.y + 42);
  ctx.font = "700 14px system-ui";
  ctx.fillText(`Rank ${reputationRank().label} · ${state.contractsWon} contratos · M / Select / 🗺️ fecha`, W / 2, panel.y + 66);
  // Estradas entre regiões.
  ctx.strokeStyle = "rgba(138,115,85,0.65)";
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 7]);
  for (const [a, b] of [[0,1],[1,2],[1,3],[1,4],[0,5],[0,6],[0,7],[0,8]]) {
    ctx.beginPath();
    ctx.moveTo(WORLD_REGIONS[a].x, WORLD_REGIONS[a].y);
    ctx.lineTo(WORLD_REGIONS[b].x, WORLD_REGIONS[b].y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const currentId = state.scene === "village" ? "vila" : state.scene === "region" ? "floresta" : "arena";
  for (const region of WORLD_REGIONS) {
    const isCurrent = region.id === currentId;
    const isHome = region.faction && region.faction === state.factionId;
    const locked = region.unlock !== "aberta";
    ctx.fillStyle = isCurrent ? "#e8b84b" : locked ? "rgba(120,105,80,0.55)" : "#fff7e0";
    ctx.beginPath();
    ctx.arc(region.x, region.y, isCurrent ? 17 : 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#8a7355";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#4b3a28";
    ctx.font = "900 15px system-ui";
    ctx.fillText(region.label, region.x, region.y - 24);
    ctx.font = "700 12px system-ui";
    ctx.fillStyle = isCurrent ? "#92600a" : "#7c6a4f";
    ctx.fillText(isCurrent ? "▼ tu estás aqui" : isHome ? "tua facção" : locked ? `🔒 ${region.unlock}` : "aberta",
      region.x, region.y + 32);
  }
}

function drawMinimap() {
  if (state.scene !== "region") return;
  const box = { x: W - 176, y: 86, w: 156, h: 88 };
  ctx.fillStyle = "rgba(10,13,22,0.72)";
  roundRect(box.x, box.y, box.w, box.h, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.25)";
  ctx.lineWidth = 1;
  ctx.stroke();
  const px = (x) => box.x + (x / REGION.w) * box.w;
  const py = (y) => box.y + (y / REGION.h) * box.h;
  ctx.fillStyle = "#a68a64";
  ctx.fillRect(px(REGION.w / 2 - 64), box.y, (128 / REGION.w) * box.w, box.h);
  ctx.font = "12px system-ui";
  ctx.textAlign = "center";
  ctx.fillText("⚔️", px(REGION.arenaGate.x), py(REGION.arenaGate.y) + 4);
  ctx.fillText("🏠", px(REGION.villageGate.x), py(REGION.villageGate.y) + 4);
  ctx.fillText("🏕️", px(REGION.camp.x), py(REGION.camp.y) + 4);
  for (const enemy of aliveEnemies()) {
    ctx.fillStyle = "#ff7b7b";
    ctx.beginPath();
    ctx.arc(px(enemy.x), py(enemy.y), 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const main = mainCharacter();
  if (main) {
    ctx.fillStyle = "#e8b84b";
    ctx.beginPath();
    ctx.arc(px(main.x), py(main.y), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.stroke();
  }
}


// Quem está selecionado ao segurar LB/LT (ou 1/2 no teclado)?
function selectedCompanionIndex() {
  if (state.party.length < 2) return 0;
  const pad = navigator.getGamepads?.()[0];
  const padPressed = (index) => {
    const button = pad?.buttons[index];
    return Boolean(button && (button.pressed || button.value > 0.45));
  };
  if (input.keys.has(settings.keys.mod1) || padPressed(settings.pad.mod1)) return 1;
  if (input.keys.has(settings.keys.mod2) || padPressed(settings.pad.mod2)) return 2;
  return 0;
}

function drawSelectedCompanionPanel() {
  const index = selectedCompanionIndex();
  if (!index || !state.party[index]) return;
  const member = state.party[index];
  const data = CLASSES[member.classId];
  const modLabel = currentInputKind() === "keyboard" ? settings.keys[index === 1 ? "mod1" : "mod2"].toUpperCase()
    : PAD_NAMES[settings.pad[index === 1 ? "mod1" : "mod2"]];
  const skillLabels = data.skills.map((skillId, skillIndex) => {
    const skill = SKILLS[skillId];
    const button = currentInputKind() === "keyboard"
      ? settings.keys[skillIndex === 0 ? "skill1" : "skill2"].toUpperCase()
      : PAD_NAMES[settings.pad[skillIndex === 0 ? "skill1" : "skill2"]];
    const cd = member.skillCooldowns[skillIndex];
    const status = cd > 0 ? `⏳${cd.toFixed(1)}s` : member.mana < skill.mana ? "sem mana" : "pronta";
    return { skill, button, status, ready: cd <= 0 && member.mana >= skill.mana };
  });
  const panel = { x: W / 2 - 270, y: H - 168, w: 540, h: 92 };
  ctx.fillStyle = "rgba(38,28,64,0.94)";
  roundRect(panel.x, panel.y, panel.w, panel.h, 18);
  ctx.fill();
  ctx.strokeStyle = "#b07fe8";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#e5d4ff";
  ctx.font = "900 20px system-ui";
  ctx.fillText(`${modLabel} segurado · ${FACTIONS[member.factionId].icon} ${member.name} — ${data.icon} ${data.label} Nv.${member.level}`,
    W / 2, panel.y + 30);
  skillLabels.forEach(({ skill, button, status, ready }, i) => {
    const x = panel.x + 22 + i * 262;
    ctx.fillStyle = ready ? "rgba(105,219,124,0.18)" : "rgba(255,255,255,0.07)";
    roundRect(x, panel.y + 42, 250, 40, 12);
    ctx.fill();
    ctx.strokeStyle = ready ? "#69db7c" : "rgba(255,255,255,0.25)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "900 16px system-ui";
    ctx.fillText(`${button} · ${skill.icon} ${skill.name}`, x + 125, panel.y + 60);
    ctx.font = "700 13px system-ui";
    ctx.fillStyle = ready ? "#8ee6a0" : "#ffb3b3";
    ctx.fillText(`${skill.mana} mana · ${status}`, x + 125, panel.y + 77);
  });
}


function drawHud() {
  if (!state.party.length) return;

  // Cartões do trio no topo.
  state.party.forEach((member, index) => {
    const x = 18 + index * 218;
    const y = 14;
    const isSelected = index === selectedCompanionIndex() && index !== 0;
    ctx.fillStyle = member.role === "main" ? "rgba(74,61,28,0.92)"
      : isSelected ? "rgba(58,38,92,0.95)" : "rgba(10,13,22,0.78)";
    roundRect(x, y, 204, 58, 14);
    ctx.fill();
    ctx.strokeStyle = member.role === "main" ? "#e8b84b" : isSelected ? "#b07fe8" : "rgba(255,255,255,0.2)";
    ctx.lineWidth = isSelected ? 3 : 1;
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = "800 14px system-ui";
    ctx.fillStyle = "#fff";
    const prefix = index === 0 ? "▼ VOCÊ" : `LB/LT ${index}`;
    ctx.fillText(`${FACTIONS[member.factionId].icon} ${member.name} Nv.${member.level} · ${prefix}`, x + 10, y + 20);
    drawBar(x + 10, y + 27, 126, 9, Math.max(0, member.hp), member.maxHp, "#69db7c");
    drawBar(x + 10, y + 40, 126, 7, member.mana, member.maxMana, "#74c0fc");
    ctx.font = "700 12px system-ui";
    ctx.fillStyle = "#d8d3c3";
    ctx.fillText(`${Math.ceil(member.hp)}/${member.maxHp}`, x + 143, y + 36);
  });

  const bossBar = state.enemies.find((e) => e.type === "boss" && e.hp > 0);
  if (bossBar && state.scene === "arena") {
    const barW = 620;
    const barX = (W - barW) / 2;
    const barY = 116;
    ctx.fillStyle = "rgba(10,13,22,0.82)";
    roundRect(barX - 12, barY - 30, barW + 24, 58, 14);
    ctx.fill();
    ctx.strokeStyle = bossBar.bossPhase === 2 ? "#ff7b7b" : "rgba(255,255,255,0.25)";
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.font = "900 17px system-ui";
    ctx.fillStyle = bossBar.bossPhase === 2 ? "#ff7b7b" : "#fff";
    ctx.fillText(`👹 ${bossBar.name}${bossBar.bossPhase === 2 ? " — FASE 2" : ""}${state.time < bossBar.tiredUntil ? " · 💨 cansado!" : ""}`, W / 2, barY - 8);
    drawBar(barX, barY, barW, 14, Math.max(0, bossBar.hp), bossBar.maxHp, bossBar.bossPhase === 2 ? "#ff7b7b" : "#d95d5d");
  }

  const main = mainCharacter();
  ctx.textAlign = "right";
  ctx.font = "800 16px system-ui";
  ctx.fillStyle = "#fff";
  ctx.fillText(state.scene === "village"
    ? `🪙 ${state.gold} · 🧪 ${state.potions} · 🔷 ${state.manaPotions} · ${reputationRank().label} · trio ${state.party.length}/3`
    : `Onda ${Math.max(1, state.wave)}/3 · ${"❤️".repeat(state.hearts)} · 🪙 ${state.gold} · 🧪 ${state.potions} · 🔷 ${state.manaPotions}`, W - 20, 28);
  drawBar(W - 220, 38, 200, 10, main.stamina, 100, "#e8b84b");
  ctx.font = "700 12px system-ui";
  ctx.fillText("stamina", W - 20, 63);

  // Só os dois poderes do general, no ladinho direito.
  // Somem ao dar foco num companheiro (LB/LT segurado ou mira de skill dele).
  const companionFocused = selectedCompanionIndex() !== 0
    || (state.focus && state.focus.memberIndex !== 0);
  if (!companionFocused && main) {
    const labels = skillInputLabels();
    CLASSES[main.classId].skills.forEach((skillId, skillIndex) => {
      const skill = SKILLS[skillId];
      const x = W - 92;
      const y = H / 2 - 76 + skillIndex * 82;
      const cooldown = main.skillCooldowns[skillIndex];
      const ready = cooldown <= 0 && main.mana >= skill.mana;
      ctx.fillStyle = ready ? "rgba(20,28,44,0.92)" : "rgba(35,38,48,0.88)";
      roundRect(x, y, 76, 72, 16);
      ctx.fill();
      ctx.strokeStyle = ready ? skill.color : "rgba(255,255,255,0.22)";
      ctx.lineWidth = ready ? 3 : 2;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.font = "26px system-ui";
      ctx.fillText(skill.icon, x + 38, y + 32);
      ctx.font = "800 11px system-ui";
      ctx.fillStyle = "#fff";
      ctx.fillText(`${labels[skillIndex]} ${skill.short}`, x + 38, y + 52);
      ctx.font = "700 10px system-ui";
      ctx.fillStyle = cooldown > 0 ? "#ffb3b3" : "#b9b4a7";
      ctx.fillText(cooldown > 0 ? `${cooldown.toFixed(1)}s` : `${skill.mana} mana`, x + 38, y + 66);
    });
  }

  if (state.mode === "village") {
    ctx.textAlign = "center";
    ctx.font = "900 21px system-ui";
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "rgba(0,0,0,0.75)";
    ctx.lineWidth = 5;
    const objective = state.party.length < 3
      ? `Contrata ${3 - state.party.length} guerreiro(s) na praça — ${currentInputKind() === "touch" ? "✋ Usar" : currentInputKind() === "gamepad" ? "➡️" : inputLabel("interact")} perto deles`
      : `Trio pronto: arena ${CONTRACTS[state.contractTier].label} · ameaça +${state.contractsWon * 10}%`;
    ctx.strokeText(objective, W / 2, 112);
    ctx.fillText(objective, W / 2, 112);
  }

  if (state.mode === "prep") {
    ctx.textAlign = "center";
    ctx.font = "900 25px system-ui";
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "rgba(0,0,0,0.75)";
    ctx.lineWidth = 5;
    const touch = document.body.classList.contains("touch");
    const startBtn = currentInputKind() === "gamepad" ? inputLabel("jump") : "Enter";
    const text = touch
      ? `Toque em Leve para a onda ${state.wave + 1}`
      : state.wave === 0 ? `${startBtn} para começar a onda 1` : `${startBtn} para onda ${state.wave + 1}`;
    ctx.strokeText(text, W / 2, 112);
    ctx.fillText(text, W / 2, 112);
  }

  if (state.mode === "victory") {
    ctx.fillStyle = "rgba(8,10,16,0.55)";
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.font = "900 54px system-ui";
    ctx.fillStyle = "#e8b84b";
    ctx.fillText("🏆 VITÓRIA DO TRIO", W / 2, H / 2 - 12);
    ctx.font = "700 20px system-ui";
    ctx.fillStyle = "#fff";
    ctx.fillText("Aperte R para recarregar e testar outra classe.", W / 2, H / 2 + 30);
  }

  if (state.paused && document.getElementById("settings").classList.contains("hidden")) {
    ctx.fillStyle = "rgba(8,10,16,0.68)";
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.font = "900 44px system-ui";
    ctx.fillStyle = "#fff";
    ctx.fillText("⏸️ PAUSADO", W / 2, H / 2 - 92);
    ["▶ Continuar", "⚙️ Controles", "🏠 Menu principal"].forEach((label, i) => {
      const y = H / 2 - 36 + i * 56;
      const selected = i === state.pauseIndex;
      ctx.fillStyle = selected ? "rgba(232,184,75,0.92)" : "rgba(20,28,44,0.9)";
      roundRect(W / 2 - 170, y - 34, 340, 48, 16);
      ctx.fill();
      ctx.font = "900 21px system-ui";
      ctx.fillStyle = selected ? "#241a05" : "#fff";
      ctx.fillText(label, W / 2, y);
    });
    ctx.font = "700 14px system-ui";
    ctx.fillStyle = "#d8d3c3";
    ctx.fillText("D-pad/analógico escolhe · A confirma · B/Start volta", W / 2, H / 2 + 142);
  }
}

function updateCamera() {
  const main = mainCharacter();
  if (state.scene === "region" && main) {
    state.camera.x = clamp(main.x - W / 2, 0, REGION.w - W);
    state.camera.y = clamp(main.y - H / 2, 0, REGION.h - H);
  } else {
    state.camera.x = 0;
    state.camera.y = 0;
  }
}

function draw() {
  updateCamera();
  ctx.save();
  ctx.translate(-state.camera.x, -state.camera.y);
  if (state.shake > 0) {
    ctx.translate(rand(-state.shake, state.shake), rand(-state.shake, state.shake));
    state.shake *= 0.86;
    if (state.shake < 0.2) state.shake = 0;
  }

  if (state.scene === "village") drawVillage();
  else if (state.scene === "region") {
    drawRegion();
    drawZonesAndTelegraphs();
  } else {
    drawArena();
    drawZonesAndTelegraphs();
    drawNpc();
  }
  drawEffects();

  const drawables = [
    ...state.party.map((entity) => ({ entity, enemy: false })),
    ...state.enemies.filter((entity) => entity.hp > 0).map((entity) => ({ entity, enemy: true })),
  ].sort((a, b) => a.entity.y - b.entity.y);
  for (const item of drawables) drawCharacter(item.entity, item.enemy);

  for (const corpse of state.dying) {
    const progress = corpse.t / 0.9;
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.translate(corpse.x, corpse.y + progress * 14);
    ctx.rotate(progress * 1.35); // cai de lado
    const shrink = 1 - progress * 0.45;
    ctx.fillStyle = corpse.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, corpse.radius * shrink, corpse.radius * 0.82 * shrink, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.4)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = `${Math.round(corpse.radius * 1.1)}px system-ui`;
    ctx.textAlign = "center";
    ctx.fillText("💀", 0, -corpse.radius * 0.7);
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  for (const projectile of state.projectiles) {
    ctx.fillStyle = projectile.color;
    ctx.beginPath();
    ctx.arc(projectile.x, projectile.y, projectile.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.stroke();
  }

  for (const particle of state.particles) {
    ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = "center";
  for (const floater of state.floaters) {
    ctx.font = `900 ${floater.size || 15}px system-ui`;
    ctx.globalAlpha = clamp(floater.life, 0, 1);
    ctx.strokeStyle = "rgba(0,0,0,0.75)";
    ctx.lineWidth = 4;
    ctx.strokeText(floater.text, floater.x, floater.y);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  drawHud();
  drawSelectedCompanionPanel();
  drawMinimap();
  if (state.mapOpen) drawWorldMap();
}

// ---------- loop principal ----------
let lastTimestamp = performance.now();
function frame(timestamp) {
  const realDt = clamp((timestamp - lastTimestamp) / 1000, 0, 0.033);
  lastTimestamp = timestamp;
  pollGamepad();

  if (!state.paused && state.mode !== "menu") {
    if (state.hitstop > 0) state.hitstop -= realDt;
    const slowmo = state.focus || selectedCompanionIndex() !== 0;
    const dt = realDt * (slowmo ? CONFIG.focusTimeScale : 1) * (state.hitstop > 0 ? 0.12 : 1);
    state.time += dt;
    updateTimers(dt);
    // Segurando LB/LT, o general também entra no slowmo.
    updatePlayer(selectedCompanionIndex() !== 0 ? dt : realDt);
    updateCompanions(dt);
    updateEnemies(dt);
    updateProjectiles(dt);
    updateZones(dt);
    updateParticles(realDt);
    hideToastIfExpired();
  }

  refreshTouchButtons();
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
