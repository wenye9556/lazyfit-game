// 诊断：手指输入链路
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
await new Promise((r) => setTimeout(r, 1800));

await evaluate('document.querySelector("[data-mode=\\"finger\\"]").click()');
await evaluate('document.querySelector("#start").click()');
// 等到真正进入第一组 set 阶段
for (let i = 0; i < 60; i++) {
  const inSet = await evaluate('window.__lz && window.__lz.phaseType === "set"');
  if (inSet) break;
  await new Promise((r) => setTimeout(r, 250));
}
console.log('lz:', JSON.stringify(await evaluate('window.__lz ? {s:window.__lz.screen,p:window.__lz.phaseType,si:window.__lz.setIndex,reps:window.__lz.reps,mode:window.__lz.mode,lesson:window.__lz.lessonId} : null')));
console.log('dispatching 5x s keydown...');
for (let i = 0; i < 5; i++) {
  await evaluate('window.dispatchEvent(new KeyboardEvent("keydown",{key:"s",bubbles:true}))');
  await new Promise((r) => setTimeout(r, 150));
}
console.log('lz after keys:', JSON.stringify(await evaluate('window.__lz ? {reps:window.__lz.reps, p:window.__lz.phaseType} : null')));
console.log('kind probe:', JSON.stringify(await evaluate('(function(){const s=window.__lz; return {phase:s?.phaseType, setIndex:s?.setIndex}})()')));
socket.close();
