# 动起来！懒惰怪

一款零依赖、竖屏、像素风的一分钟健身游戏。你带阿辰完成三次课，也带那句“算了吧”一起动起来。

## 现在可以玩什么

- **完整三课**：敢动 → 不用标准 → 我也能开始（毕业课）。
- **三种输入**：真实动作、自主跟练、安静跟拍。
- **三种活动方式**：站立、低冲击、坐姿。
- 呼吸引导、暂停恢复、提前结束、本地课程进度、教练记忆台词。
- 懒惰怪三阶段像素动画（第 1 课趴在阿辰肩上）与毕业转变、原创程序化音乐、PNG 分享卡。
- 真实模式下训练屏有**身体信号波形**：信号翻动 → 计数 +1 → 懒惰怪跟练，三联因果可视化。
- 独立传感器真机诊断页：录制、导入、回放和扰动测试。
- 墙钟驱动时间轴：后台节流/低帧率设备训练节奏不失真；rAF 异常时自动补帧。

## 运行

无需安装依赖或构建。

```powershell
python -m http.server 4173
```

打开：

- 游戏：`http://localhost:4173/`
- 传感器测试：`http://localhost:4173/motion-test.html`

ES Modules 不能通过双击 `file://` 运行。真实动作在手机上需要 **HTTPS**，可使用 GitHub Pages 部署版。

## 输入说明

| 模式 | 操作 | 数据含义 |
|---|---|---|
| 自主跟练 | 跟着声音/画面做；可点“完成本组” | 自我记录，不声称传感器计数 |
| 真实动作（实验） | 手机握胸前，完成静止与预备校准 | 实验功能：计数可能有误差；引导补足会单列 |
| 安静跟拍 | 深蹲下滑；踏步左右点击或 A/D | 跟拍成绩，不冒充真实训练 |

> 真实动作为什么标"实验"：初轮真机测试中计数存在系统性误差（未校准场景下 16 次深蹲数出 10 次）。
> 按项目纪律，检测参数已冻结，主路径使用自主跟练/安静跟拍——它们与真实模式共享完全相同的
> 三课故事、音乐、懒惰怪转变和毕业报告，作品完整性不受检测精度影响。详见 DESIGN.md §11。

通用：

- `Space`：开始/暂停/进入恢复倒数；
- `Esc`：暂停；
- 停止：鼠标/触摸按住按钮 0.6 秒；键盘聚焦后按住 Enter/Space 同样有效；
- 切后台自动冻结，返回后 3-2-1；rAF 补帧不会增殖额外主循环；
- 首页分组标签、焦点管理和校准进度条支持键盘/读屏；
- 低冲击和坐姿不套用站立传感器阈值。

## 测试

```powershell
node --test
```

当前基线：**47/47 通过**。其中 39 项覆盖当前作品，8 项属于 `legacy/` 冻结原型的历史回归。

浏览器自动验收需要静态服务器和远程调试 Chrome（12 项流程）：

```powershell
& "C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --remote-debugging-port=9222 --user-data-dir=".screenshots\chrome-profile" --window-size=540,960 "http://localhost:4173/"
node scripts/browser-smoke.mjs
```

脚本输出截图与 `.screenshots/smoke-result.json`。发布前另运行 `node scripts/release-check.mjs`，检查模块、HTML 资源、远程运行时依赖和交付文档。真机清单见 [TESTING.md](TESTING.md)。

## 部署

把整个目录作为静态站点发布，入口为 `index.html`，无需构建。GitHub Pages 选择当前发布分支的根目录即可。

`scripts/push-api.mjs` 是网络阻断时的可选后备，需要已登录的 GitHub CLI：

```powershell
node scripts/push-api.mjs "feat: complete three-lesson release"
```

它包含未跟踪但未忽略的新文件，且不允许强制覆盖远端分支。正常环境优先使用标准 `git push`。

## 目录

```text
index.html / motion-test.html
src/core/         检测与校准协调
src/platform/     DeviceMotion 生命周期
src/lesson/       三课、状态机、故事、音频、输入、场景
src/render/       像素绘制缓存
tests/            Node 测试
scripts/          浏览器验收与部署后备
legacy/           冻结旧原型，不再维护
```

## 诚实限制

- 加速度计只能估计运动信号，**不能判断膝盖、背部、蹲深或标准姿势**。
- 合成物理测试通过不等于手机真机通过；发布前按 `TESTING.md` 验收。
- 不计算真实卡路里，不提供医疗、健康或姿势建议。
- 传感器数据本地处理；原始记录仅在用户主动下载时导出。
- 语音提示使用系统 Web Speech，可关闭；严格离线场景请关闭语音。

## 安全与版权

疼痛、头晕或气短时立即停止。默认无跳跃、无器械；建议握稳手机并使用挂绳。

音乐、美术和界面均为代码生成/原创；无第三方音频、图片或字体文件。详见 [CREDITS.md](CREDITS.md)。旧版返工证据保留在 `legacy/`，不再作为开发基础。
