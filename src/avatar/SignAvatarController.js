import * as THREE from 'three';
import { buildCartoonAvatar, updateMouthShape } from './CartoonAvatarBuilder.js';
import {
  createDefaultPose,
  interpolatePoses,
  resolveKeyframeToPose,
  SignSequencePlayer,
  clampPose,
} from './PoseInterpolator.js';
import { clamp } from './AvatarAnatomy.js';

/**
 * High-level controller for the AI Sign Language Cartoon Avatar.
 *
 * Manages:
 * - Procedural 3D rig updates (torso, head, arms, 30 finger joints, eyes, brows, mouth)
 * - Smooth transition interpolation when setting handshapes, expressions, or poses
 * - Multi-keyframe sign sequence playback (`playSequence`)
 * - Natural idle breathing & automatic eye blinking
 * - AI / ML external pose injection (`applyPose`, `applyMediaPipeHands`)
 */
export class SignAvatarController {
  constructor(options = {}) {
    const built = buildCartoonAvatar(options);
    this.root = built.root;
    this.rig = built.rig;
    this.materials = built.materials;

    this.currentPose = createDefaultPose();
    this.targetPose = createDefaultPose();
    this.player = new SignSequencePlayer();

    this.idleEnabled = options.idleEnabled ?? true;
    this.autoBlinkEnabled = options.autoBlinkEnabled ?? true;
    this.transitionSpeed = options.transitionSpeed ?? 9.5;

    this._time = 0;
    this._blinkTimer = 2.4;
    this._blinkProgress = -1;
    this._activeSignLabel = '';

    this._applyPoseToRig(this.currentPose);
  }

  /**
   * Immediately or smoothly moves toward a named handshape on 'left', 'right', or 'both'.
   */
  setHandshape(side, handshapeName) {
    this.player.stop();
    const patch = {};
    if (side === 'left' || side === 'both') patch.leftHandshape = handshapeName;
    if (side === 'right' || side === 'both') patch.rightHandshape = handshapeName;
    this.targetPose = resolveKeyframeToPose(patch, this.targetPose);
  }

  /**
   * Sets a named sign-language facial expression (Non-Manual Marker).
   */
  setExpression(expressionName) {
    this.player.stop();
    this.targetPose = resolveKeyframeToPose({ expression: expressionName }, this.targetPose);
  }

  /**
   * Merges arbitrary partial pose overrides (useful for UI sliders or AI pose streams).
   */
  setPoseOverrides(partialPose, immediate = false) {
    this.player.stop();
    this.targetPose = resolveKeyframeToPose(partialPose, this.targetPose);
    if (immediate) {
      this.currentPose = structuredClone(this.targetPose);
      this._applyPoseToRig(this.currentPose);
    }
  }

  /**
   * Resets to neutral AI-ready signing posture.
   */
  resetPose() {
    this.player.stop();
    this._activeSignLabel = '';
    this.targetPose = createDefaultPose();
  }

  /**
   * Plays an array of sign language keyframes (`[{ duration, rightArm, rightHandshape, expression, ... }]`).
   */
  playSequence(keyframes, options = {}) {
    this.player.play(keyframes, this.currentPose, {
      loop: options.loop ?? false,
      onComplete: () => {
        if (options.returnToNeutral !== false) {
          this.targetPose = createDefaultPose();
        }
        if (options.onComplete) options.onComplete();
      },
    });
  }

