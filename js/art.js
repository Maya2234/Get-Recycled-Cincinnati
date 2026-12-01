/* Generated pixel art: the textile-letter title, the tiled world background,
   and the Cincinnati skyline strip. All drawn on <canvas> at runtime. */

/* ---------- 5x7 glyphs ---------- */
const GLYPHS = {
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
};

/* Textile patterns: each returns a colour for a sub-pixel (x, y). */
const FABRICS = [
  // breton stripe
  (x, y) => (Math.floor(y / 2) % 2 ? '#f7f1e3' : '#2c3e75'),
  // red gingham
  (x, y) => {
    const a = Math.floor(x / 2) % 2, b = Math.floor(y / 2) % 2;
    return a && b ? '#b8323a' : a || b ? '#e4787d' : '#fbeaea';
  },
  // mustard knit
  (x, y) => ((x + y) % 4 === 0 ? '#b8860b' : (x % 2 ? '#e9b829' : '#f2c94c')),
  // denim
  (x, y) => ((x + y * 3) % 5 === 0 ? '#7ea6d8' : (y % 3 === 0 ? '#36588f' : '#4a6fa5')),
  // pink + red stripe
  (x, y) => (Math.floor(y / 2) % 3 === 0 ? '#c7254e' : '#f6a8c4'),
  // green plaid
  (x, y) => {
    const a = Math.floor(x / 3) % 2, b = Math.floor(y / 3) % 2;
    if (x % 6 === 0 || y % 6 === 0) return '#f4d35e';
    return a && b ? '#1f5f3a' : a || b ? '#2e8b57' : '#57b47a';
  },
  // purple polka dot
  (x, y) => ((x % 4 === 1 && y % 4 === 1) || (x % 4 === 3 && y % 4 === 3) ? '#fff3c4' : '#7b4fb0'),
  // orange vertical stripe
  (x, y) => (Math.floor(x / 2) % 2 ? '#f08a3c' : '#fbd3a5'),
  // teal zigzag
  (x, y) => (((x + (Math.floor(y / 2) % 2 ? y % 2 : 1 - (y % 2))) % 4) < 2 ? '#1b998b' : '#a7e3d9'),
  // black/white rugby
  (x, y) => (Math.floor(y / 3) % 2 ? '#222' : '#e8e8e8'),
];

const SUB = 4;   // sub-pixels per glyph cell
const PX = 4;    // screen pixels per sub-pixel (before CSS scaling)

function drawFabricLetter(ch, fabricIndex, cellSize = PX) {
  const g = GLYPHS[ch];
  const W = 5 * SUB + 2, H = 7 * SUB + 2; // +2 for outline
  const cv = document.createElement('canvas');
  cv.width = W * cellSize;
  cv.height = H * cellSize;
  const ctx = cv.getContext('2d');
  const fill = (x, y) => {
    const cx = Math.floor((x - 1) / SUB), cy = Math.floor((y - 1) / SUB);
    return cx >= 0 && cy >= 0 && cx < 5 && cy < 7 && g[cy][cx] === '#';
  };
  const fabric = FABRICS[fabricIndex % FABRICS.length];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let color = null;
      if (fill(x, y)) {
        color = fabric(x, y);
        // soft shading on lower/right edges = fabric folds
        if (!fill(x, y + 1) || !fill(x + 1, y)) color = shade(color, -0.22);
      } else if (fill(x - 1, y) || fill(x + 1, y) || fill(x, y - 1) || fill(x, y + 1)) {
        color = '#2b2b3a';
      }
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
      }
    }
  }
  return cv;
}

