// 诊断：start 后状态机逐步状态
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
  if (r?.exceptionDetails) return 'EVAL-ERR: ' + JSON.stringify(r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 300);
  return r?.result?.value;
};

await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Network.enable');
await cdp('Network.setCacheDisabled', { cacheDisabled: true });
await cdp('Page.navigate', { url: 'http://localhost:4173/?cb=' + Date.now() });
await new Promise((r) => setTimeout(r, 2000));

console.log('lz0:', JSON.stringify(await evaluate('window.__lz ? {s:window.__lz.screen, p:window.__lz.phaseType} : "no-lz"')));
await evaluate('document.querySelector("#start").click()');
for (const ms of [800, 1500, 3000, 5000]) {
  await new Promise((r) => setTimeout(r, ms === 800 ? 800 : ms - (ms === 1500 ? 800 : ms === 3000 ? 1500 : 3000)));
  console.log(`t+${ms}:`, JSON.stringify(await evaluate('window.__lz ? {s:window.__lz.screen, p:window.__lz.phaseType, si:window.__lz.setIndex, reps:window.__lz.reps} : "no-lz"')));
}
socket.close();
