/**
 * Anatomical proportions, joint hierarchy names, and safe rotation limits
 * for a sign-language-ready cartoon human AI assistant.
 *
 * Coordinate convention (Three.js right-handed, Y-up, +Z facing camera):
 * - +Y: Up (toward head)
 * - +Z: Forward (toward viewer)
 * - +X: Avatar's left (viewer's right)
 * - -X: Avatar's right (viewer's left)
 */

export const AVATAR_PROPORTIONS = {
  // Torso & neck (meters in normalized scene scale)
  torsoHeight: 0.56,
  shoulderWidth: 0.42,
  chestDepth: 0.22,
  neckHeight: 0.09,
  neckRadius: 0.058,

  // Stylized cartoon head (slightly larger than realistic for clear facial expressions)
  headWidth: 0.25,
  headHeight: 0.30,
  headDepth: 0.25,

  // Arms (proportioned so hands clearly reach chest, chin, forehead, and neutral signing space)
  upperArmLength: 0.29,
  upperArmRadius: 0.048,
  forearmLength: 0.26,
  forearmRadius: 0.040,

  // Hands (slightly enlarged ~1.15x cartoon scale for crisp sign language readability)
  palmWidth: 0.092,
  palmLength: 0.102,
  palmThickness: 0.028,
};

/**
 * Finger segment dimensions (proximal, middle, distal) and base mount offsets
 * relative to the wrist/palm center.
 * Mounted on the +Y (distal) edge of the palm when palm hangs downward (-Y),
 * or rather: let's define hand local space consistently:
 *   In Hand Local Space:
 *   - Wrist origin is at (0, 0, 0).
 *   - Fingers extend along +Y (from wrist toward fingertips) in neutral hand frame,
 *     Wait: in T-pose or hanging arm, arm hangs along -Y, so extending along -Y
 *     keeps natural downward hang at zero rotation!
 *   Let's use -Y as the neutral extension direction for arm & finger segments:
 *   - Arm hangs down along -Y.
 *   - Palm extends from wrist (0,0,0) down to (0, -palmLength, 0).
 *   - Palm front (palmar surface) faces +Z (forward) or inward toward torso?
 *     If arm hangs at side, palm naturally faces inward toward torso (+/-X),
 *     OR if we align palm local +Z = palmar (inside/front of palm), -Z = dorsal (back of hand):
 *     Then finger curl (flexion) is ALWAYS a positive/negative rotation around local X!
 *     Specifically:
 *       - Palm front (palmar side) = +Z
 *       - Fingers extend along -Y
 *       - Curling a finger toward the +Z palm = rotation around +X (Wait: right-hand rule on +X: +Y rotates to +Z, -Y rotates to +Z? Let's verify!)
 *         Right-hand rule around +X: thumb points +X. Fingers curl from +Y -> +Z -> -Y -> -Z -> +Y.
 *         So rotating a vector (0, -1, 0) by +theta around +X gives:
 *           y' = -cos(theta), z' = -sin(theta) -> points toward -Z!
 *         Rotating (0, -1, 0) by -theta around +X gives:
 *           y' = -cos(theta), z' = +sin(theta) -> points toward +Z (toward the palm)!
 *     Even cleaner: define finger curl angle `flex` >= 0 as positive scalar in radians,
 *     and apply `rotation.x = -flex` so `flex > 0` ALWAYS curls the finger forward toward the +Z palm!
 */
export const FINGER_SPECS = {
  thumb: {
    segments: [0.034, 0.030, 0.026],
    radii: [0.0145, 0.0125, 0.0105],
    // Base position on palm (for RIGHT hand; X is mirrored for LEFT hand)
    // For right hand (on -X side of body), palm faces +Z, thumb is on the outer (-X) or inner (+X) side?
    // If right arm hangs down with palm facing +Z (anatomical position!), thumb is on the LATERAL (-X) side!
    // Wait: stand in anatomical position facing viewer (+Z), palms forward (+Z):
    //   Right arm is on viewer's left (-X). Right thumb points laterally (-X).
    //   Left arm is on viewer's right (+X). Left thumb points laterally (+X).
    // That is 100% anatomically exact!
    basePos: { x: -0.044, y: -0.032, z: 0.010 },
    // Neutral splay so thumb sits naturally angled away from index
    baseYaw: 0.35,
    baseRoll: 0.55,
  },
  index: {
    segments: [0.044, 0.029, 0.022],
    radii: [0.0115, 0.0102, 0.0088],
    basePos: { x: -0.031, y: -0.098, z: 0.0 },
    baseYaw: 0,
    baseRoll: 0.05,
  },
  middle: {
    segments: [0.049, 0.033, 0.024],
    radii: [0.0118, 0.0105, 0.0090],
    basePos: { x: -0.010, y: -0.102, z: 0.0 },
    baseYaw: 0,
    baseRoll: 0.0,
  },
  ring: {
    segments: [0.045, 0.031, 0.023],
    radii: [0.0112, 0.0098, 0.0085],
    basePos: { x: 0.011, y: -0.099, z: 0.0 },
    baseYaw: 0,
    baseRoll: -0.04,
  },
  pinky: {
    segments: [0.036, 0.025, 0.020],
    radii: [0.0100, 0.0088, 0.0076],
    basePos: { x: 0.031, y: -0.093, z: 0.0 },
    baseYaw: 0,
    baseRoll: -0.09,
  },
};

export const FINGER_NAMES = ['thumb', 'index', 'middle', 'ring', 'pinky'];

/**
 * Anatomical joint limits (in radians) to prevent unnatural mesh intersections.
 */
export const JOINT_LIMITS = {
  head: {
    pitch: [-0.55, 0.55], // nod up/down
    yaw: [-0.95, 0.95],   // turn left/right
    roll: [-0.45, 0.45],  // tilt ear-to-shoulder
  },
  torso: {
    pitch: [-0.35, 0.45],
    yaw: [-0.55, 0.55],
    roll: [-0.30, 0.30],
  },
  shoulder: {
    pitch: [-2.6, 1.0],   // forward raise (negative X raises arm forward) / backward
    roll: [-2.8, 0.45],   // abduction out to side
    yaw: [-1.4, 1.4],     // internal/external rotation
  },
  elbow: {
    flex: [0.0, 2.55],    // 0 = straight, ~2.55 = fully bent
    supination: [-1.55, 1.55], // forearm twist (palm up/down)
  },
  wrist: {
    pitch: [-1.25, 1.25], // flexion/extension
    yaw: [-0.6, 0.6],     // radial/ulnar deviation
  },
  finger: {
    spread: [-0.45, 0.55], // splay apart/together
    mcpFlex: [-0.25, 1.65],
    pipFlex: [0.0, 1.85],
    dipFlex: [0.0, 1.55],
  },
  thumb: {
    opposition: [-0.3, 1.45], // swings thumb across palm
    mcpFlex: [-0.2, 1.25],
    ipFlex: [-0.15, 1.45],
    abduct: [-0.2, 0.95],
  },
};

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
