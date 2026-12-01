import {
  AtlasAccessory,
  AtlasBgTheme,
  AtlasColorPreset,
  AtlasEarStyle,
  AtlasParticleStyle,
  AtlasPersonality,
  CompanionPersona,
  MochiCustomizationConfig,
  MochiEnvironmentId,
  MochiFurPreset,
  MochiMood,
} from '../types/mochi.types';

export const MOCHI_SETTINGS_STORAGE_KEY = 'northstar_mochi_settings_v3';
export const MOCHI_SETTINGS_EVENT = 'northstar-mochi-settings-changed';

export const ATLAS_COLOR_PRESETS: AtlasColorPreset[] = [
  { id: 'classic', name: 'Classic Lavender', body: '#f3e8ff', glow: '#a855f7', ring: '#e9d5ff', star: '#ffffff' },
  { id: 'sakura', name: 'Sakura Blush', body: '#ffe4ef', glow: '#f472b6', ring: '#fbcfe8', star: '#fff1f2' },
  { id: 'cyber', name: 'Cyber Cyan', body: '#e0faff', glow: '#06b6d4', ring: '#67e8f9', star: '#a5f3fc' },
  { id: 'obsidian', name: 'Midnight Obsidian', body: '#272438', glow: '#8b5cf6', ring: '#c084fc', star: '#f5d0fe' },
  { id: 'golden', name: 'Golden Starlight', body: '#fef9c3', glow: '#f59e0b', ring: '#fde047', star: '#ffffff' },
  { id: 'matcha', name: 'Matcha Mint', body: '#dcfce7', glow: '#10b981', ring: '#6ee7b7', star: '#ecfdf5' },
  { id: 'sunset', name: 'Sunset Peach', body: '#ffedd5', glow: '#fb7185', ring: '#fdba74', star: '#fef3c7' },
  { id: 'holo', name: 'Holographic Pearl', body: '#f8fafc', glow: '#818cf8', ring: '#f0abfc', star: '#e0f2fe' },
];

export const ATLAS_EAR_STYLES: Array<{ id: AtlasEarStyle; label: string; icon: string }> = [
  { id: 'cat', label: 'Cat', icon: '🐱' },
  { id: 'bunny', label: 'Bunny', icon: '🐰' },
  { id: 'bear', label: 'Bear', icon: '🐻' },
  { id: 'halo', label: 'Halo', icon: '😇' },
  { id: 'horns', label: 'Horns', icon: '😈' },
  { id: 'antenna', label: 'Sci-Fi', icon: '📡' },
];

export const ATLAS_ACCESSORIES: Array<{ id: AtlasAccessory; label: string; icon: string }> = [
  { id: 'none', label: 'None', icon: '✨' },
  { id: 'crown', label: 'Crown', icon: '👑' },
  { id: 'shades', label: 'Shades', icon: '🕶️' },
  { id: 'wizard', label: 'Wizard', icon: '🧙' },
  { id: 'headphones', label: 'Audio', icon: '🎧' },
  { id: 'bowtie', label: 'Bowtie', icon: '🎀' },
  { id: 'hairpin', label: 'Star Pin', icon: '⭐' },
];

export const ATLAS_PARTICLE_STYLES: Array<{ id: AtlasParticleStyle; label: string }> = [
  { id: 'stardust', label: 'Stardust' },
  { id: 'hearts', label: 'Hearts' },
  { id: 'cyber', label: 'Cyber Bits' },
  { id: 'fireflies', label: 'Fireflies' },
  { id: 'snow', label: 'Snow / Petals' },
];

export const ATLAS_BG_THEMES: Array<{ id: AtlasBgTheme; label: string }> = [
  { id: 'workspace', label: 'Workspace Adaptive' },
  { id: 'cosmic', label: 'Deep Cosmic' },
  { id: 'nebula', label: 'Nebula Violet' },
  { id: 'aurora', label: 'Aurora Cyan' },
  { id: 'midnight', label: 'Midnight Minimal' },
  { id: 'frosted', label: 'Light Frosted' },
];

export const ATLAS_PERSONALITIES: Array<{ id: AtlasPersonality; label: string }> = [
  { id: 'playful', label: 'Playful Atlas (Warm & Expressive)' },
  { id: 'coding', label: 'Coding Copilot (Sharp & Helpful)' },
  { id: 'zen', label: 'Zen Mentor (Calm & Wise)' },
  { id: 'chaotic', label: 'Chaotic Spark (Hyper & Funny)' },
];

