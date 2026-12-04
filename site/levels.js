export const levels = [
  {
    name: 'The Ravine',
    width: 1770,
    theme: 'ravine',
    checkpoint: 924,
    beacon: 1664,
    ground: [[0, 360], [443, 349], [879, 355], [1324, 446]],
    ledges: [[177, 211, 105], [505, 209, 109], [652, 172, 91], [1005, 214, 121],
      [1155, 176, 79], [1410, 210, 106]],
    sparks: [[226, 189], [559, 184], [1069, 188]],
  },
  {
    name: 'The Skybridge',
    width: 1980,
    theme: 'skybridge',
    checkpoint: 1030,
    beacon: 1875,
    ground: [[0, 286], [379, 303], [783, 172], [1000, 301], [1410, 253], [1756, 224]],
    ledges: [[144, 213, 104], [460, 200, 100], [607, 167, 98], [695, 218, 66],
      [852, 193, 82], [1091, 203, 125], [1212, 165, 89], [1322, 211, 70],
      [1520, 212, 108], [1673, 206, 74], [1789, 199, 80]],
    sparks: [[509, 173], [1164, 176], [1580, 185]],
  },
];

export const groundHeight = 260;

export function endlessLevel(stage) {
  const sky = stage % 2 === 1;
  const difficulty = Math.min(stage, 12);
  const variation = stage % 13;
  const ground = [];
  const ledges = [];
  const sparks = [];
  let x = 0;

  for (let island = 0; island < 3; island += 1) {
    const width = 250 + (variation * 17 + island * 31) % 57;
    const ledgeX = x + 69 + (variation * 23 + island * 19) % 63;
    const ledgeY = 208 + (variation + island * 7) % 14;
    ground.push([x, width]);
    ledges.push([ledgeX, ledgeY, 88]);
    sparks.push([ledgeX + 44, ledgeY - 24]);
    x += width;
    if (island < 2) x += 70 + difficulty * 2 + (variation + island * 11) % 13;
  }

  return {
    name: sky ? 'Skybridge Crossing' : 'Ravine Crossing',
    theme: sky ? 'skybridge' : 'ravine',
    width: x,
    beacon: x - 56,
    ground,
    ledges,
    sparks,
  };
}
