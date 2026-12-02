import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CONFIG_FILE_PATH = path.resolve(__dirname, 'admin-config.json');

export const BUILTIN_SCENARIO_IDS = [
  { id: 'scenario-blood-eclipse', name: 'Blood Moon Eclipse', code: 'S-01' },
  { id: 'scenario-void-fracture', name: 'Abyssal Dimension Tear', code: 'S-02' },
  { id: 'scenario-cataclysm-flare', name: 'Starfall Cataclysm', code: 'S-03' },
  { id: 'scenario-glacial-stasis', name: 'Zero-Kelvin Stasis', code: 'S-04' },
  { id: 'scenario-constellation-tribunal', name: 'Constellation Tribunal', code: 'S-05' },
];

export const MONSTER_IDS = [
  { id: 'mon-bogmaw-stalker', name: 'Bogmaw Stalker (Common)' },
  { id: 'mon-tide-kraken', name: 'Tidebound Kraken (Rare)' },
  { id: 'mon-rift-chimera', name: 'Riftblade Chimera (Epic)' },
  { id: 'mon-sovereign-lich', name: 'Sovereign Lich (Legendary · ??)' },
  { id: 'mon-calamity-wyrm', name: 'Calamity Black Wyrm (Mythic · ??)' },
];

export function getDefaultGameConfigState() {
  return {
    version: 1,
    ui: {
      appTitle: 'THE TIDE',
      primaryAccent: '#38bdf8',
      themePreset: 'abyss',
      cardGlowIntensity: 1,
      activeEventBanner: '',
      findMatchLabel: 'FIND MATCH',
      pvmHuntLabel: 'PVM HUNT',
      globalArenaOverrideId: null,
    },
    engine: {
      baseHp: 0,
      hpPerVit: 1,
      strAttackFactor: 0.14,
      agiSwiftAttackFactor: 0.06,
      agiDodgePerPoint: 0.008,
      wisSkillPotencyPerPoint: 0.025,
      vitGuardArmorFactor: 0.12,
      chaGuardFactor: 0.1,
      chaCounterFactor: 0.08,
      lukCritPerPoint: 0.012,
      lukCritMultiplier: 1.5,
      fleeBaseChance: 0.32,
      fleeAgiFactor: 0.022,
      fleeLukFactor: 0.012,
      fleeChaFactor: 0.01,
      xpPerLevel: 100,
      statPointsPerLevel: 5,
      skillXpPerUse: 35,
      skillXpPerBattle: 25,
      skillXpPerLevel: 100,
      marketFeeRate: 0.05,
      coinRewardMultiplier: 1,
      xpRewardMultiplier: 1,
      customStatPool: 78,
    },
    customScenarios: [],
    customCategories: [],
    customSkillCards: [],
    pendingForcedScenarioId: null,
    forcedMonsterId: null,
    recentBroadcasts: [],
    botLogs: [],
  };
}

let state = loadStateFromDisk();

