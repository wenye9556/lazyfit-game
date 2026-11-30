// 实时录屏：CDP screencast 按真实时间采样，再用课程墙钟校准成片时长；
// 音轨混入游戏原创曲 renders/lesson-1-1.wav。
// 前置：python -m http.server 4173 + 调试 Chrome 9222。
import { writeFile, mkdir, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const OUT = process.argv[2] || 'renders/reel-realtime.mp4';
const AUDIO = 'renders/lesson-1-1.wav';
const FRAMES_DIR = join(tmpdir(), `lazyfit-reel-${Date.now()}`);
const REPORT_HOLD_MS = 4000;

const pages = await (await fetch('http://127.0.0.1:9222/json')).json();
const page = pages.find((item) => item.type === 'page' && item.url.includes('localhost:4173'));
if (!page) throw new Error('没有找到 localhost:4173 页面');

const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let serial = 0;
const pending = new Map();
const frames = [];
const errors = [];

const cdp = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++serial;
  pending.set(id, { resolve, reject });
  try { socket.send(JSON.stringify({ id, method, params })); } catch (error) { reject(error); }
});
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message)); else resolve(message.result);
    return;
  }
  if (message.method === 'Page.screencastFrame') {
    frames.push({ data: message.params.data, ts: message.params.metadata.timestamp });
    cdp('Page.screencastFrameAck', { sessionId: message.params.sessionId }).catch(() => {});
  }
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text);
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    errors.push(message.params.args.map((arg) => arg.value || arg.description).join(' '));
  }
};
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const evaluate = async (expression) => {
  const result = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
  return result.result.value;
};

await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Network.enable');
await cdp('Network.setCacheDisabled', { cacheDisabled: true });
await cdp('Emulation.setDeviceMetricsOverride', { width: 540, height: 960, deviceScaleFactor: 1, mobile: false });

console.log('[reel] 打开录屏模式并等待课程开始…');
await cdp('Page.navigate', { url: `http://localhost:4173/?reel=1&cb=${Date.now()}` });
for (let i = 0; i < 60; i++) {
  const running = await evaluate('window.__lz && window.__lz.screen === "playing"');
  if (running) break;
  await wait(250);
}
const startElapsed = await evaluate('window.__lz ? window.__lz.elapsed : 0');
console.log(`[reel] 课程开始，开始录制（起始墙钟 ${Math.round(startElapsed)}ms）`);

await cdp('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 2, maxWidth: 540, maxHeight: 960 });

let reportSeenAt = 0;
for (let i = 0; i < 900; i++) {
  const snapshot = await evaluate('window.__lz ? { screen: window.__lz.screen, elapsed: window.__lz.elapsed } : null');
  if (snapshot?.screen === 'report') {
    reportSeenAt = Date.now();
    break;
  }
  await wait(250);
}
if (!reportSeenAt) throw new Error('录制超时：课程没有进入报告页');
const endElapsed = await evaluate('window.__lz ? window.__lz.elapsed : 0');
await wait(REPORT_HOLD_MS);
await cdp('Page.stopScreencast').catch(() => {});
console.log(`[reel] 录制结束：${frames.length} 帧；课程墙钟 ${Math.round(endElapsed - startElapsed)}ms`);

if (frames.length < 60) throw new Error(`帧数过少：${frames.length}`);
if (errors.length) {
  console.log('[reel] 浏览器错误：', errors.slice(0, 5));
  throw new Error('录制期间出现浏览器错误，已停止合成');
}

await rm(FRAMES_DIR, { recursive: true, force: true });
await mkdir(FRAMES_DIR, { recursive: true });
for (let i = 0; i < frames.length; i++) {
  await writeFile(join(FRAMES_DIR, `f${String(i).padStart(5, '0')}.jpg`), Buffer.from(frames[i].data, 'base64'));
}

const firstTs = frames[0].ts;
const lastTs = frames[frames.length - 1].ts;
const timestampDuration = Math.max(0.1, lastTs - firstTs);
const expectedDuration = Math.max(1, (endElapsed - startElapsed + REPORT_HOLD_MS) / 1000);
// screencast 时间戳在无头环境下可能被拉伸；以课程墙钟为准校准成片时长。
const targetDuration = Math.abs(timestampDuration - expectedDuration) / expectedDuration > 0.2
  ? expectedDuration
  : timestampDuration;
const fps = Math.min(60, Math.max(10, frames.length / targetDuration));
console.log(`[reel] 时间戳 ${timestampDuration.toFixed(1)}s / 墙钟目标 ${expectedDuration.toFixed(1)}s → ${fps.toFixed(2)}fps`);

execFileSync('ffmpeg', [
  '-y',
  '-framerate', fps.toFixed(3),
  '-i', join(FRAMES_DIR, 'f%05d.jpg'),
  '-i', AUDIO,
  '-map', '0:v:0',
  '-map', '1:a:0',
  '-c:v', 'libx264',
  '-pix_fmt', 'yuv420p',
  '-crf', '20',
  '-r', '30',
  '-c:a', 'aac',
  '-b:a', '128k',
  '-af', 'afade=t=out:st=56:d=2',
  '-movflags', '+faststart',
  OUT,
], { stdio: 'inherit' });

console.log(`[reel] 视频已生成：${OUT}`);
socket.close();
