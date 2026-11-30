// 抖音小游戏平台适配：在入口最早执行，把 tt 运行时补成现有模块认识的形状。
// 现有课程/会话/绘制/音频模块保持一份源码，浏览器与抖音小游戏共享。
export const isDouyin = typeof tt !== 'undefined';

export function bootstrapPlatform() {
  if (!isDouyin) return;
  const g = globalThis;
  if (!g.window) g.window = g;
  if (!g.performance) g.performance = { now: () => Date.now() };
  if (!g.navigator) g.navigator = {};
  if (!g.localStorage) {
    g.localStorage = {
      getItem(key) {
        try {
          const value = tt.getStorageSync(key);
          return value === '' || value == null ? null : value;
        } catch {
          return null;
        }
      },
      setItem(key, value) {
        try { tt.setStorageSync(key, value); } catch { /* 存储失败不阻塞游戏 */ }
      },
    };
  }
  if (!g.AudioContext && typeof tt.getAudioContext === 'function') {
    // 保持 `new AudioContext()` 的调用形状；实际返回抖音的音频上下文。
    g.AudioContext = function DouyinAudioContext() { return tt.getAudioContext(); };
  }
  // 像素缓存与分享卡会调用 document.createElement('canvas')。
  // 入口已创建上屏画布，这里返回的是离屏画布（抖音再次 createCanvas 即离屏）。
  if (!g.document) {
    g.document = {
      createElement(tag) {
        if (String(tag).toLowerCase() === 'canvas') return tt.createCanvas();
        return {};
      },
    };
  }
  // 小游戏没有 Web Speech；显式不提供 speechSynthesis，audio.say 会自动静默。
}
