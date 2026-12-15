import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import {
  createDefaultPose,
  interpolatePoses,
  resolveKeyframeToPose,
  SignSequencePlayer,
  clampPose,
} from './PoseInterpolator.js';
import { clamp } from './AvatarAnatomy.js';

/**
 * Sign-language avatar driven by a VRM 1.0 character (your SignConnect-Assist.vrm).
 *
 * It keeps the same public API as the original procedural avatar
 * (setHandshape, setExpression, setPoseOverrides, playSequence, update ...),
 * so Handshapes.js, FacialExpressions.js, PoseInterpolator.js and SampleSigns.js
 * keep working unchanged. Only the "body" is different: instead of building a mesh
 * from cubes and capsules, we rotate the bones of the VRM.
 *
 * Coordinate notes (VRM 1.0): the model faces +Z, the character's LEFT side is +X.
 * In the VRM rest pose (T-pose) the arms stick out sideways with palms facing down.
 * The original rig was designed for arms HANGING DOWN with palms facing forward,
 * so we convert between the two with BASE[side] below.
 */

const Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'XYZ'));
const qMul = (...qs) => qs.reduce((a, b) => a.clone().multiply(b));

// side: +1 = character's left (+X), -1 = character's right (-X)
const BASE = {
  1: qMul(Q(0, Math.PI / 2, 0), Q(0, 0, -Math.PI / 2)),
  [-1]: qMul(Q(0, -Math.PI / 2, 0), Q(0, 0, Math.PI / 2)),
};
const BASE_INV = { 1: BASE[1].clone().invert(), [-1]: BASE[-1].clone().invert() };

/** Convert a rotation written in the "hanging arm" frame into the VRM bone's local frame. */
function toBone(side, q) {
  return qMul(BASE_INV[side], q, BASE[side]);
}

const FINGERS = ['index', 'middle', 'ring', 'pinky'];
// VRM bone names: the pinky is called "Little" in the VRM standard
const VRM_FINGER = { index: 'Index', middle: 'Middle', ring: 'Ring', pinky: 'Little' };
const CAP = (f) => VRM_FINGER[f];
const FINGER_BASE_ROLL = { index: 0.05, middle: 0, ring: -0.04, pinky: -0.09 };

