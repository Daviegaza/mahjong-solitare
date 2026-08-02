// Temporary generator for src/data/layouts/*.ts (deleted after run)
import fs from 'node:fs';
import path from 'node:path';

const W = 60;
const H = 72;
const ODD_DX = 30;
const ODD_DY = 36;

const OUT_DIR = path.resolve('src/data/layouts');

// ─── helpers ────────────────────────────────────────────────

function rect(cols, rows) {
  const cells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push([c, r]);
  return cells;
}

function ring(size, gaps = []) {
  const cells = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (r === 0 || r === size - 1 || c === 0 || c === size - 1) cells.push([c, r]);
    }
  }
  const g = new Set(gaps.map(([c, r]) => `${c},${r}`));
  return cells.filter(([c, r]) => !g.has(`${c},${r}`));
}

function pattern(rows) {
  const cells = [];
  rows.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      if (ch === '#') cells.push([c, r]);
    });
  });
  return cells;
}

const bboxCenter = (cells) => {
  const cs = cells.map(([c]) => c);
  const rs = cells.map(([, r]) => r);
  return [(Math.min(...cs) + Math.max(...cs)) / 2, (Math.min(...rs) + Math.max(...rs)) / 2];
};

// ─── layout specs ───────────────────────────────────────────

const SPECS = [
  {
    id: 'turtle',
    name: 'Turtle',
    description:
      'A classic turtle shell stacked five layers deep. A timeless favourite that tests patience and pattern recognition.',
    difficulty: 'medium',
    unlockLevel: 1,
    category: 'animal',
    previewColor: '#2E7D32',
    estimatedMinutes: 12,
    layers: [
      pattern([
        '....####....',
        '..#######..',
        '.#########.',
        '###########',
        '###########',
        '.#########.',
        '..#######..',
        '##.......##',
      ]),
      pattern(['.#######.', '#########', '#########', '#########', '.#######.']),
      pattern(['.#####.', '#######', '#######', '.#####.']),
      pattern(['.###.', '#####', '.###.']),
      pattern(['###', '###']),
    ],
  },
  {
    id: 'pyramid',
    name: 'Pyramid',
    description:
      'A four-layer ziggurat of tiles. Simple stacking with clearly visible pairs — great for newcomers.',
    difficulty: 'easy',
    unlockLevel: 1,
    category: 'classic',
    previewColor: '#F9A825',
    estimatedMinutes: 8,
    layers: [
      pattern(['.######.', '########', '########', '########', '########', '########', '.######.']),
      pattern(['..####..', '.######.', '########', '.######.', '..####..']),
      pattern(['..####..', '..####..', '..####..']),
      pattern(['.##.', '####', '.##.']),
    ],
  },
  {
    id: 'dragon',
    name: 'Dragon',
    description:
      'A serpentine dragon winding across five layers. Its twisting body demands sharp eyes and steady nerves.',
    difficulty: 'hard',
    unlockLevel: 5,
    category: 'animal',
    previewColor: '#C62828',
    estimatedMinutes: 14,
    layers: [
      pattern([
        '....####.........',
        '...######........',
        '...########......',
        '..##########.....',
        '..##########.....',
        '...##########....',
        '....#########....',
        '.....########....',
        '......#######....',
        '.......#####.....',
        '.......###.......',
      ]),
      pattern([
        '..###.........',
        '..#######.....',
        '..#######.....',
        '...######.....',
        '....#####.....',
        '.....####.....',
        '.....###......',
        '......##......',
      ]),
      pattern(['..###.......', '...###......', '....####....', '.....###....', '.....##.....']),
      pattern(['.###........', '..###.......', '...##.......']),
      pattern(['..###......', '..###......']),
    ],
  },
  {
    id: 'fortress',
    name: 'Fortress',
    description:
      'A walled stronghold with corner towers, a central keep and battlements. Defend your concentration.',
    difficulty: 'medium',
    unlockLevel: 3,
    category: 'structure',
    previewColor: '#455A64',
    estimatedMinutes: 10,
    layers: [
      pattern([
        '############',
        '#..........#',
        '#..........#',
        '#..........#',
        '#..........#',
        '############',
        '#..........#',
        '#..........#',
        '#..........#',
        '############',
      ]),
      pattern([
        '####....####',
        '####....####',
        '............',
        '............',
        '............',
        '............',
        '####....####',
        '####....####',
      ]),
      pattern(['..########..', '..########..', '..########..']),
      pattern(['...####....', '...####....']),
    ],
  },
  {
    id: 'butterfly',
    name: 'Butterfly',
    description:
      'A delicate butterfly with spread wings and light antennae. Bright, quick and easy to clear.',
    difficulty: 'easy',
    unlockLevel: 1,
    category: 'animal',
    previewColor: '#8E24AA',
    estimatedMinutes: 6,
    layers: [
      pattern([
        '..##......##..',
        '.#####..#####.',
        '######..######',
        '.############.',
        '..##########..',
        '....######....',
      ]),
      pattern(['.####..####.', '.##########.', '..########..']),
      pattern(['..####..', '..####..']),
    ],
  },
  {
    id: 'heart',
    name: 'Heart',
    description:
      'A heartfelt arrangement of three layers. Sweet, small, and quick to clear for a warm-up round.',
    difficulty: 'easy',
    unlockLevel: 2,
    category: 'classic',
    previewColor: '#E91E63',
    estimatedMinutes: 5,
    layers: [
      pattern([
        '..##...##..',
        '.####.####.',
        '.#########.',
        '.#########.',
        '..#######..',
        '...#####...',
        '....##.....',
      ]),
      pattern(['..##.##..', '.#######.', '.#######.', '..##.##..']),
      pattern(['.###.', '.###.']),
    ],
  },
  {
    id: 'fish',
    name: 'Fish',
    description:
      'A fish swimming through four layers, body and tail both packed with pairs. Medium-speed fun.',
    difficulty: 'medium',
    unlockLevel: 4,
    category: 'animal',
    previewColor: '#0288D1',
    estimatedMinutes: 8,
    layers: [
      pattern([
        '...######.###',
        '..########.##',
        '.##########.#',
        '.###########.',
        '..########..#',
        '...######....',
      ]),
      pattern(['..#######..', '.#########.', '.#########.', '..#######..']),
      pattern(['.#####.', '..###..']),
      pattern(['.###.', '.###.']),
    ],
  },
  {
    id: 'temple',
    name: 'Temple',
    description:
      'A grand temple with pillar rows, sweeping tiered roofs and a golden finial. A true structural puzzle.',
    difficulty: 'hard',
    unlockLevel: 6,
    category: 'structure',
    previewColor: '#6D4C41',
    estimatedMinutes: 13,
    layers: [
      pattern([
        '##############',
        '##############',
        '############',
        '..########..',
        '....####....',
      ]),
      pattern(['.###...###...', '.###...###...', '.###...###...', '.###...###...']),
      pattern(['##############', '##############']),
      pattern(['############', '############']),
      pattern(['....####....']),
    ],
  },
  {
    id: 'pagoda',
    name: 'Pagoda',
    description:
      'A six-storey pagoda tapering into the sky. Patience rewarded layer by layer, level by level.',
    difficulty: 'hard',
    unlockLevel: 8,
    category: 'structure',
    previewColor: '#D84315',
    estimatedMinutes: 14,
    layers: [rect(12, 4), rect(10, 3), rect(8, 3), rect(6, 3), rect(4, 2), rect(2, 2)],
  },
  {
    id: 'bridge',
    name: 'Bridge',
    description:
      'Two towers linked by a low deck and a high span. Cross it carefully — the middle is the hardest part.',
    difficulty: 'medium',
    unlockLevel: 5,
    category: 'structure',
    previewColor: '#546E7A',
    estimatedMinutes: 9,
    layers: [
      pattern([
        '###..............###',
        '###..............###',
        '###..............###',
        '###..............###',
        '###..............###',
        '###..............###',
        '####################',
      ]),
      pattern(['.##..............##.', '####################']),
      pattern(['..################..']),
      pattern(['.....##########.....']),
    ],
  },
  {
    id: 'spiral',
    name: 'Spiral',
    description:
      'Concentric rings spiralling inward with rotating gaps. A hypnotic classic that is harder than it looks.',
    difficulty: 'hard',
    unlockLevel: 7,
    category: 'structure',
    previewColor: '#00897B',
    estimatedMinutes: 12,
    originAlign: true,
    layers: [
      ring(12, [[10, 11], [11, 11]]),
      ring(10, [[0, 8], [0, 9]]),
      ring(8, [[0, 0], [1, 0]]),
      ring(6, [[5, 0], [5, 1]]),
      ring(4, [[3, 2], [3, 3]]),
    ],
  },
  {
    id: 'classic-stack',
    name: 'Classic Stack',
    description:
      'The traditional six-layer stack. The layout everyone knows and loves, straight from the arcade days.',
    difficulty: 'medium',
    unlockLevel: 1,
    category: 'classic',
    previewColor: '#5D4037',
    estimatedMinutes: 11,
    layers: [rect(12, 3), rect(10, 3), rect(9, 3), rect(8, 3), rect(6, 3), rect(3, 3)],
  },
  {
    id: 'mini-turtle',
    name: 'Mini Turtle',
    description:
      'A pocket-sized turtle with head, feet and shell. A friendly first taste of animal layouts.',
    difficulty: 'beginner',
    unlockLevel: 1,
    category: 'animal',
    previewColor: '#66BB6A',
    estimatedMinutes: 4,
    layers: [
      pattern([
        '...##...',
        '..####..',
        '.######.',
        '.######.',
        '.######.',
        '..####..',
        '...##...',
        '##....##',
      ]),
      pattern(['..##..', '.####.', '.####.', '..##..']),
      pattern(['.##.', '.##.']),
    ],
  },
  {
    id: 'beginner-flat',
    name: 'Beginner Flat',
    description:
      'A nearly flat two-layer board with wide-open pairs. The gentlest possible introduction to matching.',
    difficulty: 'beginner',
    unlockLevel: 1,
    category: 'beginner',
    previewColor: '#90A4AE',
    estimatedMinutes: 3,
    layers: [rect(6, 4), rect(4, 4)],
  },
  {
    id: 'daily-layout',
    name: 'Daily Challenge',
    description:
      'Template board for daily challenges — a balanced four-point star that keeps every day fresh.',
    difficulty: 'medium',
    unlockLevel: 1,
    category: 'daily',
    previewColor: '#3949AB',
    estimatedMinutes: 8,
    isDaily: true,
    layers: [
      pattern([
        '.....##.....',
        '....####....',
        '...######...',
        '..########..',
        '############',
        '..########..',
        '...######...',
        '....####....',
        '.....##.....',
      ]),
      pattern([
        '....##....',
        '...####...',
        '..######..',
        '##########',
        '..######..',
        '...####...',
        '....##....',
      ]),
      pattern(['...##...', '..####..', '########', '..####..', '...##...']),
      pattern(['..##..', '######', '..##..']),
    ],
  },
  {
    id: 'event-layout',
    name: 'Event Special',
    description:
      'Template board for seasonal events — a four-leaf clover shape that adapts to any limited-time mode.',
    difficulty: 'medium',
    unlockLevel: 1,
    category: 'event',
    previewColor: '#F4511E',
    estimatedMinutes: 7,
    isEvent: true,
    layers: [
      pattern([
        '.####...####.',
        '.####...####.',
        '.####...####.',
        '.####.##.####.',
        '.....##......',
        '.####.##.####.',
        '.####.##.####.',
        '.####.##.####.',
        '.####.##.####.',
      ]),
      pattern([
        '..##....##...',
        '..##....##...',
        '.............',
        '.............',
        '.............',
        '..##..##..##.',
        '..##..##..##.',
      ]),
      pattern(['.....##..', '.....##..']),
    ],
  },
];

