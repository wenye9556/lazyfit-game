// 诊断：start 后状态机行为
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
const evaluate = async (expr) => (await cdp('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }))?.result?.value;

await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Page.navigate', { url: 'http://localhost:4173/' });
await new Promise((r) => setTimeout(r, 1500));
console.log('screen0:', await evaluate('document.querySelector("#stage").dataset.screen'));
console.log('lz type:', typeof await evaluate('window.__lz'));
console.log('lz:', JSON.stringify(await evaluate('window.__lz ? {screen:window.__lz.screen, phaseType:window.__lz.phaseType, setIndex:window.__lz.setIndex} : null')));
await evaluate('document.querySelector("#start").click()');
await new Promise((r) => setTimeout(r, 1200));
console.log('after start screen:', await evaluate('document.querySelector("#stage").dataset.screen'));
console.log('after start lz:', JSON.stringify(await evaluate('window.__lz ? {screen:window.__lz.screen, phaseType:window.__lz.phaseType, setIndex:window.__lz.setIndex, reps:window.__lz.reps} : null')));
await new Promise((r) => setTimeout(r, 4000));
console.log('after 5s lz:', JSON.stringify(await evaluate('window.__lz ? {screen:window.__lz.screen, phaseType:window.__lz.phaseType, setIndex:window.__lz.setIndex, reps:window.__lz.reps} : null')));
socket.close();
