import {
  MochiCustomizationConfig,
  MochiEnvironmentId,
  MochiFurPreset,
  MochiMood,
} from '../types/mochi.types';

export const MOCHI_SETTINGS_STORAGE_KEY = 'northstar_mochi_settings_v3';
export const MOCHI_SETTINGS_EVENT = 'northstar-mochi-settings-changed';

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
    return {
      enabled: parsed.enabled ?? DEFAULT_MOCHI_CONFIG.enabled,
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
