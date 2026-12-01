export type AtlasExpression =
  | 'normal'
  | 'happy'
  | 'laugh'
  | 'wink'
  | 'heart'
  | 'love'
  | 'star'
  | 'sleepy'
  | 'dizzy'
  | 'angry'
  | 'cry'
  | 'sad'
  | 'matrix'
  | 'cool'
  | 'thinking'
  | 'mindblown'
  | 'surprised'
  | 'shy'
  | 'cat'
  | 'smirk';

export type AtlasParticleBurstType =
  | 'stars'
  | 'hearts'
  | 'confetti'
  | 'music'
  | 'zzz'
  | 'cyber'
  | 'lightning'
  | 'rain'
  | 'steam'
  | 'shockwave';

export type AtlasActCategory =
  | 'Greetings & Affection'
  | 'Thinking, Coding & Work'
  | 'Joy, Celebration & Dance'
  | 'Playful, Funny & Quirky'
  | 'Emotions & Reactions'
  | 'Cosmic & Magic Acts';

export const ATLAS_ANIMATION_CATEGORIES: Array<'All' | AtlasActCategory> = [
  'All',
  'Greetings & Affection',
  'Thinking, Coding & Work',
  'Joy, Celebration & Dance',
  'Playful, Funny & Quirky',
  'Emotions & Reactions',
  'Cosmic & Magic Acts',
];

export interface AtlasKinematicFrame {
  x?: number;
  y?: number;
  z?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  sx?: number;
  sy?: number;
  sz?: number;
  ear?: number;
  handL?: [number, number, number, number];
  handR?: [number, number, number, number];
  ringSpd?: number;
  ringTilt?: number;
  ringScale?: number;
  starScale?: number;
  starSpd?: number;
  visorGlow?: number;
}

export interface AtlasAnimationDef {
  id: string;
  name: string;
  cat: AtlasActCategory;
  icon: string;
  dur: number;
  expr: AtlasExpression;
  particle: AtlasParticleBurstType;
  k: (t: number, p: number) => AtlasKinematicFrame;
}

