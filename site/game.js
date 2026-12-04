import { drawWorld } from './art.js';
import { groundHeight, levels } from './levels.js';

const canvas = document.querySelector('#world');
const ctx = canvas.getContext('2d');
const route = document.querySelector('#route');
const stageCount = document.querySelector('#stage-count');
const count = document.querySelector('#count');
const status = document.querySelector('#status');
const ending = document.querySelector('#ending');
const again = document.querySelector('#again');
const touchButtons = document.querySelectorAll('[data-key]');
const lucas = new Image();
lucas.src = './lucas-sprites.png';
const saveKey = 'lantern-line:v1:' + location.pathname.replace(/index\.html$/, '');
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

let run = load();
let level = levels[run.stage];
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

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(saveKey));
    const savedLevel = levels[data?.stage];
    if (savedLevel && Number.isInteger(data.stage) && Array.isArray(data.sparks)) {
      const sparks = [...new Set(data.sparks)].filter((id) =>
        Number.isInteger(id) && id >= 0 && id < savedLevel.sparks.length);
      return {
        stage: data.stage,
        sparks,
        checkpoint: data.checkpoint === true,
        complete: data.complete === true && data.stage === levels.length - 1 &&
          sparks.length === savedLevel.sparks.length,
      };
    }
  } catch {
    // A blocked store or an old save should still allow play.
  }
  return freshRun();
}

function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(run));
  } catch {
    // Keep the current run playable when browser storage is unavailable.
  }
}

function announce(message) {
  status.textContent = message;
}

function paintHud() {
  stageCount.textContent = `Route ${run.stage + 1} / ${levels.length}`;
  route.textContent = level.name;
  count.textContent = `${run.sparks.length} / ${level.sparks.length}`;
  ending.hidden = !run.complete;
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
  level = levels[run.stage];
  surfaces = [
    ...level.ground.map(([x, width]) => [x, groundHeight, width]),
    ...level.ledges,
  ].sort((a, b) => a[1] - b[1]);
  respawn();
  paintHud();
  announce(message);
}

function restart() {
  keyboard.clear();
  pointers.clear();
  run = freshRun();
  save();
  enterRoute(defaultMessage);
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
window.addEventListener('blur', () => {
  keyboard.clear();
  pointers.clear();
  jumpBuffer = 0;
});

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

  if (run.stage < levels.length - 1) {
    run = { ...freshRun(), stage: run.stage + 1 };
    save();
    enterRoute('First beacon lit. Collect three more sparks on the Skybridge.');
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

enterRoute(run.complete ? 'Both routes cleared. The beacons are shining.' :
  run.checkpoint ? 'Run resumed at the checkpoint.' : defaultMessage);
requestAnimationFrame(render);

fetch('./release.json').then((response) => response.ok ? response.json() : null).then((release) => {
  if (release && ['build', 'staging', 'production'].includes(release.channel) && /^[a-f0-9]{40}$/.test(release.commit)) {
    document.querySelector('#release').textContent = `${release.channel} · ${release.commit.slice(0, 7)}`;
  }
}).catch(() => {});