const REWARD_MULT = {
  beginner: 0.8,
  easy: 1.0,
  medium: 1.3,
  hard: 1.6,
  expert: 1.9,
  master: 2.2,
};
const COST_FACTOR = {
  beginner: 0,
  easy: 1,
  medium: 2,
  hard: 3,
  expert: 4,
  master: 5,
};

// ─── build positions ────────────────────────────────────────

function buildPositions(layers, originAlign) {
  const center0 = bboxCenter(layers[0]);
  const all = [];
  for (let z = 0; z < layers.length; z++) {
    const cells = layers[z];
    if (cells.length === 0) continue;
    let dc = 0;
    let dr = 0;
    if (!originAlign) {
      const [cc, cr] = bboxCenter(cells);
      dc = Math.round(center0[0] - cc);
      dr = Math.round(center0[1] - cr);
    }
    const dx = z % 2 ? ODD_DX : 0;
    const dy = z % 2 ? ODD_DY : 0;
    for (const [c, r] of cells) {
      all.push({ x: (c + dc) * W + dx, y: (r + dr) * H + dy, z });
    }
  }
  let dropped = null;
  if (all.length % 2 === 1) {
    dropped = all.filter((p) => p.z === 0).sort((a, b) => b.x - a.x || b.y - a.y)[0];
    all.splice(all.indexOf(dropped), 1);
  }
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const sx = -Math.round((Math.min(...xs) + Math.max(...xs)) / 2);
  const sy = -Math.round((Math.min(...ys) + Math.max(...ys)) / 2);
  for (const p of all) {
    p.x += sx;
    p.y += sy;
  }
  return { positions: all, dropped };
}