export const MOCHI_PRESETS: MochiFurPreset[] = [
  {
    name: 'Jellyfish Cloud',
    baseColor: '#8ec8fa',
    tipColor: '#f7faff',
    keyColor: '#ffffff',
    furLength: 0.3,
    furDensity: 0.88,
    roughness: 0.72,
    specular: 0.25,
    clumping: 0.42,
    curliness: 0.22,
  },
  {
    name: 'Sakura Mochi',
    baseColor: '#5e2bff',
    tipColor: '#ff9ec7',
    keyColor: '#fff7ed',
    furLength: 0.31,
    furDensity: 0.75,
    roughness: 0.77,
    specular: 0.24,
    clumping: 0.35,
    curliness: 0.23,
  },
  {
    name: 'Midnight Velvet',
    baseColor: '#131638',
    tipColor: '#67e8f9',
    keyColor: '#e0f2fe',
    furLength: 0.29,
    furDensity: 0.88,
    roughness: 0.72,
    specular: 0.34,
    clumping: 0.32,
    curliness: 0.18,
  },
  {
    name: 'Golden Fluff',
    baseColor: '#7c3f14',
    tipColor: '#fde68a',
    keyColor: '#fffbeb',
    furLength: 0.38,
    furDensity: 0.92,
    roughness: 0.77,
    specular: 0.24,
    clumping: 0.64,
    curliness: 0.58,
  },
  {
    name: 'Matcha Puff',
    baseColor: '#1e4631',
    tipColor: '#bbf7d0',
    keyColor: '#f0fdf4',
    furLength: 0.36,
    furDensity: 0.86,
    roughness: 0.77,
    specular: 0.24,
    clumping: 0.62,
    curliness: 0.72,
  },
  {
    name: 'Cyber Neon',
    baseColor: '#311068',
    tipColor: '#f472b6',
    keyColor: '#fae8ff',
    furLength: 0.34,
    furDensity: 0.88,
    roughness: 0.62,
    specular: 0.42,
    clumping: 0.42,
    curliness: 0.38,
  },
  {
    name: 'Arctic Cloud',
    baseColor: '#1d4ed8',
    tipColor: '#e0f2fe',
    keyColor: '#ffffff',
    furLength: 0.35,
    furDensity: 0.9,
    roughness: 0.82,
    specular: 0.28,
    clumping: 0.5,
    curliness: 0.44,
  },
];

export const MOCHI_ENVIRONMENTS: Array<{
  id: MochiEnvironmentId;
  name: string;
  subtitle: string;
}> = [
  { id: 'transparent', name: 'Clean Glass', subtitle: 'Matches Workspace UI' },
  { id: 'studio', name: 'Studio', subtitle: 'Black Cyclorama' },
  { id: 'meadow', name: 'Cloud Sky', subtitle: 'Blue Sky & Clouds' },
  { id: 'highrise', name: 'Cozy Desk', subtitle: 'Tilt-Shift Dusk' },
  { id: 'ar', name: 'AR View', subtitle: 'Live Camera' },
];

