import * as THREE from 'three';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Computes plushy Jellyfish dome vs 7-lobe scalloped collar + crown-spot coloring zone.
 * Returns 0.0 on the snowy white dome top, soft spotted patches on the crown,
 * and 1.0 across the scalloped sky-blue lower collar.
 */
export function evaluatePlushZone(x, y, z) {
  const rHoriz = Math.hypot(x, z);
  const theta = Math.atan2(z, x);
  const scallopWave = Math.cos(theta * 7.0) * 0.045;
  const collarBlend = smoothstep(0.08 + scallopWave, -0.18 + scallopWave, y);

  // Organic scattered pastel sky-blue spots across upper snowy dome (avoiding face front center)
  const frontFaceClear = smoothstep(0.42, 0.72, Math.hypot(x, y - 0.04)) + smoothstep(0.55, 0.25, z);
  const spotField =
    Math.sin(x * 7.4 + 0.8) * Math.cos(z * 6.9 - 0.5) * Math.sin(y * 8.2 + 1.1) +
    0.45 * Math.cos(x * 11.2 - z * 9.8 + y * 5.0);
  const domeMask = smoothstep(0.10, 0.36, y);
  const spots = smoothstep(0.46, 0.78, spotField) * domeMask * Math.min(1.0, frontFaceClear) * 0.88;

  const baseLower = smoothstep(0.32, 0.88, rHoriz) * smoothstep(0.16, -0.08, y) * 0.45;
  return Math.max(collarBlend, Math.max(spots, baseLower));
}

export function evaluateFollicleMask(x, y, z) {
  const isFront = z > 0.48 ? 1.0 : 0.0;
  const eyeLeft = Math.hypot(x + 0.31, y - 0.06);
  const eyeRight = Math.hypot(x - 0.31, y - 0.06);
  const mouthDist = Math.hypot(x * 1.15, (y - 0.01) * 1.9);

  // Sparse short plush velvet directly around eyes & tiny chestnut smile so expressions stay sharp
  const eyeCutLeft = smoothstep(0.095, 0.20, eyeLeft);
  const eyeCutRight = smoothstep(0.095, 0.20, eyeRight);
  const mouthCut = smoothstep(0.075, 0.16, mouthDist);
  const faceMask = 1.0 - isFront * (1.0 - Math.min(eyeCutLeft, eyeCutRight, mouthCut));

  // Slightly shorter pile underneath the flat tentacle base
  const bottomMask = smoothstep(-0.56, -0.28, y) * 0.58 + 0.42;
  return Math.max(0.08, Math.min(1.0, faceMask * bottomMask));
}

export function evaluateGroomFlow(x, y, z, nx, ny, nz) {
  const len = Math.hypot(x, y, z) || 1.0;
  let gx = x / len;
  let gy = y / len;
  let gz = z / len;

  // Soft downward plush drape over the jellyfish dome & scalloped bell rim
  gy -= 0.42;
  gx *= 0.85;
  gz *= 0.85;

  const dotGN = gx * nx + gy * ny + gz * nz;
  gx -= dotGN * nx;
  gy -= dotGN * ny;
  gz -= dotGN * nz;

  const gLen = Math.hypot(gx, gy, gz) || 1.0;
  return [gx / gLen, gy / gLen, gz / gLen];
}

/**
 * Sculpts the marshmallow-soft Jellyfish plushy silhouette matching the reference plushy:
 * - Rounded snowy-white plush dome (no cat ears!)
 * - 7 puffed scalloped skirt lobes around the equator/lower bell
 * - Gentle flat underside where the 6 plush tentacles attach
 */
