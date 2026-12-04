'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ATLAS_ANIMATIONS,
  AtlasAnimationDef,
  AtlasExpression,
  AtlasParticleBurstType,
  pickRandomAtlasAct,
  playAtlasSound,
  resolveAtlasAct,
} from '../../engine/atlasAnimations';
import {
  MochiAction,
  MochiCustomizationConfig,
  MochiMood,
} from '../../types/mochi.types';

export interface AtlasActStatus {
  actId: string | null;
  actName: string;
  icon: string;
  index: number;
  total: number;
  isPetting?: boolean;
}

interface AtlasCanvasProps {
  config: MochiCustomizationConfig;
  mood?: MochiMood;
  audioLevel?: number;
  boopTrigger?: number;
  activeAction?: MochiAction | string;
  actionTrigger?: number;
  className?: string;
  showActPill?: boolean;
  onActStatusChange?: (status: AtlasActStatus) => void;
}

function moodToExpression(mood: MochiMood): AtlasExpression {
  switch (mood) {
    case 'happy':
      return 'happy';
    case 'listening':
      return 'surprised';
    case 'thinking':
      return 'thinking';
    case 'speaking':
      return 'cat';
    case 'confused':
      return 'thinking';
    case 'alert':
      return 'surprised';
    default:
      return 'normal';
  }
}

