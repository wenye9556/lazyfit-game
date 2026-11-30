// PWA 实况探测：SW 注册状态 + manifest 可达性 + 图标解码。
// 用法：node scripts/check-pwa.mjs（需要 9222 调试 Chrome 与 4173 静态服务器）
const pages = await (await fetch('http://127.0.0.1:9222/json')).json();
const page = pages.find((p) => p.type === 'page' && p.url.includes('localhost:4173'));
if (!page) throw new Error('没有找到 localhost:4173 页面');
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
const evaluate = async (expression) => {
  const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  return r?.result?.value;
};

const sw = await evaluate('navigator.serviceWorker.getRegistrations().then(rs => rs.length ? rs[0].active.state + " @ " + rs[0].scope : "none")');
console.log('SW 注册:', sw);
const manifest = await evaluate('fetch("./manifest.webmanifest").then(r => r.ok ? "OK" : "FAIL")');
console.log('manifest:', manifest);
const swjs = await evaluate('fetch("./sw.js").then(r => r.ok ? "OK" : "FAIL")');
console.log('sw.js:', swjs);
const icon = await evaluate('fetch("./icons/icon-192.png").then(r => r.ok && r.headers.get("content-length") !== "0" ? "OK" : "FAIL")');
console.log('icon-192:', icon);
const cached = await evaluate('caches.keys().then(ks => ks.join(",") || "none")');
console.log('缓存仓库:', cached);
socket.close();
