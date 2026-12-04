// Original pixel art drawn on a fixed grid. Buttons on top of the scene handle input.
const pine = ['#345e56', '#477a60', '#6a9669'];
const alder = ['#496e4b', '#759b58', '#a0b768'];

export function drawLandscape(canvas) {
  const ctx = canvas.getContext('2d');
  const rect = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  let seed = 814;
  const random = (max) => {
    seed = (seed * 48271) % 2147483647;
    return seed % max;
  };
  const steps = (color, rows) => rows.forEach(([x, y, w, h]) => rect(color, x, y, w, h));

  rect('#8eae6c', 0, 0, 320, 198);
  rect('#7b9d66', 0, 0, 320, 31);
  steps('#84a66b', [[0, 145, 41, 53], [41, 163, 44, 35], [231, 156, 89, 42], [258, 96, 62, 60]]);
  steps('#caba80', [[0, 123, 83, 14], [62, 112, 29, 25], [77, 67, 15, 51], [77, 67, 157, 12], [224, 74, 13, 117], [224, 177, 96, 14]]);
  steps('#dfcd92', [[0, 124, 71, 7], [68, 116, 17, 15], [79, 69, 10, 49], [88, 69, 143, 6], [227, 75, 7, 109], [230, 180, 90, 7]]);

  for (let i = 0; i < 540; i++) {
    const x = random(320);
    const y = random(198);
    if ((x < 91 && y > 113 && y < 137) || (x > 76 && x < 237 && y > 66 && y < 79)) continue;
    const tint = ['#809f62', '#a0b779', '#779960', '#a9bf7c'][random(4)];
    rect(tint, x, y, 1 + random(3), 1);
  }

  const river = [[0, 47], [22, 55], [46, 60], [70, 58], [91, 54], [119, 60], [147, 57], [175, 50]];
  river.forEach(([y, bank], i) => {
    const height = (river[i + 1]?.[0] ?? 198) - y;
    rect('#648d72', 0, y, bank + 4, height);
    rect('#447f80', 0, y, bank, height);
    rect('#5a9e96', 0, y, bank - 5, height);
    rect('#79b4a2', bank - 13, y, 4, height);
  });
  for (let i = 0; i < 70; i++) {
    const x = random(41);
    const y = random(195);
    rect(i % 3 ? '#73ada0' : '#94c4ae', x, y, 2 + random(8), 1);
  }

  // Ferry landing, rail posts and mooring rope.
  rect('#52675a', 41, 118, 39, 17);
  rect('#987449', 40, 117, 39, 15);
  for (let x = 42; x < 78; x += 5) rect('#d3a974', x, 118, 4, 12);
  for (const x of [41, 53, 77]) {
    rect('#624b3d', x, 113, 3, 23);
    rect('#e2bc84', x, 112, 3, 2);
  }
  steps('#714f40', [[22, 142, 29, 8], [26, 139, 21, 14], [30, 137, 14, 17]]);
  steps('#d09566', [[24, 143, 26, 5], [27, 141, 19, 9]]);
  rect('#efc998', 32, 141, 3, 9);
  rect('#efc998', 42, 141, 3, 9);
  rect('#d5c39a', 48, 136, 7, 1);
  rect('#d5c39a', 49, 137, 2, 5);

  const tree = (x, y, colors) => {
    const [shadow, leaves, light] = colors;
    rect('#6d6646', x - 2, y + 15, 4, 10);
    steps('#6d8c56', [[x - 10, y + 22, 22, 4], [x - 6, y + 26, 13, 2]]);
    steps(shadow, [[x - 3, y, 6, 3], [x - 7, y + 3, 14, 5], [x - 10, y + 8, 20, 7], [x - 12, y + 13, 24, 7], [x - 8, y + 20, 16, 3]]);
    steps(leaves, [[x - 3, y + 2, 6, 4], [x - 7, y + 6, 13, 6], [x - 9, y + 12, 16, 6], [x - 6, y + 18, 11, 2]]);
    steps(light, [[x - 2, y + 3, 3, 2], [x - 6, y + 8, 4, 2], [x - 8, y + 13, 5, 2], [x - 4, y + 16, 3, 1]]);
  };
  [[58, 2], [74, 14], [95, 3], [111, 15], [134, 3], [153, 11], [178, 0], [197, 9], [223, 0], [247, 8], [267, 0], [291, 12], [310, 1], [304, 65], [297, 83], [275, 107], [310, 117], [287, 142], [91, 160], [65, 172], [117, 180], [263, 186]].forEach(([x, y], i) => tree(x, y, i % 3 ? pine : alder));

  // The ferry keeper's blue-roof cottage.
  steps('#6f8757', [[137, 61, 56, 6], [142, 67, 46, 3]]);
  rect('#9c6f55', 145, 40, 41, 24);
  rect('#f0cb8d', 147, 43, 37, 17);
  rect('#65584c', 172, 49, 8, 15);
  rect('#ae815c', 173, 51, 6, 12);
  rect('#44605c', 152, 48, 10, 8);
  rect('#ffe0a2', 153, 49, 8, 6);
  rect('#816343', 157, 49, 1, 6);
  steps('#395d63', [[140, 40, 52, 4], [144, 34, 45, 6], [149, 28, 34, 6], [154, 22, 25, 6], [160, 18, 14, 4]]);
  steps('#547e7a', [[146, 35, 40, 3], [150, 30, 32, 2], [156, 24, 21, 2], [161, 19, 12, 2]]);
  rect('#a97059', 178, 19, 5, 12);
  rect('#d39471', 177, 18, 7, 2);
  rect('#cead79', 169, 64, 15, 3);

  // Scraps of fence and flowering meadow.
  const fence = (x, y, width) => {
    rect('#785e43', x, y + 3, width, 2);
    rect('#ceb688', x, y + 2, width, 1);
    for (let post = x; post < x + width; post += 8) {
      rect('#a18156', post, y, 2, 8);
      rect('#ddc294', post, y, 2, 2);
    }
  };
  fence(103, 79, 126);
  fence(105, 174, 112);
  fence(248, 78, 30);
  for (let i = 0; i < 96; i++) {
    const x = 61 + random(257);
    const y = 79 + random(116);
    if ((x > 98 && x < 239 && y < 181) || (x < 87 && y < 139) || (x > 223 && x < 241)) continue;
    rect('#618454', x, y, 1, 3);
    rect(i % 4 ? '#e2d893' : '#e4a7a1', x, y, 2, 1);
  }
}

export function drawCrop(canvas, bed, ready, crop) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 24, 20);
  if (!bed) return;
  const rect = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  if (!ready && bed.growth === 0) {
    rect('#3b7449', 11, 9, 2, 9);
    rect('#b1ce70', 7, 8, 5, 3);
    rect('#8fb461', 12, 6, 5, 3);
    return;
  }
  rect('#40684a', 11, 3, 2, 14);
  rect('#5c9757', 6, 5, 7, 4);
  rect('#87b966', 12, 2, 6, 4);
  if (ready) {
    rect(crop.color, 7, 10, 11, 6);
    rect(crop.color, 9, 8, 7, 10);
    rect(crop.light, 9, 10, 4, 3);
  } else {
    rect('#7ba359', 8, 10, 9, 4);
    rect('#a2bb63', 10, 9, 5, 2);
  }
  if (bed.watered) {
    rect('#a6d9ce', 19, 9, 1, 2);
    rect('#7dbbb8', 18, 11, 3, 2);
  }
}
