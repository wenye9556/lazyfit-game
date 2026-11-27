// 诊断：键盘事件到底到没到 window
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
await new Promise((r) => setTimeout(r, 1500));

await evaluate('window.__keylog = []; window.addEventListener("keydown", (e) => window.__keylog.push(e.key + "/" + e.code), true)');
await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 's', code: 'KeyS', windowsVirtualKeyCode: 83 });
await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 's', code: 'KeyS', windowsVirtualKeyCode: 83 });
await cdp('Input.dispatchKeyEvent', { type: 'char', text: 's', key: 's', code: 'KeyS' });
await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 's', code: 'KeyS', windowsVirtualKeyCode: 83 });
await new Promise((r) => setTimeout(r, 400));
console.log('keylog:', JSON.stringify(await evaluate('window.__keylog')));

// 对照：evaluate 直接派发合成事件
await evaluate('window.dispatchEvent(new KeyboardEvent("keydown",{key:"x",bubbles:true}))');
await new Promise((r) => setTimeout(r, 200));
console.log('keylog after synthetic:', JSON.stringify(await evaluate('window.__keylog')));
socket.close();
