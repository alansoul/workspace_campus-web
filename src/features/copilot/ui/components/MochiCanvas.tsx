'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createBlobCreature } from '../../engine/blobCreature.js';
import { createGPUFurPhysics } from '../../engine/gpuPhysics.js';
import { createGPUFurSystem } from '../../engine/furSystem.js';
import { createEnvironmentManager } from '../../engine/environments.js';
import {
  MochiAction,
  MochiCustomizationConfig,
  MochiMood,
} from '../../types/mochi.types';

interface MochiCanvasProps {
  config: MochiCustomizationConfig;
  mood?: MochiMood;
  audioLevel?: number;
  boopTrigger?: number;
  activeAction?: MochiAction;
  actionTrigger?: number;
  className?: string;
  interactiveZoom?: boolean;
  showHint?: boolean;
}

interface MochiRuntimeHandle {
  applyConfig: (cfg: MochiCustomizationConfig) => void;
  setMood: (mood: MochiMood, audioLevel: number) => void;
  boop: () => void;
  triggerAction: (action: MochiAction) => void;
  toggleMirror: () => void;
  flipCamera: () => void;
  resetAR: () => void;
}

export function MochiCanvas({
  config,
  mood = 'idle',
  audioLevel = 0,
  boopTrigger = 0,
  activeAction = 'idle',
  actionTrigger = 0,
  className = '',
  interactiveZoom = false,
  showHint = false,
}: MochiCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const runtimeRef = useRef<MochiRuntimeHandle | null>(null);
  const configRef = useRef(config);
  const moodRef = useRef(mood);
  const audioRef = useRef(audioLevel);

  const [webglError, setWebglError] = useState(false);
  const [arStatus, setArStatus] = useState('');
  const [mirrored, setMirrored] = useState(true);

  useEffect(() => {
    configRef.current = config;
    runtimeRef.current?.applyConfig(config);
  }, [config]);

  useEffect(() => {
    moodRef.current = mood;
    audioRef.current = audioLevel;
    runtimeRef.current?.setMood(mood, audioLevel);
  }, [mood, audioLevel]);

  useEffect(() => {
    if (boopTrigger > 0) {
      runtimeRef.current?.boop();
    }
  }, [boopTrigger]);

  useEffect(() => {
    if (actionTrigger > 0 && activeAction !== 'idle') {
      runtimeRef.current?.triggerAction(activeAction);
    }
  }, [actionTrigger, activeAction]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: true,
      });
    } catch {
      queueMicrotask(() => setWebglError(true));
      return;
    }

    const width = Math.max(120, container.clientWidth);
    const height = Math.max(120, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = configRef.current.environment === 'highrise';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.position = 'relative';
    renderer.domElement.style.zIndex = '1';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(0.0, 0.45, 5.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableZoom = interactiveZoom;
    controls.enablePan = false;
    controls.minDistance = 2.6;
    controls.maxDistance = 14.0;
    controls.maxPolarAngle = Math.PI * 0.62;
    controls.target.set(0, 0.05, 0);

    const initial = configRef.current;

    const keyLight = new THREE.DirectionalLight(
      initial.keyColor,
      initial.lightIntensity * 1.4,
    );
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.radius = 2.5;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(
      '#c4b5fd',
      initial.rimIntensity * 1.2,
    );
    rimLight.position.set(-2.4, 1.8, -3.2);
    scene.add(rimLight);

    const hemiLight = new THREE.HemisphereLight('#f5d0fe', '#1e1b4b', 0.85);
    scene.add(hemiLight);

    const creature = createBlobCreature();
    scene.add(creature.root);

    let gpuPhysics: ReturnType<typeof createGPUFurPhysics>;
    let furSystem: ReturnType<typeof createGPUFurSystem>;
    let envManager: ReturnType<typeof createEnvironmentManager>;
    try {
      gpuPhysics = createGPUFurPhysics(renderer);
      const activeGpu = initial.gpuFurEnabled && gpuPhysics.isGPGPUActive;
      furSystem = createGPUFurSystem(creature.bodyGeometry, {
        ...initial,
        gpuFurEnabled: activeGpu,
      });
      creature.root.add(furSystem.shellMesh);
      creature.root.add(furSystem.strandMesh);

      envManager = createEnvironmentManager({
        scene,
        renderer,
        container,
        keyLight,
        rimLight,
        hemiLight,
        furSystem,
        camera,
      });
    } catch {
      renderer.dispose();
      renderer.domElement.remove();
      queueMicrotask(() => setWebglError(true));
      return;
    }

    envManager.onARStatusChange((status: string) => {
      setArStatus(status);
    });

    let currentEnv = initial.environment;

    const frameCameraForEnv = (envId: string) => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      const aspect = w / h;
      const zoomAdjust = aspect < 0.85 ? Math.min(1.55, 0.9 / aspect) : 1.0;

      const isDesk = envId === 'highrise';
      const isAR = envId === 'ar';
      const s = isDesk || isAR ? 0.25 : 1.0;
      const deskX = isDesk ? -0.14 : 0.0;
      const deskZ = isDesk ? 0.42 : 0.0;

      creature.setEnvironmentScale(s, deskX, deskZ);
      const targetY = isDesk || isAR ? -0.94 * (1.0 - s) + 0.05 * s : -0.14;
      if (isAR) {
        controls.target.set(0.0, targetY, 0.0);
        camera.position.set(0.0, 0.35, 6.2 * zoomAdjust);
        controls.minDistance = 1.4;
        controls.maxDistance = 14.0 * zoomAdjust;
      } else {
        controls.target.set(deskX, targetY, deskZ);
        camera.position.set(
          deskX,
          targetY + 0.22 * s,
          deskZ + (envId === 'transparent' ? 5.15 : 6.0) * s * zoomAdjust,
        );
        controls.minDistance = 2.4 * s;
        controls.maxDistance = 14.0 * s * zoomAdjust;
      }
      controls.update();
    };

    const syncLighting = (cfg: MochiCustomizationConfig) => {
      const rad = (cfg.lightAngle * Math.PI) / 180.0;
      const lx = Math.sin(rad) * 2.8;
      const ly = 2.1;
      const lz = Math.cos(rad) * 2.8;
      keyLight.position.set(lx, ly, lz);
      keyLight.intensity = cfg.lightIntensity * 1.35;
      keyLight.color.set(cfg.keyColor);
      rimLight.intensity = cfg.rimIntensity * 1.15;

      const u = furSystem.sharedUniforms;
      u.uKeyLightColor.value.set(cfg.keyColor);
      u.uKeyLightDir.value.set(lx, ly, lz).normalize();
      u.uKeyLightIntensity.value = cfg.lightIntensity;
      u.uRimIntensity.value = cfg.rimIntensity;
      creature.skinMaterial.color.set(cfg.baseColor).multiplyScalar(0.55);
    };

    const applyConfig = (cfg: MochiCustomizationConfig) => {
      if (cfg.environment !== currentEnv) {
        currentEnv = cfg.environment;
        envManager.setEnvironment(cfg.environment);
        renderer.shadowMap.autoUpdate = cfg.environment === 'highrise';
        frameCameraForEnv(cfg.environment);
      }

      creature.updateTentacleColors(cfg.baseColor, cfg.tipColor);

      const u = furSystem.sharedUniforms;
      u.uBaseColor.value.set(cfg.baseColor);
      u.uTipColor.value.set(cfg.tipColor);
      u.uFurLength.value = cfg.furLength;
      u.uClumping.value = cfg.clumping;
      u.uCurliness.value = cfg.curliness;
      u.uRoughness.value = cfg.roughness;
      u.uSpecular.value = cfg.specular;
      u.uWindStrength.value = cfg.windStrength;
      furSystem.updateDensity(cfg.furDensity);
      furSystem.setGPUFurEnabled(cfg.gpuFurEnabled && gpuPhysics.isGPGPUActive);
      syncLighting(cfg);
    };

    envManager.setEnvironment(initial.environment);
    frameCameraForEnv(initial.environment);
    applyConfig(initial);
    creature.setMood(moodRef.current, audioRef.current);

    let boopShockwave = 0.0;
    const triggerBoop = () => {
      creature.triggerBoop();
      boopShockwave = 1.0;
    };

    runtimeRef.current = {
      applyConfig,
      setMood: (nextMood, nextAudio) => {
        const sens = configRef.current.reactionSensitivity || 1.0;
        creature.setMood(nextMood, Math.min(1, nextAudio * sens));
        if (nextMood === 'happy') {
          boopShockwave = Math.max(boopShockwave, 0.45 * sens);
        }
      },
      boop: triggerBoop,
      triggerAction: (nextAction) => {
        const mapped =
          nextAction === 'happy_spin' || nextAction === 'rainbow_aura_twirl'
            ? 'celebrate_twirl'
            : nextAction === 'wave_bounce'
              ? 'wave_tentacles'
              : nextAction === 'speed_typing'
                ? 'typing_curious'
                : nextAction === 'surprised_jump' || nextAction === 'mind_blown'
                  ? 'startled_shake'
                  : nextAction;
        creature.triggerAction(mapped);
        if (nextAction !== 'idle') {
          boopShockwave = Math.max(boopShockwave, 0.55);
        }
      },
      toggleMirror: () => setMirrored(envManager.toggleMirror()),
      flipCamera: () => envManager.flipCamera(),
      resetAR: () => {
        creature.resetPlacement();
        envManager.resetARAnchor();
      },
    };

    // Interactive petting, combing & click-to-boop raycaster
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2(0, 0);
    const pointerLocalPos = new THREE.Vector3(0, 0, 2);
    const prevPointerLocalPos = new THREE.Vector3(0, 0, 2);
    const pointerVelocity = new THREE.Vector3(0, 0, 0);
    let isPointerOverCreature = false;
    const pointerDown = { x: 0, y: 0 };

    let cachedRect: DOMRect | null = null;
    const refreshRect = () => {
      cachedRect = renderer.domElement.getBoundingClientRect();
    };

    const updatePointer = (clientX: number, clientY: number) => {
      if (!cachedRect) refreshRect();
      const rect = cachedRect;
      if (!rect || !rect.width || !rect.height) return;
      pointerNDC.x = ((clientX - rect.left) / rect.width) * 2.0 - 1.0;
      pointerNDC.y = -((clientY - rect.top) / rect.height) * 2.0 + 1.0;

      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObject(creature.bodyMesh, false);
      if (hits.length > 0) {
        prevPointerLocalPos.copy(pointerLocalPos);
        pointerLocalPos.copy(hits[0].point);
        creature.root.worldToLocal(pointerLocalPos);
        if (isPointerOverCreature) {
          pointerVelocity
            .subVectors(pointerLocalPos, prevPointerLocalPos)
            .multiplyScalar(32.0);
        }
        isPointerOverCreature = true;
        container.style.cursor = 'pointer';
      } else {
        isPointerOverCreature = false;
        pointerVelocity.multiplyScalar(0.5);
        container.style.cursor = 'grab';
      }
    };

    const onPointerMove = (e: PointerEvent) => updatePointer(e.clientX, e.clientY);
    const onPointerDown = (e: PointerEvent) => {
      pointerDown.x = e.clientX;
      pointerDown.y = e.clientY;
      refreshRect();
      updatePointer(e.clientX, e.clientY);
      if (isPointerOverCreature) controls.enabled = false;
    };
    const onPointerUp = (e: PointerEvent) => {
      controls.enabled = true;
      const dist = Math.hypot(e.clientX - pointerDown.x, e.clientY - pointerDown.y);
      if (dist < 6 && isPointerOverCreature) {
        triggerBoop();
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);

    let lastW = width;
    let lastH = height;
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(120, Math.round(entry.contentRect.width));
      const h = Math.max(120, Math.round(entry.contentRect.height));
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      cachedRect = null;
      frameCameraForEnv(configRef.current.environment);
      renderer.render(scene, camera);
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let elapsedTime = 0;
    const webglDisp = new THREE.Vector3();
    const webglVel = new THREE.Vector3();
    const webglForce = new THREE.Vector3();
    let rafId = 0;
    let isDisposed = false;
    let isVisible = true;

    const scheduleNextFrame = () => {
      if (isDisposed || !isVisible || document.hidden) return;
      rafId = requestAnimationFrame(animate);
    };

    const animate = () => {
      rafId = 0;
      if (isDisposed || !isVisible || document.hidden) return;
      scheduleNextFrame();
      const dt = Math.min(clock.getDelta(), 0.033);
      elapsedTime += dt;
      controls.update();

      if (boopShockwave > 0.001) {
        boopShockwave *= Math.exp(-dt * 2.8);
      } else {
        boopShockwave = 0;
      }
      pointerVelocity.multiplyScalar(Math.exp(-dt * 12.0));

      const cfg = configRef.current;
      const dynamicWind =
        cfg.windStrength +
        (moodRef.current === 'speaking' ? audioRef.current * 0.65 : 0);

      (
        creature.update as unknown as (
          dt: number,
          ndc: THREE.Vector2,
          camPos: THREE.Vector3,
          isAR: boolean,
        ) => void
      )(dt, pointerNDC, camera.position, cfg.environment === 'ar');
      envManager.update(elapsedTime, dynamicWind, creature.root);

      const useGpu = cfg.gpuFurEnabled && gpuPhysics.isGPGPUActive;
      let physicsTexture = gpuPhysics.fallbackTexture;
      if (useGpu) {
        physicsTexture = gpuPhysics.step({
          time: elapsedTime,
          dt,
          windStrength: dynamicWind,
          creatureVelocity: creature.animState.velocity,
          creatureAngularVel: creature.animState.angularVelocity,
          pointerLocalPos,
          pointerVelocity,
          pointerActive: isPointerOverCreature,
          boopShockwave,
        });
      } else {
        webglForce.set(0, -0.32, 0);
        webglForce.addScaledVector(creature.animState.velocity, -1.65);
        if (isPointerOverCreature) {
          webglForce.addScaledVector(pointerVelocity, 0.85);
        }
        webglForce.addScaledVector(webglDisp, -24.0);
        webglVel.addScaledVector(webglForce, dt);
        webglVel.multiplyScalar(Math.exp(-5.5 * dt));
        webglDisp.addScaledVector(webglVel, dt);
        if (webglDisp.lengthSq() > 0.64) {
          webglDisp.normalize().multiplyScalar(0.8);
        }
      }

      const u = furSystem.sharedUniforms;
      (u.uPhysicsTex as { value: THREE.Texture | null }).value = physicsTexture;
      u.uTime.value = elapsedTime;
      u.uPointerLocalPos.value.copy(pointerLocalPos);
      u.uPointerActive.value = isPointerOverCreature ? 1.0 : 0.0;
      u.uWebGLInertia.value.copy(webglDisp);
      u.uBoopShockwave.value = boopShockwave;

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

    domEl.addEventListener('webglcontextlost', onContextLost, false);
    domEl.addEventListener('webglcontextrestored', onContextRestored, false);

    animate();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      domEl.removeEventListener('webglcontextlost', onContextLost, false);
      domEl.removeEventListener('webglcontextrestored', onContextRestored, false);
      intersectionObserver?.disconnect();
      resizeObserver.disconnect();
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      runtimeRef.current = null;
      envManager.dispose();
      controls.dispose();
      renderer.dispose();
      domEl.remove();
    };
  }, [interactiveZoom]);

  if (webglError) {
    return (
      <div
        className={`flex items-center justify-center rounded-3xl bg-purple-50 text-xs font-medium text-purple-700 ${className}`}
      >
        Mochi 3D preview requires WebGL support.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative overflow-visible select-none ${className}`}
    >
      {config.environment === 'ar' && (
        <div className="pointer-events-auto absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/30 bg-slate-900/85 px-3 py-1 text-[11px] font-medium text-white">
          {arStatus && <span className="max-w-36 truncate text-white/80">{arStatus}</span>}
          <button
            type="button"
            onClick={() => runtimeRef.current?.toggleMirror()}
            className="rounded-full bg-white/15 px-2 py-0.5 hover:bg-white/25"
          >
            {mirrored ? 'Unmirror' : 'Mirror'}
          </button>
          <button
            type="button"
            onClick={() => runtimeRef.current?.flipCamera()}
            className="rounded-full bg-white/15 px-2 py-0.5 hover:bg-white/25"
          >
            Flip
          </button>
          <button
            type="button"
            onClick={() => runtimeRef.current?.resetAR()}
            className="rounded-full bg-white/15 px-2 py-0.5 hover:bg-white/25"
          >
            Reset
          </button>
        </div>
      )}
      {showHint && config.environment !== 'ar' && (
        <div className="pointer-events-none absolute bottom-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900/55 px-2.5 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-xs">
          Drag fur to pet · Click Mochi to boop
        </div>
      )}
    </div>
  );
}
