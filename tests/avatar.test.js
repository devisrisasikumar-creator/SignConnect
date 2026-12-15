import test from 'node:test';
import assert from 'node:assert/strict';

import { AVATAR_PROPORTIONS, FINGER_NAMES, FINGER_SPECS, JOINT_LIMITS } from '../src/avatar/AvatarAnatomy.js';
import { HANDSHAPES, getHandshape, listHandshapes } from '../src/avatar/Handshapes.js';
import { FACIAL_EXPRESSIONS, getExpression, listExpressions } from '../src/avatar/FacialExpressions.js';
import {
  createDefaultPose,
  resolveKeyframeToPose,
  interpolatePoses,
  clampPose,
  SignSequencePlayer,
} from '../src/avatar/PoseInterpolator.js';
import { SAMPLE_SIGNS } from '../src/signs/SampleSigns.js';

test('Anatomical specs define all 5 fingers with 3 phalanx segments each', () => {
  assert.equal(FINGER_NAMES.length, 5);
  for (const name of FINGER_NAMES) {
    const spec = FINGER_SPECS[name];
    assert.ok(spec, `Missing spec for ${name}`);
    assert.equal(spec.segments.length, 3, `${name} should have 3 segments`);
    assert.equal(spec.radii.length, 3, `${name} should have 3 radii`);
  }
  assert.ok(AVATAR_PROPORTIONS.headWidth > 0);
  assert.ok(AVATAR_PROPORTIONS.palmWidth > 0);
});

test('All handshapes define 4 joint angles per finger within anatomical limits', () => {
  const list = listHandshapes();
  assert.ok(list.length >= 15);

  for (const [name, shape] of Object.entries(HANDSHAPES)) {
    for (const finger of FINGER_NAMES) {
      assert.equal(shape[finger].length, 4, `${name}.${finger} must have 4 joint values`);
      for (const v of shape[finger]) {
        assert.ok(Number.isFinite(v), `${name}.${finger} contains non-finite value`);
      }
    }

    // Ensure resolving and clamping preserves the handshape cleanly
    const resolved = resolveKeyframeToPose({ rightHandshape: name });
    assert.deepEqual(resolved.rightHand.index.length, 4);
    assert.ok(resolved.rightHand.thumb[0] >= JOINT_LIMITS.thumb.abduct[0]);
    assert.ok(resolved.rightHand.thumb[0] <= JOINT_LIMITS.thumb.abduct[1]);
  }

  assert.equal(getHandshape('NON_EXISTENT'), HANDSHAPES.NEUTRAL);
});

test('All facial expressions define valid Non-Manual Marker parameters', () => {
  const list = listExpressions();
  assert.ok(list.length >= 6);

  for (const [name, expr] of Object.entries(FACIAL_EXPRESSIONS)) {
    assert.ok(expr.leftBrowRaise >= -1 && expr.leftBrowRaise <= 1, `${name} leftBrowRaise out of range`);
    assert.ok(expr.rightBrowRaise >= -1 && expr.rightBrowRaise <= 1, `${name} rightBrowRaise out of range`);
    assert.ok(expr.browFurrow >= 0 && expr.browFurrow <= 1, `${name} browFurrow out of range`);
    assert.ok(expr.mouthSmile >= -1 && expr.mouthSmile <= 1, `${name} mouthSmile out of range`);
    assert.ok(expr.mouthOpen >= 0 && expr.mouthOpen <= 1, `${name} mouthOpen out of range`);
    assert.ok(expr.mouthRound >= 0 && expr.mouthRound <= 1, `${name} mouthRound out of range`);
  }

  assert.equal(getExpression('UNKNOWN'), FACIAL_EXPRESSIONS.neutral);
});

test('Pose clamping enforces anatomical limits on extreme inputs', () => {
  const pose = createDefaultPose();
  pose.head.yaw = 99;
  pose.leftArm.elbowFlex = -10;
  pose.rightHand.index = [99, 99, 99, 99];
  pose.face.mouthOpen = 5;

  clampPose(pose);

  assert.equal(pose.head.yaw, JOINT_LIMITS.head.yaw[1]);
  assert.equal(pose.leftArm.elbowFlex, JOINT_LIMITS.elbow.flex[0]);
  assert.equal(pose.rightHand.index[1], JOINT_LIMITS.finger.mcpFlex[1]);
  assert.equal(pose.face.mouthOpen, 1);
});

test('Pose interpolation blends smoothly between two states', () => {
  const poseA = resolveKeyframeToPose({ rightHandshape: 'FLAT_B', expression: 'neutral' });
  const poseB = resolveKeyframeToPose({ rightHandshape: 'FIST_S', expression: 'happy' });

  const mid = interpolatePoses(poseA, poseB, 0.5);
  assert.ok(mid.rightHand.index[1] > poseA.rightHand.index[1]);
  assert.ok(mid.rightHand.index[1] < poseB.rightHand.index[1]);
  assert.ok(mid.face.mouthSmile > poseA.face.mouthSmile);
  assert.ok(mid.face.mouthSmile < poseB.face.mouthSmile);
});

test('Sample signs play cleanly through SignSequencePlayer to completion', () => {
  const player = new SignSequencePlayer();
  const startPose = createDefaultPose();

  for (const [signName, sign] of Object.entries(SAMPLE_SIGNS)) {
    assert.ok(sign.keyframes.length > 0, `${signName} must have keyframes`);
    let completed = false;
    player.play(sign.keyframes, startPose, {
      onComplete: () => {
        completed = true;
      },
    });

    const total = sign.keyframes.reduce((s, k) => s + k.duration, 0);
    const midUpdate = player.update(total * 0.5);
    assert.ok(midUpdate, `${signName} should produce mid-animation pose`);
    assert.equal(midUpdate.finished, false);

    const endUpdate = player.update(total * 0.6);
    assert.ok(endUpdate, `${signName} should produce end pose`);
    assert.equal(endUpdate.finished, true);
    assert.equal(completed, true);
  }
});
