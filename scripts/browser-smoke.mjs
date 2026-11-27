// 零依赖浏览器冒烟验收。先启动静态服务器与远程调试 Chrome：
// chrome.exe --headless=new --remote-debugging-port=9222 --window-size=540,960 http://localhost:4173/
import { writeFile } from 'node:fs/promises';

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
async function assertScreen(screen) {
  const actual = await evaluate('document.querySelector("#stage").dataset.screen');
  if (actual !== screen) throw new Error(`期望 ${screen}，实际 ${actual}`);
}

await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 540, height: 960, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: 'http://localhost:4173/' });
await wait(1200);
await assertScreen('home');
await shot('final-home');
await click('[data-mode="motion"]');
await click('#start');
await wait(2300);
await assertScreen('preflight');
await click('#preflight-guided');
await wait(1000);
await assertScreen('playing');
await click('#pause');
await click('#pause-home');

await click('#start');
await wait(4400);
await assertScreen('playing');
await shot('final-training');
await click('#confirm');
await wait(8700);
await click('#confirm');
await wait(8700);
await click('#confirm');
await wait(4800);
await assertScreen('report');
await shot('final-report');

await click('#report-home');
await click('[data-lesson="1-3"]');
await click('[data-body="seated"]');
const caption = await evaluate('document.querySelector("#mode-caption").textContent');
if (!caption.includes('完成本组')) throw new Error('坐姿模式没有回退到自主跟练');
await click('[data-body="standing"]');
await click('[data-mode="finger"]');
await click('#start');
await wait(4300);
for (let i = 0; i < 5; i++) {
  await evaluate('window.dispatchEvent(new KeyboardEvent("keydown",{key:"s",bubbles:true}))');
  await wait(100);
}
await wait(1000);
await click('#pause');
await assertScreen('paused');
await click('#resume');
await assertScreen('countdown');
await wait(3300);
await assertScreen('playing');
await evaluate('document.querySelector("#stop").dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,pointerId:1}))');
await wait(720);
await evaluate('document.querySelector("#stop").dispatchEvent(new PointerEvent("pointerup",{bubbles:true,pointerId:1}))');
await wait(200);
await assertScreen('report');
const saved = await evaluate('Boolean(localStorage.getItem("lazyfit.memory.v2"))');
if (!saved) throw new Error('本地训练记忆未保存');

await cdp('Page.navigate', { url: 'http://localhost:4173/motion-test.html' });
await wait(700);
const diagnosticReady = await evaluate('Boolean(document.querySelector("#import") && document.querySelector("#replay"))');
if (!diagnosticReady) throw new Error('传感器诊断页未完整加载');

const result = { passed: errors.length === 0, errors, checks: ['首页', '真实动作不可用回退', '三课选择', '引导三组到报告', '坐姿引导回退', '手指输入', '暂停与3秒恢复', '按住停止', '本地存档', '传感器诊断页'] };
await writeFile(new URL('../.screenshots/smoke-result.json', import.meta.url), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
socket.close();
if (errors.length) process.exitCode = 1;
