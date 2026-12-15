import * as THREE from 'three';
import { AVATAR_PROPORTIONS, FINGER_SPECS } from './AvatarAnatomy.js';

/**
 * Builds a well-structured, stylized cartoon AI assistant human 3D model in Three.js
 * with full 5-finger articulated hands (3 joints per finger) and expressive facial features.
 */
export function buildCartoonAvatar(options = {}) {
  const palette = {
    skin: options.skinColor ?? 0xf4c29f,
    skinShade: options.skinShade ?? 0xe2a882,
    nail: options.nailColor ?? 0xfce7da,
    shirt: options.shirtColor ?? 0x3b4cca,
    shirtAccent: options.shirtAccent ?? 0xe2e8f0,
    aiGlow: options.aiGlowColor ?? 0x38bdf8,
    hair: options.hairColor ?? 0x262b40,
    brow: options.browColor ?? 0x1e2235,
    iris: options.irisColor ?? 0x0ea5e9,
    lip: options.lipColor ?? 0xc9736b,
  };

  const materials = createMaterials(palette);
  const root = new THREE.Group();
  root.name = 'CartoonSignAvatar';

  // -------------------------------------------------------------------------
  // 1. TORSO & AI ASSISTANT CHEST CORE
  // -------------------------------------------------------------------------
  const torsoPivot = new THREE.Group();
  torsoPivot.name = 'TorsoPivot';
  root.add(torsoPivot);

  const torsoMeshGroup = buildTorso(materials);
  torsoPivot.add(torsoMeshGroup);

  // -------------------------------------------------------------------------
  // 2. NECK, HEAD & EXPRESSIVE FACIAL RIG
  // -------------------------------------------------------------------------
  const neckPivot = new THREE.Group();
  neckPivot.name = 'NeckPivot';
  neckPivot.position.set(0, AVATAR_PROPORTIONS.torsoHeight, 0);
  torsoPivot.add(neckPivot);

  const neckGeo = new THREE.CylinderGeometry(
    AVATAR_PROPORTIONS.neckRadius * 0.92,
    AVATAR_PROPORTIONS.neckRadius * 1.05,
    AVATAR_PROPORTIONS.neckHeight + 0.03,
    20
  );
  const neckMesh = new THREE.Mesh(neckGeo, materials.skin);
  neckMesh.position.y = AVATAR_PROPORTIONS.neckHeight * 0.45;
  neckMesh.castShadow = true;
  neckPivot.add(neckMesh);

  // Collar ring
  const collarGeo = new THREE.TorusGeometry(AVATAR_PROPORTIONS.neckRadius * 1.28, 0.016, 12, 28);
  const collarMesh = new THREE.Mesh(collarGeo, materials.shirtAccent);
  collarMesh.rotation.x = Math.PI / 2 + 0.12;
  collarMesh.position.set(0, 0.008, 0.008);
  neckPivot.add(collarMesh);

  const headPivot = new THREE.Group();
  headPivot.name = 'HeadPivot';
  headPivot.position.set(0, AVATAR_PROPORTIONS.neckHeight, 0);
  neckPivot.add(headPivot);

  const faceRig = buildHeadAndFace(headPivot, materials);

  // -------------------------------------------------------------------------
  // 3. LEFT & RIGHT ARMS + 5-FINGER ARTICULATED HANDS
  // -------------------------------------------------------------------------
  const leftArm = buildArmAndHand(+1, torsoPivot, materials);
  const rightArm = buildArmAndHand(-1, torsoPivot, materials);

  return {
    root,
    materials,
    rig: {
      torso: torsoPivot,
      neck: neckPivot,
      head: headPivot,
      face: faceRig,
      left: leftArm,
      right: rightArm,
    },
  };
}