// ─── validation & stats ─────────────────────────────────────

function overlaps(a, b) {
  return Math.abs(a.x - b.x) < W && Math.abs(a.y - b.y) < H && a.z < b.z;
}

function analyze(positions, layers) {
  const counts = layers.map((c) => c.length);
  const total = positions.length;
  const perLayerMin = [];
  const floats = [];
  let free = 0;
  for (const p of positions) {
    let near = 0;
    let any = 0;
    for (const q of positions) {
      if (overlaps(q, p)) {
        any++;
        if (q.z === p.z - 1) near++;
      }
    }
    if (p.z > 0 && near === 0) floats.push(p);
    if (p.z > 0 && perLayerMin[p.z] === undefined) perLayerMin[p.z] = near;
    if (p.z > 0) perLayerMin[p.z] = Math.min(perLayerMin[p.z], near);
    if (any === 0) free++;
  }
  return { counts, total, perLayerMin, floats, free, even: total % 2 === 0 };
}

// ─── ASCII preview ──────────────────────────────────────────

function preview(positions) {
  const xs = positions.map((p) => p.x);
  const ys = positions.map((p) => p.y);
  const minX = Math.min(...xs) - W / 2;
  const maxX = Math.max(...xs) + W / 2;
  const minY = Math.min(...ys) - H / 2;
  const maxY = Math.max(...ys) + H / 2;
  const cols = Math.ceil((maxX - minX) / (W / 2));
  const rows = Math.ceil((maxY - minY) / (H / 2));
  const grid = Array.from({ length: rows }, () => Array(cols).fill('.'));
  for (const p of positions) {
    const c0 = Math.floor((p.x - minX) / (W / 2));
    const r0 = Math.floor((p.y - minY) / (H / 2));
    for (let r = r0; r < r0 + 2; r++) {
      for (let c = c0; c < c0 + 2; c++) {
        if (r >= 0 && r < rows && c >= 0 && c < cols) {
          const ch = p.z < 10 ? String(p.z) : 'X';
          if (ch > grid[r][c]) grid[r][c] = ch;
        }
      }
    }
  }
  return grid.map((row) => row.join('')).join('\n');
}

