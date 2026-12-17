import { HandLandmarker, FilesetResolver, DrawingUtils } from '@mediapipe/tasks-vision';

const $ = (id) => document.getElementById(id);
const status = $('status'), video = $('video'), canvas = $('overlay'), ctx = canvas.getContext('2d');
const STORE = 'signconnect-samples';

// ---------- samples (saved in this browser only) ----------
let samples = [];
try { samples = JSON.parse(localStorage.getItem(STORE)) || []; } catch { samples = []; }
function saveSamples() { try { localStorage.setItem(STORE, JSON.stringify(samples)); } catch {} }
function showCounts() {
  const c = {};
  samples.forEach((s) => (c[s.label] = (c[s.label] || 0) + 1));
  $('counts').textContent = samples.length
    ? 'Samples: ' + Object.entries(c).map(([k, v]) => `${k} (${v})`).join(', ')
    : 'No samples yet.';
}
showCounts();

// ---------- turn 21 hand points into numbers the app can compare ----------
function features(hands) {
  const sorted = [...hands].sort((a, b) => a[0].x - b[0].x); // left-to-right on screen
  const vec = [];
  for (let i = 0; i < 2; i++) {
    const h = sorted[i];
    if (!h) { for (let j = 0; j < 63; j++) vec.push(0); continue; }
    const w = h[0];
    const pts = h.map((p) => [p.x - w.x, p.y - w.y, p.z - w.z]);
    const size = Math.max(...pts.map((p) => Math.hypot(...p))) || 1;
    for (const p of pts) vec.push(p[0] / size, p[1] / size, p[2] / size);
  }
  return vec;
}

// ---------- guess the sign: look at the 5 most similar samples and vote ----------
function predict(vec) {
  if (!samples.length) return null;
  const k = Math.min(5, samples.length);
  const near = samples
    .map((s) => {
      let d = 0;
      for (let i = 0; i < vec.length; i++) d += (vec[i] - s.vec[i]) ** 2;
      return { label: s.label, d };
    })
    .sort((a, b) => a.d - b.d)
    .slice(0, k);
  const votes = {};
  near.forEach((n) => (votes[n.label] = (votes[n.label] || 0) + 1));
  const [label, count] = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
  return { label, confidence: count / k };
}

// ---------- caption ----------
let caption = '', streakLabel = '', streak = 0, lastAdded = '';
function feed(label) {
  if (label === streakLabel) streak++; else { streakLabel = label; streak = 0; }
  if (streak === 12 && label && label !== lastAdded) {
    caption += label + ' ';
    lastAdded = label;
    $('caption').textContent = caption;
  }
  if (!label) lastAdded = ''; // hands left the screen: the same sign can be added again
}
$('clear').onclick = () => { caption = ''; lastAdded = ''; $('caption').textContent = ''; };
$('speak').onclick = () => speechSynthesis.speak(new SpeechSynthesisUtterance(caption));

// ---------- recording ----------
let recording = null;
$('record').onclick = () => {
  const label = $('label').value.trim();
  if (!label) { status.textContent = 'Type a name for the sign first.'; return; }
  recording = { label, left: 30 };
};
$('wipe').onclick = () => {
  if (!confirm('Delete all recorded samples?')) return;
  samples = []; saveSamples(); showCounts();
};

// ---------- camera + tracking ----------
try {
  status.textContent = 'Loading hand tracker…';
  const vision = await FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
  );
  const tracker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
    },
    runningMode: 'VIDEO',
    numHands: 2,
  });
  status.textContent = 'Please allow the camera…';
  video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } });
  await video.play();
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  const draw = new DrawingUtils(ctx);
  let lastTime = -1;
  function loop() {
    if (video.currentTime !== lastTime) {
      lastTime = video.currentTime;
      const result = tracker.detectForVideo(video, performance.now());
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const hand of result.landmarks) {
        draw.drawConnectors(hand, HandLandmarker.HAND_CONNECTIONS, { color: '#2563eb', lineWidth: 4 });
        draw.drawLandmarks(hand, { color: '#ffffff', radius: 3 });
      }

      if (!result.landmarks.length) {
        status.textContent = 'Show your hands to the camera';
        $('live').textContent = '';
        feed('');
      } else {
        const vec = features(result.landmarks);
        if (recording) {
          samples.push({ label: recording.label, vec });
          recording.left--;
          status.textContent = `Recording "${recording.label}"… ${recording.left} left (move your hand slightly)`;
          if (recording.left <= 0) { recording = null; saveSamples(); showCounts(); status.textContent = 'Saved.'; }
        } else {
          const p = predict(vec);
          if (p && p.confidence >= 0.8) {
            status.textContent = `Tracking ${result.landmarks.length} hand(s)`;
            $('live').textContent = p.label;
            feed(p.label);
          } else {
            status.textContent = p ? 'Not sure…' : 'Teach a sign below to begin';
            $('live').textContent = '';
            feed('');
          }
        }
      }
    }
    requestAnimationFrame(loop);
  }
  loop();
} catch (err) {
  status.textContent = 'Problem: ' + err.message;
}