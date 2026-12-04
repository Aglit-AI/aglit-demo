import { groundHeight } from './levels.js';

const palettes = {
  ravine: {
    top: '#192e49', bottom: '#69708b', moon: '#ffd17e',
    far: '#475975', near: '#33495f', shadow: '#263c50',
    surface: '#8caa9c', rock: '#3a5559', vein: '#526e70', deep: '#2c444b',
  },
  skybridge: {
    top: '#292741', bottom: '#a07286', moon: '#ffd5ac',
    far: '#5d4c71', near: '#4b4263', shadow: '#39344f',
    surface: '#ba9eab', rock: '#5d4a67', vein: '#77617d', deep: '#45364f',
  },
};

function rect(ctx, color, x, y, width, height) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), width, height);
}

function ridge(ctx, width, base, offset, color, profile) {
  const segment = 132;
  const start = -(((Math.floor(offset) % segment) + segment) % segment);
  ctx.beginPath();
  ctx.moveTo(start, 320);
  for (let x = start; x <= width + segment; x += segment) {
    for (const [dx, dy] of profile) ctx.lineTo(x + dx, base + dy);
  }
  ctx.lineTo(width + segment, 320);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawSky(ctx, width, camera, palette) {
  const sky = ctx.createLinearGradient(0, 0, 0, 271);
  sky.addColorStop(0, palette.top);
  sky.addColorStop(1, palette.bottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, 320);

  for (let index = 0; index < 39; index += 1) {
    const x = (index * 101 + 49 - Math.round(camera * 0.07) + 1600) % 800;
    const y = (index * 37 + 11) % 142;
    const size = index % 7 === 0 ? 2 : 1;
    rect(ctx, index % 4 === 0 ? '#f9d6ad' : '#a5a3bc', x, y, size, size);
  }

  const moonX = width * 0.77 - camera * 0.04;
  ctx.fillStyle = palette.moon;
  ctx.beginPath();
  ctx.arc(moonX, 78, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.globalAlpha = 0.24;
  rect(ctx, palette.bottom, moonX - 19, 71, 22, 2);
  rect(ctx, palette.bottom, moonX + 4, 83, 18, 2);
  rect(ctx, palette.bottom, moonX - 8, 91, 23, 2);
  ctx.restore();

  ridge(ctx, width, 204, camera * 0.16 + 21, palette.far,
    [[0, 0], [19, -19], [25, -13], [57, -53], [84, -22], [91, -29], [112, -8], [132, 0]]);
  ridge(ctx, width, 237, camera * 0.34, palette.near,
    [[0, 4], [31, -11], [54, -35], [72, -20], [82, -22], [111, -2], [132, 4]]);
  ridge(ctx, width, 277, camera * 0.53 + 62, palette.shadow,
    [[0, 13], [18, -13], [29, -13], [41, -26], [62, -26], [77, -13], [94, -13], [132, 13]]);
}

function platform(ctx, x, y, width, depth, palette) {
  rect(ctx, palette.rock, x, y, width, depth);
  rect(ctx, palette.deep, x, y + depth - 4, width, 4);
  rect(ctx, palette.surface, x, y, width, 3);
  for (let dx = 7; dx < width - 13; dx += 19) {
    const shelf = (dx * 7 + x) % 6;
    rect(ctx, palette.vein, x + dx, y + 5 + shelf, 5 + dx % 7, 2);
    if (depth > 23 && dx % 3 === 0) {
      rect(ctx, palette.deep, x + dx, y + 24 + shelf * 2, 5, 12);
      rect(ctx, palette.vein, x + dx + 5, y + 33 + shelf * 2, 10, 2);
    }
  }
}

function drawSpark(ctx, x, y, phase) {
  const offset = Math.round(Math.sin(phase * 0.075) * 2);
  ctx.save();
  ctx.translate(x, y + offset);
  ctx.globalAlpha = 0.2;
  rect(ctx, '#ffd584', -8, -8, 16, 16);
  ctx.globalAlpha = 1;
  rect(ctx, '#ffd584', -2, -7, 4, 14);
  rect(ctx, '#ffd584', -6, -2, 12, 4);
  rect(ctx, '#fff0be', -2, -2, 4, 4);
  ctx.restore();
}

function drawCheckpoint(ctx, x, active) {
  const y = groundHeight;
  rect(ctx, '#b3a7b3', x - 2, y - 41, 3, 41);
  rect(ctx, active ? '#f4c37b' : '#698293', x + 1, y - 39, 21, 12);
  rect(ctx, active ? '#ffe2a3' : '#91a6ac', x + 4, y - 37, 6, 2);
  rect(ctx, '#293e4b', x - 6, y - 4, 11, 4);
}

function drawBeacon(ctx, x, ready, phase) {
  const y = groundHeight;
  rect(ctx, '#263747', x - 21, y - 6, 42, 6);
  rect(ctx, '#70808c', x - 16, y - 43, 32, 37);
  rect(ctx, '#384d5b', x - 11, y - 41, 22, 31);
  rect(ctx, '#a19399', x - 21, y - 47, 42, 5);
  rect(ctx, '#a19399', x - 18, y - 16, 36, 5);
  rect(ctx, '#b9aeb1', x - 11, y - 52, 22, 5);
  if (ready) drawSpark(ctx, x, y - 31, phase);
  else rect(ctx, '#637380', x - 4, y - 34, 8, 8);
}

function lucasFrame(player) {
  if (!player.grounded) {
    if (player.dy < -2) return 9;
    return player.dy < 4 ? 10 : 11;
  }
  return Math.abs(player.dx) > 0.4 ? 1 + Math.floor(player.stride * 0.24) % 8 : 0;
}

function drawLucas(ctx, player, sprite) {
  ctx.save();
  ctx.translate(Math.round(player.x), Math.round(player.y));
  ctx.scale(player.face, 1);
  if (sprite.complete && sprite.naturalWidth > 0) {
    const frame = lucasFrame(player);
    const size = 64;
    const x = (frame % 4) * size;
    const y = Math.floor(frame / 4) * size;
    ctx.drawImage(sprite, x, y, size, size, -size / 2, -62, size, size);
  } else {
    rect(ctx, '#26344a', -11, -40, 22, 40);
    rect(ctx, '#ddb198', -8, -36, 16, 13);
    rect(ctx, '#c1d3eb', -10, -22, 20, 12);
  }
  ctx.restore();
}

export function drawWorld(ctx, level, run, player, sprite, width, camera, phase) {
  const palette = palettes[level.theme];
  ctx.imageSmoothingEnabled = false;
  drawSky(ctx, width, camera, palette);

  ctx.save();
  ctx.translate(-camera, 0);
  for (const [x, size] of level.ground) platform(ctx, x, groundHeight, size, 60, palette);
  for (const [x, y, size] of level.ledges) platform(ctx, x, y, size, 13, palette);
  if (level.checkpoint !== undefined) drawCheckpoint(ctx, level.checkpoint, run.checkpoint);
  drawBeacon(ctx, level.beacon, run.sparks.length === level.sparks.length, phase);
  level.sparks.forEach(([x, y], index) => {
    if (!run.sparks.includes(index)) drawSpark(ctx, x, y, phase + index * 10);
  });
  drawLucas(ctx, player, sprite);
  ctx.restore();
}
