export type MochiEnvironmentId = 'transparent' | 'studio' | 'meadow' | 'highrise' | 'ar';

export type CompanionPersona = 'atlas' | 'mochi';

export type AtlasEarStyle = 'cat' | 'bunny' | 'bear' | 'halo' | 'horns' | 'antenna';

export type AtlasAccessory =
  | 'none'
  | 'crown'
  | 'shades'
  | 'wizard'
  | 'headphones'
  | 'bowtie'
  | 'hairpin';

export type AtlasParticleStyle = 'stardust' | 'hearts' | 'cyber' | 'fireflies' | 'snow';

export type AtlasBgTheme =
  | 'workspace'
  | 'cosmic'
  | 'nebula'
  | 'aurora'
  | 'midnight'
  | 'frosted';

export type AtlasPersonality = 'playful' | 'coding' | 'zen' | 'chaotic';

export type MochiMood =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'happy'
  | 'confused'
  | 'alert';

export type LegacyMochiAction =
  | 'idle'
  | 'typing_curious'
  | 'swim_pulse'
  | 'celebrate_twirl'
  | 'excited_hop'
  | 'wave_tentacles'
  | 'startled_shake'
  | 'boop';

export type MochiAction = LegacyMochiAction | (string & {});

export interface MochiFurPreset {
  name: string;
  tag?: string;
  baseColor: string;
  tipColor: string;
  keyColor: string;
  furLength: number;
  furDensity: number;
  curliness: number;
  clumping: number;
  roughness: number;
  specular: number;
  description?: string;
}

export interface AtlasColorPreset {
  id: string;
  name: string;
  body: string;
  glow: string;
  ring: string;
  star: string;
}

export interface MochiCustomizationConfig {
  enabled: boolean;
  persona: CompanionPersona;
  presetName: string;
  baseColor: string;
  tipColor: string;
  keyColor: string;
  furLength: number;
  furDensity: number;
  curliness: number;
  clumping: number;
  roughness: number;
  specular: number;
  windStrength: number;
  lightAngle: number;
  lightIntensity: number;
  rimIntensity: number;
  environment: MochiEnvironmentId;
  gpuFurEnabled: boolean;
  reactionSensitivity: number;
  voiceReactivity: boolean;
  // Atlas Realistic 3D AI Companion Customization
  atlasPresetName: string;
  atlasBodyColor: string;
  atlasGlowColor: string;
  atlasGloss: number;
  atlasSquish: number;
  atlasScale: number;
  atlasEarStyle: AtlasEarStyle;
  atlasAccessory: AtlasAccessory;
  atlasRingEnabled: boolean;
  atlasRingDouble: boolean;
  atlasRingColor: string;
  atlasRingTilt: number;
  atlasRingSpeed: number;
  atlasRingThick: number;
  atlasStarColor: string;
  atlasParticleStyle: AtlasParticleStyle;
  atlasParticleDensity: number;
  atlasBgTheme: AtlasBgTheme;
  atlasPersonality: AtlasPersonality;
  atlasAnimSpeed: number;
  atlasAutoAct: boolean;
  atlasSoundEnabled: boolean;
}