export function sculptBlobPosition(nx, ny, nz) {
  let vx = nx;
  let vy = ny;
  let vz = nz;

  const theta = Math.atan2(vz, vx);
  const rHoriz = Math.hypot(vx, vz);

  // Base mushroom/jellyfish bell proportions: wider rounded dome, tucked bottom
  vx *= 1.08;
  vz *= 1.02;

  if (vy >= 0.0) {
    // Soft plush dome crown
    vy = Math.pow(vy, 0.92) * 0.86;
    const crownTaper = 1.0 - Math.pow(vy, 1.9) * 0.14;
    vx *= crownTaper;
    vz *= crownTaper;
  } else {
    // Gently flattened lower bell rim (-0.42 bottom cap)
    vy = -Math.pow(-vy, 0.72) * 0.40;
  }

  // 7-lobe scalloped puffy jellyfish collar skirt (-0.26 <= ny <= 0.14)
  const collarBand = smoothstep(0.22, -0.05, ny) * smoothstep(-0.62, -0.18, ny);
  const rawLobes = Math.cos(theta * 7.0 + 0.42);
  const lobePuff = Math.pow(Math.max(0.0, rawLobes * 0.5 + 0.5), 1.35);
  const radialScale = 1.0 + collarBand * (0.14 + 0.16 * lobePuff);
  vx *= radialScale;
  vz *= radialScale;
  vy -= collarBand * lobePuff * 0.08;

  // Subtle plush pillow squish on the front cheeks
  const cheekBand = smoothstep(0.55, 0.85, vz) * smoothstep(-0.35, 0.15, vy);
  vx *= 1.0 + cheekBand * 0.04;

  // Softly flatten subtle eye sockets so glassy obsidian eyes nestle naturally
  const frontFactor = smoothstep(0.62, 0.90, vz);
  if (frontFactor > 0.01) {
    const leftEyeD = Math.hypot(vx + 0.31, vy - 0.06);
    const rightEyeD = Math.hypot(vx - 0.31, vy - 0.06);
    const leftIndent = smoothstep(0.18, 0.03, leftEyeD) * 0.045 * frontFactor;
    const rightIndent = smoothstep(0.18, 0.03, rightEyeD) * 0.045 * frontFactor;
    vz -= leftIndent + rightIndent;
  }

  // Normalize tiny safety check for zero-length
  if (rHoriz > 1.8) {
    vx *= 1.8 / rHoriz;
    vz *= 1.8 / rHoriz;
  }

  return [vx, vy, vz];
}

function buildSculptedBodyGeometry() {
  const geo = new THREE.SphereGeometry(1.0, 64, 48);
  const posAttr = geo.attributes.position;
  const count = posAttr.count;
  const sculptedPos = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const nx = posAttr.getX(i);
    const ny = posAttr.getY(i);
    const nz = posAttr.getZ(i);
    const [vx, vy, vz] = sculptBlobPosition(nx, ny, nz);
    sculptedPos[i * 3] = vx;
    sculptedPos[i * 3 + 1] = vy;
    sculptedPos[i * 3 + 2] = vz;
    posAttr.setXYZ(i, vx, vy, vz);
  }

  geo.computeVertexNormals();
  const normAttr = geo.attributes.normal;
  const maskArray = new Float32Array(count);
  const groomArray = new Float32Array(count * 3);
  const plushZoneArray = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const x = sculptedPos[i * 3];
    const y = sculptedPos[i * 3 + 1];
    const z = sculptedPos[i * 3 + 2];
    const nx = normAttr.getX(i);
    const ny = normAttr.getY(i);
    const nz = normAttr.getZ(i);

    maskArray[i] = evaluateFollicleMask(x, y, z);
    plushZoneArray[i] = evaluatePlushZone(x, y, z);
    const [gx, gy, gz] = evaluateGroomFlow(x, y, z, nx, ny, nz);
    groomArray[i * 3] = gx;
    groomArray[i * 3 + 1] = gy;
    groomArray[i * 3 + 2] = gz;
  }

  geo.setAttribute('aFollicleMask', new THREE.BufferAttribute(maskArray, 1));
  geo.setAttribute('aGroomTangent', new THREE.BufferAttribute(groomArray, 3));
  geo.setAttribute('aPlushZone', new THREE.BufferAttribute(plushZoneArray, 1));
  return geo;
}

/**
 * Generates one smooth soft-plush tapered tentacle geometry along custom anchor & curl profile.
 */
