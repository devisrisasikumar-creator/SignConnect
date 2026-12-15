/**
 * Standard Sign Language Handshape Library.
 *
 * Joint array conventions (radians):
 * - Thumb: [abduct, opposition, mcpFlex, ipFlex]
 * - Fingers (index, middle, ring, pinky): [spread, mcpFlex, pipFlex, dipFlex]
 *
 * Positive `spread` always spreads the finger outward relative to the middle finger.
 * Positive `flex` always curls the finger forward toward the palmar (+Z) surface.
 */

export const HANDSHAPES = {
  NEUTRAL: {
    label: 'Neutral (Relaxed)',
    thumb: [0.35, 0.25, 0.20, 0.15],
    index: [0.05, 0.25, 0.35, 0.20],
    middle: [0.00, 0.30, 0.42, 0.25],
    ring: [0.04, 0.35, 0.48, 0.30],
    pinky: [0.06, 0.40, 0.52, 0.32],
  },

  OPEN_5: {
    label: '5 (Open Spread)',
    thumb: [0.75, 0.15, 0.05, 0.05],
    index: [0.22, 0.02, 0.04, 0.02],
    middle: [0.00, 0.00, 0.03, 0.02],
    ring: [0.16, 0.02, 0.04, 0.02],
    pinky: [0.28, 0.04, 0.05, 0.02],
  },

  FLAT_B: {
    label: 'B (Flat Hand)',
    thumb: [0.05, 0.95, 0.35, 0.25],
    index: [0.00, 0.02, 0.04, 0.02],
    middle: [0.00, 0.02, 0.04, 0.02],
    ring: [0.00, 0.02, 0.04, 0.02],
    pinky: [0.00, 0.02, 0.04, 0.02],
  },

  BENT_B: {
    label: 'Bent-B (Flat-Angle)',
    thumb: [0.10, 0.90, 0.35, 0.25],
    index: [0.00, 1.45, 0.08, 0.04],
    middle: [0.00, 1.45, 0.08, 0.04],
    ring: [0.00, 1.45, 0.08, 0.04],
    pinky: [0.00, 1.45, 0.08, 0.04],
  },

  FIST_A: {
    label: 'A (Thumb-Side Fist)',
    thumb: [0.20, 0.20, 0.15, 0.10],
    index: [0.00, 1.50, 1.65, 1.15],
    middle: [0.00, 1.52, 1.68, 1.18],
    ring: [0.00, 1.52, 1.68, 1.18],
    pinky: [0.00, 1.50, 1.65, 1.15],
  },

  FIST_S: {
    label: 'S (Thumb-Across Fist)',
    thumb: [0.05, 1.15, 0.75, 0.80],
    index: [0.00, 1.50, 1.68, 1.18],
    middle: [0.00, 1.52, 1.70, 1.20],
    ring: [0.00, 1.52, 1.70, 1.20],
    pinky: [0.00, 1.50, 1.68, 1.18],
  },

  POINT_1: {
    label: '1 / D (Index Point)',
    thumb: [0.12, 0.98, 0.55, 0.45],
    index: [0.02, 0.02, 0.04, 0.02],
    middle: [0.00, 1.50, 1.65, 1.10],
    ring: [0.00, 1.52, 1.65, 1.12],
    pinky: [0.00, 1.50, 1.62, 1.10],
  },

  VICTORY_V: {
    label: 'V / 2 (Peace / Two)',
    thumb: [0.12, 1.05, 0.58, 0.50],
    index: [0.20, 0.02, 0.03, 0.02],
    middle: [0.06, 0.02, 0.03, 0.02],
    ring: [0.00, 1.52, 1.65, 1.12],
    pinky: [0.00, 1.50, 1.62, 1.10],
  },

  THREE_3: {
    label: '3 (Thumb + Index + Middle)',
    thumb: [0.70, 0.12, 0.08, 0.06],
    index: [0.18, 0.02, 0.03, 0.02],
    middle: [0.05, 0.02, 0.03, 0.02],
    ring: [0.00, 1.52, 1.65, 1.12],
    pinky: [0.00, 1.50, 1.62, 1.10],
  },

  W_HAND: {
    label: 'W / 6 (Three Fingers Up)',
    thumb: [0.10, 1.12, 0.65, 0.60],
    index: [0.18, 0.02, 0.03, 0.02],
    middle: [0.00, 0.02, 0.03, 0.02],
    ring: [0.16, 0.02, 0.03, 0.02],
    pinky: [0.00, 1.50, 1.62, 1.10],
  },

  FOUR_4: {
    label: '4 (Four Fingers Up)',
    thumb: [0.05, 1.15, 0.68, 0.65],
    index: [0.16, 0.02, 0.03, 0.02],
    middle: [0.02, 0.02, 0.03, 0.02],
    ring: [0.12, 0.02, 0.03, 0.02],
    pinky: [0.22, 0.03, 0.04, 0.02],
  },

  OK_F: {
    label: 'F / OK (Thumb-Index Circle)',
    thumb: [0.22, 0.92, 0.45, 0.55],
    index: [0.02, 0.92, 1.15, 0.85],
    middle: [0.04, 0.04, 0.06, 0.04],
    ring: [0.12, 0.05, 0.08, 0.05],
    pinky: [0.20, 0.06, 0.10, 0.06],
  },

  C_HAND: {
    label: 'C (Curved Cup)',
    thumb: [0.55, 0.65, 0.35, 0.40],
    index: [0.04, 0.68, 0.82, 0.55],
    middle: [0.00, 0.70, 0.84, 0.55],
    ring: [0.02, 0.72, 0.84, 0.55],
    pinky: [0.04, 0.74, 0.82, 0.55],
  },

  O_HAND: {
    label: 'O (Closed Circle)',
    thumb: [0.25, 0.92, 0.48, 0.58],
    index: [0.00, 0.98, 1.18, 0.85],
    middle: [0.00, 1.00, 1.20, 0.85],
    ring: [0.00, 1.02, 1.20, 0.85],
    pinky: [0.00, 1.04, 1.18, 0.85],
  },

  PINCH_FLAT_O: {
    label: 'Flat-O (Pinch)',
    thumb: [0.18, 0.96, 0.20, 0.18],
    index: [0.00, 1.28, 0.25, 0.15],
    middle: [0.00, 1.28, 0.25, 0.15],
    ring: [0.00, 1.28, 0.25, 0.15],
    pinky: [0.00, 1.28, 0.25, 0.15],
  },

  L_HAND: {
    label: 'L (Thumb + Index)',
    thumb: [0.78, 0.05, 0.04, 0.04],
    index: [0.04, 0.02, 0.03, 0.02],
    middle: [0.00, 1.50, 1.65, 1.12],
    ring: [0.00, 1.52, 1.65, 1.12],
    pinky: [0.00, 1.50, 1.62, 1.10],
  },

  Y_HAND: {
    label: 'Y (Thumb + Pinky)',
    thumb: [0.75, 0.10, 0.06, 0.05],
    index: [0.00, 1.50, 1.65, 1.12],
    middle: [0.00, 1.52, 1.68, 1.15],
    ring: [0.00, 1.52, 1.68, 1.15],
    pinky: [0.24, 0.04, 0.06, 0.04],
  },

  I_LOVE_YOU: {
    label: 'ILY (I Love You)',
    thumb: [0.78, 0.08, 0.04, 0.04],
    index: [0.08, 0.02, 0.03, 0.02],
    middle: [0.00, 1.50, 1.65, 1.12],
    ring: [0.00, 1.52, 1.65, 1.12],
    pinky: [0.22, 0.03, 0.04, 0.02],
  },

  HORNS: {
    label: 'Horns (Index + Pinky)',
    thumb: [0.10, 1.05, 0.55, 0.45],
    index: [0.08, 0.02, 0.03, 0.02],
    middle: [0.00, 1.52, 1.65, 1.12],
    ring: [0.00, 1.52, 1.65, 1.12],
    pinky: [0.20, 0.03, 0.04, 0.02],
  },
};

export function getHandshape(name) {
  return HANDSHAPES[name] || HANDSHAPES.NEUTRAL;
}

export function listHandshapes() {
  return Object.entries(HANDSHAPES).map(([id, spec]) => ({
    id,
    label: spec.label,
  }));
}
