// 终极诊断：导航前注入错误捕获 + 缓存探测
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
const evaluate = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r?.exceptionDetails) return 'EVAL-ERR: ' + JSON.stringify(r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 400);
  return r?.result?.value;
};

await cdp('Page.enable');
await cdp('Runtime.enable');
// 导航前注入：捕获一切错误（含模块评估错误）
await cdp('Page.addScriptToEvaluateOnNewDocument', {
  source: `window.__errs = [];
    window.addEventListener('error', (e) => window.__errs.push('error: ' + e.message + ' @' + (e.filename||'') + ':' + (e.lineno||'')));
    window.addEventListener('unhandledrejection', (e) => window.__errs.push('rejection: ' + (e.reason && (e.reason.message || e.reason))));`,
});
await cdp('Page.navigate', { url: 'http://localhost:4173/?cb=' + Date.now() });
await new Promise((r) => setTimeout(r, 2500));

console.log('window.__errs:', JSON.stringify(await evaluate('JSON.stringify(window.__errs || "no-capture")')));
console.log('typeof __lz:', await evaluate('typeof window.__lz'));
console.log('fetched main has __lz:', await evaluate('fetch("./src/lesson/main.js").then(r=>r.text()).then(t=>t.includes("__lz"))'));
console.log('fetched main tail:', await evaluate('fetch("./src/lesson/main.js").then(r=>r.text()).then(t=>t.slice(-200).replace(/\\n/g," | "))'));
socket.close();