  /**
   * Accepts an array of 21 3D hand landmarks (MediaPipe Hands format: [{x,y,z}, ...])
   * and converts finger curl ratios into avatar finger joint angles.
   */
  applyMediaPipeHandLandmarks(side, landmarks21) {
    if (!Array.isArray(landmarks21) || landmarks21.length < 21) return;

    const wrist = landmarks21[0];
    const calcCurl = (mcpIdx, pipIdx, dipIdx, tipIdx) => {
      const mcp = landmarks21[mcpIdx];
      const pip = landmarks21[pipIdx];
      const dip = landmarks21[dipIdx];
      const tip = landmarks21[tipIdx];

      const angle1 = jointAngle(wrist, mcp, pip);
      const angle2 = jointAngle(mcp, pip, dip);
      const angle3 = jointAngle(pip, dip, tip);

      return [
        0.04,
        clamp(Math.PI - angle1, 0, 1.65),
        clamp(Math.PI - angle2, 0, 1.85),
        clamp(Math.PI - angle3, 0, 1.55),
      ];
    };

    const handKey = side === 'left' ? 'leftHand' : 'rightHand';
    const thumbAngle1 = jointAngle(wrist, landmarks21[1], landmarks21[2]);
    const thumbAngle2 = jointAngle(landmarks21[2], landmarks21[3], landmarks21[4]);

    this.setPoseOverrides({
      [handKey]: {
        thumb: [
          0.45,
          0.55,
          clamp(Math.PI - thumbAngle1, 0, 1.25),
          clamp(Math.PI - thumbAngle2, 0, 1.45),
        ],
        index: calcCurl(5, 6, 7, 8),
        middle: calcCurl(9, 10, 11, 12),
        ring: calcCurl(13, 14, 15, 16),
        pinky: calcCurl(17, 18, 19, 20),
      },
    });
  }

  getActiveSignLabel() {
    return this._activeSignLabel;
  }

  /**
   * Per-frame animation update. Call in your render loop with delta seconds `dt`.
   */
  update(dt) {
    const safeDt = Math.min(dt, 0.08);
    this._time += safeDt;

    // 1. Sequence player or smooth target pose blending
    const seqResult = this.player.update(safeDt);
    if (seqResult) {
      this.currentPose = seqResult.pose;
      this.targetPose = structuredClone(seqResult.pose);
      this._activeSignLabel = seqResult.activeLabel || '';
    } else {
      const alpha = 1 - Math.exp(-this.transitionSpeed * safeDt);
      this.currentPose = interpolatePoses(this.currentPose, this.targetPose, alpha);
      if (!this.player.playing) {
        this._activeSignLabel = '';
      }
    }

    // 2. Compose live pose with subtle idle breathing, AI core pulse & auto-blink
    const livePose = structuredClone(this.currentPose);

    if (this.idleEnabled) {
      const breath = Math.sin(this._time * 2.1);
      livePose.torso.pitch += breath * 0.012;
      livePose.leftArm.shoulderRoll += breath * 0.014;
      livePose.rightArm.shoulderRoll += breath * 0.014;
      livePose.head.pitch -= breath * 0.008;
    }

    if (this.autoBlinkEnabled) {
      livePose.face.blink = Math.max(livePose.face.blink, this._updateBlink(safeDt));
    }

    // Gentle AI chest/ear LED pulse
    this.materials.aiGlow.emissiveIntensity = 1.15 + Math.sin(this._time * 3.2) * 0.28;

    clampPose(livePose);
    this._applyPoseToRig(livePose);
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

    this._blinkProgress += dt / 0.16; // crisp 160ms natural cartoon blink
    if (this._blinkProgress >= 1) {
      this._blinkProgress = -1;
      return 0;
    }
    return Math.sin(this._blinkProgress * Math.PI);
  }

  _applyPoseToRig(pose) {
    // Torso & Head
    this.rig.torso.rotation.set(pose.torso.pitch, pose.torso.yaw, pose.torso.roll);
    this.rig.head.rotation.set(pose.head.pitch, pose.head.yaw, pose.head.roll);

    // Arms & Hands
    this._applyArmAndHand(this.rig.left, pose.leftArm, pose.leftHand);
    this._applyArmAndHand(this.rig.right, pose.rightArm, pose.rightHand);

    // Facial Rig
    this._applyFace(pose.face);
  }

