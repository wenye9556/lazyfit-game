// 像素精灵与离屏缓存：避免每帧逐像素 fillRect。
export const COACH_IDLE = [
  '................', '....11111111....', '...1222222221...', '...1222222221...',
  '...1242222421...', '...1222222221...', '...1223333221...', '....12222221....',
  '...1333333331...', '..133333333331..', '..133333333331..', '..133333333331..',
  '...1333333331...', '...1333333331...', '....11....11....', '....11....11....',
];

const DEFAULT_COLORS = { 1: '#1A1F33', 2: '#FFD9B8', 3: '#FF7A45', 4: '#10131F' };
const cache = new Map();

export function drawSprite(ctx, sprite, x, y, scale, colors = DEFAULT_COLORS) {
  for (let row = 0; row < sprite.length; row++) {
    for (let col = 0; col < sprite[row].length; col++) {
      const color = colors[sprite[row][col]];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(x + col * scale), Math.round(y + row * scale), Math.ceil(scale), Math.ceil(scale));
      }
    }
  }
}

export function drawSpriteCached(ctx, sprite, x, y, scale, colors = DEFAULT_COLORS, key = '', opts = null) {
  if (typeof document === 'undefined') {
    drawSprite(ctx, sprite, x, y, scale, colors);
    return;
  }
  const cacheKey = `${key}:${scale}:${Object.values(colors).join(',')}`;
  let image = cache.get(cacheKey);
  if (image === undefined) {
    try {
      image = document.createElement('canvas');
      image.width = Math.ceil(Math.max(...sprite.map((row) => row.length)) * scale);
      image.height = Math.ceil(sprite.length * scale);
      drawSprite(image.getContext('2d'), sprite, 0, 0, scale, colors);
      cache.set(cacheKey, image);
    } catch {
      // 小游戏离屏画布不可用时退回逐像素绘制，保证游戏可玩。
      image = null;
      cache.set(cacheKey, null);
    }
  }
  if (!image) {
    drawSprite(ctx, sprite, x, y, scale, colors);
    return;
  }
  // 挤压拉伸（可选）：锚点在精灵底部中心——深蹲压缩时脚不离开地面
  if (opts && (opts.sx !== 1 || opts.sy !== 1)) {
    const sx = opts.sx ?? 1;
    const sy = opts.sy ?? 1;
    const w = image.width * sx;
    const h = image.height * sy;
    const dx = x + (image.width - w) / 2;
    const dy = y + (image.height - h); // 底部对齐
    ctx.drawImage(image, Math.round(dx), Math.round(dy), Math.round(w), Math.round(h));
    return;
  }
  ctx.drawImage(image, Math.round(x), Math.round(y));
}
