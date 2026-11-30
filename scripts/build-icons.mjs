// PWA 图标生成器：零依赖 PNG 编码器（node:zlib），从懒惰怪像素矩阵生成
// 192/512 方形图标与 512 maskable（安全区内缩放）。
// 用法：node scripts/build-icons.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { LAZY_SETS, LAZY_COLORS } from '../src/lesson/sprites.js';

// ---------- 零依赖 PNG 编码 ----------
function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
  }
  let crc = -1;
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xff];
  return (crc ^ -1) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32LE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32LE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0; // filter: none
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- 像素矩阵 → RGBA ----------
function hexToRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

// 懒惰怪阶段3（戴头带毕业形态）——图标即作品主角的高光时刻
const SPRITE = LAZY_SETS[3].idle;
const COLORS = LAZY_COLORS;
const BG = [21, 23, 38]; // #151726 夜色底

function renderIcon(size, paddingRatio = 0) {
  const rgba = Buffer.alloc(size * size * 4);
  // 背景填充（夜色 + 居中暖光的简单近似：中心略亮）
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - size / 2) / size;
      const dy = (y - size / 2) / size;
      const glow = Math.max(0, 1 - Math.hypot(dx, dy) * 1.9) * 30;
      const i = (y * size + x) * 4;
      rgba[i] = Math.min(255, BG[0] + glow * 2.2);
      rgba[i + 1] = Math.min(255, BG[1] + glow * 1.7);
      rgba[i + 2] = Math.min(255, BG[2] + glow * 0.8);
      rgba[i + 3] = 255;
    }
  }
  const spriteH = SPRITE.length;
  const spriteW = Math.max(...SPRITE.map((r) => r.length));
  const scale = (size * (1 - paddingRatio * 2)) / Math.max(spriteW, spriteH);
  const ox = (size - spriteW * scale) / 2;
  const oy = (size - spriteH * scale) / 2;
  for (let r = 0; r < spriteH; r++) {
    for (let c = 0; c < SPRITE[r].length; c++) {
      const color = COLORS[SPRITE[r][c]];
      if (!color) continue;
      const [cr, cg, cb] = hexToRgb(color);
      const x0 = Math.floor(ox + c * scale);
      const y0 = Math.floor(oy + r * scale);
      const x1 = Math.ceil(ox + (c + 1) * scale);
      const y1 = Math.ceil(oy + (r + 1) * scale);
      for (let y = y0; y < y1 && y < size; y++) {
        for (let x = x0; x < x1 && x < size; x++) {
          if (x < 0 || y < 0) continue;
          const i = (y * size + x) * 4;
          rgba[i] = cr; rgba[i + 1] = cg; rgba[i + 2] = cb; rgba[i + 3] = 255;
        }
      }
    }
  }
  return rgba;
}

mkdirSync('icons', { recursive: true });
for (const size of [192, 512]) {
  writeFileSync(`icons/icon-${size}.png`, encodePng(size, size, renderIcon(size, 0.06)));
  console.log(`icons/icon-${size}.png 生成`);
}
// maskable：安全区 80%，怪物缩到中心
writeFileSync('icons/maskable-512.png', encodePng(512, 512, renderIcon(512, 0.22)));
console.log('icons/maskable-512.png 生成');