function shade(hex, amt) {
  const n = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (c) => Math.max(0, Math.min(255, Math.round(c + c * amt)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

function buildTitle(container, words) {
  let fabric = 0;
  words.forEach((word, wi) => {
    const wordEl = document.createElement('span');
    wordEl.className = 'title-word';
    [...word].forEach((ch, i) => {
      const letter = drawFabricLetter(ch, fabric++);
      letter.className = 'title-letter';
      const rot = ((i * 37 + wi * 11) % 9) - 4;      // -4..4 deg
      const lift = ((i * 53 + wi * 7) % 7) - 3;      // -3..3 px
      letter.style.setProperty('--rot', `${rot}deg`);
      letter.style.setProperty('--lift', `${lift}px`);
      letter.style.animationDelay = `${(wi * 3 + i) * 70}ms`;
      wordEl.appendChild(letter);
    });
    container.appendChild(wordEl);
  });
}

/* ---------- tiled world background ---------- */
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function buildWorldTile(size = 256) {
  const T = 8; // tile size in art pixels
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  const r = rng(42);
  const grass = ['#8cc084', '#86ba7e', '#93c78a'];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      ctx.fillStyle = grass[Math.floor(r() * 3)];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // grass tufts
  for (let i = 0; i < 160; i++) {
    const x = Math.floor(r() * size), y = Math.floor(r() * size);
    ctx.fillStyle = '#5e9c5a';
    ctx.fillRect(x, y, 1, 2);
    ctx.fillRect(x + 2, y - 1, 1, 3);
    ctx.fillStyle = '#a9d69c';
    ctx.fillRect(x + 1, y, 1, 1);
  }
  // meandering dirt path (wraps so the tile repeats seamlessly)
  for (let x = 0; x < size; x++) {
    const cy = Math.round(size * 0.62 + Math.sin((x / size) * Math.PI * 2) * 22);
    for (let dy = -9; dy <= 9; dy++) {
      const edge = Math.abs(dy) >= 8;
      ctx.fillStyle = edge ? '#b99a62' : (r() < 0.12 ? '#cfae74' : '#dcbf86');
      ctx.fillRect(x, (cy + dy + size) % size, 1, 1);
    }
  }
  for (let y = 0; y < size; y++) {
    const cx = Math.round(size * 0.3 + Math.sin((y / size) * Math.PI * 2) * 14);
    for (let dx = -7; dx <= 7; dx++) {
      const edge = Math.abs(dx) >= 6;
      ctx.fillStyle = edge ? '#b99a62' : (r() < 0.12 ? '#cfae74' : '#dcbf86');
      ctx.fillRect((cx + dx + size) % size, y, 1, 1);
    }
  }
  // little flowers
  const petals = ['#fff3c4', '#f4d35e', '#ffffff', '#9fd8f2'];
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(r() * size), y = Math.floor(r() * size);
    const p = ctx.getImageData(x, y, 1, 1).data;
    if (p[0] > 180) continue; // skip path
    ctx.fillStyle = petals[i % petals.length];
    ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1);
    ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x, y + 1, 1, 1);
    ctx.fillStyle = '#f08a3c';
    ctx.fillRect(x, y, 1, 1);
  }
  // round green bushes / trees
  const trees = [[40, 40], [200, 30], [120, 110], [230, 200], [60, 210], [170, 230]];
  trees.forEach(([tx, ty], i) => drawTree(ctx, tx, ty, i % 2 ? '#3f8f4f' : '#4f9e5a'));
  return cv.toDataURL();
}

function drawTree(ctx, x, y, leaf) {
  const R = 9;
  ctx.fillStyle = 'rgba(30,60,30,.25)';
  ctx.fillRect(x - R + 2, y + R - 1, R * 2 - 2, 3);
  for (let dy = -R; dy <= R; dy++) {
    for (let dx = -R; dx <= R; dx++) {
      const d = dx * dx + dy * dy;
      if (d > R * R) continue;
      let c = leaf;
      if (d > (R - 1.5) * (R - 1.5)) c = '#2b5e35';
      else if (dx + dy < -5) c = '#7cc47a';
      ctx.fillStyle = c;
      ctx.fillRect(x + dx, y + dy, 1, 1);
    }
  }
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(x - 1, y + R, 3, 3);
}