function createMaterials(palette) {
  return {
    skin: new THREE.MeshStandardMaterial({
      color: palette.skin,
      roughness: 0.62,
      metalness: 0.02,
    }),
    skinShade: new THREE.MeshStandardMaterial({
      color: palette.skinShade,
      roughness: 0.68,
      metalness: 0.02,
    }),
    nail: new THREE.MeshStandardMaterial({
      color: palette.nail,
      roughness: 0.35,
      metalness: 0.05,
    }),
    shirt: new THREE.MeshStandardMaterial({
      color: palette.shirt,
      roughness: 0.72,
      metalness: 0.04,
    }),
    shirtAccent: new THREE.MeshStandardMaterial({
      color: palette.shirtAccent,
      roughness: 0.5,
      metalness: 0.1,
    }),
    aiGlow: new THREE.MeshStandardMaterial({
      color: palette.aiGlow,
      emissive: palette.aiGlow,
      emissiveIntensity: 1.35,
      roughness: 0.25,
    }),
    hair: new THREE.MeshStandardMaterial({
      color: palette.hair,
      roughness: 0.75,
      metalness: 0.05,
    }),
    brow: new THREE.MeshStandardMaterial({
      color: palette.brow,
      roughness: 0.65,
    }),
    sclera: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.25,
    }),
    iris: new THREE.MeshStandardMaterial({
      color: palette.iris,
      emissive: palette.iris,
      emissiveIntensity: 0.25,
      roughness: 0.2,
    }),
    pupil: new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.15,
    }),
    lip: new THREE.MeshStandardMaterial({
      color: palette.lip,
      roughness: 0.52,
    }),
    mouthInterior: new THREE.MeshStandardMaterial({
      color: 0x3b1822,
      roughness: 0.9,
    }),
  };
}

function buildTorso(materials) {
  const group = new THREE.Group();
  const { torsoHeight, shoulderWidth, chestDepth } = AVATAR_PROPORTIONS;

  // Sculpted upper torso (wider at shoulders, tapered at waist)
  const chestGeo = new THREE.CylinderGeometry(
    shoulderWidth * 0.45,
    shoulderWidth * 0.33,
    torsoHeight * 0.72,
    24
  );
  chestGeo.scale(1.0, 1.0, chestDepth / (shoulderWidth * 0.85));
  const chest = new THREE.Mesh(chestGeo, materials.shirt);
  chest.position.y = torsoHeight * 0.58;
  chest.castShadow = true;
  chest.receiveShadow = true;
  group.add(chest);

  // Rounded waist/hip base
  const waistGeo = new THREE.CylinderGeometry(
    shoulderWidth * 0.33,
    shoulderWidth * 0.36,
    torsoHeight * 0.34,
    24
  );
  waistGeo.scale(1.0, 1.0, chestDepth / (shoulderWidth * 0.85));
  const waist = new THREE.Mesh(waistGeo, materials.shirt);
  waist.position.y = torsoHeight * 0.17;
  waist.castShadow = true;
  group.add(waist);

  // Rounded shoulder cap bridge
  const capGeo = new THREE.SphereGeometry(shoulderWidth * 0.44, 24, 16);
  capGeo.scale(1.02, 0.32, (chestDepth * 0.54) / (shoulderWidth * 0.44));
  const cap = new THREE.Mesh(capGeo, materials.shirt);
  cap.position.y = torsoHeight * 0.91;
  group.add(cap);

  // Subtle AI Assistant emblem on left chest
  const badgeRingGeo = new THREE.TorusGeometry(0.028, 0.0055, 10, 24);
  const badgeRing = new THREE.Mesh(badgeRingGeo, materials.aiGlow);
  badgeRing.position.set(0.085, torsoHeight * 0.72, chestDepth * 0.48);
  badgeRing.rotation.y = 0.22;
  group.add(badgeRing);

  const badgeCoreGeo = new THREE.SphereGeometry(0.013, 12, 12);
  const badgeCore = new THREE.Mesh(badgeCoreGeo, materials.aiGlow);
  badgeCore.position.copy(badgeRing.position);
  group.add(badgeCore);

  return group;
}

