export type MochiEnvironmentId = 'transparent' | 'studio' | 'meadow' | 'highrise' | 'ar';

export type MochiMood =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'happy'
  | 'confused'
  | 'alert';

export type MochiAction =
  | 'idle'
  | 'typing_curious'
  | 'swim_pulse'
  | 'celebrate_twirl'
  | 'excited_hop'
  | 'wave_tentacles'
  | 'startled_shake'
  | 'boop';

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

export interface MochiCustomizationConfig {
  enabled: boolean;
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
}