export const ATLAS_ANIMATIONS: AtlasAnimationDef[] = [
  // 1. Greetings & Affection (10)
  {
    id: 'wave_bounce',
    name: 'Wave & Bounce',
    cat: 'Greetings & Affection',
    icon: '👋',
    dur: 2.6,
    expr: 'happy',
    particle: 'stars',
    k: (_t, p) => ({
      y: Math.abs(Math.sin(p * Math.PI * 3)) * 0.35,
      rz: Math.sin(p * Math.PI * 6) * 0.16,
      sy: 1 + Math.sin(p * Math.PI * 6) * 0.09,
      ear: Math.sin(p * Math.PI * 8) * 0.25,
      handR: [0.16, 0.45 + Math.sin(p * Math.PI * 8) * 0.15, 0.18, Math.sin(p * Math.PI * 8) * 0.55],
    }),
  },
  {
    id: 'polite_bow',
    name: 'Polite Bow',
    cat: 'Greetings & Affection',
    icon: '🙇',
    dur: 2.4,
    expr: 'happy',
    particle: 'stars',
    k: (_t, p) => ({
      rx: Math.sin(p * Math.PI) * 0.52,
      y: -Math.sin(p * Math.PI) * 0.14,
      sy: 1 - Math.sin(p * Math.PI) * 0.08,
      handL: [0.15, -0.1, 0.25, 0.2],
      handR: [-0.15, -0.1, 0.25, -0.2],
    }),
  },
  {
    id: 'blow_kiss',
    name: 'Blow Kiss',
    cat: 'Greetings & Affection',
    icon: '😘',
    dur: 2.6,
    expr: 'wink',
    particle: 'hearts',
    k: (_t, p) => ({
      z: Math.sin(p * Math.PI) * 0.35,
      rx: -Math.sin(p * Math.PI) * 0.15,
      rz: Math.sin(p * Math.PI * 2) * 0.12,
      sx: 1 + Math.sin(p * Math.PI) * 0.08,
      handR: [0, 0.22, 0.55 * Math.sin(p * Math.PI), 0.35],
    }),
  },
  {
    id: 'shy_blush_hide',
    name: 'Shy Blush Hide',
    cat: 'Greetings & Affection',
    icon: '😳',
    dur: 2.8,
    expr: 'shy',
    particle: 'hearts',
    k: (_t, p) => ({
      y: -Math.sin(p * Math.PI) * 0.26,
      ry: Math.sin(p * Math.PI * 4) * 0.32,
      sx: 1 - Math.sin(p * Math.PI) * 0.08,
      sy: 1 - Math.sin(p * Math.PI) * 0.12,
      handL: [0.35, 0.25, 0.35, -0.4],
      handR: [-0.35, 0.25, 0.35, 0.4],
    }),
  },
  {
    id: 'happy_spin',
    name: 'Happy Spin',
    cat: 'Greetings & Affection',
    icon: '💫',
    dur: 2.2,
    expr: 'happy',
    particle: 'stars',
    k: (_t, p) => ({
      ry: p * Math.PI * 4,
      y: Math.sin(p * Math.PI) * 0.35,
      ringSpd: 3.5,
      handL: [-0.2, 0.3, 0, -0.4],
      handR: [0.2, 0.3, 0, 0.4],
    }),
  },
  {
    id: 'warm_hug_lean',
    name: 'Warm Hug Lean',
    cat: 'Greetings & Affection',
    icon: '🤗',
    dur: 2.6,
    expr: 'love',
    particle: 'hearts',
    k: (_t, p) => ({
      z: Math.sin(p * Math.PI) * 0.42,
      sx: 1 + Math.sin(p * Math.PI) * 0.12,
      sy: 1 - Math.sin(p * Math.PI) * 0.06,
      rz: Math.sin(p * Math.PI * 3) * 0.08,
      handL: [0.18, 0.08, 0.45 * Math.sin(p * Math.PI), 0.45],
      handR: [-0.18, 0.08, 0.45 * Math.sin(p * Math.PI), -0.45],
    }),
  },
  {
    id: 'excited_hop',
    name: 'Excited Hop',
    cat: 'Greetings & Affection',
    icon: '🐇',
    dur: 2.4,
    expr: 'star',
    particle: 'stars',
    k: (_t, p) => ({
      y: Math.abs(Math.sin(p * Math.PI * 4)) * 0.46,
      sy: 1 + Math.sin(p * Math.PI * 8) * 0.14,
      sx: 1 - Math.sin(p * Math.PI * 8) * 0.1,
      handL: [0, 0.38 * Math.abs(Math.sin(p * Math.PI * 4)), 0.1, -0.35],
      handR: [0, 0.38 * Math.abs(Math.sin(p * Math.PI * 4)), 0.1, 0.35],
    }),
  },
  {
    id: 'wink_sparkle',
    name: 'Wink & Sparkle',
    cat: 'Greetings & Affection',
    icon: '😉',
    dur: 2.2,
    expr: 'wink',
    particle: 'stars',
    k: (_t, p) => ({
      rz: Math.sin(p * Math.PI) * -0.22,
      y: Math.sin(p * Math.PI) * 0.15,
      starScale: 1 + Math.sin(p * Math.PI) * 0.85,
      handR: [0.12, 0.35, 0.25, 0.3],
    }),
  },
  {
    id: 'cheer_bounce',
    name: 'Cheer Bounce',
    cat: 'Greetings & Affection',
    icon: '🙌',
    dur: 2.5,
    expr: 'laugh',
    particle: 'confetti',
    k: (_t, p) => ({
      y: Math.abs(Math.sin(p * Math.PI * 5)) * 0.36,
      rz: Math.sin(p * Math.PI * 5) * 0.14,
      ear: Math.sin(p * Math.PI * 10) * 0.3,
      handL: [-0.15, 0.65 + Math.sin(p * Math.PI * 10) * 0.15, 0.15, -0.5],
      handR: [0.15, 0.65 + Math.sin(p * Math.PI * 10) * 0.15, 0.15, 0.5],
    }),
  },
  {
    id: 'heartbeat_float',
    name: 'Heartbeat Float',
    cat: 'Greetings & Affection',
    icon: '💓',
    dur: 2.8,
    expr: 'heart',
    particle: 'hearts',
    k: (_t, p) => {
      const beat = Math.pow(Math.abs(Math.sin(p * Math.PI * 4)), 6) * 0.18;
      return {
        sx: 1 + beat,
        sy: 1 + beat,
        sz: 1 + beat,
        y: Math.sin(p * Math.PI * 2) * 0.18,
        visorGlow: 1 + beat * 4,
      };
    },
  },

  // 2. Thinking, Coding & Work (10)
  {
    id: 'deep_thinker',
    name: 'Deep Thinker',
    cat: 'Thinking, Coding & Work',
    icon: '🤔',
    dur: 3.0,
    expr: 'thinking',
    particle: 'stars',
    k: (_t, p) => ({
      rz: Math.sin(p * Math.PI) * 0.22,
      rx: Math.sin(p * Math.PI) * 0.12,
      y: Math.sin(p * Math.PI * 2) * 0.1,
      ringSpd: 0.4,
      handR: [-0.25, 0.05, 0.42, -0.25],
    }),
  },
  {
    id: 'brainstorm_eureka',
    name: 'Brainstorm Eureka',
    cat: 'Thinking, Coding & Work',
    icon: '💡',
    dur: 2.6,
    expr: 'star',
    particle: 'lightning',
    k: (_t, p) => ({
      y: p < 0.4 ? -0.1 : Math.sin(((p - 0.4) * Math.PI) / 0.6) * 0.52,
      sy: p > 0.4 ? 1.14 : 0.92,
      starScale: p > 0.4 ? 2.1 : 0.85,
      starSpd: 5,
      handR: [0.1, p > 0.4 ? 0.72 : 0.1, 0.15, p > 0.4 ? 0.4 : 0],
    }),
  },
  {
    id: 'speed_typing',
    name: 'Speed Typing',
    cat: 'Thinking, Coding & Work',
    icon: '⌨️',
    dur: 2.8,
    expr: 'matrix',
    particle: 'cyber',
    k: (_t, p) => ({
      y: Math.sin(p * Math.PI * 18) * 0.05,
      rz: Math.sin(p * Math.PI * 14) * 0.06,
      rx: 0.15,
      ringSpd: 3.0,
      handL: [0.15, -0.15 + Math.sin(p * Math.PI * 24) * 0.12, 0.42, 0.1],
      handR: [-0.15, -0.15 + Math.cos(p * Math.PI * 24) * 0.12, 0.42, -0.1],
    }),
  },
  {
    id: 'cyber_laser_scan',
    name: 'Cyber Laser Scan',
    cat: 'Thinking, Coding & Work',
    icon: '🔍',
    dur: 2.8,
    expr: 'matrix',
    particle: 'cyber',
    k: (_t, p) => ({
      ry: Math.sin(p * Math.PI * 2) * 0.75,
      y: Math.sin(p * Math.PI * 4) * 0.12,
      ringTilt: Math.sin(p * Math.PI * 2) * 0.6,
      ringSpd: 4,
      visorGlow: 1.5,
    }),
  },
  {
    id: 'scholarly_read',
    name: 'Scholarly Read',
    cat: 'Thinking, Coding & Work',
    icon: '📚',
    dur: 2.8,
    expr: 'thinking',
    particle: 'stars',
    k: (_t, p) => ({
      rx: 0.22,
      ry: Math.sin(p * Math.PI * 4) * 0.28,
      y: Math.sin(p * Math.PI * 2) * 0.08,
      handL: [0.22, -0.12, 0.45, 0.2],
      handR: [-0.22, -0.12, 0.45, -0.2],
    }),
  },
  {
    id: 'matrix_calculate',
    name: 'Matrix Calculate',
    cat: 'Thinking, Coding & Work',
    icon: '🧮',
    dur: 3.0,
    expr: 'matrix',
    particle: 'cyber',
    k: (_t, p) => ({
      y: 0.22 + Math.sin(p * Math.PI * 6) * 0.08,
      ry: p * Math.PI * 2,
      ringSpd: 5,
      starSpd: 4,
      visorGlow: 1.4,
    }),
  },
  {
    id: 'debug_squint',
    name: 'Debug Squint',
    cat: 'Thinking, Coding & Work',
    icon: '🐛',
    dur: 2.6,
    expr: 'thinking',
    particle: 'cyber',
    k: (_t, p) => ({
      z: Math.sin(p * Math.PI) * 0.35,
      rx: 0.12,
      rz: Math.sin(p * Math.PI * 2) * 0.14,
    }),
  },
  {
    id: 'idea_spark_burst',
    name: 'Idea Spark Burst',
    cat: 'Thinking, Coding & Work',
    icon: '⚡',
    dur: 2.4,
    expr: 'surprised',
    particle: 'lightning',
    k: (_t, p) => ({
      y: Math.sin(p * Math.PI) * 0.45,
      sx: 1 + Math.sin(p * Math.PI * 3) * 0.12,
      starScale: 1.9,
      ringSpd: 4.5,
      visorGlow: 1.8,
    }),
  },
  {
    id: 'hyper_loading_orbit',
    name: 'Hyper Loading Orbit',
    cat: 'Thinking, Coding & Work',
    icon: '🔄',
    dur: 2.8,
    expr: 'normal',
    particle: 'cyber',
    k: (_t, p) => ({
      x: Math.cos(p * Math.PI * 4) * 0.28,
      y: Math.sin(p * Math.PI * 4) * 0.18,
      ringSpd: 7,
      starSpd: 6,
    }),
  },
  {
    id: 'zen_focus_levitate',
    name: 'Zen Focus Levitate',
    cat: 'Thinking, Coding & Work',
    icon: '🧘',
    dur: 3.2,
    expr: 'sleepy',
    particle: 'stars',
    k: (_t, p) => ({
      y: 0.32 + Math.sin(p * Math.PI * 2) * 0.12,
      ringTilt: -0.35,
      ringSpd: 0.6,
      handL: [0.18, -0.22, 0.36, 0.3],
      handR: [-0.18, -0.22, 0.36, -0.3],
    }),
  },

  // 3. Joy, Celebration & Dance (10)
  {
    id: 'victory_backflip',
    name: 'Victory Backflip',
    cat: 'Joy, Celebration & Dance',
    icon: '🤸',
    dur: 2.2,
    expr: 'star',
    particle: 'confetti',
    k: (_t, p) => ({
      rx: -p * Math.PI * 2,
      y: Math.sin(p * Math.PI) * 0.78,
      sy: 1 + Math.sin(p * Math.PI * 2) * 0.12,
      handL: [0, 0.45, 0, -0.6],
      handR: [0, 0.45, 0, 0.6],
    }),
  },
  {
    id: 'disco_groove',
    name: 'Disco Groove',
    cat: 'Joy, Celebration & Dance',
    icon: '🕺',
    dur: 3.0,
    expr: 'cool',
    particle: 'music',
    k: (_t, p) => ({
      x: Math.sin(p * Math.PI * 4) * 0.3,
      y: Math.abs(Math.sin(p * Math.PI * 8)) * 0.22,
      rz: Math.sin(p * Math.PI * 4) * 0.25,
      ringSpd: 3.5,
      handL: [0, Math.sin(p * Math.PI * 4) > 0 ? 0.5 : -0.1, 0.2, -0.4],
      handR: [0, Math.sin(p * Math.PI * 4) > 0 ? -0.1 : 0.5, 0.2, 0.4],
    }),
  },
  {
    id: 'confetti_party_pop',
    name: 'Confetti Party Pop',
    cat: 'Joy, Celebration & Dance',
    icon: '🎉',
    dur: 2.6,
    expr: 'laugh',
    particle: 'confetti',
    k: (_t, p) => ({
      y: Math.abs(Math.sin(p * Math.PI * 3)) * 0.5,
      sx: 1 + Math.sin(p * Math.PI * 6) * 0.15,
      sy: 1 - Math.sin(p * Math.PI * 6) * 0.12,
      starSpd: 5,
    }),
  },
  {
    id: 'moonwalk_slide',
    name: 'Moonwalk Slide',
    cat: 'Joy, Celebration & Dance',
    icon: '🌙',
    dur: 2.8,
    expr: 'cool',
    particle: 'music',
    k: (_t, p) => ({
      x: Math.sin(p * Math.PI * 2) * 0.55,
      ry: Math.cos(p * Math.PI * 2) * 0.4,
      y: Math.abs(Math.sin(p * Math.PI * 6)) * 0.1,
    }),
  },
  {
    id: 'starlight_waltz',
    name: 'Starlight Waltz',
    cat: 'Joy, Celebration & Dance',
    icon: '💃',
    dur: 3.0,
    expr: 'happy',
    particle: 'stars',
    k: (_t, p) => ({
      x: Math.sin(p * Math.PI * 2) * 0.35,
      z: Math.cos(p * Math.PI * 2) * 0.25 - 0.25,
      ry: p * Math.PI * 2,
      rz: Math.sin(p * Math.PI * 4) * 0.15,
    }),
  },
  {
    id: 'super_trampoline',
    name: 'Super Trampoline',
    cat: 'Joy, Celebration & Dance',
    icon: '⬆️',
    dur: 2.6,
    expr: 'laugh',
    particle: 'stars',
    k: (_t, p) => ({
      y: Math.abs(Math.sin(p * Math.PI * 3)) * 0.85,
      sy: 1 + Math.cos(p * Math.PI * 6) * 0.22,
      sx: 1 - Math.cos(p * Math.PI * 6) * 0.16,
    }),
  },
  {
    id: 'rainbow_aura_twirl',
    name: 'Rainbow Aura Twirl',
    cat: 'Joy, Celebration & Dance',
    icon: '🌈',
    dur: 2.8,
    expr: 'star',
    particle: 'confetti',
    k: (_t, p) => ({
      ry: p * Math.PI * 6,
      y: Math.sin(p * Math.PI) * 0.4,
      ringSpd: 6,
      starSpd: 6,
    }),
  },
  {
    id: 'rock_headbang',
    name: 'Rock Headbang',
    cat: 'Joy, Celebration & Dance',
    icon: '🎸',
    dur: 2.6,
    expr: 'cool',
    particle: 'music',
    k: (_t, p) => ({
      rx: Math.sin(p * Math.PI * 10) * 0.38,
      y: Math.abs(Math.sin(p * Math.PI * 10)) * 0.15,
      ear: Math.sin(p * Math.PI * 10) * 0.35,
    }),
  },
  {
    id: 'ballet_pirouette',
    name: 'Ballet Pirouette',
    cat: 'Joy, Celebration & Dance',
    icon: '🩰',
    dur: 2.8,
    expr: 'happy',
    particle: 'stars',
    k: (_t, p) => ({
      ry: p * Math.PI * 6,
      sy: 1.12,
      sx: 0.92,
      y: Math.sin(p * Math.PI) * 0.3,
    }),
  },
  {
    id: 'firework_finale',
    name: 'Firework Finale',
    cat: 'Joy, Celebration & Dance',
    icon: '🎆',
    dur: 3.0,
    expr: 'mindblown',
    particle: 'confetti',
    k: (_t, p) => ({
      y: Math.sin(p * Math.PI) * 0.65,
      ry: p * Math.PI * 4,
      starScale: 2.2,
      ringSpd: 6,
    }),
  },

  // 4. Playful, Funny & Quirky (10)
  {
    id: 'peek_a_boo',
    name: 'Peek-a-Boo Pop',
    cat: 'Playful, Funny & Quirky',
    icon: '🙈',
    dur: 2.6,
    expr: 'surprised',
    particle: 'stars',
    k: (_t, p) => ({
      y: p < 0.45 ? -0.9 * Math.sin(((p / 0.45) * Math.PI) / 2) : -0.9 + Math.sin(((p - 0.45) / 0.55) * Math.PI) * 1.35,
      sy: p > 0.5 ? 1.18 : 0.85,
    }),
  },
  {
    id: 'jelly_wobble',
    name: 'Jelly Wobble Squish',
    cat: 'Playful, Funny & Quirky',
    icon: '🍮',
    dur: 2.5,
    expr: 'cat',
    particle: 'stars',
    k: (_t, p) => ({
      sx: 1 + Math.sin(p * Math.PI * 10) * 0.24 * (1 - p * 0.5),
      sy: 1 - Math.sin(p * Math.PI * 10) * 0.22 * (1 - p * 0.5),
      sz: 1 + Math.cos(p * Math.PI * 10) * 0.18 * (1 - p * 0.5),
    }),
  },
  {
    id: 'dizzy_spiral',
    name: 'Dizzy Spiral Spin',
    cat: 'Playful, Funny & Quirky',
    icon: '😵‍💫',
    dur: 2.8,
    expr: 'dizzy',
    particle: 'stars',
    k: (_t, p) => ({
      ry: p * Math.PI * 6,
      rz: Math.sin(p * Math.PI * 6) * 0.35,
      x: Math.sin(p * Math.PI * 4) * 0.25,
    }),
  },
  {
    id: 'zero_g_tumble',
    name: 'Zero-G Tumble',
    cat: 'Playful, Funny & Quirky',
    icon: '👨‍🚀',
    dur: 3.0,
    expr: 'surprised',
    particle: 'stars',
    k: (_t, p) => ({
      rx: p * Math.PI * 2,
      rz: p * Math.PI * 2,
      y: Math.sin(p * Math.PI) * 0.45,
      ringSpd: 0.3,
    }),
  },
  {
    id: 'sneaky_tiptoe',
    name: 'Sneaky Tiptoe',
    cat: 'Playful, Funny & Quirky',
    icon: '🥷',
    dur: 2.8,
    expr: 'smirk',
    particle: 'stars',
    k: (_t, p) => ({
      x: Math.sin(p * Math.PI * 2) * 0.45,
      y: Math.abs(Math.sin(p * Math.PI * 8)) * 0.08,
      rz: Math.sin(p * Math.PI * 8) * 0.12,
    }),
  },
  {
    id: 'dramatic_faint',
    name: 'Dramatic Faint',
    cat: 'Playful, Funny & Quirky',
    icon: '🎭',
    dur: 2.8,
    expr: 'dizzy',
    particle: 'stars',
    k: (_t, p) => ({
      rz: Math.sin(p * Math.PI) * 1.45,
      y: -Math.sin(p * Math.PI) * 0.42,
    }),
  },
  {
    id: 'sneeze_rocket',
    name: 'Sneeze Rocket',
    cat: 'Playful, Funny & Quirky',
    icon: '🤧',
    dur: 2.4,
    expr: 'surprised',
    particle: 'steam',
    k: (_t, p) =>
      p < 0.4
        ? { rx: -p * 0.8, sy: 1 + p * 0.25 }
        : {
            rx: Math.sin(((p - 0.4) * Math.PI) / 0.6) * 0.6,
            z: -Math.sin(((p - 0.4) * Math.PI) / 0.6) * 0.5,
            y: Math.sin(((p - 0.4) * Math.PI) / 0.6) * 0.35,
          },
  },
  {
    id: 'balloon_puff',
    name: 'Balloon Puff Up',
    cat: 'Playful, Funny & Quirky',
    icon: '🎈',
    dur: 2.6,
    expr: 'cat',
    particle: 'stars',
    k: (_t, p) => {
      const s = 1 + Math.sin(p * Math.PI) * 0.38;
      return { sx: s, sy: s, sz: s, y: Math.sin(p * Math.PI) * 0.4 };
    },
  },
  {
    id: 'cat_stretch_purr',
    name: 'Cat Stretch Purr',
    cat: 'Playful, Funny & Quirky',
    icon: '🐱',
    dur: 2.8,
    expr: 'cat',
    particle: 'hearts',
    k: (_t, p) => ({
      sx: 1 + Math.sin(p * Math.PI) * 0.25,
      sy: 1 - Math.sin(p * Math.PI) * 0.16,
      rx: Math.sin(p * Math.PI) * 0.2,
    }),
  },
  {
    id: 'glitch_teleport',
    name: 'Glitch Teleport',
    cat: 'Playful, Funny & Quirky',
    icon: '👾',
    dur: 2.4,
    expr: 'matrix',
    particle: 'cyber',
    k: (_t, p) => ({
      x: Math.sin(p * 47) > 0.6 ? 0.45 : Math.sin(p * 47) < -0.6 ? -0.45 : 0,
      sx: Math.sin(p * 60) > 0.7 ? 1.3 : 1,
      ringSpd: 8,
    }),
  },

  // 5. Emotions & Reactions (10)
  {
    id: 'surprised_jump',
    name: 'Surprised Jump',
    cat: 'Emotions & Reactions',
    icon: '😲',
    dur: 2.0,
    expr: 'surprised',
    particle: 'lightning',
    k: (_t, p) => ({
      y: Math.sin(p * Math.PI) * 0.65,
      sy: 1 + Math.sin(p * Math.PI) * 0.2,
      sx: 1 - Math.sin(p * Math.PI) * 0.12,
    }),
  },
  {
    id: 'mind_blown',
    name: 'Mind Blown',
    cat: 'Emotions & Reactions',
    icon: '🤯',
    dur: 2.6,
    expr: 'mindblown',
    particle: 'lightning',
    k: (_t, p) => ({
      y: Math.sin(p * Math.PI) * 0.35,
      rz: Math.sin(p * Math.PI * 14) * 0.08,
      starScale: 2.3,
      ringSpd: 6,
    }),
  },
  {
    id: 'sleepy_nap',
    name: 'Sleepy Nap',
    cat: 'Emotions & Reactions',
    icon: '💤',
    dur: 3.4,
    expr: 'sleepy',
    particle: 'zzz',
    k: (_t, p) => ({
      y: -0.15 + Math.sin(p * Math.PI * 2) * 0.08,
      rz: 0.18,
      sy: 0.92 + Math.sin(p * Math.PI * 4) * 0.05,
      ringSpd: 0.25,
    }),
  },
  {
    id: 'grumpy_steam',
    name: 'Grumpy Steam Puff',
    cat: 'Emotions & Reactions',
    icon: '😤',
    dur: 2.5,
    expr: 'angry',
    particle: 'steam',
    k: (_t, p) => ({
      x: Math.sin(p * Math.PI * 16) * 0.06,
      sx: 1 + Math.sin(p * Math.PI * 4) * 0.12,
      sy: 1 - Math.sin(p * Math.PI * 4) * 0.08,
    }),
  },
  {
    id: 'sad_raincloud',
    name: 'Sad Raincloud',
    cat: 'Emotions & Reactions',
    icon: '🌧️',
    dur: 3.0,
    expr: 'cry',
    particle: 'rain',
    k: (_t, p) => ({
      y: -0.25,
      rx: 0.22,
      rz: Math.sin(p * Math.PI * 2) * 0.08,
      ringSpd: 0.2,
    }),
  },
  {
    id: 'scared_shiver',
    name: 'Scared Shiver',
    cat: 'Emotions & Reactions',
    icon: '😱',
    dur: 2.4,
    expr: 'surprised',
    particle: 'steam',
    k: (_t, p) => ({
      x: Math.sin(p * Math.PI * 26) * 0.08,
      y: -0.12,
      sx: 0.9,
      sy: 0.92,
    }),
  },
  {
    id: 'cool_shades_flex',
    name: 'Cool Shades Flex',
    cat: 'Emotions & Reactions',
    icon: '😎',
    dur: 2.6,
    expr: 'cool',
    particle: 'stars',
    k: (_t, p) => ({
      ry: Math.sin(p * Math.PI) * 0.45,
      rz: -Math.sin(p * Math.PI) * 0.15,
      z: Math.sin(p * Math.PI) * 0.25,
    }),
  },
  {
    id: 'proud_hero_pose',
    name: 'Proud Hero Pose',
    cat: 'Emotions & Reactions',
    icon: '🦸',
    dur: 2.8,
    expr: 'smirk',
    particle: 'stars',
    k: (_t, p) => ({
      y: Math.sin(p * Math.PI) * 0.42,
      rx: -Math.sin(p * Math.PI) * 0.2,
      sx: 1.08,
      sy: 1.1,
    }),
  },
  {
    id: 'curious_head_tilt',
    name: 'Curious Head Tilt',
    cat: 'Emotions & Reactions',
    icon: '🧐',
    dur: 2.5,
    expr: 'normal',
    particle: 'stars',
    k: (_t, p) => ({
      rz: Math.sin(p * Math.PI) * 0.38,
      z: Math.sin(p * Math.PI) * 0.18,
    }),
  },
  {
    id: 'love_struck_float',
    name: 'Love Struck Float',
    cat: 'Emotions & Reactions',
    icon: '😍',
    dur: 3.0,
    expr: 'heart',
    particle: 'hearts',
    k: (_t, p) => ({
      y: 0.25 + Math.sin(p * Math.PI * 3) * 0.15,
      rz: Math.sin(p * Math.PI * 4) * 0.18,
    }),
  },

  // 6. Cosmic & Magic Acts (6)
  {
    id: 'supernova_burst',
    name: 'Supernova Burst',
    cat: 'Cosmic & Magic Acts',
    icon: '🌌',
    dur: 3.0,
    expr: 'star',
    particle: 'shockwave',
    k: (_t, p) => ({
      y: Math.sin(p * Math.PI) * 0.45,
      ry: p * Math.PI * 4,
      sx: 1 + Math.sin(p * Math.PI) * 0.25,
      sy: 1 + Math.sin(p * Math.PI) * 0.25,
      ringSpd: 8,
      starScale: 2.4,
      starSpd: 7,
      visorGlow: 2.0,
    }),
  },
  {
    id: 'black_hole_vortex',
    name: 'Black Hole Vortex',
    cat: 'Cosmic & Magic Acts',
    icon: '🕳️',
    dur: 3.0,
    expr: 'mindblown',
    particle: 'cyber',
    k: (_t, p) => ({
      ry: p * Math.PI * 8,
      sx: 1 - Math.sin(p * Math.PI) * 0.28,
      sy: 1 - Math.sin(p * Math.PI) * 0.28,
      ringSpd: 10,
      ringTilt: p * Math.PI * 2,
    }),
  },
  {
    id: 'shooting_star_dash',
    name: 'Shooting Star Dash',
    cat: 'Cosmic & Magic Acts',
    icon: '🌠',
    dur: 2.4,
    expr: 'star',
    particle: 'stars',
    k: (_t, p) => ({
      x: Math.sin(p * Math.PI * 2) * 0.85,
      y: Math.sin(p * Math.PI) * 0.45,
      rz: -Math.cos(p * Math.PI * 2) * 0.45,
      starSpd: 8,
    }),
  },
  {
    id: 'galaxy_ring_expand',
    name: 'Galaxy Ring Expand',
    cat: 'Cosmic & Magic Acts',
    icon: '🪐',
    dur: 3.0,
    expr: 'happy',
    particle: 'shockwave',
    k: (_t, p) => ({
      y: Math.sin(p * Math.PI) * 0.3,
      ringScale: 1 + Math.sin(p * Math.PI) * 0.45,
      ringSpd: 5,
      starSpd: 4,
    }),
  },
  {
    id: 'crystal_shield',
    name: 'Crystal Shield',
    cat: 'Cosmic & Magic Acts',
    icon: '🛡️',
    dur: 2.8,
    expr: 'cool',
    particle: 'cyber',
    k: (_t, p) => ({
      y: 0.15,
      ringTilt: Math.sin(p * Math.PI * 4) * 0.9,
      ringSpd: 6,
      visorGlow: 1.6,
    }),
  },
  {
    id: 'northstar_ascension',
    name: 'Northstar Ascension',
    cat: 'Cosmic & Magic Acts',
    icon: '🌟',
    dur: 3.2,
    expr: 'star',
    particle: 'stars',
    k: (_t, p) => ({
      y: Math.sin(p * Math.PI) * 0.72,
      ry: p * Math.PI * 2,
      starScale: 2.5,
      starSpd: 6,
      ringSpd: 4,
      visorGlow: 1.8,
    }),
  },
];

