import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { VrmSignAvatarController } from './avatar/VrmSignAvatarController.js';
import { listHandshapes } from './avatar/Handshapes.js';
import { listExpressions } from './avatar/FacialExpressions.js';
import { SAMPLE_SIGNS, listSampleSigns } from './signs/SampleSigns.js';

const canvas = document.getElementById('avatar-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
camera.position.set(0.0, 1.25, 2.3);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.target.set(0, 1.1, 0);

// 3-Point Studio Lighting + Rim Light for crystal-clear finger & facial contrast
const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcfe3ff, 1.0);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
keyLight.position.set(1.4, 2.2, 2.0);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xbae6fd, 0.65);
fillLight.position.set(-1.6, 1.1, 1.2);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xbfdbfe, 0.6);
rimLight.position.set(0.0, 1.4, -1.8);
scene.add(rimLight);


// Load the SignConnect VRM teacher (file lives in /public)
const loadingEl = document.getElementById('loading');
let avatar;
try {
  avatar = await VrmSignAvatarController.load('/SignConnect-Assist.vrm', {
    onProgress: (e) => {
      if (e.total) loadingEl.textContent = `Loading teacher… ${Math.round((e.loaded / e.total) * 100)}%`;
    },
  });
} catch (err) {
  loadingEl.textContent = 'Could not load the VRM: ' + err.message;
  throw err;
}
loadingEl.classList.add('hidden');
scene.add(avatar.root);

// Expose globally for easy console / external AI bridge debugging
window.signAvatar = avatar;

// Camera preset transitions
const _v = new THREE.Vector3();
const boneWorld = (name) => avatar.bones[name].getWorldPosition(_v.set(0, 0, 0)).clone();
function buildPreset(name) {
  const head = boneWorld('head');
  const hips = boneWorld('hips');
  if (name === 'face') {
    return { pos: new THREE.Vector3(0, head.y + 0.06, 0.85), target: new THREE.Vector3(0, head.y + 0.04, 0) };
  }
  if (name === 'rightHand' || name === 'leftHand') {
    // Look at wherever the hand is right now
    const hand = boneWorld(name === 'rightHand' ? 'rightHand' : 'leftHand');
    return { pos: new THREE.Vector3(hand.x, hand.y, hand.z + 0.7), target: hand };
  }
  const midY = (hips.y + head.y) / 2 + 0.12;
  return { pos: new THREE.Vector3(0, midY + 0.1, 2.3), target: new THREE.Vector3(0, midY, 0) };
}

let camTransition = null;
function setCameraPreset(name) {
  const preset = buildPreset(name);
  camTransition = {
    startPos: camera.position.clone(),
    startTarget: controls.target.clone(),
    endPos: preset.pos.clone(),
    endTarget: preset.target.clone(),
    t: 0,
  };
  document.querySelectorAll('.cam-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.cam === name);
  });
}

document.querySelectorAll('.cam-btn').forEach((btn) => {
  btn.addEventListener('click', () => setCameraPreset(btn.dataset.cam));
});

// Playback controls: replay + slow motion
const speedSelect = document.getElementById('speed-select');
avatar.setSpeed(parseFloat(speedSelect.value));
speedSelect.addEventListener('change', () => avatar.setSpeed(parseFloat(speedSelect.value)));
document.getElementById('replay-btn').addEventListener('click', () => avatar.replay());

// Populate Sample Signs UI
const signBtnWrap = document.getElementById('sign-buttons');
for (const sign of listSampleSigns()) {
  const btn = document.createElement('button');
  btn.className = 'pill-btn';
  btn.textContent = sign.label;
  btn.title = sign.description;
  btn.addEventListener('click', () => {
    avatar.playSequence(SAMPLE_SIGNS[sign.id].keyframes, { returnToNeutral: true });
  });
  signBtnWrap.appendChild(btn);
}

// Populate Facial Expressions UI
const exprBtnWrap = document.getElementById('expression-buttons');
for (const expr of listExpressions()) {
  const btn = document.createElement('button');
  btn.className = 'pill-btn';
  btn.textContent = expr.label;
  btn.addEventListener('click', () => {
    avatar.setExpression(expr.id);
  });
  exprBtnWrap.appendChild(btn);
}

