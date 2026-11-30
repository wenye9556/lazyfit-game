// 把 src/minigame/main.js 打包成抖音小游戏单文件入口 douyin/game.js。
// 使用 npx esbuild（只进 npm 缓存，不向项目引入 node_modules）。
import { execSync } from 'node:child_process';

execSync(
  'npx --yes esbuild src/minigame/main.js --bundle --format=iife --platform=browser --target=es2019 --legal-comments=none --outfile=douyin/game.js',
  { stdio: 'inherit' },
);
console.log('[douyin] 已生成 douyin/game.js');