/* ---------- Cincinnati skyline + river (original pixel interpretation) ---------- */
function buildSkyline(canvas) {
  const W = 320, H = 70;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  // river
  ctx.fillStyle = '#4f8fbf'; ctx.fillRect(0, 52, W, 18);
  ctx.fillStyle = '#7fb6dc';
  for (let x = 0; x < W; x += 9) ctx.fillRect(x + ((x / 9) % 3) * 2, 56 + ((x / 9) % 4) * 3, 4, 1);
  // far hills
  ctx.fillStyle = '#6aa86a';
  for (let x = 0; x < W; x++) {
    const h = 10 + Math.round(Math.sin(x / 23) * 4 + Math.sin(x / 9) * 1.5);
    ctx.fillRect(x, 52 - h, 1, h);
  }
  const bldg = (x, w, h, c, win = '#fff3c4') => {
    ctx.fillStyle = '#2b2b3a'; ctx.fillRect(x - 1, 52 - h - 1, w + 2, h + 1);
    ctx.fillStyle = c; ctx.fillRect(x, 52 - h, w, h);
    ctx.fillStyle = win;
    for (let yy = 52 - h + 3; yy < 50; yy += 4)
      for (let xx = x + 2; xx < x + w - 1; xx += 3) ctx.fillRect(xx, yy, 1, 2);
  };
  // downtown cluster
  bldg(150, 10, 26, '#c9b79c');
  bldg(162, 12, 40, '#d8c3a5');            // tall art-deco tower
  ctx.fillStyle = '#2b2b3a'; ctx.fillRect(167, 52 - 46, 2, 6);
  bldg(176, 14, 32, '#7d9bb8', '#cfe6f5');  // glass tower
  ctx.fillStyle = '#2b2b3a'; ctx.fillRect(176, 52 - 36, 14, 4);
  ctx.fillStyle = '#7d9bb8'; ctx.fillRect(177, 52 - 35, 12, 3);
  bldg(192, 9, 22, '#b4a48c');
  bldg(203, 11, 28, '#9aa7b3');
  bldg(138, 10, 18, '#a89a86');
  bldg(216, 8, 16, '#c9b79c');
  // suspension bridge
  ctx.fillStyle = '#2b2b3a';
  const t1 = 70, t2 = 120, deck = 50;
  ctx.fillRect(40, deck, 120, 2);
  [t1, t2].forEach((tx) => {
    ctx.fillStyle = '#2b2b3a'; ctx.fillRect(tx - 3, deck - 22, 7, 22);
    ctx.fillStyle = '#4a6fa5'; ctx.fillRect(tx - 2, deck - 21, 5, 20);
    ctx.fillStyle = '#2b2b3a'; ctx.fillRect(tx - 1, deck - 17, 3, 5);
  });
  ctx.fillStyle = '#4a6fa5';
  for (let x = 40; x <= 160; x++) {
    let y;
    if (x < t1) y = deck - 21 + ((t1 - x) / (t1 - 40)) * 19;
    else if (x <= t2) { const m = (x - t1) / (t2 - t1); y = deck - 21 + Math.sin(m * Math.PI) * 15; }
    else y = deck - 21 + ((x - t2) / 40) * 19;
    ctx.fillRect(x, Math.round(y), 1, 1);
    if (x % 5 === 0) ctx.fillRect(x, Math.round(y), 1, deck - Math.round(y));
  }
  // stadium-ish shapes on the riverbank
  ctx.fillStyle = '#2b2b3a'; ctx.fillRect(235, 42, 30, 10);
  ctx.fillStyle = '#e04e4e'; ctx.fillRect(236, 43, 28, 8);
  ctx.fillStyle = '#fff3c4'; ctx.fillRect(238, 45, 24, 1);
  // recycling truck on the bank
  ctx.fillStyle = '#2b2b3a'; ctx.fillRect(279, 41, 22, 10);
  ctx.fillStyle = '#2e7d32'; ctx.fillRect(280, 42, 14, 8);
  ctx.fillStyle = '#e8e8e8'; ctx.fillRect(294, 44, 6, 6);
  ctx.fillStyle = '#9fd8f2'; ctx.fillRect(296, 45, 3, 2);
  ctx.fillStyle = '#2b2b3a'; ctx.fillRect(282, 50, 4, 3); ctx.fillRect(294, 50, 4, 3);
  ctx.fillStyle = '#fff'; ctx.fillRect(285, 44, 4, 1); ctx.fillRect(284, 45, 1, 2); ctx.fillRect(289, 45, 1, 2); ctx.fillRect(285, 47, 4, 1);
}
