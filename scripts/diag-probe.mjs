// 诊断：探测 main.js 模块执行进度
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
await cdp('Page.navigate', { url: 'http://localhost:4173/?cb=' + Date.now() });
await new Promise((r) => setTimeout(r, 2200));

console.log('typeof __lz:', await evaluate('typeof window.__lz'));
console.log('raf alive:', await evaluate('new Promise((res)=>{let n=0;const tick=()=>{n++;if(n>3)res("raf-ok");else requestAnimationFrame(tick)};requestAnimationFrame(tick);setTimeout(()=>res("raf-dead"),1200)})'));
console.log('canvas size:', await evaluate('document.querySelector("#game").width'));
console.log('start btn text:', await evaluate('document.querySelector("#start").textContent'));
console.log('module count:', await evaluate('performance.getEntriesByType("resource").filter(r=>r.name.includes("main.js")).length'));
console.log('has chrome cache disable needed?');
socket.close();
