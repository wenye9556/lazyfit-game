// 发布前零依赖静态检查：本地模块、HTML 资源、远程运行时依赖与关键文档。
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const sourceFiles = readdirSync(resolve(root, 'src'), { recursive: true })
  .filter((file) => extname(file) === '.js')
  .map((file) => resolve(root, 'src', file));

for (const file of sourceFiles) {
  const source = readFileSync(file, 'utf8');
  const imports = source.matchAll(/(?:from\s*|import\s*\()\s*['"](\.[^'"]+)['"]/g);
  for (const match of imports) {
    const target = resolve(dirname(file), match[1]);
    if (!existsSync(target)) errors.push(`缺失模块: ${file} -> ${match[1]}`);
  }
}

for (const htmlName of ['index.html', 'motion-test.html']) {
  const file = resolve(root, htmlName);
  const source = readFileSync(file, 'utf8');
  for (const match of source.matchAll(/(?:src|href)="(\.\.?\/[^"#]+)"/g)) {
    if (!existsSync(resolve(root, match[1]))) errors.push(`${htmlName} 缺失资源: ${match[1]}`);
  }
  for (const match of source.matchAll(/from\s*['"](\.[^'"]+)['"]/g)) {
    if (!existsSync(resolve(root, match[1]))) errors.push(`${htmlName} 缺失模块: ${match[1]}`);
  }
}

for (const file of [...sourceFiles, resolve(root, 'index.html'), resolve(root, 'motion-test.html')]) {
  const source = readFileSync(file, 'utf8');
  if (/https?:\/\//.test(source)) errors.push(`运行时代码含远程 URL，请审查零依赖/隐私约束: ${file}`);
  if (/\b(?:eval|new Function)\s*\(/.test(source)) errors.push(`禁止动态执行字符串: ${file}`);
}

for (const doc of ['README.md', 'DESIGN.md', 'TESTING.md', 'CREDITS.md', 'SUBMISSION.md']) {
  if (!existsSync(resolve(root, doc))) errors.push(`缺失文档: ${doc}`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`release-check OK：${sourceFiles.length} 个源模块、2 个 HTML 入口、5 份交付文档；无远程运行时依赖。`);