function loadStateFromDisk() {
  const defaults = getDefaultGameConfigState();
  try {
    if (!fs.existsSync(CONFIG_FILE_PATH)) {
      return defaults;
    }
    const raw = fs.readFileSync(CONFIG_FILE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    const mergedEngine = { ...defaults.engine, ...(parsed.engine || {}) };
    if (mergedEngine.baseHp === 40 && mergedEngine.hpPerVit === 3) {
      mergedEngine.baseHp = 0;
      mergedEngine.hpPerVit = 1;
      mergedEngine.strAttackFactor = 0.14;
      mergedEngine.agiSwiftAttackFactor = 0.06;
      mergedEngine.vitGuardArmorFactor = 0.12;
      mergedEngine.chaGuardFactor = 0.1;
      mergedEngine.chaCounterFactor = 0.08;
    }
    return {
      ...defaults,
      ...parsed,
      ui: { ...defaults.ui, ...(parsed.ui || {}) },
      engine: mergedEngine,
      customScenarios: Array.isArray(parsed.customScenarios)
        ? parsed.customScenarios
        : [],
      customCategories: Array.isArray(parsed.customCategories)
        ? parsed.customCategories
        : [],
      customSkillCards: Array.isArray(parsed.customSkillCards)
        ? parsed.customSkillCards
        : [],
      recentBroadcasts: Array.isArray(parsed.recentBroadcasts)
        ? parsed.recentBroadcasts
        : [],
      botLogs: Array.isArray(parsed.botLogs) ? parsed.botLogs : [],
    };
  } catch {
    return defaults;
  }
}

function saveStateToDisk() {
  try {
    fs.writeFileSync(CONFIG_FILE_PATH, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // Ignore disk write issues in read-only environments
  }
}

function bumpVersion() {
  state.version = (Number(state.version) || 1) + 1;
  saveStateToDisk();
}

export function getPublicGameConfig() {
  return {
    version: state.version,
    ui: state.ui,
    engine: state.engine,
    customScenarios: state.customScenarios,
    customCategories: state.customCategories,
    customSkillCards: state.customSkillCards,
    pendingForcedScenarioId: state.pendingForcedScenarioId,
    forcedMonsterId: state.forcedMonsterId,
    recentBroadcasts: state.recentBroadcasts,
  };
}

export function getFullAdminState() {
  return {
    ...getPublicGameConfig(),
    botLogs: state.botLogs,
    builtinScenarios: BUILTIN_SCENARIO_IDS,
    monsters: MONSTER_IDS,
  };
}

export function appendBotLog(source, command, reply) {
  state.botLogs = [
    {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      source,
      command,
      reply,
      at: new Date().toISOString(),
    },
    ...state.botLogs,
  ].slice(0, 40);
  saveStateToDisk();
}

const VALID_THEME_PRESETS = new Set(['abyss', 'crimson', 'cyber', 'solar']);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function updateUiConfig(patch) {
  if (!patch || typeof patch !== 'object') return state.ui;
  const next = { ...state.ui };

  if (typeof patch.appTitle === 'string' && patch.appTitle.trim()) {
    next.appTitle = patch.appTitle.trim().slice(0, 32);
  }
  if (typeof patch.primaryAccent === 'string' && HEX_COLOR_RE.test(patch.primaryAccent.trim())) {
    next.primaryAccent = patch.primaryAccent.trim();
  }
  if (typeof patch.themePreset === 'string' && VALID_THEME_PRESETS.has(patch.themePreset)) {
    next.themePreset = patch.themePreset;
  }
  if (patch.cardGlowIntensity !== undefined) {
    const val = Number(patch.cardGlowIntensity);
    if (Number.isFinite(val)) {
      next.cardGlowIntensity = Math.max(0.2, Math.min(2.5, Number(val.toFixed(2))));
    }
  }
  if (typeof patch.activeEventBanner === 'string') {
    next.activeEventBanner = patch.activeEventBanner.trim().slice(0, 120);
  }
  if (typeof patch.findMatchLabel === 'string' && patch.findMatchLabel.trim()) {
    next.findMatchLabel = patch.findMatchLabel.trim().slice(0, 24);
  }
  if (typeof patch.pvmHuntLabel === 'string' && patch.pvmHuntLabel.trim()) {
    next.pvmHuntLabel = patch.pvmHuntLabel.trim().slice(0, 24);
  }
  if (patch.globalArenaOverrideId === null || patch.globalArenaOverrideId === '') {
    next.globalArenaOverrideId = null;
  } else if (typeof patch.globalArenaOverrideId === 'string') {
    next.globalArenaOverrideId = patch.globalArenaOverrideId.trim().slice(0, 64);
  }

  state.ui = next;
  bumpVersion();
  return state.ui;
}

const ENGINE_BOUNDS = {
  baseHp: [0, 500],
  hpPerVit: [0.5, 20],
  strAttackFactor: [0.05, 5],
  agiSwiftAttackFactor: [0, 3],
  agiDodgePerPoint: [0, 0.05],
  wisSkillPotencyPerPoint: [0, 0.25],
  vitGuardArmorFactor: [0, 3],
  chaGuardFactor: [0, 3],
  chaCounterFactor: [0, 2],
  lukCritPerPoint: [0, 0.05],
  lukCritMultiplier: [1.1, 4],
  fleeBaseChance: [0.05, 0.9],
  fleeAgiFactor: [0, 0.1],
  fleeLukFactor: [0, 0.1],
  fleeChaFactor: [0, 0.1],
  xpPerLevel: [20, 2000],
  statPointsPerLevel: [1, 30],
  skillXpPerUse: [5, 200],
  skillXpPerBattle: [5, 200],
  skillXpPerLevel: [20, 1000],
  marketFeeRate: [0, 0.5],
  coinRewardMultiplier: [0.25, 10],
  xpRewardMultiplier: [0.25, 10],
  customStatPool: [20, 300],
};

export function updateEngineConfig(patch) {
  if (!patch || typeof patch !== 'object') return state.engine;
  const next = { ...state.engine };
  for (const [key, bounds] of Object.entries(ENGINE_BOUNDS)) {
    if (patch[key] !== undefined) {
      const num = Number(patch[key]);
      if (Number.isFinite(num)) {
        const clamped = Math.max(bounds[0], Math.min(bounds[1], num));
        next[key] = Number(clamped.toFixed(4));
      }
    }
  }
  state.engine = next;
  bumpVersion();
  return state.engine;
}

const SAFE_ARENA_IMAGES = {
  crimson: '/src/assets/images/arena_scenario_crimson_rift_1796183377198.jpg',
  mist: '/src/assets/images/arena_omen_abyssal_mist_1796183378209.jpg',
  stone: '/assets/aistudio/Top-down_view_of_an_ancient_dark_stone_arena_table_cracked_o_f9c9472d.jpg',
  astral: '/assets/aistudio/A_vibrant_abstract_background_for_a_mobile_card_game_UI_smoo_c0cb7a0c.jpg',
};

const VALID_MOTIFS = new Set([
  'blood-moon',
  'void-tear',
  'starfall',
  'glacial-rift',
  'astral-eye',
  'mire-roots',
  'kraken-tentacles',
  'chimera-claws',
  'lich-crown',
  'wyrm-wings',
]);

export function addCustomScenario(input) {
  const name = String(input?.name || '').trim().slice(0, 48);
  if (!name) {
    return { ok: false, error: 'Scenario name is required.' };
  }
  const subtitle =
    String(input?.subtitle || '').trim().slice(0, 96) ||
    'God-Tier Anomaly injected by Star Stream Administrator';
  const accentColor = HEX_COLOR_RE.test(String(input?.accentColor || '').trim())
    ? String(input.accentColor).trim()
    : '#f43f5e';
  const motif = VALID_MOTIFS.has(input?.omenMotif)
    ? input.omenMotif
    : 'void-tear';
  const damageMultiplier = Math.max(
    0.5,
    Math.min(2.5, Number(input?.damageMultiplier) || 1.25)
  );
  const xpBonusMultiplier = Math.max(
    1,
    Math.min(5, Number(input?.xpBonusMultiplier) || 1.35)
  );
  const imageChoice = SAFE_ARENA_IMAGES[input?.imageKey] || SAFE_ARENA_IMAGES.crimson;

  const id = `scenario-admin-${Date.now()}`;
  const scenarioCount = state.customScenarios.length + 6;
  const newScenario = {
    id,
    kind: 'scenario',
    scenarioCode: `ADMIN SCENARIO // S-${String(scenarioCount).padStart(2, '0')}`,
    name,
    subtitle,
    imageUrl: imageChoice,
    filterCss: 'brightness(0.84) contrast(1.28) saturate(1.35)',
    tintGradient: `radial-gradient(circle at 50% 30%, ${accentColor}55 0%, rgba(0,0,0,0.62) 100%)`,
    vignetteGradient:
      'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.06) 10%, rgba(0,0,0,0.72) 64%, rgba(0,0,0,0.96) 100%)',
    accentColor,
    omenMotif: motif,
    damageMultiplier,
    xpBonusMultiplier,
    createdByAdmin: true,
  };

  state.customScenarios = [newScenario, ...state.customScenarios];
  bumpVersion();
  return { ok: true, scenario: newScenario };
}

export function deleteCustomScenario(scenarioId) {
  const before = state.customScenarios.length;
  state.customScenarios = state.customScenarios.filter((s) => s.id !== scenarioId);
  if (state.pendingForcedScenarioId === scenarioId) {
    state.pendingForcedScenarioId = null;
  }
  if (state.ui.globalArenaOverrideId === scenarioId) {
    state.ui.globalArenaOverrideId = null;
  }
  if (state.customScenarios.length !== before) {
    bumpVersion();
    return true;
  }
  return false;
}

export function triggerScenarioByIdOrName(query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return { ok: false, error: 'Provide a scenario ID or name.' };

  const allScenarios = [
    ...BUILTIN_SCENARIO_IDS.map((s) => ({ ...s })),
    ...state.customScenarios,
  ];
  const match = allScenarios.find(
    (s) =>
      s.id.toLowerCase() === q ||
      s.name.toLowerCase().includes(q) ||
      (s.code && s.code.toLowerCase() === q)
  );
  if (!match) {
    return { ok: false, error: `No scenario matching "${query}" found.` };
  }

  state.pendingForcedScenarioId = match.id;
  bumpVersion();
  return { ok: true, scenarioId: match.id, scenarioName: match.name };
}

export function acknowledgeForcedScenario(scenarioId) {
  if (
    !scenarioId ||
    state.pendingForcedScenarioId === scenarioId
  ) {
    state.pendingForcedScenarioId = null;
    bumpVersion();
  }
  return getPublicGameConfig();
}

export function setForcedMonster(monsterId) {
  if (!monsterId || monsterId === 'random' || monsterId === 'auto') {
    state.forcedMonsterId = null;
    bumpVersion();
    return { ok: true, forcedMonsterId: null };
  }
  const found = MONSTER_IDS.find(
    (m) => m.id === monsterId || m.name.toLowerCase().includes(String(monsterId).toLowerCase())
  );
  if (!found) {
    return { ok: false, error: `Unknown monster "${monsterId}".` };
  }
  state.forcedMonsterId = found.id;
  bumpVersion();
  return { ok: true, forcedMonsterId: found.id, name: found.name };
}

export function pushAdminBroadcast(message) {
  const clean = String(message || '').trim().slice(0, 140);
  if (!clean) return { ok: false, error: 'Broadcast message cannot be empty.' };
  const entry = {
    id: `bc-${Date.now()}`,
    message: clean,
    sentAt: new Date().toISOString(),
  };
  state.recentBroadcasts = [entry, ...state.recentBroadcasts].slice(0, 12);
  state.ui.activeEventBanner = clean.slice(0, 120);
  bumpVersion();
  return { ok: true, broadcast: entry };
}

const VALID_SKILL_TYPES = new Set(['attack', 'guard', 'utility']);
const VALID_RARITIES = new Set(['Common', 'Rare', 'Epic', 'Mythic']);
const VALID_CURSE_IDS = new Set(['blood_pact', 'abyssal_reflect', 'soul_siphon', 'void_gamble']);
const BUILTIN_CATEGORIES = new Set(['attack', 'guard', 'utility', 'cursed', 'monster']);

function sanitizeSkillImageUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return undefined;
  if (s.startsWith('data:image/') && s.length <= 2_500_000) return s;
  if (/^https?:\/\//i.test(s) || s.startsWith('/')) return s.slice(0, 512);
  return undefined;
}

export function addCustomCategory(input) {
  const name = String(input?.name || '').trim().slice(0, 32);
  if (!name) {
    return { ok: false, error: 'Category name is required.' };
  }
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `cat-${Date.now()}`;
  const existing = state.customCategories.find(
    (c) => c.name.toLowerCase() === name.toLowerCase() || c.slug === slug
  );
  if (existing) {
    return { ok: false, error: `Category "${existing.name}" already exists.` };
  }
  const accentColor = HEX_COLOR_RE.test(String(input?.accentColor || '').trim())
    ? String(input.accentColor).trim()
    : '#a855f7';
  const description = String(input?.description || '').trim().slice(0, 120);
  const category = {
    id: `cat-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name,
    slug,
    accentColor,
    description: description || `${name} class skill discipline`,
  };
  state.customCategories = [category, ...state.customCategories];
  bumpVersion();
  return { ok: true, category };
}

export function deleteCustomCategory(categoryId) {
  const before = state.customCategories.length;
  state.customCategories = state.customCategories.filter((c) => c.id !== categoryId);
  if (state.customCategories.length !== before) {
    bumpVersion();
    return true;
  }
  return false;
}

export function addCustomSkillCard(input) {
  const name = String(input?.name || '').trim().slice(0, 42);
  if (!name) {
    return { ok: false, error: 'Skill card name is required.' };
  }
  const rawType = String(input?.type || 'attack').toLowerCase().trim();
  const type = VALID_SKILL_TYPES.has(rawType) ? rawType : 'attack';

  const rawRarityInput = String(input?.rarity || 'Rare').trim();
  const normalizedRarity = rawRarityInput.charAt(0).toUpperCase() + rawRarityInput.slice(1).toLowerCase();
  const rarity = VALID_RARITIES.has(normalizedRarity) ? normalizedRarity : 'Rare';

  const cost = Math.max(1, Math.min(5, Math.round(Number(input?.cost) || 1)));
  const bonusVal = Math.max(1, Math.min(40, Math.round(Number(input?.bonusValue ?? input?.bonusDamage ?? input?.bonusBlock) || 5)));
  const isCursed = Boolean(input?.isCursed) || String(input?.category || '').trim().toLowerCase() === 'cursed';
  const category = String(input?.category || '').trim().slice(0, 32) || (isCursed ? 'Cursed' : type.charAt(0).toUpperCase() + type.slice(1));

  if (
    category &&
    !BUILTIN_CATEGORIES.has(category.toLowerCase()) &&
    !state.customCategories.some((c) => c.name.toLowerCase() === category.toLowerCase())
  ) {
    addCustomCategory({ name: category, accentColor: '#38bdf8' });
  }

  const effect =
    String(input?.effect || '').trim().slice(0, 64) ||
    (type === 'guard'
      ? `Block +${bonusVal} DMG`
      : type === 'utility'
        ? `+${bonusVal} Power boost`
        : `+${bonusVal} DMG next hit`);

  const buffDescription =
    String(input?.buffDescription || input?.lore || '').trim().slice(0, 260) ||
    `${effect}. Forged by Star Stream Admin for ${category} tactical loadouts.`;

  const cursePenaltyText = isCursed
    ? String(input?.cursePenaltyText || '').trim().slice(0, 120) ||
      '1-Use Per Battle · Drains 12% Max HP recoil upon cast'
    : undefined;

  const curseEffectId = isCursed
    ? VALID_CURSE_IDS.has(input?.curseEffectId)
      ? input.curseEffectId
      : 'blood_pact'
    : undefined;

  const imageUrl = sanitizeSkillImageUrl(input?.imageUrl);
  const autoGrantToPlayers = input?.autoGrantToPlayers !== false;

  const card = {
    id: `admin-skill-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name,
    category,
    type,
    rarity,
    cost,
    effect,
    buffDescription,
    lore: buffDescription,
    bonusDamage: type === 'guard' && !isCursed ? undefined : bonusVal,
    bonusBlock: type === 'guard' ? bonusVal : undefined,
    imageUrl,
    isCursed,
    cursePenaltyText,
    curseEffectId,
    autoGrantToPlayers,
    createdAt: new Date().toISOString(),
  };

  state.customSkillCards = [card, ...state.customSkillCards];
  bumpVersion();
  return { ok: true, card };
}

export function deleteCustomSkillCard(cardId) {
  const before = state.customSkillCards.length;
  state.customSkillCards = state.customSkillCards.filter((c) => c.id !== cardId);
  if (state.customSkillCards.length !== before) {
    bumpVersion();
    return true;
  }
  return false;
}

export function resetAllGodConfig() {
  const fresh = getDefaultGameConfigState();
  fresh.version = (Number(state.version) || 1) + 1;
  state = fresh;
  saveStateToDisk();
  return getPublicGameConfig();
}
