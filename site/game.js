import { drawWorld } from './art.js';
import { endlessLevel, groundHeight, levels } from './levels.js';

const canvas = document.querySelector('#world');
const ctx = canvas.getContext('2d');
const route = document.querySelector('#route');
const stageCount = document.querySelector('#stage-count');
const count = document.querySelector('#count');
const status = document.querySelector('#status');
const ending = document.querySelector('#ending');
const endTitle = document.querySelector('#end-title');
const endSummary = document.querySelector('#end-summary');
const record = document.querySelector('#personal-best');
const modeButtons = document.querySelectorAll('[data-mode]');
const again = document.querySelector('#again');
const touchButtons = document.querySelectorAll('[data-key]');
const lucas = new Image();
lucas.src = new URL('./lucas-sprites.png', import.meta.url);
const saveKey = 'lantern-line:v1:' + location.pathname.replace(/index\.html$/, '');
const bestKey = saveKey + ':best';
const screenHeight = 320;
const defaultMessage = 'Collect three sparks and reach the beacon.';
const keys = new Map([
  ['ArrowLeft', 'left'], ['KeyA', 'left'],
  ['ArrowRight', 'right'], ['KeyD', 'right'],
  ['ArrowUp', 'jump'], ['KeyW', 'jump'], ['Space', 'jump'],
]);
const keyboard = new Set();
const pointers = new Map();
const player = { x: 68, y: groundHeight, dx: 0, dy: 0, face: 1, grounded: true, stride: 0 };

let best = savedBest();
let mode = savedMode();
let run = load();
let level = currentLevel();
let surfaces = [];
let camera = 0;
let viewWidth = 560;
let jumpBuffer = 0;
let grace = 0;
let nearBeacon = false;
let frameTime = 0;

function freshRun() {
  return { stage: 0, sparks: [], checkpoint: false, complete: false };
}

function savedBest() {
  try {
    const value = Number(localStorage.getItem(bestKey));
    if (Number.isSafeInteger(value) && value >= 0) return value;
  } catch {
    // The record stays in memory when browser storage is unavailable.
  }
  return 0;
}

function rememberBest() {
  if (mode !== 'endless' || run.stage <= best) return;
  best = run.stage;
  try {
    localStorage.setItem(bestKey, String(best));
  } catch {
    // The in-memory record remains visible for this session.
  }
}

function savedMode() {
  try {
    if (localStorage.getItem(saveKey + ':mode') === 'endless') return 'endless';
  } catch {
    // The story is the default when browser storage is unavailable.
  }
  return 'story';
}

function runKey() {
  return mode === 'endless' ? saveKey + ':endless' : saveKey;
}

function currentLevel() {
  return mode === 'endless' ? endlessLevel(run.stage) : levels[run.stage];
}

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(runKey()));
    if (Number.isSafeInteger(data?.stage) && data.stage >= 0 && Array.isArray(data.sparks)) {
      const savedLevel = mode === 'endless' ? endlessLevel(data.stage) : levels[data.stage];
      if (!savedLevel) return freshRun();
      const sparks = [...new Set(data.sparks)].filter((id) =>
        Number.isInteger(id) && id >= 0 && id < savedLevel.sparks.length);
      return {
        stage: data.stage,
        sparks,
        checkpoint: mode === 'story' && data.checkpoint === true,
        complete: data.complete === true && (mode === 'endless' ||
          (data.stage === levels.length - 1 && sparks.length === savedLevel.sparks.length)),
      };
    }
  } catch {
    // A blocked store or an old save should still allow play.
  }
  return freshRun();
}

function save() {
  try {
    localStorage.setItem(runKey(), JSON.stringify(run));
  } catch {
    // Keep the current run playable when browser storage is unavailable.
  }
}

function announce(message) {
  status.textContent = message;
}

function paintHud() {
  stageCount.textContent = mode === 'endless' ? `Route ${run.stage + 1}` :
    `Route ${run.stage + 1} / ${levels.length}`;
  for (const button of modeButtons) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  route.textContent = level.name;
  count.textContent = `${run.sparks.length} / ${level.sparks.length}`;
  record.hidden = mode !== 'endless';
  if (mode === 'endless') record.textContent = `Best: ${best} ${best === 1 ? 'route' : 'routes'}`;
  ending.hidden = !run.complete;
  if (run.complete) {
    endTitle.textContent = mode === 'endless' ? 'Run ended.' : 'Both beacons are lit.';
    endSummary.textContent = mode === 'endless'
      ? `Routes cleared: ${run.stage}.` : 'The Lantern Line is open again.';
  }
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(value, maximum));
}