function buildHeadAndFace(headPivot, materials) {
  const { headWidth, headHeight, headDepth } = AVATAR_PROPORTIONS;
  const centerY = headHeight * 0.52;

  // Main cranium (softly rounded cartoon head)
  const craniumGeo = new THREE.SphereGeometry(0.5, 32, 24);
  craniumGeo.scale(headWidth, headHeight * 0.94, headDepth);
  const cranium = new THREE.Mesh(craniumGeo, materials.skin);
  cranium.position.y = centerY + 0.015;
  cranium.castShadow = true;
  cranium.receiveShadow = true;
  headPivot.add(cranium);

  // Sculpted lower face / chin for clear jawline & head tilt readability
  const jawGeo = new THREE.SphereGeometry(0.5, 24, 18);
  jawGeo.scale(headWidth * 0.78, headHeight * 0.55, headDepth * 0.86);
  const jaw = new THREE.Mesh(jawGeo, materials.skin);
  jaw.position.set(0, centerY - 0.055, 0.012);
  jaw.castShadow = true;
  headPivot.add(jaw);

  // Stylized cartoon hair cap + swept front fringe
  const hairGeo = new THREE.SphereGeometry(0.5, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.58);
  hairGeo.scale(headWidth * 1.06, headHeight * 0.98, headDepth * 1.07);
  const hair = new THREE.Mesh(hairGeo, materials.hair);
  hair.position.set(0, centerY + 0.025, -0.012);
  hair.rotation.x = -0.22;
  hair.castShadow = true;
  headPivot.add(hair);

  // Front hair bangs (soft rounded tuft)
  const bangGeo = new THREE.CapsuleGeometry(0.028, 0.095, 8, 14);
  const bang = new THREE.Mesh(bangGeo, materials.hair);
  bang.position.set(-0.02, centerY + 0.115, headDepth * 0.36);
  bang.rotation.z = Math.PI / 2 - 0.22;
  bang.rotation.y = 0.15;
  headPivot.add(bang);

  // Ears + subtle AI Assistant headset/earpiece accent
  for (const side of [+1, -1]) {
    const earGeo = new THREE.SphereGeometry(0.028, 14, 12);
    earGeo.scale(0.55, 1.15, 0.8);
    const ear = new THREE.Mesh(earGeo, materials.skinShade);
    ear.position.set(side * (headWidth * 0.49), centerY - 0.01, -0.005);
    headPivot.add(ear);

    // AI glowing ear-ring accent
    const podGeo = new THREE.TorusGeometry(0.022, 0.0045, 8, 20);
    const pod = new THREE.Mesh(podGeo, materials.aiGlow);
    pod.position.set(side * (headWidth * 0.515), centerY - 0.005, 0.002);
    pod.rotation.y = (side * Math.PI) / 2;
    headPivot.add(pod);
  }

  // Nose (distinct bridge + tip so head yaw/pitch is crisp)
  const noseGroup = new THREE.Group();
  noseGroup.position.set(0, centerY - 0.015, headDepth * 0.49);
  headPivot.add(noseGroup);

  const noseTipGeo = new THREE.SphereGeometry(0.017, 14, 12);
  noseTipGeo.scale(1.05, 0.9, 1.15);
  const noseTip = new THREE.Mesh(noseTipGeo, materials.skinShade);
  noseTip.position.set(0, -0.008, 0.012);
  noseGroup.add(noseTip);

  const noseBridgeGeo = new THREE.CapsuleGeometry(0.009, 0.024, 6, 10);
  const noseBridge = new THREE.Mesh(noseBridgeGeo, materials.skin);
  noseBridge.position.set(0, 0.006, 0.003);
  noseBridge.rotation.x = 0.25;
  noseGroup.add(noseBridge);

  // Eyes (Left & Right)
  const eyes = {
    left: buildEye(+1, centerY, headDepth, materials, headPivot),
    right: buildEye(-1, centerY, headDepth, materials, headPivot),
  };

  // Eyebrows (Left & Right)
  const brows = {
    left: buildEyebrow(+1, centerY, headDepth, materials, headPivot),
    right: buildEyebrow(-1, centerY, headDepth, materials, headPivot),
  };

  // Articulated Mouth (dynamic curve-based upper/lower lips + inner mouth)
  const mouth = buildMouth(centerY, headDepth, materials, headPivot);

  return { eyes, brows, mouth, centerY, headDepth };
}