  _applyArmAndHand(armRig, armPose, handPose) {
    const s = armRig.side; // +1 for Left, -1 for Right

    armRig.shoulderPivot.rotation.set(
      armPose.shoulderPitch,
      -s * armPose.shoulderYaw,
      s * armPose.shoulderRoll
    );
    armRig.elbowPivot.rotation.set(-armPose.elbowFlex, 0, 0);
    armRig.forearmTwistPivot.rotation.set(0, -s * armPose.forearmSupination, 0);
    armRig.wristPivot.rotation.set(-armPose.wristPitch, 0, -s * armPose.wristYaw);

    // Thumb: [abduct, opposition, mcpFlex, ipFlex]
    const thumb = handPose.thumb;
    const thumbRig = armRig.hand.fingers.thumb;
    thumbRig.baseGroup.rotation.set(
      -0.25 - thumb[1] * 0.45,
      -s * (-0.25 + thumb[1] * 1.05),
      s * (0.18 + thumb[0])
    );
    thumbRig.mcpPivot.rotation.set(-thumb[2], 0, 0);
    thumbRig.pipPivot.rotation.set(-thumb[3] * 0.85, 0, 0);
    thumbRig.dipPivot.rotation.set(-thumb[3] * 0.45, 0, 0);

    // Fingers: [spread, mcpFlex, pipFlex, dipFlex]
    const spreadSigns = {
      index: s,
      middle: 0,
      ring: -s,
      pinky: -s,
    };

    for (const fName of ['index', 'middle', 'ring', 'pinky']) {
      const fRig = armRig.hand.fingers[fName];
      const [spread, mcpFlex, pipFlex, dipFlex] = handPose[fName];
      const baseRoll = fRig.spec.baseRoll * -s;

      fRig.mcpPivot.rotation.set(
        -mcpFlex,
        0,
        baseRoll + spreadSigns[fName] * spread
      );
      fRig.pipPivot.rotation.set(-pipFlex, 0, 0);
      fRig.dipPivot.rotation.set(-dipFlex, 0, 0);
    }
  }

  _applyFace(face) {
    const { brows, eyes, mouth } = this.rig.face;

    // Eyebrows: raise/lower + inward pinch & tilt on furrow
    for (const key of ['left', 'right']) {
      const brow = brows[key];
      const raiseVal = key === 'left' ? face.leftBrowRaise : face.rightBrowRaise;
      brow.pivot.position.y = brow.basePos.y + raiseVal * 0.015 - face.browFurrow * 0.008;
      brow.pivot.position.x = brow.basePos.x - brow.side * face.browFurrow * 0.006;
      brow.pivot.rotation.z =
        brow.side * (raiseVal * 0.14 - face.browFurrow * 0.28);
    }

    // Eyes: blink + squint + wide + gaze
    for (const key of ['left', 'right']) {
      const eye = eyes[key];
      const upperClose = clamp(face.blink * 0.95 + face.eyeSquint * 0.35 - face.eyeWide * 0.25, -0.25, 1.0);
      const lowerClose = clamp(face.blink * 0.7 + face.eyeSquint * 0.42, 0, 0.9);

      eye.upperLidPivot.rotation.x = THREE.MathUtils.lerp(-0.95, 0.02, upperClose);
      eye.lowerLidPivot.rotation.x = THREE.MathUtils.lerp(0.95, 0.04, lowerClose);

      eye.gazeGroup.rotation.y = face.gazeX * 0.28;
      eye.gazeGroup.rotation.x = -face.gazeY * 0.22;
    }

    // Mouth
    updateMouthShape(mouth, face);
  }
}

function jointAngle(a, b, c) {
  const v1 = new THREE.Vector3(a.x - b.x, a.y - b.y, a.z - b.z).normalize();
  const v2 = new THREE.Vector3(c.x - b.x, c.y - b.y, c.z - b.z).normalize();
  return Math.acos(clamp(v1.dot(v2), -1, 1));
}