// Populate Handshape Selectors
const rightSelect = document.getElementById('right-handshape');
const leftSelect = document.getElementById('left-handshape');
for (const hs of listHandshapes()) {
  const optR = new Option(hs.label, hs.id);
  const optL = new Option(hs.label, hs.id);
  rightSelect.add(optR);
  leftSelect.add(optL);
}

rightSelect.addEventListener('change', (e) => {
  avatar.setHandshape('right', e.target.value);
});
leftSelect.addEventListener('change', (e) => {
  avatar.setHandshape('left', e.target.value);
});

document.getElementById('raise-hands-btn').addEventListener('click', () => {
  // "Ready to sign" position: elbows close to the body, hands in front of the chest
  const ready = {
    shoulderPitch: -0.35,
    shoulderRoll: 0.12,
    shoulderYaw: 0,
    elbowFlex: 2.0,
    forearmSupination: 0,
    wristPitch: 0,
  };
  avatar.setPoseOverrides({ rightArm: { ...ready }, leftArm: { ...ready } });
});

document.getElementById('reset-pose-btn').addEventListener('click', () => {
  avatar.resetPose();
  rightSelect.value = 'NEUTRAL';
  leftSelect.value = 'NEUTRAL';
});

// Fine-tune sliders
const headYawEl = document.getElementById('head-yaw');
const headPitchEl = document.getElementById('head-pitch');
const browRaiseEl = document.getElementById('brow-raise');
const mouthSmileEl = document.getElementById('mouth-smile');
const mouthOpenEl = document.getElementById('mouth-open');

const pushSliderPose = () => {
  const browVal = parseFloat(browRaiseEl.value);
  avatar.setPoseOverrides({
    head: {
      yaw: parseFloat(headYawEl.value),
      pitch: parseFloat(headPitchEl.value),
    },
    face: {
      leftBrowRaise: browVal,
      rightBrowRaise: browVal,
      browFurrow: browVal < 0 ? Math.abs(browVal) * 0.9 : 0,
      mouthSmile: parseFloat(mouthSmileEl.value),
      mouthOpen: parseFloat(mouthOpenEl.value),
    },
  });
};

[headYawEl, headPitchEl, browRaiseEl, mouthSmileEl, mouthOpenEl].forEach((el) => {
  el.addEventListener('input', pushSliderPose);
});

// AI Pose JSON Inspector
const jsonInput = document.getElementById('ai-pose-json');
const jsonStatus = document.getElementById('json-status');
document.getElementById('apply-json-btn').addEventListener('click', () => {
  try {
    const parsed = JSON.parse(jsonInput.value);
    if (Array.isArray(parsed)) {
      avatar.playSequence(parsed, { returnToNeutral: true });
      jsonStatus.textContent = `Playing sequence (${parsed.length} keyframes)`;
    } else {
      avatar.setPoseOverrides(parsed);
      jsonStatus.textContent = 'Applied pose JSON to avatar.';
    }
    jsonStatus.style.color = '#34d399';
  } catch (err) {
    jsonStatus.textContent = `Invalid JSON: ${err.message}`;
    jsonStatus.style.color = '#f87171';
  }
});

// Resize handler
function handleResize() {
  const wrap = document.getElementById('viewport-wrap');
  const w = wrap.clientWidth;
  const h = wrap.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
window.addEventListener('resize', handleResize);
handleResize();

// Render loop
const badge = document.getElementById('active-sign-badge');
const badgeText = document.getElementById('active-sign-text');
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();

  avatar.update(dt);

  if (camTransition) {
    camTransition.t = Math.min(1, camTransition.t + dt * 3.2);
    const k = 1 - Math.pow(1 - camTransition.t, 3);
    camera.position.lerpVectors(camTransition.startPos, camTransition.endPos, k);
    controls.target.lerpVectors(camTransition.startTarget, camTransition.endTarget, k);
    if (camTransition.t >= 1) camTransition = null;
  }

  const label = avatar.getActiveSignLabel();
  if (label) {
    badge.classList.remove('hidden');
    badgeText.textContent = label;
  } else {
    badge.classList.add('hidden');
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();