function buildEye(side, centerY, headDepth, materials, headPivot) {
  const eyePivot = new THREE.Group();
  eyePivot.position.set(side * 0.047, centerY + 0.022, headDepth * 0.44);
  // Slight outward curve to hug face contour
  eyePivot.rotation.y = side * 0.16;
  headPivot.add(eyePivot);

  // Sclera sphere
  const scleraGeo = new THREE.SphereGeometry(0.024, 20, 16);
  scleraGeo.scale(1.05, 1.12, 0.72);
  const sclera = new THREE.Mesh(scleraGeo, materials.sclera);
  eyePivot.add(sclera);

  // Gaze group (iris + pupil + catchlight)
  const gazeGroup = new THREE.Group();
  eyePivot.add(gazeGroup);

  const irisGeo = new THREE.SphereGeometry(0.0135, 18, 14);
  irisGeo.scale(1.0, 1.05, 0.45);
  const iris = new THREE.Mesh(irisGeo, materials.iris);
  iris.position.set(0, 0, 0.0135);
  gazeGroup.add(iris);

  const pupilGeo = new THREE.SphereGeometry(0.0075, 14, 12);
  pupilGeo.scale(1.0, 1.05, 0.45);
  const pupil = new THREE.Mesh(pupilGeo, materials.pupil);
  pupil.position.set(0, 0, 0.0165);
  gazeGroup.add(pupil);

  // Specular cartoon catchlight dot
  const catchGeo = new THREE.SphereGeometry(0.0028, 8, 8);
  const catchLight = new THREE.Mesh(catchGeo, materials.sclera);
  catchLight.position.set(0.0045, 0.005, 0.0192);
  gazeGroup.add(catchLight);

  // Upper & lower curved eyelids (hemisphere shells)
  const upperLidGeo = new THREE.SphereGeometry(
    0.0258,
    18,
    12,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.52
  );
  upperLidGeo.scale(1.07, 1.14, 0.78);
  const upperLidPivot = new THREE.Group();
  const upperLid = new THREE.Mesh(upperLidGeo, materials.skin);
  // Start open (tilted back over top of eye)
  upperLidPivot.rotation.x = -0.95;
  upperLidPivot.add(upperLid);
  eyePivot.add(upperLidPivot);

  const lowerLidGeo = new THREE.SphereGeometry(
    0.0255,
    18,
    12,
    0,
    Math.PI * 2,
    Math.PI * 0.5,
    Math.PI * 0.5
  );
  lowerLidGeo.scale(1.07, 1.14, 0.77);
  const lowerLidPivot = new THREE.Group();
  const lowerLid = new THREE.Mesh(lowerLidGeo, materials.skin);
  lowerLidPivot.rotation.x = 0.95;
  lowerLidPivot.add(lowerLid);
  eyePivot.add(lowerLidPivot);

  return { eyePivot, gazeGroup, upperLidPivot, lowerLidPivot };
}

function buildEyebrow(side, centerY, headDepth, materials, headPivot) {
  const browPivot = new THREE.Group();
  const basePos = new THREE.Vector3(side * 0.048, centerY + 0.064, headDepth * 0.455);
  browPivot.position.copy(basePos);
  browPivot.rotation.y = side * 0.16;
  headPivot.add(browPivot);

  // Curved capsule brow
  const browGeo = new THREE.CapsuleGeometry(0.0062, 0.036, 6, 12);
  const browMesh = new THREE.Mesh(browGeo, materials.brow);
  browMesh.rotation.z = Math.PI / 2;
  browPivot.add(browMesh);

  return {
    pivot: browPivot,
    basePos,
    side,
  };
}