export const DEFAULT_MOCHI_CONFIG: MochiCustomizationConfig = {
  enabled: true,
  persona: 'atlas',
  presetName: MOCHI_PRESETS[0].name,
  baseColor: MOCHI_PRESETS[0].baseColor,
  tipColor: MOCHI_PRESETS[0].tipColor,
  keyColor: MOCHI_PRESETS[0].keyColor,
  furLength: MOCHI_PRESETS[0].furLength,
  furDensity: MOCHI_PRESETS[0].furDensity,
  curliness: MOCHI_PRESETS[0].curliness,
  clumping: MOCHI_PRESETS[0].clumping,
  roughness: MOCHI_PRESETS[0].roughness,
  specular: MOCHI_PRESETS[0].specular,
  windStrength: 0.85,
  lightAngle: -74,
  lightIntensity: 1.35,
  rimIntensity: 1.35,
  environment: 'transparent',
  gpuFurEnabled: false,
  reactionSensitivity: 1.0,
  voiceReactivity: true,
  atlasPresetName: ATLAS_COLOR_PRESETS[0].name,
  atlasBodyColor: ATLAS_COLOR_PRESETS[0].body,
  atlasGlowColor: ATLAS_COLOR_PRESETS[0].glow,
  atlasGloss: 1.0,
  atlasSquish: 1.0,
  atlasScale: 1.0,
  atlasEarStyle: 'cat',
  atlasAccessory: 'none',
  atlasRingEnabled: true,
  atlasRingDouble: false,
  atlasRingColor: ATLAS_COLOR_PRESETS[0].ring,
  atlasRingTilt: 22,
  atlasRingSpeed: 1.0,
  atlasRingThick: 1.0,
  atlasStarColor: ATLAS_COLOR_PRESETS[0].star,
  atlasParticleStyle: 'stardust',
  atlasParticleDensity: 60,
  atlasBgTheme: 'workspace',
  atlasPersonality: 'playful',
  atlasAnimSpeed: 1.0,
  atlasAutoAct: true,
  atlasSoundEnabled: true,
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function sanitizeHex(val: unknown, fallback: string): string {
  if (typeof val === 'string' && HEX_COLOR_RE.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

export function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

export function loadMochiConfig(): MochiCustomizationConfig {
  if (typeof window === 'undefined') return DEFAULT_MOCHI_CONFIG;
  try {
    const raw = window.localStorage.getItem(MOCHI_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_MOCHI_CONFIG;
    const parsed = JSON.parse(raw) as Partial<MochiCustomizationConfig>;
    const validEnvs = new Set<MochiEnvironmentId>([
      'transparent',
      'studio',
      'meadow',
      'highrise',
      'ar',
    ]);
    const validPersonas = new Set<CompanionPersona>(['atlas', 'mochi']);
    const validEars = new Set<AtlasEarStyle>(['cat', 'bunny', 'bear', 'halo', 'horns', 'antenna']);
    const validAccessories = new Set<AtlasAccessory>([
      'none',
      'crown',
      'shades',
      'wizard',
      'headphones',
      'bowtie',
      'hairpin',
    ]);
    const validParticles = new Set<AtlasParticleStyle>([
      'stardust',
      'hearts',
      'cyber',
      'fireflies',
      'snow',
    ]);
    const validBgThemes = new Set<AtlasBgTheme>([
      'workspace',
      'cosmic',
      'nebula',
      'aurora',
      'midnight',
      'frosted',
    ]);
    const validPersonalities = new Set<AtlasPersonality>([
      'playful',
      'coding',
      'zen',
      'chaotic',
    ]);
    return {
      enabled: parsed.enabled ?? DEFAULT_MOCHI_CONFIG.enabled,
      persona:
        parsed.persona && validPersonas.has(parsed.persona)
          ? parsed.persona
          : DEFAULT_MOCHI_CONFIG.persona,
      presetName:
        typeof parsed.presetName === 'string' && parsed.presetName.trim()
          ? parsed.presetName
          : 'Custom',
      baseColor: sanitizeHex(parsed.baseColor, DEFAULT_MOCHI_CONFIG.baseColor),
      tipColor: sanitizeHex(parsed.tipColor, DEFAULT_MOCHI_CONFIG.tipColor),
      keyColor: sanitizeHex(parsed.keyColor, DEFAULT_MOCHI_CONFIG.keyColor),
      furLength: clampNum(parsed.furLength, 0.14, 0.56, DEFAULT_MOCHI_CONFIG.furLength),
      furDensity: clampNum(parsed.furDensity, 0.15, 1.0, DEFAULT_MOCHI_CONFIG.furDensity),
      curliness: clampNum(parsed.curliness, 0.0, 1.0, DEFAULT_MOCHI_CONFIG.curliness),
      clumping: clampNum(parsed.clumping, 0.0, 1.0, DEFAULT_MOCHI_CONFIG.clumping),
      roughness: clampNum(parsed.roughness, 0.1, 0.98, DEFAULT_MOCHI_CONFIG.roughness),
      specular: clampNum(parsed.specular, 0.0, 0.85, DEFAULT_MOCHI_CONFIG.specular),
      windStrength: clampNum(parsed.windStrength, 0.0, 2.5, DEFAULT_MOCHI_CONFIG.windStrength),
      lightAngle: clampNum(parsed.lightAngle, -180, 180, DEFAULT_MOCHI_CONFIG.lightAngle),
      lightIntensity: clampNum(parsed.lightIntensity, 0.3, 2.5, DEFAULT_MOCHI_CONFIG.lightIntensity),
      rimIntensity: clampNum(parsed.rimIntensity, 0.0, 2.5, DEFAULT_MOCHI_CONFIG.rimIntensity),
      environment:
        parsed.environment && validEnvs.has(parsed.environment)
          ? parsed.environment
          : DEFAULT_MOCHI_CONFIG.environment,
      gpuFurEnabled:
        typeof parsed.gpuFurEnabled === 'boolean'
          ? parsed.gpuFurEnabled
          : DEFAULT_MOCHI_CONFIG.gpuFurEnabled,
      reactionSensitivity: clampNum(
        parsed.reactionSensitivity,
        0.4,
        2.0,
        DEFAULT_MOCHI_CONFIG.reactionSensitivity,
      ),
      voiceReactivity:
        typeof parsed.voiceReactivity === 'boolean'
          ? parsed.voiceReactivity
          : DEFAULT_MOCHI_CONFIG.voiceReactivity,
      atlasPresetName:
        typeof parsed.atlasPresetName === 'string' && parsed.atlasPresetName.trim()
          ? parsed.atlasPresetName
          : DEFAULT_MOCHI_CONFIG.atlasPresetName,
      atlasBodyColor: sanitizeHex(parsed.atlasBodyColor, DEFAULT_MOCHI_CONFIG.atlasBodyColor),
      atlasGlowColor: sanitizeHex(parsed.atlasGlowColor, DEFAULT_MOCHI_CONFIG.atlasGlowColor),
      atlasGloss: clampNum(parsed.atlasGloss, 0.0, 1.0, DEFAULT_MOCHI_CONFIG.atlasGloss),
      atlasSquish: clampNum(parsed.atlasSquish, 0.4, 1.8, DEFAULT_MOCHI_CONFIG.atlasSquish),
      atlasScale: clampNum(parsed.atlasScale, 0.7, 1.35, DEFAULT_MOCHI_CONFIG.atlasScale),
      atlasEarStyle:
        parsed.atlasEarStyle && validEars.has(parsed.atlasEarStyle)
          ? parsed.atlasEarStyle
          : DEFAULT_MOCHI_CONFIG.atlasEarStyle,
      atlasAccessory:
        parsed.atlasAccessory && validAccessories.has(parsed.atlasAccessory)
          ? parsed.atlasAccessory
          : DEFAULT_MOCHI_CONFIG.atlasAccessory,
      atlasRingEnabled:
        typeof parsed.atlasRingEnabled === 'boolean'
          ? parsed.atlasRingEnabled
          : DEFAULT_MOCHI_CONFIG.atlasRingEnabled,
      atlasRingDouble:
        typeof parsed.atlasRingDouble === 'boolean'
          ? parsed.atlasRingDouble
          : DEFAULT_MOCHI_CONFIG.atlasRingDouble,
      atlasRingColor: sanitizeHex(parsed.atlasRingColor, DEFAULT_MOCHI_CONFIG.atlasRingColor),
      atlasRingTilt: clampNum(parsed.atlasRingTilt, -60, 60, DEFAULT_MOCHI_CONFIG.atlasRingTilt),
      atlasRingSpeed: clampNum(parsed.atlasRingSpeed, 0.0, 3.0, DEFAULT_MOCHI_CONFIG.atlasRingSpeed),
      atlasRingThick: clampNum(parsed.atlasRingThick, 0.4, 2.2, DEFAULT_MOCHI_CONFIG.atlasRingThick),
      atlasStarColor: sanitizeHex(parsed.atlasStarColor, DEFAULT_MOCHI_CONFIG.atlasStarColor),
      atlasParticleStyle:
        parsed.atlasParticleStyle && validParticles.has(parsed.atlasParticleStyle)
          ? parsed.atlasParticleStyle
          : DEFAULT_MOCHI_CONFIG.atlasParticleStyle,
      atlasParticleDensity: clampNum(
        parsed.atlasParticleDensity,
        10,
        120,
        DEFAULT_MOCHI_CONFIG.atlasParticleDensity,
      ),
      atlasBgTheme:
        parsed.atlasBgTheme && validBgThemes.has(parsed.atlasBgTheme)
          ? parsed.atlasBgTheme
          : DEFAULT_MOCHI_CONFIG.atlasBgTheme,
      atlasPersonality:
        parsed.atlasPersonality && validPersonalities.has(parsed.atlasPersonality)
          ? parsed.atlasPersonality
          : DEFAULT_MOCHI_CONFIG.atlasPersonality,
      atlasAnimSpeed: clampNum(parsed.atlasAnimSpeed, 0.5, 2.0, DEFAULT_MOCHI_CONFIG.atlasAnimSpeed),
      atlasAutoAct:
        typeof parsed.atlasAutoAct === 'boolean'
          ? parsed.atlasAutoAct
          : DEFAULT_MOCHI_CONFIG.atlasAutoAct,
      atlasSoundEnabled:
        typeof parsed.atlasSoundEnabled === 'boolean'
          ? parsed.atlasSoundEnabled
          : DEFAULT_MOCHI_CONFIG.atlasSoundEnabled,
    };
  } catch {
    return DEFAULT_MOCHI_CONFIG;
  }
}

export function saveMochiConfig(config: MochiCustomizationConfig): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(MOCHI_SETTINGS_STORAGE_KEY, JSON.stringify(config));
  window.dispatchEvent(
    new CustomEvent<MochiCustomizationConfig>(MOCHI_SETTINGS_EVENT, {
      detail: config,
    }),
  );
}

/**
 * Maps prompt / AI response cues to Mochi-Puff expressive animation mood.
 */
export function inferMochiMoodFromText(prompt: string, reply?: string): MochiMood {
  const combined = `${prompt} ${reply || ''}`.toLowerCase();
  if (/error|failed|unable|sorry|warning|missed|below 75|alert/.test(combined)) {
    return 'alert';
  }
  if (/congrats|great|awesome|ready|completed|yay|thanks|hello|hi\b/.test(combined)) {
    return 'happy';
  }
  if (/\?$|why|how|explain|unclear|confus/.test(combined) && !reply) {
    return 'confused';
  }
  return reply ? 'speaking' : 'thinking';
}
