import { FINGER_NAMES, JOINT_LIMITS, clamp } from './AvatarAnatomy.js';
import { getHandshape } from './Handshapes.js';
import { getExpression } from './FacialExpressions.js';

/**
 * Creates a complete, normalized pose state object representing every controllable
 * degree of freedom on the AI cartoon avatar.
 */
export function createDefaultPose() {
  const neutralHand = getHandshape('NEUTRAL');
  return {
    torso: { pitch: 0, yaw: 0, roll: 0 },
    head: { pitch: 0, yaw: 0, roll: 0 },

    // Arms in neutral relaxed signing-ready stance (elbows slightly bent, hands near waist/chest)
    leftArm: {
      shoulderPitch: -0.18,
      shoulderRoll: 0.16, // outward (+Z / +X side)
      shoulderYaw: 0.18,
      elbowFlex: 0.62,
      forearmSupination: 0.35,
      wristPitch: 0.0,
      wristYaw: 0.0,
    },
    rightArm: {
      shoulderPitch: -0.18,
      shoulderRoll: 0.16,
      shoulderYaw: 0.18,
      elbowFlex: 0.62,
      forearmSupination: 0.35,
      wristPitch: 0.0,
      wristYaw: 0.0,
    },

    leftHand: cloneHand(neutralHand),
    rightHand: cloneHand(neutralHand),

    face: {
      ...getExpression('neutral'),
      blink: 0,
      gazeX: 0,
      gazeY: 0,
    },
  };
}

function cloneHand(handSpec) {
  return {
    thumb: [...handSpec.thumb],
    index: [...handSpec.index],
    middle: [...handSpec.middle],
    ring: [...handSpec.ring],
    pinky: [...handSpec.pinky],
  };
}

/**
 * Smooth cubic ease-in-out curve for natural cartoon motion.
 */