function buildMouth(centerY, headDepth, materials, headPivot) {
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, centerY - 0.068, headDepth * 0.455);
  headPivot.add(mouthGroup);

  // Mouth interior backdrop (visible when mouth opens)
  const cavityGeo = new THREE.SphereGeometry(0.022, 16, 12);
  cavityGeo.scale(1.3, 0.7, 0.35);
  const cavity = new THREE.Mesh(cavityGeo, materials.mouthInterior);
  cavity.position.set(0, 0, -0.004);
  cavity.visible = false;
  mouthGroup.add(cavity);

  // Upper & lower articulated lip tubes updated dynamically from face state
  const upperLipMesh = new THREE.Mesh(new THREE.BufferGeometry(), materials.lip);
  const lowerLipMesh = new THREE.Mesh(new THREE.BufferGeometry(), materials.lip);
  mouthGroup.add(upperLipMesh);
  mouthGroup.add(lowerLipMesh);

  const mouthObj = {
    group: mouthGroup,
    cavity,
    upperLipMesh,
    lowerLipMesh,
    lastSignature: '',
  };

  updateMouthShape(mouthObj, { mouthSmile: 0.2, mouthOpen: 0, mouthRound: 0 });
  return mouthObj;
}

/**
 * Rebuilds the upper & lower cartoon lip curves cleanly when expression changes.
 */
export function updateMouthShape(mouthObj, { mouthSmile, mouthOpen, mouthRound }) {
  // Quantize slightly to avoid regenerating TubeGeometry on sub-pixel float jitter
  const sig = `${mouthSmile.toFixed(2)}_${mouthOpen.toFixed(2)}_${mouthRound.toFixed(2)}`;
  if (sig === mouthObj.lastSignature) return;
  mouthObj.lastSignature = sig;

  const halfWidth = THREE.MathUtils.lerp(0.036, 0.017, mouthRound);
  const cornerY = mouthSmile * 0.012 - mouthRound * 0.003;
  const openGap = mouthOpen * 0.020;

  const upperCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-halfWidth, cornerY, -0.008),
    new THREE.Vector3(-halfWidth * 0.48, cornerY * 0.3 + openGap * 0.45, 0.003),
    new THREE.Vector3(0, openGap * 0.58 + 0.001, 0.006),
    new THREE.Vector3(halfWidth * 0.48, cornerY * 0.3 + openGap * 0.45, 0.003),
    new THREE.Vector3(halfWidth, cornerY, -0.008),
  ]);

  const lowerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-halfWidth, cornerY, -0.008),
    new THREE.Vector3(-halfWidth * 0.48, cornerY * 0.2 - openGap * 0.65, 0.003),
    new THREE.Vector3(0, -openGap * 0.85 - 0.002, 0.0055),
    new THREE.Vector3(halfWidth * 0.48, cornerY * 0.2 - openGap * 0.65, 0.003),
    new THREE.Vector3(halfWidth, cornerY, -0.008),
  ]);

  const lipRadius = 0.0046;
  mouthObj.upperLipMesh.geometry.dispose();
  mouthObj.lowerLipMesh.geometry.dispose();
  mouthObj.upperLipMesh.geometry = new THREE.TubeGeometry(upperCurve, 18, lipRadius, 8, false);
  mouthObj.lowerLipMesh.geometry = new THREE.TubeGeometry(lowerCurve, 18, lipRadius, 8, false);

  if (mouthOpen > 0.06) {
    mouthObj.cavity.visible = true;
    mouthObj.cavity.scale.set(
      THREE.MathUtils.lerp(1.25, 0.72, mouthRound),
      0.25 + mouthOpen * 0.85,
      0.32
    );
  } else {
    mouthObj.cavity.visible = false;
  }
}