export const LEGACY_TO_ATLAS_ACT_MAP: Record<string, string> = {
  typing_curious: 'speed_typing',
  swim_pulse: 'hyper_loading_orbit',
  celebrate_twirl: 'rainbow_aura_twirl',
  excited_hop: 'excited_hop',
  wave_tentacles: 'wave_bounce',
  startled_shake: 'surprised_jump',
  boop: 'jelly_wobble',
};

export function resolveAtlasAct(actionOrId: string): AtlasAnimationDef | null {
  if (!actionOrId || actionOrId === 'idle') return null;
  const mappedId = LEGACY_TO_ATLAS_ACT_MAP[actionOrId] || actionOrId;
  return ATLAS_ANIMATIONS.find((a) => a.id === mappedId) || null;
}

export function matchAtlasActsForPrompt(text: string): AtlasAnimationDef[] {
  const lower = text.toLowerCase();
  const words = new Set(lower.split(/[^a-z0-9]+/).filter(Boolean));
  const matchesKey = (key: string): boolean => {
    if (key.includes(' ')) return lower.includes(key);
    if (words.has(key)) return true;
    return key.length >= 4 && lower.includes(key);
  };
  const rules: Array<{ keys: string[]; cat?: AtlasActCategory; ids?: string[] }> = [
    {
      keys: ['hi', 'hello', 'hey', 'morning', 'afternoon', 'evening', 'greet', 'welcome'],
      cat: 'Greetings & Affection',
    },
    {
      keys: ['love', 'cute', 'kiss', 'hug', 'heart', 'sweet', 'aww', 'adorable', 'thanks', 'thank you'],
      ids: ['blow_kiss', 'warm_hug_lean', 'heartbeat_float', 'love_struck_float', 'shy_blush_hide'],
    },
    {
      keys: [
        'code',
        'debug',
        'bug',
        'typescript',
        'python',
        'flutter',
        'react',
        'next',
        'api',
        'exam',
        'study',
        'attendance',
        'timetable',
        'schedule',
        'assignment',
        'notes',
        'calculate',
        'think',
        'idea',
      ],
      cat: 'Thinking, Coding & Work',
    },
    {
      keys: ['party', 'celebrate', 'win', 'yay', 'congrats', 'dance', 'music', 'awesome', 'bounty', 'passed'],
      cat: 'Joy, Celebration & Dance',
    },
    {
      keys: ['joke', 'funny', 'laugh', 'lol', 'haha', 'silly', 'trick', 'cat', 'purr'],
      cat: 'Playful, Funny & Quirky',
    },
    {
      keys: ['sleep', 'tired', 'exhausted', 'nap', 'night', 'bed', 'relax', 'calm'],
      ids: ['sleepy_nap', 'zen_focus_levitate'],
    },
    {
      keys: ['sad', 'sorry', 'cry', 'bad', 'lonely', 'missed', 'fail', 'warning', 'overdue'],
      ids: ['sad_raincloud', 'warm_hug_lean', 'scared_shiver'],
    },
    {
      keys: ['angry', 'mad', 'annoyed', 'frustrated', 'grumpy', 'error'],
      ids: ['grumpy_steam', 'dramatic_faint'],
    },
    {
      keys: ['wow', 'whoa', 'omg', 'surprised', 'mind', 'crazy', 'shock'],
      ids: ['mind_blown', 'surprised_jump', 'idea_spark_burst'],
    },
    {
      keys: ['magic', 'cosmic', 'space', 'star', 'galaxy', 'universe', 'supernova', 'atlas', 'northstar'],
      cat: 'Cosmic & Magic Acts',
    },
  ];

  let bestPool: AtlasAnimationDef[] | null = null;
  let bestScore = 0;
  for (const rule of rules) {
    const score = rule.keys.reduce((acc, k) => (matchesKey(k) ? acc + 1 : acc), 0);
    if (score > bestScore) {
      bestScore = score;
      if (rule.ids) {
        bestPool = ATLAS_ANIMATIONS.filter((a) => rule.ids!.includes(a.id));
      } else if (rule.cat) {
        bestPool = ATLAS_ANIMATIONS.filter((a) => a.cat === rule.cat);
      }
    }
  }
  return bestPool && bestPool.length > 0 ? bestPool : ATLAS_ANIMATIONS;
}

export function pickRandomAtlasAct(
  pool: AtlasAnimationDef[],
  recentIds: string[] = [],
): AtlasAnimationDef {
  const safePool = pool.length > 0 ? pool : ATLAS_ANIMATIONS;
  const fresh = safePool.filter((a) => !recentIds.includes(a.id));
  const candidates = fresh.length > 0 ? fresh : safePool;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

let sharedAudioCtx: AudioContext | null = null;

export function playAtlasSound(
  type: 'boop' | 'purr' | 'sparkle' | 'chime' = 'chime',
  enabled = true,
): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtor();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    const now = sharedAudioCtx.currentTime;
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();
    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);

    if (type === 'boop') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.12);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (type === 'purr') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.linearRampToValueAtTime(215, now + 0.15);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.23);
    } else if (type === 'sparkle') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1480, now + 0.18);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.25);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.29);
    }
  } catch {
    // Ignore browser audio policy errors
  }
}