function cameraTarget() {
  return clamp(player.x - viewWidth * 0.36, 0, Math.max(0, level.width - viewWidth));
}

function respawn() {
  Object.assign(player, {
    x: run.checkpoint ? level.checkpoint : 68,
    y: groundHeight,
    dx: 0,
    dy: 0,
    face: 1,
    grounded: true,
    stride: 0,
  });
  jumpBuffer = 0;
  grace = 0;
  nearBeacon = false;
  camera = cameraTarget();
}

function enterRoute(message) {
  level = currentLevel();
  rememberBest();
  surfaces = [
    ...level.ground.map(([x, width]) => [x, groundHeight, width]),
    ...level.ledges,
  ].sort((a, b) => a[1] - b[1]);
  respawn();
  paintHud();
  announce(message);
}

function openingMessage() {
  if (run.complete) return mode === 'endless' ? 'The run has ended.' : 'Both routes cleared. The beacons are shining.';
  if (run.checkpoint) return 'Run resumed at the checkpoint.';
  return mode === 'endless' ? 'Collect three sparks per route and keep your footing.' : defaultMessage;
}

function clearInput() {
  keyboard.clear();
  pointers.clear();
  jumpBuffer = 0;
}

function restart() {
  clearInput();
  run = freshRun();
  save();
  enterRoute(openingMessage());
  canvas.focus({ preventScroll: true });
}

function isHeld(action) {
  return [...keyboard].some((key) => keys.get(key) === action) ||
    [...pointers.values()].includes(action);
}

function canUseGameKeys() {
  return document.activeElement === document.body || document.activeElement === canvas;
}

window.addEventListener('keydown', (event) => {
  const action = keys.get(event.code);
  if (!action || !canUseGameKeys() || event.metaKey || event.ctrlKey || event.altKey || run.complete) return;
  event.preventDefault();
  keyboard.add(event.code);
  if (action === 'jump' && !event.repeat) jumpBuffer = 8;
});
window.addEventListener('keyup', (event) => keyboard.delete(event.code));
window.addEventListener('blur', clearInput);

for (const button of touchButtons) {
  button.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || run.complete) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, button.dataset.key);
    if (button.dataset.key === 'jump') jumpBuffer = 8;
  });
  for (const endEvent of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(endEvent, (event) => pointers.delete(event.pointerId));
  }
  button.addEventListener('click', (event) => {
    if (event.detail !== 0 || run.complete) return;
    if (button.dataset.key === 'jump') {
      jumpBuffer = 8;
    } else {
      player.dx = button.dataset.key === 'left' ? -4.6 : 4.6;
      player.face = Math.sign(player.dx);
    }
  });
}

document.querySelector('#restart').addEventListener('click', restart);
again.addEventListener('click', restart);
for (const button of modeButtons) {
  button.addEventListener('click', () => {
    if (button.dataset.mode === mode) return;
    clearInput();
    mode = button.dataset.mode;
    try {
      localStorage.setItem(saveKey + ':mode', mode);
    } catch {
      // The selected mode still works in the current tab.
    }
    run = load();
    enterRoute(openingMessage());
    (run.complete ? again : canvas).focus({ preventScroll: true });
  });
}

function updatePlayer() {
  const move = Number(isHeld('right')) - Number(isHeld('left'));
  player.dx = move ? clamp(player.dx + move * 0.66, -4.6, 4.6) : player.dx * 0.78;
  if (Math.abs(player.dx) < 0.08) player.dx = 0;
  if (move) player.face = move;
  player.x = clamp(player.x + player.dx, 12, level.width - 12);
  player.stride += Math.abs(player.dx) * 0.16;

  grace = player.grounded ? 6 : Math.max(0, grace - 1);
  if (jumpBuffer > 0 && grace > 0) {
    player.dy = -10.8;
    jumpBuffer = 0;
    grace = 0;
  }
  jumpBuffer = Math.max(0, jumpBuffer - 1);
  const previousY = player.y;
  player.dy = Math.min(13, player.dy + 0.46);
  player.y += player.dy;
  player.grounded = false;

  if (player.dy >= 0) {
    const landing = surfaces.find(([x, y, width]) =>
      previousY <= y && player.y >= y && player.x > x - 7 && player.x < x + width + 7);
    if (landing) {
      player.y = landing[1];
      player.dy = 0;
      player.grounded = true;
    }
  }
}