export function easeInOutCubic(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Expands a partial keyframe (which may reference handshape names like `leftHandshape: 'OPEN_5'`
 * or expression names like `expression: 'happy'`) into a concrete target pose merged over `basePose`.
 */
export function resolveKeyframeToPose(keyframe, basePose = createDefaultPose()) {
  const out = structuredClone(basePose);

  if (keyframe.torso) {
    Object.assign(out.torso, keyframe.torso);
  }
  if (keyframe.head) {
    Object.assign(out.head, keyframe.head);
  }
  if (keyframe.leftArm) {
    Object.assign(out.leftArm, keyframe.leftArm);
  }
  if (keyframe.rightArm) {
    Object.assign(out.rightArm, keyframe.rightArm);
  }

  if (keyframe.leftHandshape) {
    out.leftHand = cloneHand(getHandshape(keyframe.leftHandshape));
  }
  if (keyframe.rightHandshape) {
    out.rightHand = cloneHand(getHandshape(keyframe.rightHandshape));
  }
  if (keyframe.leftHand) {
    for (const f of FINGER_NAMES) {
      if (keyframe.leftHand[f]) out.leftHand[f] = [...keyframe.leftHand[f]];
    }
  }
  if (keyframe.rightHand) {
    for (const f of FINGER_NAMES) {
      if (keyframe.rightHand[f]) out.rightHand[f] = [...keyframe.rightHand[f]];
    }
  }

  if (keyframe.expression) {
    Object.assign(out.face, getExpression(keyframe.expression));
  }
  if (keyframe.face) {
    Object.assign(out.face, keyframe.face);
  }

  return clampPose(out);
}

/**
 * Clamps all pose angles to safe anatomical limits defined in AvatarAnatomy.js.
 */
export function clampPose(pose) {
  pose.torso.pitch = clamp(pose.torso.pitch, ...JOINT_LIMITS.torso.pitch);
  pose.torso.yaw = clamp(pose.torso.yaw, ...JOINT_LIMITS.torso.yaw);
  pose.torso.roll = clamp(pose.torso.roll, ...JOINT_LIMITS.torso.roll);

  pose.head.pitch = clamp(pose.head.pitch, ...JOINT_LIMITS.head.pitch);
  pose.head.yaw = clamp(pose.head.yaw, ...JOINT_LIMITS.head.yaw);
  pose.head.roll = clamp(pose.head.roll, ...JOINT_LIMITS.head.roll);

  for (const side of ['leftArm', 'rightArm']) {
    const arm = pose[side];
    arm.shoulderPitch = clamp(arm.shoulderPitch, ...JOINT_LIMITS.shoulder.pitch);
    arm.shoulderRoll = clamp(arm.shoulderRoll, -2.8, 2.8);
    arm.shoulderYaw = clamp(arm.shoulderYaw, ...JOINT_LIMITS.shoulder.yaw);
    arm.elbowFlex = clamp(arm.elbowFlex, ...JOINT_LIMITS.elbow.flex);
    arm.forearmSupination = clamp(arm.forearmSupination, ...JOINT_LIMITS.elbow.supination);
    arm.wristPitch = clamp(arm.wristPitch, ...JOINT_LIMITS.wrist.pitch);
    arm.wristYaw = clamp(arm.wristYaw, ...JOINT_LIMITS.wrist.yaw);
  }

  for (const handKey of ['leftHand', 'rightHand']) {
    const hand = pose[handKey];
    hand.thumb = [
      clamp(hand.thumb[0], ...JOINT_LIMITS.thumb.abduct),
      clamp(hand.thumb[1], ...JOINT_LIMITS.thumb.opposition),
      clamp(hand.thumb[2], ...JOINT_LIMITS.thumb.mcpFlex),
      clamp(hand.thumb[3], ...JOINT_LIMITS.thumb.ipFlex),
    ];
    for (const f of ['index', 'middle', 'ring', 'pinky']) {
      hand[f] = [
        clamp(hand[f][0], ...JOINT_LIMITS.finger.spread),
        clamp(hand[f][1], ...JOINT_LIMITS.finger.mcpFlex),
        clamp(hand[f][2], ...JOINT_LIMITS.finger.pipFlex),
        clamp(hand[f][3], ...JOINT_LIMITS.finger.dipFlex),
      ];
    }
  }

  pose.face.leftBrowRaise = clamp(pose.face.leftBrowRaise, -1, 1);
  pose.face.rightBrowRaise = clamp(pose.face.rightBrowRaise, -1, 1);
  pose.face.browFurrow = clamp(pose.face.browFurrow, 0, 1);
  pose.face.eyeSquint = clamp(pose.face.eyeSquint, 0, 1);
  pose.face.eyeWide = clamp(pose.face.eyeWide, 0, 1);
  pose.face.mouthSmile = clamp(pose.face.mouthSmile, -1, 1);
  pose.face.mouthOpen = clamp(pose.face.mouthOpen, 0, 1);
  pose.face.mouthRound = clamp(pose.face.mouthRound, 0, 1);
  pose.face.blink = clamp(pose.face.blink ?? 0, 0, 1);
  pose.face.gazeX = clamp(pose.face.gazeX ?? 0, -1, 1);
  pose.face.gazeY = clamp(pose.face.gazeY ?? 0, -1, 1);

  return pose;
}

/**
 * Interpolates between two full pose states with factor t in [0, 1].
 */
export function interpolatePoses(poseA, poseB, t) {
  const k = clamp(t, 0, 1);
  const out = createDefaultPose();

  for (const axis of ['pitch', 'yaw', 'roll']) {
    out.torso[axis] = lerp(poseA.torso[axis], poseB.torso[axis], k);
    out.head[axis] = lerp(poseA.head[axis], poseB.head[axis], k);
  }

  for (const side of ['leftArm', 'rightArm']) {
    for (const prop of Object.keys(out[side])) {
      out[side][prop] = lerp(poseA[side][prop], poseB[side][prop], k);
    }
  }

  for (const handKey of ['leftHand', 'rightHand']) {
    for (const f of FINGER_NAMES) {
      for (let i = 0; i < 4; i++) {
        out[handKey][f][i] = lerp(poseA[handKey][f][i], poseB[handKey][f][i], k);
      }
    }
  }

  for (const prop of Object.keys(out.face)) {
    if (typeof poseA.face[prop] === 'number' && typeof poseB.face[prop] === 'number') {
      out.face[prop] = lerp(poseA.face[prop], poseB.face[prop], k);
    }
  }

  return out;
}

/**
 * Timeline player for multi-keyframe sign animations.
 */
export class SignSequencePlayer {
  constructor() {
    this.keyframes = [];
    this.elapsed = 0;
    this.totalDuration = 0;
    this.playing = false;
    this.loop = false;
    this.onComplete = null;
  }

  /**
   * @param {Array<{duration: number, [key: string]: any}>} keyframes
   * @param {object} startPose
   * @param {{loop?: boolean, onComplete?: Function}} options
   */
  play(keyframes, startPose, options = {}) {
    if (!Array.isArray(keyframes) || keyframes.length === 0) return;
    const defaultPose = createDefaultPose();

    let prevResolved = structuredClone(startPose);
    this.keyframes = keyframes.map((kf) => {
      const duration = Math.max(0.05, kf.duration ?? 0.5);
      const target = resolveKeyframeToPose(kf, defaultPose);
      const segment = {
        duration,
        fromPose: prevResolved,
        toPose: target,
        label: kf.label || '',
      };
      prevResolved = target;
      return segment;
    });

    this.elapsed = 0;
    this.totalDuration = this.keyframes.reduce((acc, s) => acc + s.duration, 0);
    this.playing = true;
    this.loop = Boolean(options.loop);
    this.onComplete = options.onComplete || null;
  }

  stop() {
    this.playing = false;
  }

  /**
   * Advances playback by `dt` seconds and returns `{ pose, activeLabel, finished }`.
   */
  update(dt) {
    if (!this.playing || this.keyframes.length === 0) {
      return null;
    }

    this.elapsed += dt;
    if (this.elapsed >= this.totalDuration) {
      if (this.loop) {
        this.elapsed = this.elapsed % this.totalDuration;
      } else {
        const last = this.keyframes[this.keyframes.length - 1];
        this.playing = false;
        if (this.onComplete) this.onComplete();
        return {
          pose: structuredClone(last.toPose),
          activeLabel: last.label,
          finished: true,
        };
      }
    }

    let cursor = 0;
    for (const seg of this.keyframes) {
      if (this.elapsed <= cursor + seg.duration) {
        const localT = (this.elapsed - cursor) / seg.duration;
        const eased = easeInOutCubic(localT);
        return {
          pose: interpolatePoses(seg.fromPose, seg.toPose, eased),
          activeLabel: seg.label,
          finished: false,
        };
      }
      cursor += seg.duration;
    }

    const last = this.keyframes[this.keyframes.length - 1];
    return {
      pose: structuredClone(last.toPose),
      activeLabel: last.label,
      finished: false,
    };
  }
}
