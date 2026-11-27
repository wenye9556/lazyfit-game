// 环境探针：rAF / setTimeout / visibility 在这个 headless 实例里到底什么状态
const pages = await (await fetch('http://127.0.0.1:9222/json')).json();
console.log('pages:', pages.filter((p) => p.type === 'page').map((p) => `${p.url.slice(0, 60)} [${p.id.slice(0, 8)}]`).join('\n'));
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

const blank = pages.find((p) => p.type === 'page' && p.url === 'about:blank');
console.log('testing on the 4173 tab directly');
console.log('visibilityState:', await evaluate('document.visibilityState'));
console.log('hasFocus:', await evaluate('document.hasFocus()'));
console.log('timeout fires:', await evaluate('new Promise((res)=>{const t0=performance.now();setTimeout(()=>res("yes after "+Math.round(performance.now()-t0)+"ms"),300);setTimeout(()=>res("NO-300ms-timeout"),2000)})'));
console.log('raf fires:', await evaluate('new Promise((res)=>{const t0=performance.now();requestAnimationFrame(()=>res("yes after "+Math.round(performance.now()-t0)+"ms"));setTimeout(()=>res("NO-raf"),2000)})'));
console.log('perf time live:', await evaluate('performance.now()'));
await new Promise((r) => setTimeout(r, 500));
console.log('perf time +500ms:', await evaluate('performance.now()'));
socket.close();