function createGlowTexture(colorHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
    grad.addColorStop(0, colorHex);
    grad.addColorStop(0.45, `${colorHex}55`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  return new THREE.CanvasTexture(canvas);
}

function drawAtlasFace(
  ctx: CanvasRenderingContext2D,
  expr: AtlasExpression,
  lx: number,
  ly: number,
  blink: number,
) {
  ctx.clearRect(0, 0, 512, 512);

  const ox = lx * 18;
  const oy = -ly * 14;
  const leftEyeX = 185 + ox;
  const rightEyeX = 327 + ox;
  const eyeY = 235 + oy;

  const blushAlpha =
    expr === 'shy' || expr === 'love' || expr === 'heart' || expr === 'happy'
      ? 0.56
      : 0.3;
  const drawBlush = (bx: number, by: number) => {
    const g = ctx.createRadialGradient(bx, by, 4, bx, by, 38);
    g.addColorStop(0, `rgba(244, 114, 182, ${blushAlpha})`);
    g.addColorStop(1, 'rgba(244, 114, 182, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(bx, by, 42, 24, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  drawBlush(140 + ox * 0.5, 290 + oy * 0.5);
  drawBlush(372 + ox * 0.5, 290 + oy * 0.5);

  ctx.strokeStyle = '#1e1538';
  ctx.fillStyle = '#1e1538';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawOvalEye = (x: number, y: number, scaleY = 1, color = '#1b1333') => {
    const h = Math.max(4, 38 * scaleY * (1 - blink * 0.92));
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, 26, h, 0, 0, Math.PI * 2);
    ctx.fill();
    if (h > 12) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x - 8, y - h * 0.32, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 9, y + h * 0.22, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const drawArcEye = (x: number, y: number, invert = false) => {
    ctx.lineWidth = 11;
    ctx.beginPath();
    if (!invert) ctx.arc(x, y + 10, 26, Math.PI * 1.12, Math.PI * 1.88);
    else ctx.arc(x, y - 10, 26, Math.PI * 0.12, Math.PI * 0.88);
    ctx.stroke();
  };

  const drawHeart = (x: number, y: number, size: number) => {
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.moveTo(x, y + size * 0.4);
    ctx.bezierCurveTo(
      x - size,
      y - size * 0.4,
      x - size * 0.5,
      y - size * 1.1,
      x,
      y - size * 0.4,
    );
    ctx.bezierCurveTo(
      x + size * 0.5,
      y - size * 1.1,
      x + size,
      y - size * 0.4,
      x,
      y + size * 0.4,
    );
    ctx.fill();
  };

  const drawStar = (x: number, y: number, r: number) => {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? r : r * 0.38;
      const ang = (i * Math.PI) / 4;
      ctx.lineTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad);
    }
    ctx.closePath();
    ctx.fill();
  };

  if (expr === 'happy' || expr === 'laugh') {
    drawArcEye(leftEyeX, eyeY);
    drawArcEye(rightEyeX, eyeY);
  } else if (expr === 'wink') {
    drawOvalEye(leftEyeX, eyeY);
    drawArcEye(rightEyeX, eyeY);
  } else if (expr === 'heart' || expr === 'love') {
    drawHeart(leftEyeX, eyeY + 8, 32);
    drawHeart(rightEyeX, eyeY + 8, 32);
  } else if (expr === 'star') {
    drawStar(leftEyeX, eyeY, 32);
    drawStar(rightEyeX, eyeY, 32);
  } else if (expr === 'sleepy') {
    drawArcEye(leftEyeX, eyeY + 8, true);
    drawArcEye(rightEyeX, eyeY + 8, true);
  } else if (expr === 'dizzy') {
    [leftEyeX, rightEyeX].forEach((ex) => {
      ctx.lineWidth = 7;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 5; a += 0.25) {
        const rad = a * 1.7;
        ctx.lineTo(ex + Math.cos(a) * rad, eyeY + Math.sin(a) * rad);
      }
      ctx.stroke();
    });
  } else if (expr === 'angry') {
    drawOvalEye(leftEyeX, eyeY + 4, 0.85);
    drawOvalEye(rightEyeX, eyeY + 4, 0.85);
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(leftEyeX - 24, eyeY - 36);
    ctx.lineTo(leftEyeX + 24, eyeY - 18);
    ctx.moveTo(rightEyeX + 24, eyeY - 36);
    ctx.lineTo(rightEyeX - 24, eyeY - 18);
    ctx.stroke();
  } else if (expr === 'cry' || expr === 'sad') {
    drawOvalEye(leftEyeX, eyeY + 4, 0.9);
    drawOvalEye(rightEyeX, eyeY + 4, 0.9);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.78)';
    ctx.beginPath();
    ctx.ellipse(leftEyeX - 8, eyeY + 42, 10, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(rightEyeX + 8, eyeY + 42, 10, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expr === 'matrix') {
    drawOvalEye(leftEyeX, eyeY, 0.9, '#065f46');
    drawOvalEye(rightEyeX, eyeY, 0.9, '#065f46');
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('01', leftEyeX, eyeY + 9);
    ctx.fillText('10', rightEyeX, eyeY + 9);
  } else if (expr === 'cool') {
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.roundRect(leftEyeX - 42, eyeY - 26, 84, 48, 14);
    ctx.roundRect(rightEyeX - 42, eyeY - 26, 84, 48, 14);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(leftEyeX + 40, eyeY - 6);
    ctx.lineTo(rightEyeX - 40, eyeY - 6);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(leftEyeX - 24, eyeY - 14);
    ctx.lineTo(leftEyeX - 6, eyeY + 8);
    ctx.moveTo(rightEyeX - 24, eyeY - 14);
    ctx.lineTo(rightEyeX - 6, eyeY + 8);
    ctx.stroke();
  } else if (expr === 'thinking') {
    drawOvalEye(leftEyeX, eyeY, 0.72);
    drawOvalEye(rightEyeX, eyeY - 4, 1.0);
  } else if (expr === 'mindblown' || expr === 'surprised') {
    drawOvalEye(leftEyeX, eyeY, 1.2);
    drawOvalEye(rightEyeX, eyeY, 1.2);
  } else {
    drawOvalEye(leftEyeX, eyeY);
    drawOvalEye(rightEyeX, eyeY);
  }

  const mouthX = 256 + ox * 0.7;
  const mouthY = 298 + oy * 0.7;
  ctx.strokeStyle = '#1e1538';
  ctx.lineWidth = 8;

  if (expr === 'surprised' || expr === 'mindblown') {
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.ellipse(mouthX, mouthY + 6, 16, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expr === 'laugh') {
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(mouthX, mouthY - 4, 24, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expr === 'angry' || expr === 'sad' || expr === 'cry') {
    ctx.beginPath();
    ctx.arc(mouthX, mouthY + 18, 16, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (expr === 'sleepy') {
    ctx.beginPath();
    ctx.arc(mouthX, mouthY + 4, 9, 0, Math.PI * 2);
    ctx.stroke();
  } else if (expr === 'cat' || expr === 'smirk') {
    ctx.beginPath();
    ctx.arc(mouthX - 11, mouthY, 11, 0.15, Math.PI - 0.1);
    ctx.arc(mouthX + 11, mouthY, 11, 0.1, Math.PI - 0.15);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(mouthX, mouthY - 6, 16, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();
  }
}

const PARTICLE_EMOJIS: Record<AtlasParticleBurstType, string[]> = {
  stars: ['✨', '⭐', '💫'],
  hearts: ['💖', '💜', '💕'],
  confetti: ['🎉', '🎊', '✨', '🌟'],
  music: ['🎵', '🎶', '✨'],
  zzz: ['💤', '🌙'],
  cyber: ['💠', '⚡', '01', '10'],
  lightning: ['⚡', '✨', '💡'],
  rain: ['💧', '🌧️'],
  steam: ['💨', '☁️'],
  shockwave: ['🌌', '✨', '💫', '⭐'],
};

const BG_THEME_CLASSES: Record<string, string> = {
  workspace: 'bg-transparent',
  cosmic:
    'bg-[radial-gradient(circle_at_22%_28%,rgba(139,92,246,0.28)_0%,transparent_45%),radial-gradient(circle_at_78%_72%,rgba(236,72,153,0.2)_0%,transparent_45%),radial-gradient(circle_at_50%_50%,#140c2b_0%,#070410_100%)]',
  nebula:
    'bg-[radial-gradient(circle_at_30%_20%,rgba(192,132,252,0.34)_0%,transparent_48%),radial-gradient(circle_at_75%_80%,rgba(99,102,241,0.28)_0%,transparent_50%),linear-gradient(135deg,#1b0b33_0%,#0d0720_55%,#19092c_100%)]',
  aurora:
    'bg-[radial-gradient(circle_at_20%_25%,rgba(34,211,238,0.25)_0%,transparent_45%),radial-gradient(circle_at_80%_75%,rgba(168,85,247,0.24)_0%,transparent_48%),linear-gradient(145deg,#041824_0%,#080d22_55%,#0c0820_100%)]',
  midnight:
    'bg-[radial-gradient(circle_at_50%_40%,rgba(148,163,184,0.14)_0%,transparent_50%),linear-gradient(180deg,#0b0d14_0%,#05060a_100%)]',
  frosted:
    'bg-[radial-gradient(circle_at_25%_25%,rgba(192,132,252,0.25)_0%,transparent_50%),radial-gradient(circle_at_80%_75%,rgba(125,211,252,0.26)_0%,transparent_50%),linear-gradient(135deg,#eef2ff_0%,#f5f3ff_50%,#fdf2f8_100%)]',
};

interface AtlasRuntimeHandle {
  applyConfig: (cfg: MochiCustomizationConfig) => void;
  playAct: (actId: string, silent?: boolean) => void;
  playRandomAct: (silent?: boolean) => void;
  boop: () => void;
  setMood: (mood: MochiMood, audioLevel: number) => void;
}

export function AtlasCanvas({
  config,
  mood = 'idle',
  audioLevel = 0,
  boopTrigger = 0,
  activeAction = 'idle',
  actionTrigger = 0,
  className = '',
  showActPill = false,
  onActStatusChange,
}: AtlasCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const runtimeRef = useRef<AtlasRuntimeHandle | null>(null);
  const configRef = useRef(config);
  const moodRef = useRef(mood);
  const audioLevelRef = useRef(audioLevel);
  const onStatusRef = useRef(onActStatusChange);

  const [webglError, setWebglError] = useState(false);
  const [actStatus, setActStatus] = useState<AtlasActStatus>({
    actId: null,
    actName: 'Idle: Gentle Float',
    icon: '✨',
    index: 0,
    total: ATLAS_ANIMATIONS.length,
  });

  useEffect(() => {
    onStatusRef.current = onActStatusChange;
  }, [onActStatusChange]);

  useEffect(() => {
    configRef.current = config;
    runtimeRef.current?.applyConfig(config);
  }, [config]);

  useEffect(() => {
    moodRef.current = mood;
    audioLevelRef.current = audioLevel;
    runtimeRef.current?.setMood(mood, audioLevel);
  }, [mood, audioLevel]);

  useEffect(() => {
    if (boopTrigger > 0) {
      runtimeRef.current?.boop();
    }
  }, [boopTrigger]);

  useEffect(() => {
    if (actionTrigger > 0 && activeAction !== 'idle') {
      if (activeAction === 'boop') {
        runtimeRef.current?.boop();
      } else if (activeAction === 'random_act') {
        runtimeRef.current?.playRandomAct(false);
      } else {
        runtimeRef.current?.playAct(activeAction);
      }
    }
  }, [actionTrigger, activeAction]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      queueMicrotask(() => setWebglError(true));
      return;
    }

    const width = Math.max(120, container.clientWidth);
    const height = Math.max(120, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.18, 5.4);

    // Studio & Rim Lighting
    const ambientLight = new THREE.AmbientLight(0xf3e8ff, 0.88);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.38);
    keyLight.position.set(3, 5, 5);
    scene.add(keyLight);

    const initialCfg = configRef.current;
    const rimLight = new THREE.PointLight(
      new THREE.Color(initialCfg.atlasGlowColor),
      3.2,
      12,
    );
    rimLight.position.set(-3.2, 2.2, -2.5);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0x38bdf8, 1.45, 10);
    fillLight.position.set(3.2, -2.0, 2.0);
    scene.add(fillLight);

    const atlasRoot = new THREE.Group();
    scene.add(atlasRoot);

    const bodyGroup = new THREE.Group();
    atlasRoot.add(bodyGroup);

    // Sculpted Ceramic + Iridescent Physical Chassis Material
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialCfg.atlasBodyColor),
      emissive: new THREE.Color(initialCfg.atlasGlowColor),
      emissiveIntensity: 0.22,
      roughness: 0.16,
      metalness: 0.08,
      clearcoat: initialCfg.atlasGloss,
      clearcoatRoughness: 0.1,
      iridescence: 0.72,
      iridescenceIOR: 1.32,
      sheen: 0.65,
      sheenColor: new THREE.Color(0xe9d5ff),
    });

    const metallicTrimMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.82,
      roughness: 0.22,
    });

    // Main Plump Companion Dome
    const bodyMesh = new THREE.Mesh(new THREE.SphereGeometry(1.0, 64, 48), bodyMat);
    bodyMesh.scale.set(1.12, 0.96, 1.02);
    bodyGroup.add(bodyMesh);

    // Realistic Sculpted Titanium Gimbal Collar + Glowing Energy Core Gem
    const collarMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.065, 16, 48),
      metallicTrimMat,
    );
    collarMesh.rotation.x = Math.PI / 2 + 0.08;
    collarMesh.position.set(0, -0.78, 0.04);
    bodyGroup.add(collarMesh);

    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(initialCfg.atlasGlowColor),
      emissiveIntensity: 1.4,
      roughness: 0.1,
      metalness: 0.15,
    });
    const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 1), coreMat);
    coreGem.position.set(0, -0.76, 0.68);
    bodyGroup.add(coreGem);

    // Sculpted Articulated Floating Hands (realistic expressive gesturing)
    const handGeo = new THREE.CapsuleGeometry(0.15, 0.22, 12, 24);
    const leftHandPivot = new THREE.Group();
    leftHandPivot.position.set(-1.32, -0.18, 0.28);
    const leftHandMesh = new THREE.Mesh(handGeo, bodyMat);
    leftHandMesh.rotation.z = 0.25;
    const leftHandPalm = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 16), coreMat);
    leftHandPalm.position.set(0.08, 0, 0.12);
    leftHandPivot.add(leftHandMesh, leftHandPalm);

    const rightHandPivot = new THREE.Group();
    rightHandPivot.position.set(1.32, -0.18, 0.28);
    const rightHandMesh = new THREE.Mesh(handGeo, bodyMat);
    rightHandMesh.rotation.z = -0.25;
    const rightHandPalm = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 16), coreMat);
    rightHandPalm.position.set(-0.08, 0, 0.12);
    rightHandPivot.add(rightHandMesh, rightHandPalm);

    bodyGroup.add(leftHandPivot, rightHandPivot);

    // Additive Inner Halo
    const haloMat = new THREE.SpriteMaterial({
      map: createGlowTexture(initialCfg.atlasGlowColor),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const haloSprite = new THREE.Sprite(haloMat);
    haloSprite.scale.set(3.8, 3.8, 1);
    haloSprite.position.set(0, 0, -0.65);
    atlasRoot.add(haloSprite);

    // Dynamic High-DPI Curved OLED Facial Display
    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = 512;
    faceCanvas.height = 512;
    const faceCtx = faceCanvas.getContext('2d');
    const faceTexture = new THREE.CanvasTexture(faceCanvas);
    faceTexture.colorSpace = THREE.SRGBColorSpace;
    const faceMesh = new THREE.Mesh(
      new THREE.SphereGeometry(
        1.014,
        48,
        32,
        Math.PI / 2 - Math.PI / 3.2,
        (2 * Math.PI) / 3.2,
        Math.PI / 3.6,
        Math.PI / 2.2,
      ),
      new THREE.MeshBasicMaterial({
        map: faceTexture,
        transparent: true,
        depthWrite: false,
      }),
    );
    faceMesh.scale.set(1.12, 0.96, 1.02);
    bodyGroup.add(faceMesh);

    // Ears & Head Styles
    const earsGroup = new THREE.Group();
    bodyGroup.add(earsGroup);
    let leftEarObj: THREE.Object3D | null = null;
    let rightEarObj: THREE.Object3D | null = null;

    const buildEars = (style: string) => {
      while (earsGroup.children.length) earsGroup.remove(earsGroup.children[0]);
      leftEarObj = null;
      rightEarObj = null;
      if (style === 'cat') {
        const earGeo = new THREE.ConeGeometry(0.34, 0.62, 32);
        const l = new THREE.Mesh(earGeo, bodyMat);
        l.position.set(-0.62, 0.82, 0.02);
        l.rotation.set(0.08, 0, 0.42);
        const r = new THREE.Mesh(earGeo, bodyMat);
        r.position.set(0.62, 0.82, 0.02);
        r.rotation.set(0.08, 0, -0.42);
        earsGroup.add(l, r);
        leftEarObj = l;
        rightEarObj = r;
      } else if (style === 'bunny') {
        const bGeo = new THREE.CapsuleGeometry(0.18, 0.68, 12, 24);
        const l = new THREE.Mesh(bGeo, bodyMat);
        l.position.set(-0.42, 1.18, 0);
        l.rotation.set(0.05, 0, 0.22);
        const r = new THREE.Mesh(bGeo, bodyMat);
        r.position.set(0.42, 1.18, 0);
        r.rotation.set(0.05, 0, -0.22);
        earsGroup.add(l, r);
        leftEarObj = l;
        rightEarObj = r;
      } else if (style === 'bear') {
        const sGeo = new THREE.SphereGeometry(0.28, 32, 24);
        const l = new THREE.Mesh(sGeo, bodyMat);
        l.position.set(-0.68, 0.78, 0);
        const r = new THREE.Mesh(sGeo, bodyMat);
        r.position.set(0.68, 0.78, 0);
        earsGroup.add(l, r);
        leftEarObj = l;
        rightEarObj = r;
      } else if (style === 'halo') {
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(0.52, 0.055, 16, 48),
          new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: 0xfacc15,
            emissiveIntensity: 1.2,
            roughness: 0.2,
          }),
        );
        halo.position.set(0, 1.26, 0);
        halo.rotation.x = Math.PI / 2;
        earsGroup.add(halo);
        leftEarObj = halo;
      } else if (style === 'horns') {
        const hGeo = new THREE.ConeGeometry(0.18, 0.5, 24);
        const hMat = new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0xbe123c,
          emissiveIntensity: 0.4,
          roughness: 0.3,
        });
        const l = new THREE.Mesh(hGeo, hMat);
        l.position.set(-0.52, 0.9, 0.05);
        l.rotation.z = 0.48;
        const r = new THREE.Mesh(hGeo, hMat);
        r.position.set(0.52, 0.9, 0.05);
        r.rotation.z = -0.48;
        earsGroup.add(l, r);
        leftEarObj = l;
        rightEarObj = r;
      } else if (style === 'antenna') {
        const ant = new THREE.Group();
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.04, 0.55, 12),
          metallicTrimMat,
        );
        stem.position.y = 1.15;
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 20, 20),
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x06b6d4,
            emissiveIntensity: 1.2,
          }),
        );
        orb.position.y = 1.46;
        ant.add(stem, orb);
        earsGroup.add(ant);
        leftEarObj = ant;
      }
    };
    buildEars(initialCfg.atlasEarStyle);

    // 3D Accessories
    const accessoryGroup = new THREE.Group();
    bodyGroup.add(accessoryGroup);

    const buildAccessory = (acc: string) => {
      while (accessoryGroup.children.length) accessoryGroup.remove(accessoryGroup.children[0]);
      if (acc === 'none') return;
      if (acc === 'crown') {
        const g = new THREE.Group();
        const gold = new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          metalness: 0.72,
          roughness: 0.2,
          emissive: 0xca8a04,
          emissiveIntensity: 0.25,
        });
        g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.18, 24), gold));
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const pt = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 12), gold);
          pt.position.set(Math.cos(a) * 0.22, 0.16, Math.sin(a) * 0.22);
          g.add(pt);
        }
        g.position.set(0, 1.05, 0.05);
        accessoryGroup.add(g);
      } else if (acc === 'shades') {
        const g = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          metalness: 0.85,
          roughness: 0.1,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.25,
        });
        const l = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.08), mat);
        l.position.set(-0.28, 0.08, 1.03);
        const r = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.08), mat);
        r.position.set(0.28, 0.08, 1.03);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.06), mat);
        bridge.position.set(0, 0.1, 1.04);
        g.add(l, r, bridge);
        accessoryGroup.add(g);
      } else if (acc === 'wizard') {
        const g = new THREE.Group();
        const wizMat = new THREE.MeshStandardMaterial({
          color: 0x4c1d95,
          roughness: 0.4,
          emissive: 0x6d28d9,
          emissiveIntensity: 0.2,
        });
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.06, 32), wizMat);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 32), wizMat);
        cone.position.y = 0.48;
        cone.rotation.z = -0.14;
        g.add(brim, cone);
        g.position.set(0, 0.98, 0);
        accessoryGroup.add(g);
      } else if (acc === 'headphones') {
        const g = new THREE.Group();
        const hpMat = new THREE.MeshStandardMaterial({
          color: 0xc084fc,
          metalness: 0.52,
          roughness: 0.25,
        });
        const band = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.06, 16, 48, Math.PI), hpMat);
        const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 24), hpMat);
        cupL.rotation.z = Math.PI / 2;
        cupL.position.set(-1.14, 0, 0);
        const cupR = cupL.clone();
        cupR.position.set(1.14, 0, 0);
        g.add(band, cupL, cupR);
        accessoryGroup.add(g);
      } else if (acc === 'bowtie') {
        const g = new THREE.Group();
        const bowMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.35 });
        const l = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 16), bowMat);
        l.rotation.z = -Math.PI / 2;
        l.position.x = -0.14;
        const r = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 16), bowMat);
        r.rotation.z = Math.PI / 2;
        r.position.x = 0.14;
        const c = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), bowMat);
        g.add(l, r, c);
        g.position.set(0, -0.78, 0.72);
        accessoryGroup.add(g);
      } else if (acc === 'hairpin') {
        const starMat = new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xfacc15,
          emissiveIntensity: 0.8,
        });
        const pin = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), starMat);
        pin.position.set(0.58, 0.65, 0.68);
        accessoryGroup.add(pin);
      }
    };
    buildAccessory(initialCfg.atlasAccessory);

    // Orbital Ring Studio
    const ringPivot = new THREE.Group();
    atlasRoot.add(ringPivot);

    const ringMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialCfg.atlasRingColor),
      emissive: new THREE.Color(initialCfg.atlasRingColor),
      emissiveIntensity: 0.9,
      roughness: 0.2,
      transparent: true,
      opacity: 0.88,
    });
    const mainRing = new THREE.Mesh(new THREE.TorusGeometry(1.64, 0.045, 20, 96), ringMat);
    mainRing.rotation.x = Math.PI / 2;
    ringPivot.add(mainRing);

    const secondRing = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.025, 16, 96), ringMat);
    secondRing.rotation.x = Math.PI / 2 + 0.55;
    secondRing.visible = initialCfg.atlasRingDouble;
    ringPivot.add(secondRing);

    const ringBeads = new THREE.Group();
    ringPivot.add(ringBeads);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      bead.position.set(Math.cos(a) * 1.64, 0, Math.sin(a) * 1.64);
      ringBeads.add(bead);
    }

    // 4-Point Northstar Sparkle Beacon
    const starPivot = new THREE.Group();
    atlasRoot.add(starPivot);
    const starGroup = new THREE.Group();
    starGroup.position.set(1.4, 1.06, 0.35);
    starPivot.add(starGroup);

    const starMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialCfg.atlasStarColor),
    });
    const starSpikeV = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), starMat);
    starSpikeV.scale.set(0.45, 2.4, 0.45);
    const starSpikeH = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), starMat);
    starSpikeH.scale.set(2.4, 0.45, 0.45);
    const starGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture('#ffffff'),
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    starGlow.scale.set(1.15, 1.15, 1);
    starGroup.add(starSpikeV, starSpikeH, starGlow);

    // Ambient Aura Particles
    let auraPoints: THREE.Points | null = null;
    const rebuildAuraParticles = (style: string, density: number) => {
      if (auraPoints) {
        scene.remove(auraPoints);
        auraPoints.geometry.dispose();
        (auraPoints.material as THREE.Material).dispose();
      }
      const count = Math.max(10, Math.min(120, Math.round(density)));
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const r = 1.9 + Math.random() * 2.5;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = r * Math.cos(phi);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const colorMap: Record<string, number> = {
        stardust: 0xe9d5ff,
        hearts: 0xf472b6,
        cyber: 0x38bdf8,
        fireflies: 0xfde047,
        snow: 0xffffff,
      };
      const mat = new THREE.PointsMaterial({
        color: colorMap[style] || 0xe9d5ff,
        size: 0.085,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      auraPoints = new THREE.Points(geo, mat);
      scene.add(auraPoints);
    };
    rebuildAuraParticles(initialCfg.atlasParticleStyle, initialCfg.atlasParticleDensity);

    // Burst Sprites
    const emojiTexCache = new Map<string, THREE.CanvasTexture>();
    const burstSprites: Array<{
      sprite: THREE.Sprite;
      vx: number;
      vy: number;
      vz: number;
      life: number;
      decay: number;
    }> = [];

    const getEmojiTex = (emoji: string): THREE.CanvasTexture => {
      const hit = emojiTexCache.get(emoji);
      if (hit) return hit;
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.font = '82px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(emoji, 64, 68);
      }
      const tex = new THREE.CanvasTexture(c);
      emojiTexCache.set(emoji, tex);
      return tex;
    };

    const spawnBurst = (type: AtlasParticleBurstType = 'stars', count = 10) => {
      const list = PARTICLE_EMOJIS[type] || PARTICLE_EMOJIS.stars;
      for (let i = 0; i < count; i++) {
        const emoji = list[Math.floor(Math.random() * list.length)];
        const mat = new THREE.SpriteMaterial({
          map: getEmojiTex(emoji),
          transparent: true,
          opacity: 1,
          depthWrite: false,
        });
        const sp = new THREE.Sprite(mat);
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.02 + Math.random() * 0.04;
        sp.position.set(
          (Math.random() - 0.5) * 0.65,
          (Math.random() - 0.5) * 0.65,
          0.35,
        );
        sp.scale.set(0.32, 0.32, 1);
        scene.add(sp);
        burstSprites.push({
          sprite: sp,
          vx: Math.cos(angle) * speed,
          vy: type === 'rain' ? -0.04 : 0.025 + Math.random() * 0.035,
          vz: (Math.random() - 0.5) * 0.02,
          life: 1.0,
          decay: 0.015 + Math.random() * 0.01,
        });
      }
    };

    // Mutable Runtime State
    let activeAnim: AtlasAnimationDef | null = null;
    let animElapsed = 0;
    const recentIds: string[] = [];
    let currentExpr: AtlasExpression = 'normal';
    let targetMood: MochiMood = moodRef.current;
    let currentAudioLevel = audioLevelRef.current;
    let eyeLookX = 0;
    let eyeLookY = 0;
    let blinkFactor = 0;
    let blinkTimer = 0;
    let lastAutoActTime = performance.now();
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragRotY = 0;
    let dragRotX = 0;
    let pointerDownTime = 0;
    let petAccum = 0;
    let clickSquish = 0;

    let prevEar = initialCfg.atlasEarStyle;
    let prevAcc = initialCfg.atlasAccessory;
    let prevGlow = initialCfg.atlasGlowColor;
    let prevPStyle = initialCfg.atlasParticleStyle;
    let prevPDensity = initialCfg.atlasParticleDensity;

    const emitStatus = (next: AtlasActStatus) => {
      setActStatus(next);
      onStatusRef.current?.(next);
    };

    const playActInternal = (actId: string, silent = false) => {
      const def = resolveAtlasAct(actId);
      if (!def) return;
      const idx = ATLAS_ANIMATIONS.findIndex((a) => a.id === def.id);
      activeAnim = def;
      animElapsed = 0;
      currentExpr = def.expr;
      spawnBurst(def.particle, 9);
      recentIds.push(def.id);
      if (recentIds.length > 5) recentIds.shift();
      emitStatus({
        actId: def.id,
        actName: def.name,
        icon: def.icon,
        index: idx + 1,
        total: ATLAS_ANIMATIONS.length,
      });
      if (!silent) {
        playAtlasSound(
          def.particle === 'hearts' ? 'purr' : 'sparkle',
          configRef.current.atlasSoundEnabled,
        );
      }
      lastAutoActTime = performance.now();
    };

    runtimeRef.current = {
      applyConfig: (next) => {
        bodyMat.color.set(next.atlasBodyColor);
        bodyMat.emissive.set(next.atlasGlowColor);
        bodyMat.clearcoat = next.atlasGloss;
        coreMat.emissive.set(next.atlasGlowColor);
        rimLight.color.set(next.atlasGlowColor);
        ringMat.color.set(next.atlasRingColor);
        ringMat.emissive.set(next.atlasRingColor);
        starMat.color.set(next.atlasStarColor);
        if (next.atlasGlowColor !== prevGlow) {
          prevGlow = next.atlasGlowColor;
          haloMat.map?.dispose();
          haloMat.map = createGlowTexture(next.atlasGlowColor);
          haloMat.needsUpdate = true;
        }
        if (next.atlasEarStyle !== prevEar) {
          prevEar = next.atlasEarStyle;
          buildEars(next.atlasEarStyle);
        }
        if (next.atlasAccessory !== prevAcc) {
          prevAcc = next.atlasAccessory;
          buildAccessory(next.atlasAccessory);
        }
        if (
          next.atlasParticleStyle !== prevPStyle ||
          Math.abs(next.atlasParticleDensity - prevPDensity) >= 1
        ) {
          prevPStyle = next.atlasParticleStyle;
          prevPDensity = next.atlasParticleDensity;
          rebuildAuraParticles(next.atlasParticleStyle, next.atlasParticleDensity);
        }
      },
      playAct: playActInternal,
      playRandomAct: (silent = false) => {
        const chosen = pickRandomAtlasAct(ATLAS_ANIMATIONS, recentIds);
        playActInternal(chosen.id, silent);
      },
      boop: () => {
        clickSquish = 1.0;
        playAtlasSound('boop', configRef.current.atlasSoundEnabled);
        spawnBurst('stars', 7);
        if (!activeAnim) {
          currentExpr = 'happy';
          window.setTimeout(() => {
            if (!activeAnim) currentExpr = moodToExpression(targetMood);
          }, 900);
        }
      },
      setMood: (m, al) => {
        targetMood = m;
        currentAudioLevel = al;
        if (!activeAnim) {
          currentExpr = moodToExpression(m);
        }
      },
    };

    let cachedRect: DOMRect | null = null;
    const refreshRect = () => {
      cachedRect = renderer.domElement.getBoundingClientRect();
    };

    const updateLook = (cx: number, cy: number) => {
      if (!cachedRect) refreshRect();
      const rect = cachedRect;
      if (!rect || !rect.width || !rect.height) return;
      eyeLookX = THREE.MathUtils.clamp(((cx - rect.left) / rect.width) * 2 - 1, -1, 1);
      eyeLookY = THREE.MathUtils.clamp(-(((cy - rect.top) / rect.height) * 2 - 1), -1, 1);
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      pointerDownTime = performance.now();
      petAccum = 0;
      refreshRect();
      updateLook(e.clientX, e.clientY);
    };

    const onPointerMove = (e: PointerEvent) => {
      updateLook(e.clientX, e.clientY);
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      dragRotY += dx * 0.008;
      dragRotX = THREE.MathUtils.clamp(dragRotX + dy * 0.008, -0.7, 0.7);
      dragStartX = e.clientX;
      dragStartY = e.clientY;

      petAccum += Math.abs(dx) + Math.abs(dy);
      if (petAccum > 135 && performance.now() - pointerDownTime > 220) {
        petAccum = 0;
        currentExpr = 'love';
        spawnBurst('hearts', 5);
        playAtlasSound('purr', configRef.current.atlasSoundEnabled);
        emitStatus({
          actId: 'cat_stretch_purr',
          actName: 'Purring... Atlas loves pets!',
          icon: '💖',
          index: 0,
          total: ATLAS_ANIMATIONS.length,
          isPetting: true,
        });
      }
    };

    const onPointerUp = () => {
      if (!isDragging) return;
      isDragging = false;
      if (performance.now() - pointerDownTime < 220) {
        runtimeRef.current?.boop();
      }
    };

    const onDoubleClick = () => {
      runtimeRef.current?.playRandomAct(false);
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('dblclick', onDoubleClick);

    let lastW = container.clientWidth;
    let lastH = container.clientHeight;
    const resize = () => {
      const w = Math.round(container.clientWidth);
      const h = Math.round(container.clientHeight);
      if (!w || !h || (w === lastW && h === lastH)) return;
      lastW = w;
      lastH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.render(scene, camera);
      cachedRect = null;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const clock = new THREE.Clock();
    let rafId = 0;
    let isDisposed = false;
    let isVisible = true;
    let lastDrawnExpr: AtlasExpression | '' = '';
    let lastDrawnLx = Number.NaN;
    let lastDrawnLy = Number.NaN;
    let lastDrawnBlink = Number.NaN;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const scheduleNextFrame = () => {
      if (isDisposed || !isVisible || document.hidden) return;
      rafId = requestAnimationFrame(animate);
    };

    const animate = () => {
      rafId = 0;
      if (isDisposed || !isVisible || document.hidden) return;
      scheduleNextFrame();
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const cfg = configRef.current;

      blinkTimer += dt;
      if (blinkTimer > 3.5) {
        blinkFactor = Math.sin(((blinkTimer - 3.5) / 0.16) * Math.PI);
        if (blinkTimer > 3.66) {
          blinkTimer = 0;
          blinkFactor = 0;
        }
      }

      const idleBob = reducedMotion ? 0 : Math.sin(elapsed * 2.1) * 0.11;
      let px = 0;
      let py = idleBob;
      let pz = 0;
      let rx = -eyeLookY * 0.15;
      let ry = eyeLookX * 0.28;
      let rz = 0;
      let sx = 1;
      let sy = 1;
      let sz = 1;
      let earWiggle = reducedMotion ? 0 : Math.sin(elapsed * 2.4) * 0.05;
      let handL: [number, number, number, number] = [0, Math.sin(elapsed * 2.2) * 0.08, 0, 0.25];
      let handR: [number, number, number, number] = [0, Math.cos(elapsed * 2.2) * 0.08, 0, -0.25];
      let ringSpdMult = 1;
      let ringTiltOff = 0;
      let ringScale = 1;
      let starScale = 1 + (reducedMotion ? 0 : Math.sin(elapsed * 4.2) * 0.14);
      let starSpd = 1;
      let visorGlow = 1 + currentAudioLevel * 1.1;

      if (activeAnim) {
        animElapsed += dt * cfg.atlasAnimSpeed;
        const p = Math.min(animElapsed / activeAnim.dur, 1);
        const k = activeAnim.k(animElapsed, p) || {};
        const sq = cfg.atlasSquish;

        px += k.x || 0;
        py += k.y || 0;
        pz += k.z || 0;
        rx += k.rx || 0;
        ry += k.ry || 0;
        rz += k.rz || 0;
        if (k.sx) sx = 1 + (k.sx - 1) * sq;
        if (k.sy) sy = 1 + (k.sy - 1) * sq;
        if (k.sz) sz = 1 + (k.sz - 1) * sq;
        if (k.ear !== undefined) earWiggle = k.ear;
        if (k.handL) handL = k.handL;
        if (k.handR) handR = k.handR;
        if (k.ringSpd !== undefined) ringSpdMult = k.ringSpd;
        if (k.ringTilt !== undefined) ringTiltOff = k.ringTilt;
        if (k.ringScale !== undefined) ringScale = k.ringScale;
        if (k.starScale !== undefined) starScale = k.starScale;
        if (k.starSpd !== undefined) starSpd = k.starSpd;
        if (k.visorGlow !== undefined) visorGlow = k.visorGlow;

        if (p >= 1) {
          activeAnim = null;
          currentExpr = moodToExpression(targetMood);
          emitStatus({
            actId: null,
            actName: 'Idle: Gentle Float',
            icon: '✨',
            index: 0,
            total: ATLAS_ANIMATIONS.length,
          });
        }
      } else if (
        cfg.atlasAutoAct &&
        !reducedMotion &&
        performance.now() - lastAutoActTime > 10500
      ) {
        runtimeRef.current?.playRandomAct(true);
      }

      if (clickSquish > 0.01) {
        const bounce = Math.sin(clickSquish * Math.PI * 3) * clickSquish * 0.22 * cfg.atlasSquish;
        sx += bounce;
        sy -= bounce;
        clickSquish *= 0.9;
      }

      if (!isDragging) {
        dragRotX *= 0.92;
        dragRotY *= 0.92;
      }

      atlasRoot.position.set(px, py, pz);
      atlasRoot.scale.setScalar(cfg.atlasScale);
      bodyGroup.rotation.set(rx + dragRotX, ry + dragRotY, rz);
      bodyGroup.scale.set(sx, sy, sz);

      leftHandPivot.position.set(-1.32 + handL[0], -0.18 + handL[1], 0.28 + handL[2]);
      leftHandPivot.rotation.z = handL[3];
      rightHandPivot.position.set(1.32 + handR[0], -0.18 + handR[1], 0.28 + handR[2]);
      rightHandPivot.rotation.z = handR[3];

      coreMat.emissiveIntensity = 1.2 * visorGlow;
      coreGem.rotation.y += dt * 1.4;

      if (leftEarObj && rightEarObj) {
        leftEarObj.rotation.z = 0.42 + earWiggle;
        rightEarObj.rotation.z = -0.42 - earWiggle;
      }

      ringPivot.visible = cfg.atlasRingEnabled;
      ringPivot.rotation.z = THREE.MathUtils.degToRad(cfg.atlasRingTilt) + ringTiltOff;
      if (!reducedMotion) {
        ringPivot.rotation.y += dt * 0.75 * cfg.atlasRingSpeed * ringSpdMult;
        starPivot.rotation.y += dt * 0.35 * starSpd;
        starGroup.rotation.z = Math.sin(elapsed * 2.5) * 0.2;
      }
      ringPivot.scale.setScalar(ringScale);
      mainRing.scale.set(1, 1, cfg.atlasRingThick);
      secondRing.visible = cfg.atlasRingDouble;
      starGroup.scale.setScalar(starScale);

      if (auraPoints && !reducedMotion) {
        auraPoints.rotation.y += dt * 0.08;
        auraPoints.rotation.x += dt * 0.03;
      }

      for (let i = burstSprites.length - 1; i >= 0; i--) {
        const b = burstSprites[i];
        b.sprite.position.x += b.vx;
        b.sprite.position.y += b.vy;
        b.sprite.position.z += b.vz;
        b.life -= b.decay;
        b.sprite.material.opacity = Math.max(0, b.life);
        if (b.life <= 0) {
          scene.remove(b.sprite);
          b.sprite.material.dispose();
          burstSprites.splice(i, 1);
        }
      }

      if (faceCtx) {
        const qLx = Math.round(eyeLookX * 50) / 50;
        const qLy = Math.round(eyeLookY * 50) / 50;
        const qBlink = Math.round(blinkFactor * 30) / 30;
        if (
          currentExpr !== lastDrawnExpr ||
          qLx !== lastDrawnLx ||
          qLy !== lastDrawnLy ||
          qBlink !== lastDrawnBlink
        ) {
          drawAtlasFace(faceCtx, currentExpr, eyeLookX, eyeLookY, blinkFactor);
          faceTexture.needsUpdate = true;
          lastDrawnExpr = currentExpr;
          lastDrawnLx = qLx;
          lastDrawnLy = qLy;
          lastDrawnBlink = qBlink;
        }
      }

      renderer.render(scene, camera);
    };

    const onVisibilityChange = () => {
      if (!document.hidden && isVisible && rafId === 0) {
        clock.getDelta();
        scheduleNextFrame();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const intersectionObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const visibleNow = entries.some((entry) => entry.isIntersecting);
              isVisible = visibleNow;
              if (visibleNow && !document.hidden && rafId === 0) {
                clock.getDelta();
                scheduleNextFrame();
              } else if (!visibleNow && rafId !== 0) {
                cancelAnimationFrame(rafId);
                rafId = 0;
              }
            },
            { threshold: 0.05 },
          )
        : null;
    intersectionObserver?.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(rafId);
      rafId = 0;
    };

    const onContextRestored = () => {
      if (!isDisposed && isVisible && !document.hidden && rafId === 0) {
        clock.getDelta();
        scheduleNextFrame();
      }
    };

    dom.addEventListener('webglcontextlost', onContextLost, false);
    dom.addEventListener('webglcontextrestored', onContextRestored, false);

    animate();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      dom.removeEventListener('webglcontextlost', onContextLost, false);
      dom.removeEventListener('webglcontextrestored', onContextRestored, false);
      intersectionObserver?.disconnect();
      ro.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('dblclick', onDoubleClick);
      burstSprites.forEach((b) => {
        scene.remove(b.sprite);
        b.sprite.material.dispose();
      });
      emojiTexCache.forEach((t) => t.dispose());
      haloMat.map?.dispose();
      haloMat.dispose();
      faceTexture.dispose();
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
      runtimeRef.current = null;
    };
  }, []);

  const bgClass = BG_THEME_CLASSES[config.atlasBgTheme] || BG_THEME_CLASSES.workspace;

  if (webglError) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden rounded-3xl ${bgClass} ${className}`}
      >
        <button
          type="button"
          onClick={() => runtimeRef.current?.boop()}
          className="group relative flex h-28 w-28 items-center justify-center rounded-full shadow-2xl transition-transform hover:scale-105 cursor-pointer"
          style={{
            background: `radial-gradient(circle at 32% 28%, ${config.atlasBodyColor}, ${config.atlasGlowColor})`,
          }}
          aria-label="Atlas 3D Companion Fallback"
        >
          <span className="text-3xl">{actStatus.icon}</span>
        </button>
      </div>
    );
  }

  return (
    <div
      className={`relative select-none ${bgClass} ${className}`}
      style={{ touchAction: 'pan-y' }}
    >
      {showActPill && (
        <div className="pointer-events-none absolute top-2.5 left-1/2 z-10 -translate-x-1/2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-purple-300/35 bg-slate-950/75 px-3 py-1 text-[11px] font-semibold text-purple-100 shadow-lg backdrop-blur-md whitespace-nowrap">
            <span>{actStatus.icon}</span>
            <span>{actStatus.actName}</span>
            <span className="rounded-full bg-purple-500/25 px-1.5 py-0.5 text-[9.5px] font-bold text-purple-200">
              {actStatus.index > 0 ? `${actStatus.index}/${actStatus.total}` : `${actStatus.total} Acts`}
            </span>
          </div>
        </div>
      )}
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
    </div>
  );
}
