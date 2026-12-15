/**
 * Sign-Language Non-Manual Marker (NMM) Facial Expression Library.
 *
 * Facial grammar is essential in sign language:
 * - Raised eyebrows + slight forward head lean -> Yes/No questions
 * - Furrowed eyebrows + squint -> WH-questions (What, Where, Who, Why)
 * - Head shake + frown / pursed lips -> Negation
 * - Warm smile + bright eyes -> Friendly AI assistant greeting / affirmation
 */

export const FACIAL_EXPRESSIONS = {
  neutral: {
    label: 'Neutral (AI Ready)',
    leftBrowRaise: 0.05,
    rightBrowRaise: 0.05,
    browFurrow: 0.0,
    eyeSquint: 0.0,
    eyeWide: 0.0,
    mouthSmile: 0.20,
    mouthOpen: 0.0,
    mouthRound: 0.0,
  },

  happy: {
    label: 'Warm Smile (Greeting)',
    leftBrowRaise: 0.25,
    rightBrowRaise: 0.25,
    browFurrow: 0.0,
    eyeSquint: 0.22,
    eyeWide: 0.0,
    mouthSmile: 0.85,
    mouthOpen: 0.12,
    mouthRound: 0.0,
  },

  question_yn: {
    label: 'Yes/No Question (Brows Up)',
    leftBrowRaise: 0.85,
    rightBrowRaise: 0.85,
    browFurrow: 0.0,
    eyeSquint: 0.0,
    eyeWide: 0.45,
    mouthSmile: 0.05,
    mouthOpen: 0.08,
    mouthRound: 0.15,
  },

  question_wh: {
    label: 'WH-Question (Brows Furrowed)',
    leftBrowRaise: -0.55,
    rightBrowRaise: -0.55,
    browFurrow: 0.90,
    eyeSquint: 0.35,
    eyeWide: 0.0,
    mouthSmile: -0.15,
    mouthOpen: 0.05,
    mouthRound: 0.20,
  },

  negative: {
    label: 'Negative / Disagreement',
    leftBrowRaise: -0.30,
    rightBrowRaise: -0.30,
    browFurrow: 0.55,
    eyeSquint: 0.20,
    eyeWide: 0.0,
    mouthSmile: -0.65,
    mouthOpen: 0.0,
    mouthRound: 0.10,
  },

  surprised: {
    label: 'Surprised / Emphasis',
    leftBrowRaise: 0.95,
    rightBrowRaise: 0.95,
    browFurrow: 0.0,
    eyeSquint: 0.0,
    eyeWide: 0.85,
    mouthSmile: 0.0,
    mouthOpen: 0.72,
    mouthRound: 0.78,
  },

  focused: {
    label: 'AI Thinking / Processing',
    leftBrowRaise: 0.35,
    rightBrowRaise: -0.20,
    browFurrow: 0.35,
    eyeSquint: 0.15,
    eyeWide: 0.0,
    mouthSmile: 0.05,
    mouthOpen: 0.0,
    mouthRound: 0.0,
  },

  mouth_o: {
    label: 'Mouth Morpheme "O"',
    leftBrowRaise: 0.20,
    rightBrowRaise: 0.20,
    browFurrow: 0.0,
    eyeSquint: 0.0,
    eyeWide: 0.15,
    mouthSmile: 0.0,
    mouthOpen: 0.55,
    mouthRound: 0.95,
  },
};

export function getExpression(name) {
  return FACIAL_EXPRESSIONS[name] || FACIAL_EXPRESSIONS.neutral;
}

export function listExpressions() {
  return Object.entries(FACIAL_EXPRESSIONS).map(([id, spec]) => ({
    id,
    label: spec.label,
  }));
}
