// Hand tracking with MediaPipe's HandLandmarker (tasks-vision). It loads
// faster than the older @mediapipe/hands library and reports each step,
// so the page can show what it is doing instead of a frozen message.

const VISION_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

function withTimeout(promise, ms, what) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${what} timed out`)), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

// Download the model ourselves so the status can show a percentage
async function fetchModel(onProgress) {
  const res = await fetch(MODEL_URL);
  if (!res.ok) throw new Error(`Model download failed (${res.status})`);
  const total = Number(res.headers.get('content-length')) || 0;
  if (!res.body || !total) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader();
  const chunks = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.length;
    onProgress(loaded / total);
  }
  const out = new Uint8Array(loaded);
  let offset = 0;
  for (const c of chunks) { out.set(c, offset); offset += c.length; }
  return out;
}

export async function createHandTracker(onStatus) {
  onStatus({ text: 'Loading hand tracking…', progress: 0 });
  const [vision, model] = await Promise.all([
    withTimeout(import(`${VISION_URL}/vision_bundle.mjs`), 30000, 'Hand tracking library'),
    withTimeout(
      fetchModel((p) => onStatus({ text: `Loading hand tracking… ${Math.round(p * 100)}%`, progress: p })),
      45000,
      'Hand model download'
    ),
  ]);

  onStatus({ text: 'Starting hand tracking…', progress: 1 });
  const fileset = await vision.FilesetResolver.forVisionTasks(`${VISION_URL}/wasm`);
  const make = (delegate) => vision.HandLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetBuffer: model, delegate },
    runningMode: 'VIDEO',
    numHands: 2,
    minHandDetectionConfidence: 0.6,
    minHandPresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });

  let landmarker;
  try {
    landmarker = await withTimeout(make('GPU'), 12000, 'GPU start');
  } catch (err) {
    console.warn('[hand tracking] GPU failed, using CPU:', err);
    onStatus({ text: 'Starting hand tracking (CPU)…', progress: 1 });
    landmarker = await withTimeout(make('CPU'), 20000, 'CPU start');
  }

  let lastVideoTime = -1;
  return {
    // Returns results in the same shape the old library used, or null when
    // the camera has no new frame yet
    detect(video, now) {
      if (video.readyState < 2 || video.currentTime === lastVideoTime) return null;
      lastVideoTime = video.currentTime;
      const r = landmarker.detectForVideo(video, now);
      return {
        multiHandLandmarks: r.landmarks,
        multiHandedness: r.handedness.map((h) => ({ label: h[0]?.categoryName })),
      };
    },
  };
}