// ─── emit TS files ──────────────────────────────────────────

const camel = (id) => id.split('-').map((s, i) => (i === 0 ? s : s[0].toUpperCase() + s.slice(1))).join('');

function emitLayout(spec) {
  const { positions, dropped } = buildPositions(spec.layers, spec.originAlign);
  const stats = analyze(positions, spec.layers);
  const tileCount = positions.length;
  const unlockCost = Math.round((tileCount * COST_FACTOR[spec.difficulty]) / 10) * 10;
  const rewardMultiplier = REWARD_MULT[spec.difficulty];
  const exportName = `${camel(spec.id)}Layout`;

  let body = `import type { LayoutDefinition } from '../../types';\n\n`;
  body += `export const ${exportName}: LayoutDefinition = {\n`;
  body += `  id: '${spec.id}',\n`;
  body += `  name: '${spec.name}',\n`;
  body += `  description:\n    ${JSON.stringify(spec.description)},\n`;
  body += `  difficulty: '${spec.difficulty}',\n`;
  body += `  tileCount: ${tileCount},\n`;
  body += `  layers: ${stats.counts.length},\n`;
  body += `  unlockLevel: ${spec.unlockLevel},\n`;
  body += `  unlockCost: ${unlockCost},\n`;
  body += `  rewardMultiplier: ${rewardMultiplier},\n`;
  body += `  estimatedMinutes: ${spec.estimatedMinutes},\n`;
  body += `  previewColor: '${spec.previewColor}',\n`;
  body += `  category: '${spec.category}',\n`;
  if (spec.isDaily) body += `  isDaily: true,\n`;
  if (spec.isEvent) body += `  isEvent: true,\n`;
  body += `  positions: [\n`;
  for (const p of positions) body += `    { x: ${p.x}, y: ${p.y}, z: ${p.z} },\n`;
  body += `  ],\n`;
  body += `};\n\n`;
  body += `export default ${exportName};\n`;

  fs.writeFileSync(path.join(OUT_DIR, `${spec.id}.ts`), body);

  console.log(`\n=== ${spec.id} ===`);
  console.log(`layers: ${stats.counts.join(' + ')} = ${stats.total} (even: ${stats.even})`);
  console.log(`min overlap with layer below (per layer z>=1): ${JSON.stringify(stats.perLayerMin)}`);
  console.log(`free at start: ${stats.free}`);
  if (dropped) console.log(`DROPPED tile for evenness: x=${dropped.x} y=${dropped.y} z=${dropped.z}`);
  if (stats.counts.length > 1 && stats.counts.some((n, i) => i > 0 && n >= stats.counts[i - 1])) {
    console.log('!! WARNING: layers do not strictly decrease');
  }
  if (stats.floats.length) {
    console.log(`!! FLOATING tiles (no support at all): ${stats.floats.length}`);
    for (const f of stats.floats.slice(0, 6)) console.log(`   float at x=${f.x} y=${f.y} z=${f.z}`);
  }
  console.log('--- preview (top-down, digit = layer) ---');
  console.log(preview(positions));
}

function emitIndex(ids) {
  const lines = [`import type { LayoutDefinition } from '../../types';\n`];
  for (const id of ids) {
    lines.push(`import { ${camel(id)}Layout } from './${id}';`);
  }
  lines.push(`\nexport const layouts: Record<string, LayoutDefinition> = {\n`);
  for (const id of ids) {
    lines.push(`  '${id}': ${camel(id)}Layout,`);
  }
  lines.push(`};\n`);
  fs.writeFileSync(path.join(OUT_DIR, 'index.ts'), lines.join('\n'));
  console.log('\nindex.ts written with ' + ids.length + ' layouts');
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const ids = [];
for (const spec of SPECS) {
  ids.push(spec.id);
  emitLayout(spec);
}
emitIndex(ids);