function buildArmAndHand(side, torsoPivot, materials) {
  const {
    torsoHeight,
    shoulderWidth,
    upperArmLength,
    upperArmRadius,
    forearmLength,
    forearmRadius,
  } = AVATAR_PROPORTIONS;

  const shoulderPivot = new THREE.Group();
  shoulderPivot.name = side > 0 ? 'LeftShoulder' : 'RightShoulder';
  shoulderPivot.position.set(side * (shoulderWidth * 0.5 + 0.026), torsoHeight - 0.068, 0);
  torsoPivot.add(shoulderPivot);

  // Shoulder ball joint (shirt sleeve)
  const shoulderCap = new THREE.Mesh(
    new THREE.SphereGeometry(upperArmRadius * 1.15, 16, 14),
    materials.shirt
  );
  shoulderPivot.add(shoulderCap);

  // Upper arm sleeve
  const upperArmGeo = new THREE.CapsuleGeometry(
    upperArmRadius * 0.88,
    upperArmLength - upperArmRadius * 1.4,
    8,
    16
  );
  const upperArmMesh = new THREE.Mesh(upperArmGeo, materials.shirt);
  upperArmMesh.position.y = -upperArmLength * 0.5;
  upperArmMesh.castShadow = true;
  shoulderPivot.add(upperArmMesh);

  // Elbow pivot
  const elbowPivot = new THREE.Group();
  elbowPivot.name = side > 0 ? 'LeftElbow' : 'RightElbow';
  elbowPivot.position.set(0, -upperArmLength, 0);
  shoulderPivot.add(elbowPivot);

  const elbowBall = new THREE.Mesh(
    new THREE.SphereGeometry(forearmRadius * 1.02, 14, 12),
    materials.skin
  );
  elbowPivot.add(elbowBall);

  // Forearm supination pivot
  const forearmTwistPivot = new THREE.Group();
  forearmTwistPivot.name = side > 0 ? 'LeftForearmTwist' : 'RightForearmTwist';
  elbowPivot.add(forearmTwistPivot);

  const forearmGeo = new THREE.CylinderGeometry(
    forearmRadius * 1.02,
    forearmRadius * 0.74,
    forearmLength,
    18
  );
  const forearmMesh = new THREE.Mesh(forearmGeo, materials.skin);
  forearmMesh.position.y = -forearmLength * 0.5;
  forearmMesh.castShadow = true;
  forearmTwistPivot.add(forearmMesh);

  // Wrist band / AI cuff accent for crisp wrist orientation cue
  const cuffGeo = new THREE.TorusGeometry(forearmRadius * 0.82, 0.0045, 8, 20);
  const cuff = new THREE.Mesh(cuffGeo, materials.aiGlow);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.y = -forearmLength + 0.022;
  forearmTwistPivot.add(cuff);

  // Wrist pivot
  const wristPivot = new THREE.Group();
  wristPivot.name = side > 0 ? 'LeftWrist' : 'RightWrist';
  wristPivot.position.set(0, -forearmLength, 0);
  forearmTwistPivot.add(wristPivot);

  const wristBall = new THREE.Mesh(
    new THREE.SphereGeometry(forearmRadius * 0.72, 12, 10),
    materials.skin
  );
  wristPivot.add(wristBall);

  const hand = buildHand(side, wristPivot, materials);

  return {
    side,
    shoulderPivot,
    elbowPivot,
    forearmTwistPivot,
    wristPivot,
    hand,
  };
}

function buildHand(side, wristPivot, materials) {
  const { palmWidth, palmLength, palmThickness } = AVATAR_PROPORTIONS;
  const handGroup = new THREE.Group();
  handGroup.name = side > 0 ? 'LeftHand' : 'RightHand';
  wristPivot.add(handGroup);

  // Sculpted rounded palm (box-capsule feel via scaled rounded geometry)
  const palmGeo = new THREE.BoxGeometry(palmWidth, palmLength, palmThickness, 4, 4, 2);
  // Soften box corners slightly by displacing vertices radially
  softenPalmGeometry(palmGeo, palmWidth, palmLength, palmThickness);
  const palmMesh = new THREE.Mesh(palmGeo, materials.skin);
  palmMesh.position.set(0, -palmLength * 0.5, 0);
  palmMesh.castShadow = true;
  palmMesh.receiveShadow = true;
  handGroup.add(palmMesh);

  // Palmar pad (+Z) in slightly warmer/shaded tone so palm-facing direction is unmistakable
  const padGeo = new THREE.SphereGeometry(palmWidth * 0.38, 14, 12);
  padGeo.scale(1.05, 1.15, 0.25);
  const padMesh = new THREE.Mesh(padGeo, materials.skinShade);
  padMesh.position.set(0, -palmLength * 0.56, palmThickness * 0.42);
  handGroup.add(padMesh);

  // Thenar pad (thumb base cushion on +Z palmar side)
  const thenarGeo = new THREE.SphereGeometry(0.022, 12, 10);
  thenarGeo.scale(0.95, 1.35, 0.55);
  const thenar = new THREE.Mesh(thenarGeo, materials.skinShade);
  thenar.position.set(side * 0.026, -palmLength * 0.34, palmThickness * 0.38);
  handGroup.add(thenar);

  // 5 Articulated Fingers
  const fingers = {};
  for (const [fingerName, spec] of Object.entries(FINGER_SPECS)) {
    fingers[fingerName] = buildFinger(fingerName, spec, side, handGroup, materials);
  }

  return {
    group: handGroup,
    fingers,
  };
}

