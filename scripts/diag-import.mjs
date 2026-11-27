// 诊断：浏览器内动态导入 main.js 捕获真实错误
const pages = await (await fetch('http://127.0.0.1:9222/json')).json();
const page = pages.find((p) => p.type === 'page' && p.url.includes('localhost:4173'));
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => { socket.onopen = r; });
let serial = 0;
const pending = new Map();
socket.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
};
const cdp = (method, params = {}) => new Promise((resolve) => {
  const id = ++serial;
  pending.set(id, resolve);
  socket.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expr) => (await cdp('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }));

await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Page.navigate', { url: 'http://localhost:4173/' });
await new Promise((r) => setTimeout(r, 1800));

const result = await evaluate(`import('./src/lesson/main.js').then(() => 'IMPORTED').catch((e) => 'IMPORT-ERR: ' + e.message + ' | ' + (e.stack || '').split('\\n')[1])`);
console.log('dynamic import:', JSON.stringify(result.result?.value ?? result));

const scripts = await evaluate(`performance.getEntriesByType('resource').filter((r) => r.name.includes('lesson')).map((r) => r.name.split('/').pop() + ':' + r.responseStatus).join(', ')`);
console.log('loaded modules:', JSON.stringify(scripts.result?.value));

const manual = await evaluate(`fetch('./src/lesson/main.js').then((r) => r.status + ' ' + r.headers.get('content-type')).catch((e) => 'fetch-err ' + e.message)`);
console.log('fetch main.js:', JSON.stringify(manual.result?.value));
socket.close();