function createTentacleMesh(spec, material, tipMaterial) {
  const group = new THREE.Group();
  const points = [
    new THREE.Vector3(spec.ax, -0.32, spec.az),
    new THREE.Vector3(spec.ax + spec.curlX * 0.25, -0.58, spec.az + spec.curlZ * 0.25),
    new THREE.Vector3(spec.ax + spec.curlX * 0.72, -0.92 * spec.lenScale, spec.az + spec.curlZ * 0.72),
    new THREE.Vector3(spec.ax + spec.curlX, -1.24 * spec.lenScale, spec.az + spec.curlZ),
    new THREE.Vector3(spec.ax + spec.curlX * 0.86, -1.32 * spec.lenScale, spec.az + spec.curlZ * 0.88),
  ];

  const curve = new THREE.CatmullRomCurve3(points);
  const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.088, 10, false);

  // Taper slightly toward rounded tentacle end
  const pos = tubeGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i);
    const t = Math.max(0, Math.min(1, (-0.32 - py) / (1.0 * spec.lenScale)));
    const centerOnCurve = curve.getPoint(Math.min(0.99, t));
    const scaleRadius = 1.0 - Math.sin(t * Math.PI * 0.7) * 0.14 + (t > 0.75 ? 0.12 : 0.0);
    pos.setXYZ(
      i,
      centerOnCurve.x + (pos.getX(i) - centerOnCurve.x) * scaleRadius,
      centerOnCurve.y + (pos.getY(i) - centerOnCurve.y) * scaleRadius,
      centerOnCurve.z + (pos.getZ(i) - centerOnCurve.z) * scaleRadius
    );
  }
  tubeGeo.computeVertexNormals();

  const tubeMesh = new THREE.Mesh(tubeGeo, material);
  group.add(tubeMesh);

  // Soft plush rounded end bulb matching stitched plushy tentacles
  const endPt = points[4];
  const tipGeo = new THREE.SphereGeometry(0.092, 12, 10);
  const tipMesh = new THREE.Mesh(tipGeo, tipMaterial);
  tipMesh.position.copy(endPt);
  group.add(tipMesh);

  return { group, phase: spec.phase, baseCurlX: spec.curlX, spec };
}

