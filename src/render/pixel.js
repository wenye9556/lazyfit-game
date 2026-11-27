// 16×16 像素教练，用字符串矩阵定义
// 1=描边 2=肤色 3=衣服 4=眼睛

export const COACH_IDLE = [
  '................',
  '....11111111....',
  '...1222222221...',
  '...1222222221...',
  '...1242222421...',
  '...1222222221...',
  '...1223333221...',
  '....12222221....',
  '...1333333331...',
  '..133333333331..',
  '..133333333331..',
  '..133333333331..',
  '...1333333331...',
  '...1333333331...',
  '....11....11....',
  '....11....11....',
];

const SPRITE_COLORS = {
  1: '#1A1F33',
  2: '#FFD9B8',
  3: '#FF7A45',
  4: '#10131F',
};

export function drawSprite(ctx, sprite, x, y, scale, colors = SPRITE_COLORS) {
  for (let row = 0; row < sprite.length; row++) {
    const line = sprite[row];
    for (let col = 0; col < line.length; col++) {
      const color = colors[line[col]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x + col * scale, y + row * scale, scale, scale);
    }
  }
}