export class VrmSignAvatarController {
  /** Load the VRM file and return a ready controller. */
  static async load(url, options = {}) {
    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));
    const gltf = await loader.loadAsync(url, options.onProgress);
    const vrm = gltf.userData.vrm;
    if (!vrm) throw new Error('This file is not a VRM model.');
    VRMUtils.removeUnnecessaryVertices(gltf.scene);
    VRMUtils.combineSkeletons?.(gltf.scene);
    VRMUtils.rotateVRM0?.(vrm);
    vrm.scene.traverse((o) => (o.frustumCulled = false));
    return new VrmSignAvatarController(vrm, options);
  }

  constructor(vrm, options = {}) {
    this.vrm = vrm;
    this.root = vrm.scene;

    this.currentPose = createDefaultPose();
    this.targetPose = createDefaultPose();
    this.player = new SignSequencePlayer();

    this.idleEnabled = options.idleEnabled ?? true;
    this.autoBlinkEnabled = options.autoBlinkEnabled ?? true;
    this.transitionSpeed = options.transitionSpeed ?? 9.5;
    this.speed = 1; // 1 = normal, 0.5 = half speed (slow motion for learners)

    this._time = 0;
    this._blinkTimer = 2.4;
    this._blinkProgress = -1;
    this._activeSignLabel = '';
    this._lastSequence = null;

    this._cacheBones();
    this._cacheThumbs();
    this._cacheMorphs();
    this._applyPoseToRig(this.currentPose);
  }

  // ---------------------------------------------------------------- setup

  _cacheBones() {
    const h = this.vrm.humanoid;
    const get = (n) => h.getNormalizedBoneNode(n);
    this.bones = {};
    const names = [
      'hips', 'spine', 'chest', 'upperChest', 'neck', 'head', 'leftEye', 'rightEye',
    ];
    for (const n of names) this.bones[n] = get(n);
    for (const side of ['left', 'right']) {
      for (const part of ['Shoulder', 'UpperArm', 'LowerArm', 'Hand']) {
        this.bones[side + part] = get(side + part);
      }
      for (const f of FINGERS) {
        for (const seg of ['Proximal', 'Intermediate', 'Distal']) {
          this.bones[side + CAP(f) + seg] = get(side + CAP(f) + seg);
        }
      }
      for (const seg of ['Metacarpal', 'Proximal', 'Distal']) {
        this.bones[side + 'Thumb' + seg] = get(side + 'Thumb' + seg);
      }
    }
  }

  /**
   * Measure the thumb from the model's rest pose (T-pose) so the thumb poses work for
   * ANY VRM, not just this one. In the rest pose the palm faces down (-Y), the fingers
   * point sideways (+X for the left hand, -X for the right) and the thumb points forward.
   */
  _cacheThumbs() {
    this.vrm.scene.updateMatrixWorld(true);
    const world = (n) => this.bones[n].getWorldPosition(new THREE.Vector3());
    this.thumbRig = {};
    for (const [name, s] of [['left', 1], ['right', -1]]) {
      const meta = world(name + 'ThumbMetacarpal');
      const prox = world(name + 'ThumbProximal');
      const dist = world(name + 'ThumbDistal');
      const dMeta = prox.clone().sub(meta).normalize();
      const dProx = dist.clone().sub(prox).normalize();
      const dDist = dProx.clone();
      const palm = new THREE.Vector3(0, -1, 0); // palm normal in the rest pose
      this.thumbRig[name] = {
        // angle between the thumb and the index finger, measured in the palm plane
        phi0: Math.atan2(dMeta.z, Math.abs(dMeta.x)),
        axMeta: dMeta.clone().cross(palm).normalize(), // rotating about this bends the thumb toward the palm
        axProx: dProx.clone().cross(palm).normalize(),
        axDist: dDist.clone().cross(palm).normalize(),
        palm,
        s,
      };
    }
  }

  /** Find the face morph targets (VRoid names such as Fcl_BRW_Surprised) so we can drive them directly. */
  _cacheMorphs() {
    this.morphMeshes = [];
    this.vrm.scene.traverse((o) => {
      if (o.isMesh && o.morphTargetDictionary && o.morphTargetDictionary['Fcl_BRW_Surprised'] !== undefined) {
        this.morphMeshes.push(o);
      }
    });
  }

  _setMorph(name, value) {
    const v = clamp(value, 0, 1);
    for (const m of this.morphMeshes) {
      const i = m.morphTargetDictionary[name];
      if (i !== undefined) m.morphTargetInfluences[i] = v;
    }
  }

  // ------------------------------------------------------------ public API

  setHandshape(side, handshapeName) {
    this.player.stop();
    const patch = {};
    if (side === 'left' || side === 'both') patch.leftHandshape = handshapeName;
    if (side === 'right' || side === 'both') patch.rightHandshape = handshapeName;
    this.targetPose = resolveKeyframeToPose(patch, this.targetPose);
  }

  setExpression(expressionName) {
    this.player.stop();
    this.targetPose = resolveKeyframeToPose({ expression: expressionName }, this.targetPose);
  }

  setPoseOverrides(partialPose, immediate = false) {
    this.player.stop();
    this.targetPose = resolveKeyframeToPose(partialPose, this.targetPose);
    if (immediate) {
      this.currentPose = structuredClone(this.targetPose);
      this._applyPoseToRig(this.currentPose);
    }
  }

  resetPose() {
    this.player.stop();
    this._activeSignLabel = '';
    this.targetPose = createDefaultPose();
  }

  playSequence(keyframes, options = {}) {
    this._lastSequence = { keyframes, options };
    this.player.play(keyframes, this.currentPose, {
      loop: options.loop ?? false,
      onComplete: () => {
        if (options.returnToNeutral !== false) this.targetPose = createDefaultPose();
        if (options.onComplete) options.onComplete();
      },
    });
  }

  /** Play the last sequence again from the neutral pose. */
  replay() {
    if (!this._lastSequence) return;
    this.currentPose = createDefaultPose();
    this.targetPose = createDefaultPose();
    this.playSequence(this._lastSequence.keyframes, this._lastSequence.options);
  }

  /** Slow motion: 1 = normal speed, 0.25 = quarter speed. */
  setSpeed(multiplier) {
    this.speed = clamp(multiplier, 0.1, 2);
  }

  getActiveSignLabel() {
    return this._activeSignLabel;
  }

  /** 21 MediaPipe hand landmarks -> finger angles (same as the original avatar). */
  applyMediaPipeHandLandmarks(side, landmarks21) {
    if (!Array.isArray(landmarks21) || landmarks21.length < 21) return;
    const wrist = landmarks21[0];
    const calcCurl = (m, p, d, t) => [
      0.04,
      clamp(Math.PI - jointAngle(wrist, landmarks21[m], landmarks21[p]), 0, 1.65),
      clamp(Math.PI - jointAngle(landmarks21[m], landmarks21[p], landmarks21[d]), 0, 1.85),
      clamp(Math.PI - jointAngle(landmarks21[p], landmarks21[d], landmarks21[t]), 0, 1.55),
    ];
    const handKey = side === 'left' ? 'leftHand' : 'rightHand';
    this.setPoseOverrides({
      [handKey]: {
        thumb: [
          0.45,
          0.55,
          clamp(Math.PI - jointAngle(wrist, landmarks21[1], landmarks21[2]), 0, 1.25),
          clamp(Math.PI - jointAngle(landmarks21[2], landmarks21[3], landmarks21[4]), 0, 1.45),
        ],
        index: calcCurl(5, 6, 7, 8),
        middle: calcCurl(9, 10, 11, 12),
        ring: calcCurl(13, 14, 15, 16),
        pinky: calcCurl(17, 18, 19, 20),
      },
    });
  }

  // -------------------------------------------------------------- per frame

  update(dt) {
    const safeDt = Math.min(dt, 0.08);
    const scaled = safeDt * this.speed;
    this._time += safeDt;

    const seq = this.player.update(scaled);
    if (seq) {
      this.currentPose = seq.pose;
      this.targetPose = structuredClone(seq.pose);
      this._activeSignLabel = seq.activeLabel || '';
    } else {
      const alpha = 1 - Math.exp(-this.transitionSpeed * scaled);
      this.currentPose = interpolatePoses(this.currentPose, this.targetPose, alpha);
      if (!this.player.playing) this._activeSignLabel = '';
    }

    const live = structuredClone(this.currentPose);
    if (this.idleEnabled) {
      const breath = Math.sin(this._time * 2.1);
      live.torso.pitch += breath * 0.012;
      live.leftArm.shoulderRoll += breath * 0.014;
      live.rightArm.shoulderRoll += breath * 0.014;
      live.head.pitch -= breath * 0.008;
    }
    if (this.autoBlinkEnabled) {
      live.face.blink = Math.max(live.face.blink, this._updateBlink(safeDt));
    }
    clampPose(live);
    this._applyPoseToRig(live);
    this.vrm.update(safeDt); // hair physics + expressions
    this._applyFaceMorphs(live.face); // after vrm.update so our values stick
  }

  _updateBlink(dt) {
    if (this._blinkProgress < 0) {
      this._blinkTimer -= dt;
      if (this._blinkTimer <= 0) {
        this._blinkProgress = 0;
        this._blinkTimer = 2.6 + Math.random() * 2.8;
      }
      return 0;
    }
    this._blinkProgress += dt / 0.16;
    if (this._blinkProgress >= 1) {
      this._blinkProgress = -1;
      return 0;
    }
    return Math.sin(this._blinkProgress * Math.PI);
  }

  // ------------------------------------------------------------ pose -> bones

  _applyPoseToRig(pose) {
    const b = this.bones;

    // Torso is shared between spine / chest / upperChest
    const t = pose.torso;
    b.spine?.quaternion.copy(Q(t.pitch * 0.4, t.yaw * 0.4, t.roll * 0.4));
    b.chest?.quaternion.copy(Q(t.pitch * 0.3, t.yaw * 0.3, t.roll * 0.3));
    b.upperChest?.quaternion.copy(Q(t.pitch * 0.3, t.yaw * 0.3, t.roll * 0.3));

    // Head is shared between neck / head
    const hd = pose.head;
    b.neck?.quaternion.copy(Q(hd.pitch * 0.4, hd.yaw * 0.4, hd.roll * 0.4));
    b.head?.quaternion.copy(Q(hd.pitch * 0.6, hd.yaw * 0.6, hd.roll * 0.6));

    // Eyes
    const f = pose.face;
    const eyeQ = Q(-f.gazeY * 0.25, f.gazeX * 0.3, 0);
    b.leftEye?.quaternion.copy(eyeQ);
    b.rightEye?.quaternion.copy(eyeQ);

    this._applyArm('left', 1, pose.leftArm, pose.leftHand);
    this._applyArm('right', -1, pose.rightArm, pose.rightHand);
  }

  _applyArm(name, s, arm, hand) {
    const b = this.bones;

    // Upper arm: swing the arm in the "hanging" frame, then convert to the VRM T-pose frame.
    const swing = Q(arm.shoulderPitch, -s * arm.shoulderYaw, s * arm.shoulderRoll);
    b[name + 'Shoulder']?.quaternion.identity();
    b[name + 'UpperArm'].quaternion.copy(qMul(swing, BASE[s]));

    // Forearm: elbow bend + half of the forearm twist. Hand: the other half + wrist.
    const elbow = Q(-arm.elbowFlex, 0, 0);
    const halfTwist = Q(0, (-s * arm.forearmSupination) / 2, 0);
    b[name + 'LowerArm'].quaternion.copy(toBone(s, qMul(elbow, halfTwist)));
    const wrist = Q(-arm.wristPitch, 0, -s * arm.wristYaw);
    b[name + 'Hand'].quaternion.copy(toBone(s, qMul(halfTwist, wrist)));

    this._applyFingers(name, s, hand);
  }

  _applyFingers(name, s, hand) {
    const b = this.bones;
    const spreadSign = { index: s, middle: 0, ring: -s, pinky: -s };

    for (const f of FINGERS) {
      const [spread, mcp, pip, dip] = hand[f];
      const roll = FINGER_BASE_ROLL[f] * -s + spreadSign[f] * spread;
      const C = CAP(f);
      b[name + C + 'Proximal']?.quaternion.copy(toBone(s, Q(-mcp, 0, roll)));
      b[name + C + 'Intermediate']?.quaternion.copy(toBone(s, Q(-pip, 0, 0)));
      b[name + C + 'Distal']?.quaternion.copy(toBone(s, Q(-dip, 0, 0)));
    }

    // Thumb: [abduct, opposition, mcpFlex, ipFlex]
    //  - abduct     : swings the thumb away from the index finger (open hand, L-shape)
    //  - opposition : brings the thumb across the palm toward the little finger (flat B, fist S)
    //  - mcpFlex / ipFlex : curl the two thumb joints toward the palm
    const [abduct, opp, mcp, ip] = hand.thumb;
    const T = this.thumbRig[name];
    const phi = clamp(0.12 + abduct * 1.6 - opp * 0.75, -0.9, 1.6);
    const yaw = new THREE.Quaternion().setFromAxisAngle(T.palm, s * (phi - T.phi0));
    const cmcFlex = new THREE.Quaternion().setFromAxisAngle(T.axMeta, opp * 0.55);
    b[name + 'ThumbMetacarpal']?.quaternion.copy(yaw.multiply(cmcFlex));
    b[name + 'ThumbProximal']?.quaternion.setFromAxisAngle(T.axProx, mcp);
    b[name + 'ThumbDistal']?.quaternion.setFromAxisAngle(T.axDist, ip * 0.9);
  }

  // ------------------------------------------------------------------ face

  _applyFaceMorphs(face) {
    const em = this.vrm.expressionManager;
    const smile = face.mouthSmile;
    const raise = (face.leftBrowRaise + face.rightBrowRaise) / 2;

    em?.setValue('blink', clamp(face.blink + face.eyeSquint * 0.15, 0, 1));
    // Brows
    this._setMorph('Fcl_BRW_Surprised', raise > 0 ? raise : 0);
    this._setMorph('Fcl_BRW_Angry', Math.max(face.browFurrow, raise < 0 ? -raise : 0));
    this._setMorph('Fcl_BRW_Joy', smile > 0.5 ? (smile - 0.5) * 0.6 : 0);
    // Eyes
    this._setMorph('Fcl_EYE_Surprised', face.eyeWide);
    this._setMorph('Fcl_EYE_Fun', face.eyeSquint * 0.8);
    // Mouth
    this._setMorph('Fcl_MTH_Fun', smile > 0 ? smile : 0);
    this._setMorph('Fcl_MTH_Sorrow', smile < 0 ? -smile : 0);
    this._setMorph('Fcl_MTH_A', face.mouthOpen * (1 - face.mouthRound * 0.6));
    this._setMorph('Fcl_MTH_O', face.mouthRound * Math.max(face.mouthOpen, 0.5) * 0.9);
  }
}

function jointAngle(a, b, c) {
  const v1 = new THREE.Vector3(a.x - b.x, a.y - b.y, a.z - b.z).normalize();
  const v2 = new THREE.Vector3(c.x - b.x, c.y - b.y, c.z - b.z).normalize();
  return Math.acos(clamp(v1.dot(v2), -1, 1));
}
