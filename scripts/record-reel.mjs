// reel 录屏管线：CDP screencast 录制完整一课 → ffmpeg 合成 mp4
// 前置：静态服务器 4173 + 调试 Chrome 9222（与 browser-smoke 相同）
// 用法：node scripts/record-reel.mjs [输出.mp4] [--fps 12]

import { writeFile, mkdir, rm } from 'node:fs/promises';
import { execSync } from 'node:child_process';

const OUT = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'renders/reel-lesson.mp4';
const FPS = 12;
const FRAMES_DIR = '.screenshots/reel-frames';

const pages = await (await fetch('http://127.0.0.1:9222/json')).json();
const page = pages.find((p) => p.type === 'page' && p.url.includes('localhost:4173'));
if (!page) throw new Error('没有找到 localhost:4173 页面，先启动静态服务器和调试 Chrome');
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => { socket.onopen = r; });
let serial = 0;
const pending = new Map();
const frameData = [];
socket.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.id && pending.has(m.id)) {
    const { resolve, reject } = pending.get(m.id);
    pending.delete(m.id);
    if (m.error) reject(new Error(m.error.message));
    else resolve(m.result);
    return;
  }
  if (m.method === 'Page.screencastFrame') {
    frameData.push({ data: m.params.data, ts: m.params.metadata.timestamp });
    // 必须 ack，否则 Chrome 停止发帧
    cdp('Page.screencastFrameAck', { sessionId: m.params.sessionId }).catch(() => {});
  }
};
const cdp = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++serial;
  pending.set(id, { resolve, reject });
  try { socket.send(JSON.stringify({ id, method, params })); } catch (e) { reject(e); }
});
const evaluate = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  return r?.result?.value;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Network.enable');
await cdp('Network.setCacheDisabled', { cacheDisabled: true });
await cdp('Emulation.setDeviceMetricsOverride', { width: 540, height: 960, deviceScaleFactor: 1, mobile: false });

console.log('[reel] 启动 reel 模式…');
await cdp('Page.navigate', { url: 'http://localhost:4173/?reel=1&cb=' + Date.now() });
await wait(1500);

// 等待课程真正开始再开录（避免录到首页）
for (let i = 0; i < 40; i++) {
  const playing = await evaluate('window.__lz && window.__lz.screen === "playing"');
  if (playing) break;
  await wait(250);
}

console.log('[reel] 课程开始，录制中…');
await cdp('Page.startScreencast', { format: 'png', everyNthFrame: 5, maxWidth: 540, maxHeight: 960 });

// 等待报告页出现（课程结束）
let reportAt = 0;
for (let i = 0; i < 400; i++) {
  const lz = await evaluate('window.__lz ? {s: window.__lz.screen, fin: window.__lz.finished} : null');
  if (lz?.s === 'report') { reportAt = Date.now(); break; }
  await wait(400);
}
if (!reportAt) throw new Error('录制超时：课程没有进入报告页');
// 报告页多停留 4 秒作为结尾画面
await wait(4000);
await cdp('Page.stopScreencast').catch(() => {});
console.log(`[reel] 录制结束，共 ${frameData.length} 帧`);

// 落盘帧序列
await rm(FRAMES_DIR, { recursive: true, force: true });
await mkdir(FRAMES_DIR, { recursive: true });
for (let i = 0; i < frameData.length; i++) {
  await writeFile(`${FRAMES_DIR}/f${String(i).padStart(5, '0')}.png`, Buffer.from(frameData[i].data, 'base64'));
}

// ffmpeg 合成
await mkdir('renders', { recursive: true });
try {
  execSync(
    `ffmpeg -y -framerate ${FPS} -i "${FRAMES_DIR}/f%05d.png" -c:v libx264 -pix_fmt yuv420p -crf 21 -movflags +faststart "${OUT}"`,
    { stdio: 'pipe' },
  );
  console.log(`[reel] 视频已生成: ${OUT}`);
} catch (e) {
  console.log('[reel] ffmpeg 合成失败，帧序列保留在 ' + FRAMES_DIR + '，可手工合成');
  console.log(e.message.slice(0, 200));
}
socket.close();
