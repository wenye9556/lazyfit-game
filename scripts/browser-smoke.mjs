// 零依赖浏览器冒烟验收。先启动静态服务器与远程调试 Chrome：
// chrome.exe --headless=new --remote-debugging-port=9222 --window-size=540,960 http://localhost:4173/
import { writeFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const pages = await (await fetch('http://127.0.0.1:9222/json')).json();
const page = pages.find((item) => item.type === 'page' && item.url.includes('localhost:4173'));
if (!page) throw new Error('没有找到 http://localhost:4173/ 页面');
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let serial = 0;
const pending = new Map();
const errors = [];
process.on('uncaughtException', (error) => {
  console.error(JSON.stringify({ error: error.message, browserErrors: errors }, null, 2));
  socket.close();
  process.exit(1);
});
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message)); else resolve(message.result);
  }
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text);
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    errors.push(message.params.args.map((arg) => arg.value || arg.description).join(' '));
  }
};
function cdp(method, params = {}) {
  const id = ++serial;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function evaluate(expression) {
  const result = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
  return result.result.value;
}
async function click(selector) {
  await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
}
async function shot(name) {
  const result = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  await writeFile(new URL(`../.screenshots/${name}.png`, import.meta.url), Buffer.from(result.data, 'base64'));
}
async function assertScreen(screen, timeoutMs = 2800) {
  // 轮询而非死等：异步音频启动/渲染时序在无头环境不稳定
  const deadline = Date.now() + timeoutMs;
  let actual = '';
  while (Date.now() < deadline) {
    actual = await evaluate('document.querySelector("#stage").dataset.screen');
    if (actual === screen) return;
    await wait(120);
  }
  throw new Error(`期望 ${screen}，实际 ${actual}`);
}

async function lz() {
  return evaluate('window.__lz ? JSON.parse(JSON.stringify(window.__lz)) : null');
}

async function waitFor(predicateDesc, expression, timeoutMs = 12000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await evaluate(expression)) return;
    await wait(150);
  }
  const debug = await evaluate('({screen:document.querySelector("#stage")?.dataset.screen, debug:window.__lz || null, active:document.activeElement?.id})').catch(() => null);
  throw new Error(`等待超时: ${predicateDesc}; ${JSON.stringify(debug)}`);
}

// 引导模式完整跑完当前组（组进入 → 自动计数到目标 → setEnd）
async function completeGuidedSet(expectedSetIndex) {
  await waitFor(`进入第 ${expectedSetIndex} 组`, `window.__lz && window.__lz.phaseType === 'set' && window.__lz.setIndex === ${expectedSetIndex}`);
  await waitFor(`第 ${expectedSetIndex} 组结束`, `window.__lz && window.__lz.setIndex !== ${expectedSetIndex}`, 20000);
}

await cdp('Page.enable');
await cdp('Page.bringToFront');
await cdp('Runtime.enable');
await cdp('Network.enable');
// 静态服务器无缓存协商头，Chrome 会按 Last-Modified 启发式缓存旧模块——必须禁缓存
await cdp('Network.setCacheDisabled', { cacheDisabled: true });
await cdp('Emulation.setDeviceMetricsOverride', { width: 540, height: 960, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: 'http://localhost:4173/' });
await wait(1200);
await assertScreen('home');
await shot('final-home');
await click('[data-mode="motion"]');
await click('#start');
await assertScreen('preflight');
await click('#preflight-guided');
await assertScreen('playing');
await click('#pause');
await click('#pause-home');

await click('#start');
await waitFor('训练进入第一组', 'window.__lz && window.__lz.phaseType === "set"');
await shot('final-training');
await completeGuidedSet(0);
// 投稿证据矩阵：呼吸页、最后一组、转变演出三个关键画面
await waitFor('进入休息', 'window.__lz && window.__lz.phaseType === "rest"', 20000);
await shot('final-rest');
await completeGuidedSet(2);
await waitFor('进入最后一组', 'window.__lz && window.__lz.phaseType === "set" && window.__lz.setIndex === 4', 20000);
await shot('final-finalset');
await completeGuidedSet(4);
await waitFor('进入转变演出', 'window.__lz && window.__lz.phaseType === "transform"', 15000);
await shot('final-transform');
await assertScreen('report', 8000);
await shot('final-report');
const downloadDir = fileURLToPath(new URL('../.screenshots/', import.meta.url));
await cdp('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir });
await click('#share');
await wait(650);
const shareStat = await stat(new URL('../.screenshots/懒惰怪-1-1-训练卡.png', import.meta.url));
if (shareStat.size < 10000) throw new Error('分享卡 PNG 未正确生成');

await click('#report-home');
await click('[data-lesson="1-3"]');
await click('[data-body="seated"]');
const caption = await evaluate('document.querySelector("#mode-caption").textContent');
if (!caption.includes('完成本组')) throw new Error('坐姿模式没有回退到自主跟练');
await click('[data-body="standing"]');
await click('[data-mode="finger"]');
await click('#start');
await waitFor('手指模式进入第一组', 'window.__lz && window.__lz.phaseType === "set"');
// CDP 原生输入管道：合成的 new KeyboardEvent 不走浏览器分发逻辑，不触发监听
for (let i = 0; i < 5; i++) {
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 's', code: 'KeyS', windowsVirtualKeyCode: 83 });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 's', code: 'KeyS', windowsVirtualKeyCode: 83 });
  await wait(120);
}
// 5 次输入 = 深蹲目标完成，应记录一组并进入下一阶段；用完成数而非当前计数断言
const fingerState = await evaluate('window.__lz ? {done: window.__lz.setResults, reps: window.__lz.reps, phase: window.__lz.phaseType} : null');
if (!fingerState || fingerState.done < 1) throw new Error(`手指输入未计入: ${JSON.stringify(fingerState)}`);
await click('#pause');
await assertScreen('paused');
await click('#resume');
await assertScreen('countdown');
await assertScreen('playing', 4200);
await evaluate('document.querySelector("#stop").dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,pointerId:1}))');
await wait(720);
await evaluate('document.querySelector("#stop").dispatchEvent(new PointerEvent("pointerup",{bubbles:true,pointerId:1}))');
await wait(200);
await assertScreen('report');
const saved = await evaluate('Boolean(localStorage.getItem("lazyfit.memory.v2"))');
if (!saved) throw new Error('本地训练记忆未保存');

// 键盘长按也可保存部分报告，避免只支持 Pointer。
await click('#retry');
await waitFor('键盘停止测试进入第一组', 'window.__lz && window.__lz.phaseType === "set"');
await evaluate('document.querySelector("#stop").focus()');
await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
await wait(700);
await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
await assertScreen('report');

await cdp('Page.navigate', { url: 'http://localhost:4173/motion-test.html' });
await wait(700);
const diagnosticReady = await evaluate('Boolean(document.querySelector("#import") && document.querySelector("#replay"))');
if (!diagnosticReady) throw new Error('传感器诊断页未完整加载');

const result = { passed: errors.length === 0, errors, checks: ['首页', '真实动作不可用回退', '三课选择', '引导三组到报告', 'PNG分享卡导出', '坐姿引导回退', '手指输入', '暂停与3秒恢复', '按住停止', '键盘无障碍停止', '本地存档', '传感器诊断页'] };
await writeFile(new URL('../.screenshots/smoke-result.json', import.meta.url), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
socket.close();
if (errors.length) process.exitCode = 1;
