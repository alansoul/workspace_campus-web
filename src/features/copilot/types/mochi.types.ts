export type MochiEnvironmentId =
  | 'transparent'
  | 'studio'
  | 'meadow'
  | 'highrise'
  | 'ar';

export type MochiMood =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'happy'
  | 'confused'
  | 'alert';

export interface MochiFurPreset {
  name: string;
  baseColor: string;
  tipColor: string;
  keyColor: string;
  furLength: number;
  furDensity: number;
  roughness: number;
  specular: number;
  clumping: number;
  curliness: number;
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
