// GitHub Data API 推送通道（git 协议被网络阻断时的后备方案）
// 原理：REST API（api.github.com）与 git smart-http 走不同路径，
// 本机环境 git 协议被 RST 注入但 REST 畅通，故用 blobs/trees/commits/refs
// 四级 API 手工重建一次完整提交。全量快照式推送（仓库小，成本可忽略）。
//
// 用法：node scripts/push-api.mjs "commit message"

import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const REPO = 'wenye9556/lazyfit-game';
const BRANCH = 'main';

function ghApi(endpoint, method = 'GET', body = null) {
  const args = ['api', endpoint, '--method', method];
  const input = body ? JSON.stringify(body) : null;
  const result = execSync(
    `gh ${args.join(' ')}` + (input ? ' --input -' : ''),
    { input: input ?? undefined, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  );
  return JSON.parse(result);
}

const message = process.argv[2] || `deploy snapshot ${new Date().toISOString()}`;

// 1. 枚举已跟踪与未跟踪文件（自动排除 .gitignore；新文件不会静默漏传）
const files = [...new Set(execSync('git ls-files -co --exclude-standard', { encoding: 'utf8' })
  .split('\n')
  .map((line) => line.trim())
  .filter(Boolean))];

console.log(`[push-api] ${files.length} 个待上传文件`);

// 2. 逐个创建 blob
const entries = [];
for (const file of files) {
  const content = readFileSync(file);
  const blob = ghApi(`repos/${REPO}/git/blobs`, 'POST', {
    content: content.toString('base64'),
    encoding: 'base64',
  });
  entries.push({ path: file.replace(/\\/g, '/'), mode: '100644', type: 'blob', sha: blob.sha });
}
console.log(`[push-api] blobs 完成`);

// 3. 创建 tree（全量快照）
const tree = ghApi(`repos/${REPO}/git/trees`, 'POST', { tree: entries });

// 4. 找父提交（如果远端已有分支）
let parents = [];
try {
  const ref = ghApi(`repos/${REPO}/git/ref/heads/${BRANCH}`);
  parents = [ref.object.sha];
} catch {
  console.log('[push-api] 远端无 master，创建初始提交');
}

// 5. 创建 commit
const commit = ghApi(`repos/${REPO}/git/commits`, 'POST', {
  message,
  tree: tree.sha,
  parents,
});

// 6. 更新/创建 ref
if (parents.length) {
  ghApi(`repos/${REPO}/git/refs/heads/${BRANCH}`, 'PATCH', { sha: commit.sha, force: false });
} else {
  ghApi(`repos/${REPO}/git/refs`, 'POST', { ref: `refs/heads/${BRANCH}`, sha: commit.sha });
}

console.log(`[push-api] 推送完成: ${commit.sha.slice(0, 7)} ${message}`);
console.log(`[push-api] https://github.com/${REPO}/commit/${commit.sha}`);
