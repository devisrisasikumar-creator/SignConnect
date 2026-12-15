/**
 * Built-in Sign Language Animation Sequences (Gloss + Keyframes).
 * Each keyframe specifies `duration` (seconds) and partial pose overrides
 * for arms, handshapes, torso, head, and Non-Manual Marker facial expressions.
 */

export const SAMPLE_SIGNS = {
  HELLO: {
    label: 'HELLO',
    description: 'Friendly wave / salute motion from brow outward with warm smile',
    keyframes: [
      {
        label: 'HELLO (raise to brow)',
        duration: 0.42,
        expression: 'happy',
        head: { pitch: -0.05, yaw: -0.06, roll: -0.06 },
        rightHandshape: 'FLAT_B',
        rightArm: {
          shoulderPitch: -1.35,
          shoulderRoll: 0.45,
          shoulderYaw: -0.25,
          elbowFlex: 2.05,
          forearmSupination: -0.35,
          wristPitch: 0.05,
        },
      },
      {
        label: 'HELLO (sweep outward)',
        duration: 0.45,
        expression: 'happy',
        head: { pitch: -0.02, yaw: 0.05, roll: 0.05 },
        rightHandshape: 'OPEN_5',
        rightArm: {
          shoulderPitch: -1.10,
          shoulderRoll: 0.85,
          shoulderYaw: -0.65,
          elbowFlex: 1.45,
          forearmSupination: -0.85,
          wristPitch: -0.1,
        },
      },
      {
        label: 'HELLO (hold)',
        duration: 0.30,
        expression: 'happy',
        head: { pitch: 0.0, yaw: 0.0, roll: 0.0 },
        rightHandshape: 'OPEN_5',
        rightArm: {
          shoulderPitch: -1.10,
          shoulderRoll: 0.85,
          shoulderYaw: -0.65,
          elbowFlex: 1.45,
          forearmSupination: -0.85,
          wristPitch: -0.1,
        },
      },
    ],
  },

  THANK_YOU: {
    label: 'THANK YOU',
    description: 'Flat-B hand starts at chin and extends forward palm-up',
    keyframes: [
      {
        label: 'THANK YOU (touch chin)',
        duration: 0.42,
        expression: 'happy',
        head: { pitch: 0.06, yaw: 0, roll: 0 },
        rightHandshape: 'FLAT_B',
        rightArm: {
          shoulderPitch: -0.6,
          shoulderRoll: 0.14,
          shoulderYaw: 0.1,
          elbowFlex: 2.3,
          forearmSupination: 0.25,
          wristPitch: -0.15,
        },
      },
      {
        label: 'THANK YOU (extend forward)',
        duration: 0.48,
        expression: 'happy',
        head: { pitch: 0.12, yaw: 0, roll: 0 },
        rightHandshape: 'FLAT_B',
        rightArm: {
          shoulderPitch: -0.78,
          shoulderRoll: 0.12,
          shoulderYaw: 0.22,
          elbowFlex: 1.25,
          forearmSupination: 0.05,
          wristPitch: -0.12,
        },
      },
      {
        label: 'THANK YOU (hold)',
        duration: 0.30,
        expression: 'happy',
        head: { pitch: 0.05, yaw: 0, roll: 0 },
        rightHandshape: 'FLAT_B',
        rightArm: {
          shoulderPitch: -0.78,
          shoulderRoll: 0.12,
          shoulderYaw: 0.22,
          elbowFlex: 1.25,
          forearmSupination: 0.05,
          wristPitch: -0.12,
        },
      },
    ],
  },

  I_LOVE_YOU: {
    label: 'I LOVE YOU (ILY)',
    description: 'Classic ASL ILY handshape (thumb + index + pinky) raised warmly',
    keyframes: [
      {
        label: 'I LOVE YOU',
        duration: 0.48,
        expression: 'happy',
        head: { pitch: -0.04, yaw: 0.06, roll: 0.08 },
        rightHandshape: 'I_LOVE_YOU',
        rightArm: {
          shoulderPitch: -0.82,
          shoulderRoll: 0.36,
          shoulderYaw: -0.75,
          elbowFlex: 1.85,
          forearmSupination: -1.15,
          wristPitch: 0.0,
        },
      },
      {
        label: 'I LOVE YOU (gentle pulse)',
        duration: 0.55,
        expression: 'happy',
        head: { pitch: -0.02, yaw: 0.04, roll: 0.06 },
        rightHandshape: 'I_LOVE_YOU',
        rightArm: {
          shoulderPitch: -0.88,
          shoulderRoll: 0.40,
          shoulderYaw: -0.75,
          elbowFlex: 1.75,
          forearmSupination: -1.15,
          wristPitch: 0.08,
        },
      },
    ],
  },

  PLEASE: {
    label: 'PLEASE',
    description: 'Flat-B palm circles gently over the chest with polite smile',
    keyframes: [
      {
        label: 'PLEASE (chest contact)',
        duration: 0.38,
        expression: 'happy',
        rightHandshape: 'FLAT_B',
        rightArm: {
          shoulderPitch: -0.45,
          shoulderRoll: 0.20,
          shoulderYaw: 0.72,
          elbowFlex: 1.85,
          forearmSupination: 0.55,
          wristPitch: -0.25,
        },
      },
      {
        label: 'PLEASE (circle down)',
        duration: 0.30,
        expression: 'happy',
        rightHandshape: 'FLAT_B',
        rightArm: {
          shoulderPitch: -0.28,
          shoulderRoll: 0.14,
          shoulderYaw: 0.78,
          elbowFlex: 1.72,
          forearmSupination: 0.55,
          wristPitch: -0.25,
        },
      },
      {
        label: 'PLEASE (circle up)',
        duration: 0.32,
        expression: 'happy',
        rightHandshape: 'FLAT_B',
        rightArm: {
          shoulderPitch: -0.48,
          shoulderRoll: 0.26,
          shoulderYaw: 0.68,
          elbowFlex: 1.92,
          forearmSupination: 0.55,
          wristPitch: -0.25,
        },
      },
    ],
  },

  YES: {
    label: 'YES',
    description: 'S-fist nods at wrist accompanied by clear head nod',
    keyframes: [
      {
        label: 'YES (up)',
        duration: 0.30,
        expression: 'happy',
        head: { pitch: -0.10, yaw: 0, roll: 0 },
        rightHandshape: 'FIST_S',
        rightArm: {
          shoulderPitch: -0.72,
          shoulderRoll: 0.28,
          shoulderYaw: -0.65,
          elbowFlex: 1.85,
          forearmSupination: -1.0,
          wristPitch: -0.35,
        },
      },
      {
        label: 'YES (nod 1)',
        duration: 0.24,
        expression: 'happy',
        head: { pitch: 0.22, yaw: 0, roll: 0 },
        rightHandshape: 'FIST_S',
        rightArm: {
          shoulderPitch: -0.72,
          shoulderRoll: 0.28,
          shoulderYaw: -0.65,
          elbowFlex: 1.85,
          forearmSupination: -1.0,
          wristPitch: 0.55,
        },
      },
      {
        label: 'YES (nod 2)',
        duration: 0.24,
        expression: 'happy',
        head: { pitch: -0.05, yaw: 0, roll: 0 },
        rightHandshape: 'FIST_S',
        rightArm: {
          shoulderPitch: -0.72,
          shoulderRoll: 0.28,
          shoulderYaw: -0.65,
          elbowFlex: 1.85,
          forearmSupination: -1.0,
          wristPitch: -0.30,
        },
      },
      {
        label: 'YES (nod 3)',
        duration: 0.24,
        expression: 'happy',
        head: { pitch: 0.20, yaw: 0, roll: 0 },
        rightHandshape: 'FIST_S',
        rightArm: {
          shoulderPitch: -0.72,
          shoulderRoll: 0.28,
          shoulderYaw: -0.65,
          elbowFlex: 1.85,
          forearmSupination: -1.0,
          wristPitch: 0.55,
        },
      },
    ],
  },

  WHAT_QUESTION: {
    label: 'WHAT? (WH-Question)',
    description: 'Two-handed open palms turning upward + furrowed WH-question brows',
    keyframes: [
      {
        label: 'WHAT? (hands out, brows furrowed)',
        duration: 0.45,
        expression: 'question_wh',
        head: { pitch: 0.10, yaw: 0, roll: 0.08 },
        leftHandshape: 'OPEN_5',
        rightHandshape: 'OPEN_5',
        leftArm: {
          shoulderPitch: -0.58,
          shoulderRoll: 0.34,
          shoulderYaw: 0.05,
          elbowFlex: 1.52,
          forearmSupination: 0.15,
          wristPitch: -0.1,
        },
        rightArm: {
          shoulderPitch: -0.58,
          shoulderRoll: 0.34,
          shoulderYaw: 0.05,
          elbowFlex: 1.52,
          forearmSupination: 0.15,
          wristPitch: -0.1,
        },
      },
      {
        label: 'WHAT? (shake palms slightly)',
        duration: 0.42,
        expression: 'question_wh',
        head: { pitch: 0.12, yaw: -0.08, roll: 0.10 },
        leftHandshape: 'OPEN_5',
        rightHandshape: 'OPEN_5',
        leftArm: {
          shoulderPitch: -0.62,
          shoulderRoll: 0.46,
          shoulderYaw: -0.12,
          elbowFlex: 1.48,
          forearmSupination: 0.0,
          wristPitch: -0.15,
        },
        rightArm: {
          shoulderPitch: -0.62,
          shoulderRoll: 0.46,
          shoulderYaw: -0.12,
          elbowFlex: 1.48,
          forearmSupination: 0.0,
          wristPitch: -0.15,
        },
      },
    ],
  },

  COUNT_1_TO_5: {
    label: 'COUNT 1 → 5',
    description: 'Clear 5-finger articulation demo cycling 1, 2, 3, 4, 5',
    keyframes: [
      {
        label: 'Number 1',
        duration: 0.45,
        expression: 'neutral',
        rightHandshape: 'POINT_1',
        rightArm: {
          shoulderPitch: -0.78,
          shoulderRoll: 0.30,
          shoulderYaw: -0.75,
          elbowFlex: 1.85,
          forearmSupination: -1.10,
        },
      },
      {
        label: 'Number 2',
        duration: 0.45,
        expression: 'neutral',
        rightHandshape: 'VICTORY_V',
        rightArm: {
          shoulderPitch: -0.78,
          shoulderRoll: 0.30,
          shoulderYaw: -0.75,
          elbowFlex: 1.85,
          forearmSupination: -1.10,
        },
      },
      {
        label: 'Number 3',
        duration: 0.45,
        expression: 'neutral',
        rightHandshape: 'THREE_3',
        rightArm: {
          shoulderPitch: -0.78,
          shoulderRoll: 0.30,
          shoulderYaw: -0.75,
          elbowFlex: 1.85,
          forearmSupination: -1.10,
        },
      },
      {
        label: 'Number 4',
        duration: 0.45,
        expression: 'neutral',
        rightHandshape: 'FOUR_4',
        rightArm: {
          shoulderPitch: -0.78,
          shoulderRoll: 0.30,
          shoulderYaw: -0.75,
          elbowFlex: 1.85,
          forearmSupination: -1.10,
        },
      },
      {
        label: 'Number 5',
        duration: 0.50,
        expression: 'happy',
        rightHandshape: 'OPEN_5',
        rightArm: {
          shoulderPitch: -0.78,
          shoulderRoll: 0.30,
          shoulderYaw: -0.75,
          elbowFlex: 1.85,
          forearmSupination: -1.10,
        },
      },
    ],
  },
};

export function listSampleSigns() {
  return Object.entries(SAMPLE_SIGNS).map(([id, sign]) => ({
    id,
    label: sign.label,
    description: sign.description,
  }));
}