function updateRoute() {
  if (player.y > screenHeight + 30) {
    if (mode === 'endless') {
      run.complete = true;
      clearInput();
      save();
      paintHud();
      announce('The run has ended.');
      again.focus({ preventScroll: true });
      return;
    }
    respawn();
    announce(run.checkpoint ? 'Back at the checkpoint. Collected sparks are safe.' :
      'Back at the start. Collected sparks are safe.');
    return;
  }

  level.sparks.forEach(([x, y], index) => {
    if (run.sparks.includes(index) || Math.abs(player.x - x) > 24 ||
      y < player.y - 52 || y > player.y + 6) return;
    run.sparks.push(index);
    save();
    paintHud();
    announce(run.sparks.length === level.sparks.length ? 'All three sparks found. Reach the beacon!' : 'Spark collected.');
  });

  if (!run.checkpoint && Math.abs(player.x - level.checkpoint) <= 24 && player.grounded) {
    run.checkpoint = true;
    save();
    announce('Checkpoint lit.');
  }

  if (Math.abs(player.x - level.beacon) > 23 || player.y < groundHeight - 76) {
    nearBeacon = false;
    return;
  }

  if (run.sparks.length < level.sparks.length) {
    if (!nearBeacon) announce('The beacon needs all three sparks. You can go back for the rest.');
    nearBeacon = true;
    return;
  }

  if (mode === 'endless' || run.stage < levels.length - 1) {
    run = { ...freshRun(), stage: run.stage + 1 };
    save();
    enterRoute(mode === 'endless' ? `Beacon lit. Route ${run.stage + 1} is open.` :
      'First beacon lit. Collect three more sparks on the Skybridge.');
  } else {
    run.complete = true;
    save();
    paintHud();
    announce('Both routes cleared. The beacons are shining.');
    again.focus({ preventScroll: true });
  }
}

new ResizeObserver(([entry]) => {
  if (entry.contentRect.height <= 0) return;
  viewWidth = Math.round(screenHeight * entry.contentRect.width / entry.contentRect.height);
  canvas.width = viewWidth;
  camera = cameraTarget();
}).observe(canvas);

const step = 1000 / 60;
let previousTime;
let remainder = 0;
function render(now) {
  remainder += Math.min(now - (previousTime ?? now), 50);
  previousTime = now;
  while (remainder >= step) {
    if (!run.complete) {
      frameTime += 1;
      updatePlayer();
      updateRoute();
      camera += (cameraTarget() - camera) * 0.14;
    }
    remainder -= step;
  }
  drawWorld(ctx, level, run, player, lucas, viewWidth, Math.round(camera), frameTime);
  requestAnimationFrame(render);
}

enterRoute(openingMessage());
requestAnimationFrame(render);

const releaseLabel = document.querySelector('#release');
const devCommit = document.querySelector('meta[name="dev-commit"]').content;
const revisionPattern = /^[a-f0-9]{40}$/;

async function loadRelease() {
  try {
    const manifestUrl = new URL('./release.json', location.href);
    if (devCommit) manifestUrl.searchParams.set('check', String(Date.now()));
    const response = await fetch(manifestUrl, { cache: 'no-store', signal: AbortSignal.timeout(5_000) });
    if (!response.ok) return;
    const release = await response.json();
    if (!revisionPattern.test(release.commit)) return;

    if (devCommit) {
      if (release.channel !== 'dev' || release.commit === devCommit) return;
      const page = new URL(location.href);
      if (page.searchParams.get('build') === release.commit) return;
      page.searchParams.set('build', release.commit);
      location.replace(page);
    } else if (['build', 'staging', 'production'].includes(release.channel)) {
      releaseLabel.textContent = `${release.channel} · ${release.commit.slice(0, 7)}`;
    }
  } catch {
    // Keep the current game playable while Pages is unavailable.
  }
}

if (revisionPattern.test(devCommit)) {
  releaseLabel.textContent = `dev · ${devCommit.slice(0, 7)}`;
  window.setInterval(() => {
    if (document.visibilityState === 'visible') void loadRelease();
  }, 15_000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void loadRelease();
  });
}
void loadRelease();