function softenPalmGeometry(geo, width, length, thickness) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = x / (width * 0.5);
    const ny = y / (length * 0.5);
    const edgeFactor = Math.max(0, (nx * nx + ny * ny - 0.7) * 0.14);
    pos.setZ(i, z * (1 - Math.min(0.45, edgeFactor)));
    // Slight taper near wrist (top +Y)
    if (y > 0) {
      pos.setX(i, x * (1 - 0.14 * (y / (length * 0.5))));
    }
  }
  geo.computeVertexNormals();
}

function buildFinger(fingerName, spec, side, handGroup, materials) {
  const baseGroup = new THREE.Group();
  baseGroup.name = `${side > 0 ? 'L' : 'R'}_${fingerName}_base`;

  // Mirror X position across left/right hands (FINGER_SPECS defined for Right hand)
  baseGroup.position.set(
    spec.basePos.x * -side,
    spec.basePos.y,
    spec.basePos.z
  );
  handGroup.add(baseGroup);

  const [len1, len2, len3] = spec.segments;
  const [rad1, rad2, rad3] = spec.radii;

  // Joint 1: MCP (or Thumb CMC/Base)
  const mcpPivot = new THREE.Group();
  baseGroup.add(mcpPivot);
  addPhalanxMesh(mcpPivot, len1, rad1, materials, false);

  // Joint 2: PIP (or Thumb MCP)
  const pipPivot = new THREE.Group();
  pipPivot.position.set(0, -len1, 0);
  mcpPivot.add(pipPivot);
  addPhalanxMesh(pipPivot, len2, rad2, materials, false);

  // Joint 3: DIP (or Thumb IP)
  const dipPivot = new THREE.Group();
  dipPivot.position.set(0, -len2, 0);
  pipPivot.add(dipPivot);
  addPhalanxMesh(dipPivot, len3, rad3, materials, true);

  return {
    baseGroup,
    mcpPivot,
    pipPivot,
    dipPivot,
    spec,
  };
}

function addPhalanxMesh(pivot, length, radius, materials, isDistal) {
  // Knuckle sphere for seamless joint bending with zero gap
  const knuckle = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.03, 12, 10),
    materials.skinShade
  );
  knuckle.castShadow = true;
  pivot.add(knuckle);

  // Phalanx cylinder/capsule extending along -Y
  const segGeo = new THREE.CapsuleGeometry(radius * 0.92, Math.max(0.004, length - radius * 0.5), 6, 12);
  const seg = new THREE.Mesh(segGeo, materials.skin);
  seg.position.y = -length * 0.5;
  seg.castShadow = true;
  pivot.add(seg);

  if (isDistal) {
    // Rounded fingertip
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.92, 12, 10),
      materials.skin
    );
    tip.position.y = -length;
    pivot.add(tip);

    // Subtle dorsal (-Z) fingernail cap for unmistakable finger orientation!
    const nailGeo = new THREE.SphereGeometry(radius * 0.72, 10, 8);
    nailGeo.scale(0.95, 1.25, 0.25);
    const nail = new THREE.Mesh(nailGeo, materials.nail);
    nail.position.set(0, -length * 0.74, -radius * 0.78);
    pivot.add(nail);
  }
}