export function createBlobCreature() {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'MochiJellyfishCreature';

  const bodyGeometry = buildSculptedBodyGeometry();
  const baseBodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#eef7ff'),
    roughness: 0.92,
    metalness: 0.0
  });
  const baseBodyMesh = new THREE.Mesh(bodyGeometry, baseBodyMat);
  rootGroup.add(baseBodyMesh);

  // Soft plush tentacles (6 dynamic legs hanging gracefully under scalloped rim)
  const tentacleMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8ec8fa'),
    roughness: 0.88,
    metalness: 0.02
  });
  const tentacleTipMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#70b4f2'),
    roughness: 0.86,
    metalness: 0.02
  });

  const tentacleSpecs = [
    { ax: -0.44, az: 0.12, curlX: -0.32, curlZ: 0.16, lenScale: 0.94, phase: 0.0 },
    { ax: -0.20, az: 0.30, curlX: -0.14, curlZ: 0.24, lenScale: 0.98, phase: 1.05 },
    { ax: -0.02, az: 0.22, curlX: -0.05, curlZ: 0.22, lenScale: 1.08, phase: 2.1 },
    { ax: 0.22, az: 0.26, curlX: 0.12, curlZ: 0.20, lenScale: 0.96, phase: 3.15 },
    { ax: 0.42, az: 0.10, curlX: 0.32, curlZ: 0.14, lenScale: 1.04, phase: 4.2 },
    { ax: 0.05, az: -0.22, curlX: 0.10, curlZ: -0.22, lenScale: 0.92, phase: 5.25 },
  ];

  const tentaclesGroup = new THREE.Group();
  const tentacles = tentacleSpecs.map((spec) => {
    const t = createTentacleMesh(spec, tentacleMat, tentacleTipMat);
    tentaclesGroup.add(t.group);
    return t;
  });
  rootGroup.add(tentaclesGroup);

  // Expressive Face Group (mounted directly on plushy dome front)
  const faceGroup = new THREE.Group();
  faceGroup.name = 'CreatureFace';
  rootGroup.add(faceGroup);

  const eyeMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#090d16'),
    roughness: 0.05,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0
  });

  const catchlightMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffffff')
  });

  function buildEye(xPos) {
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(xPos, 0.06, 0.91);
    eyeGrp.rotation.y = xPos * 0.24;

    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.088, 22, 16), eyeMaterial);
    eyeball.scale.set(1.0, 1.06, 0.68);
    eyeGrp.add(eyeball);

    const specMain = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 12, 10),
      catchlightMaterial
    );
    specMain.position.set(0.024, 0.028, 0.062);
    specMain.scale.set(1.0, 1.0, 0.4);
    eyeGrp.add(specMain);

    const specTiny = new THREE.Mesh(
      new THREE.SphereGeometry(0.011, 10, 8),
      catchlightMaterial
    );
    specTiny.position.set(-0.022, -0.020, 0.060);
    specTiny.scale.set(1.0, 1.0, 0.4);
    eyeGrp.add(specTiny);

    return eyeGrp;
  }

  const leftEyeGroup = buildEye(-0.31);
  const rightEyeGroup = buildEye(0.31);
  faceGroup.add(leftEyeGroup, rightEyeGroup);

  // Warm peach-pink plush blush ovals
  const blushMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffbca8'),
    transparent: true,
    opacity: 0.56,
    depthWrite: false
  });
  const blushGeo = new THREE.SphereGeometry(0.072, 14, 10);
  const leftBlush = new THREE.Mesh(blushGeo, blushMat);
  leftBlush.position.set(-0.44, -0.07, 0.84);
  leftBlush.rotation.y = -0.36;
  leftBlush.scale.set(1.42, 0.68, 0.35);

  const rightBlush = new THREE.Mesh(blushGeo, blushMat);
  rightBlush.position.set(0.44, -0.07, 0.84);
  rightBlush.rotation.y = 0.36;
  rightBlush.scale.set(1.42, 0.68, 0.35);
  faceGroup.add(leftBlush, rightBlush);

  // Tiny chestnut-brown ':3' (ω) plush stitched smile — NO pink cat nose!
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0.0, 0.005, 0.96);
  const stitchMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#6b3f2f')
  });
  const wArcGeo = new THREE.TorusGeometry(0.030, 0.010, 10, 18, Math.PI * 1.05);
  const leftArc = new THREE.Mesh(wArcGeo, stitchMat);
  leftArc.position.set(-0.028, 0.0, 0.0);
  leftArc.rotation.z = Math.PI * 0.97;
  const rightArc = new THREE.Mesh(wArcGeo, stitchMat);
  rightArc.position.set(0.028, 0.0, 0.0);
  rightArc.rotation.z = Math.PI * 0.97;
  mouthGroup.add(leftArc, rightArc);
  faceGroup.add(mouthGroup);

  // Expressive Action Sparkle & Bubble Particles
  const sparkGroup = new THREE.Group();
  rootGroup.add(sparkGroup);
  const sparks = [];
  const sparkGeo = new THREE.OctahedronGeometry(0.055, 0);
  for (let i = 0; i < 10; i++) {
    const sMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(i % 2 === 0 ? '#93c5fd' : '#f9a8d4'),
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(sparkGeo, sMat);
    mesh.visible = false;
    sparkGroup.add(mesh);
    sparks.push({
      mesh,
      mat: sMat,
      angle: (i / 10) * Math.PI * 2,
      speed: 0.8 + (i % 3) * 0.3,
      heightOffset: -0.2 + (i % 5) * 0.25,
      life: 0.0
    });
  }

  let currentMood = 'idle';
  let currentAction = 'idle';
  let actionTimer = 0.0;
  let actionDuration = 1.4;
  let sparkBurst = 0.0;

  let boopStrength = 0.0;
  let jumpVelocity = 0.0;
  let jumpOffset = 0.0;

  let smoothLookX = 0.0;
  let smoothLookY = 0.0;
  let headVelX = 0.0;
  let headVelY = 0.0;

  let blinkTimer = 2.4;
  let blinkPhase = 0.0;

  let elapsed = 0.0;
  let audioReactiveLevel = 0.0;
  let envScale = 1.0;
  let envDeskX = 0.0;
  let envDeskZ = 0.0;
  let arAnchorX = 0.0;
  let arAnchorZ = 0.0;
  let arGroundY = -0.35;
  let arTargetX = 0.0;
  let arTargetZ = 0.0;
  let isCustomPlaced = false;

  const animState = {
    velocity: new THREE.Vector3(),
    angularVelocity: new THREE.Vector3()
  };

  const springPos = new THREE.Vector3();
  const springVel = new THREE.Vector3();
  const prevRootPos = new THREE.Vector3();
  const frameDeltaPos = new THREE.Vector3();
  const localInertia = new THREE.Vector3();
  const tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');

  function emitSparkles(intensity = 1.0) {
    sparkBurst = Math.max(sparkBurst, intensity);
    for (let i = 0; i < sparks.length; i++) {
      sparks[i].life = 1.0;
      sparks[i].mesh.visible = true;
    }
  }

  function triggerAction(actionName = 'swim_pulse') {
    currentAction = actionName;
    actionTimer = 0.0;

    if (actionName === 'swim_pulse') {
      actionDuration = 1.65;
      jumpVelocity = Math.max(jumpVelocity, 0.32);
      emitSparkles(0.85);
    } else if (actionName === 'celebrate_twirl') {
      actionDuration = 1.85;
      jumpVelocity = Math.max(jumpVelocity, 0.56);
      emitSparkles(1.0);
    } else if (actionName === 'excited_hop') {
      actionDuration = 1.5;
      jumpVelocity = 0.72;
      emitSparkles(0.95);
    } else if (actionName === 'wave_tentacles') {
      actionDuration = 2.0;
      emitSparkles(0.65);
    } else if (actionName === 'typing_curious') {
      actionDuration = 1.4;
    } else if (actionName === 'startled_shake') {
      actionDuration = 1.1;
      boopStrength = Math.max(boopStrength, 0.45);
    } else if (actionName === 'boop') {
      triggerBoop();
    } else {
      actionDuration = 1.0;
    }
  }

  function triggerBoop() {
    boopStrength = 1.0;
    jumpVelocity = 0.62;
    emitSparkles(0.95);
    if (currentAction === 'idle') {
      currentAction = 'boop';
      actionTimer = 0.0;
      actionDuration = 0.9;
    }
  }

  function setMood(mood, audioLevel = 0.0) {
    currentMood = mood || 'idle';
    audioReactiveLevel = Math.max(0.0, Math.min(1.0, Number(audioLevel) || 0.0));
  }

  function setEnvironmentScale(scale = 1.0, deskX = 0.0, deskZ = 0.0) {
    envScale = Math.max(0.15, Number(scale) || 1.0);
    envDeskX = Number(deskX) || 0.0;
    envDeskZ = Number(deskZ) || 0.0;
  }

  function updateTentacleColors(baseHex, tipHex) {
    try {
      const baseC = new THREE.Color(baseHex || '#8ec8fa');
      const tipC = new THREE.Color(tipHex || '#f7faff');
      tentacleMat.color.copy(baseC);
      tentacleTipMat.color.copy(baseC).lerp(new THREE.Color('#4d94df'), 0.22);
      baseBodyMat.color.copy(baseC).lerp(tipC, 0.55);
    } catch {
      // ignore invalid hex
    }
  }

  function placeAt(x, groundY, z) {
    arTargetX = Math.max(-0.9, Math.min(0.9, x));
    arTargetZ = Math.max(-0.5, Math.min(0.7, z));
    arGroundY = groundY;
    isCustomPlaced = true;
    jumpVelocity = Math.max(jumpVelocity, 0.55);
    boopStrength = Math.max(boopStrength, 0.65);
  }

  function resetPlacement() {
    arTargetX = 0.0;
    arTargetZ = 0.0;
    arGroundY = -0.35;
    isCustomPlaced = false;
  }

  function update(dt, pointerNDC, cameraPos, isARMode = false) {
    const safeDt = Math.min(dt, 0.05);
    elapsed += safeDt;
    prevRootPos.copy(rootGroup.position);

    const isSpeaking = currentMood === 'speaking';
    const isThinking = currentMood === 'thinking';
    const isHappy = currentMood === 'happy';
    const isAlert = currentMood === 'alert';
    const isListening = currentMood === 'listening';

    // Action progress envelope
    let aProg = 0.0;
    let aEnv = 0.0;
    if (currentAction !== 'idle') {
      actionTimer += safeDt;
      aProg = Math.min(1.0, actionTimer / actionDuration);
      aEnv = Math.sin(aProg * Math.PI);
      if (actionTimer >= actionDuration) {
        currentAction = 'idle';
        actionTimer = 0.0;
      }
    }

    // Idle buoyant ocean-current drift + action motion overlays
    const floatSpeed = isSpeaking ? 5.2 : isThinking ? 3.2 : 2.1;
    let floatY = Math.sin(elapsed * floatSpeed) * (isSpeaking ? 0.075 : 0.045);
    let hoverX = Math.sin(elapsed * 1.15) * 0.032;
    let scaleX = 1.0 + Math.cos(elapsed * floatSpeed) * 0.025;
    let scaleY = 1.0 - Math.cos(elapsed * floatSpeed) * 0.025;
    let scaleZ = 1.0 + Math.cos(elapsed * floatSpeed) * 0.025;
    let actionRotY = 0.0;
    let actionRotX = 0.0;
    let actionRotZ = 0.0;

    if (currentAction === 'swim_pulse') {
      const pulse = Math.sin(aProg * Math.PI * 2.0);
      scaleY += pulse * 0.16 * aEnv;
      scaleX -= pulse * 0.13 * aEnv;
      scaleZ -= pulse * 0.13 * aEnv;
      floatY += Math.sin(aProg * Math.PI) * 0.22;
      actionRotX = -0.14 * aEnv;
    } else if (currentAction === 'celebrate_twirl') {
      actionRotY = Math.PI * 2.0 * (1.0 - Math.pow(1.0 - aProg, 2.0));
      floatY += Math.sin(aProg * Math.PI) * 0.28;
      scaleY += 0.10 * aEnv;
      scaleX -= 0.06 * aEnv;
      scaleZ -= 0.06 * aEnv;
    } else if (currentAction === 'excited_hop') {
      const doubleBounce = Math.abs(Math.sin(aProg * Math.PI * 2.0));
      floatY += doubleBounce * 0.26;
      const stretch = Math.sin(aProg * Math.PI * 4.0) * 0.14;
      scaleY += stretch;
      scaleX -= stretch * 0.5;
      scaleZ -= stretch * 0.5;
      actionRotZ = Math.sin(aProg * Math.PI * 4.0) * 0.12;
    } else if (currentAction === 'typing_curious') {
      actionRotX = 0.18 * aEnv;
      actionRotZ = Math.sin(elapsed * 6.5) * 0.12 * aEnv;
      hoverX += 0.04 * aEnv;
    } else if (currentAction === 'wave_tentacles') {
      actionRotZ = Math.sin(aProg * Math.PI * 4.0) * 0.16 * aEnv;
      actionRotY = Math.sin(aProg * Math.PI * 2.0) * 0.22 * aEnv;
    } else if (currentAction === 'startled_shake') {
      hoverX += Math.sin(aProg * Math.PI * 8.0) * 0.09 * (1.0 - aProg);
      actionRotY = Math.sin(aProg * Math.PI * 8.0) * 0.24 * (1.0 - aProg);
    }

    if (jumpOffset > 0.0 || jumpVelocity !== 0.0) {
      jumpOffset += jumpVelocity * safeDt;
      jumpVelocity -= 3.2 * safeDt;
      if (jumpOffset < 0.0) {
        jumpOffset = 0.0;
        jumpVelocity = 0.0;
        boopStrength = Math.max(boopStrength, 0.30);
      }
    }

    if (boopStrength > 0.001) {
      const wobble = Math.sin(elapsed * 26.0) * boopStrength;
      scaleX += wobble * 0.14;
      scaleZ += wobble * 0.14;
      scaleY -= wobble * 0.15;
      boopStrength *= Math.exp(-4.8 * safeDt);
    } else {
      boopStrength = 0.0;
    }

    if (isSpeaking) {
      const talkPulse = Math.sin(elapsed * 14.0) * (0.045 + audioReactiveLevel * 0.045);
      scaleY += talkPulse;
      scaleX -= talkPulse * 0.5;
      scaleZ -= talkPulse * 0.5;
    } else if (isThinking) {
      actionRotZ += Math.sin(elapsed * 2.1) * 0.10 + 0.06;
      actionRotX += 0.08;
    } else if (isListening) {
      actionRotZ += -0.09;
      actionRotX += 0.10;
    }

    const activeScale = (isARMode ? 0.36 : 0.88) * envScale;
    if (isARMode) {
      const followRate = 1.0 - Math.exp(-8.5 * safeDt);
      arAnchorX += (arTargetX - arAnchorX) * followRate;
      arAnchorZ += (arTargetZ - arAnchorZ) * followRate;
    }

    const baseOffsetY = isARMode
      ? arGroundY + 0.34 + floatY * 0.45 + jumpOffset * 0.40
      : (envScale < 0.5 ? -0.68 : 0.24) + (floatY + jumpOffset * 0.55) * envScale;
    const baseOffsetX = isARMode ? arAnchorX + hoverX * 0.4 : envDeskX + hoverX * envScale;
    const baseOffsetZ = isARMode ? arAnchorZ : envDeskZ;

    rootGroup.position.set(baseOffsetX, baseOffsetY, baseOffsetZ);
    rootGroup.scale.set(
      scaleX * activeScale,
      scaleY * activeScale,
      scaleZ * activeScale
    );

    // Responsive eye + head tracking
    const targetLookX = pointerNDC.active ? pointerNDC.x * 0.32 : Math.sin(elapsed * 0.85) * 0.08;
    const targetLookY = pointerNDC.active ? pointerNDC.y * 0.22 : Math.cos(elapsed * 0.7) * 0.05;

    const kStiff = 120.0;
    const kDamp = 15.0;
    headVelX += ((targetLookX - smoothLookX) * kStiff - headVelX * kDamp) * safeDt;
    headVelY += ((targetLookY - smoothLookY) * kStiff - headVelY * kDamp) * safeDt;
    smoothLookX += headVelX * safeDt;
    smoothLookY += headVelY * safeDt;

    rootGroup.rotation.y = smoothLookX + actionRotY;
    rootGroup.rotation.x = -smoothLookY * 0.55 + actionRotX;
    rootGroup.rotation.z = actionRotZ;

    // Gentle orbital parallax on eyeballs inside sockets
    const pupilYaw = smoothLookX * 0.45;
    const pupilPitch = -smoothLookY * 0.35;
    leftEyeGroup.rotation.y = -0.31 * 0.24 + pupilYaw;
    leftEyeGroup.rotation.x = pupilPitch;
    rightEyeGroup.rotation.y = 0.31 * 0.24 + pupilYaw;
    rightEyeGroup.rotation.x = pupilPitch;

    // Animate 6 plush tentacles with traveling marine wave + velocity drag + action gestures
    for (let i = 0; i < tentacles.length; i++) {
      const t = tentacles[i];
      const waveSpeed =
        currentAction === 'wave_tentacles'
          ? 7.2
          : currentAction === 'swim_pulse' || currentAction === 'excited_hop'
          ? 5.8
          : isSpeaking
          ? 4.4
          : 2.3;
      const swayAmp =
        currentAction === 'wave_tentacles'
          ? 0.26
          : currentAction === 'swim_pulse'
          ? 0.22
          : 0.095;

      const phase = elapsed * waveSpeed + t.phase;
      t.group.rotation.z = Math.sin(phase) * swayAmp + (t.spec.ax * 0.14);
      t.group.rotation.x = Math.cos(phase * 0.85) * swayAmp * 0.8 + Math.max(0, jumpVelocity) * -0.18;
    }

    // Update action sparkles
    if (sparkBurst > 0.01) {
      sparkBurst = Math.max(0, sparkBurst - safeDt * 0.72);
      for (let i = 0; i < sparks.length; i++) {
        const sp = sparks[i];
        if (sp.life > 0) {
          sp.life = Math.max(0, sp.life - safeDt * 0.85);
          const radius = 0.72 + (1.0 - sp.life) * 0.85;
          const ang = sp.angle + elapsed * 1.4;
          sp.mesh.position.set(
            Math.cos(ang) * radius,
            sp.heightOffset + (1.0 - sp.life) * 0.52,
            Math.sin(ang) * radius * 0.6 + 0.35
          );
          sp.mesh.rotation.y += safeDt * 4.0;
          sp.mesh.rotation.z += safeDt * 2.5;
          const sc = Math.sin(sp.life * Math.PI) * (0.75 + 0.25 * (i % 2));
          sp.mesh.scale.set(sc, sc, sc);
          sp.mat.opacity = Math.sin(sp.life * Math.PI) * 0.85;
          if (sp.life <= 0.01) sp.mesh.visible = false;
        }
      }
    }

    // Automatic blink + happy squint
    blinkTimer -= safeDt;
    if (blinkTimer <= 0.0) {
      blinkPhase = 1.0;
      blinkTimer = 2.5 + Math.random() * 2.8;
    }
    if (blinkPhase > 0.0) {
      blinkPhase = Math.max(0.0, blinkPhase - safeDt * 6.5);
    }
    const blinkScaleY = 1.0 - Math.sin(blinkPhase * Math.PI) * 0.88;
    const isSquinting = isHappy || currentAction === 'boop' || currentAction === 'celebrate_twirl';
    const eyeScaleY = isSquinting
      ? 0.42
      : isAlert
      ? 1.15 * blinkScaleY
      : blinkScaleY;
    const eyeScaleX = isSquinting ? 1.18 : 1.0;
    leftEyeGroup.scale.set(eyeScaleX, eyeScaleY, 1.0);
    rightEyeGroup.scale.set(eyeScaleX, eyeScaleY, 1.0);

    // Spring-inertia vector transformed into object space for fur physics
    if (cameraPos) {
      frameDeltaPos.subVectors(rootGroup.position, prevRootPos);
    }
    const invDt = safeDt > 0.0001 ? 1.0 / safeDt : 0.0;
    animState.velocity.copy(frameDeltaPos).multiplyScalar(Math.min(60, invDt) * 0.08);
    animState.angularVelocity.set(headVelY * 0.1, headVelX * 0.1, actionRotZ);
    springVel.addScaledVector(frameDeltaPos, -32.0);
    springVel.addScaledVector(springPos, -130.0 * safeDt);
    springVel.multiplyScalar(Math.exp(-8.5 * safeDt));
    springPos.addScaledVector(springVel, safeDt);
    springPos.clampLength(0, 0.35);

    tmpEuler.set(-rootGroup.rotation.x, -rootGroup.rotation.y, -rootGroup.rotation.z, 'YXZ');
    localInertia.copy(springPos).applyEuler(tmpEuler);

    return {
      rootGroup,
      boopStrength,
      jumpVelocity,
      localInertia,
      isCustomPlaced,
      arAnchorX,
      arAnchorZ,
      currentAction
    };
  }

  return {
    root: rootGroup,
    rootGroup,
    bodyGeometry,
    bodyMesh: baseBodyMesh,
    baseBodyMesh,
    skinMaterial: baseBodyMat,
    faceGroup,
    animState,
    triggerBoop,
    triggerAction,
    setMood,
    setEnvironmentScale,
    updateTentacleColors,
    placeAt,
    resetPlacement,
    update
  };
}
