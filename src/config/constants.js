// 全局常量：所有坐标都基于 540×960 的逻辑画布

export const CANVAS_W = 540;
export const CANVAS_H = 960;

// 三条轨道整体居中，两侧各留 60px，不接收输入
export const PLAYFIELD_X = 60;
export const LANE_W = 140;
export const LANE_COUNT = 3;
export const PLAYFIELD_W = LANE_W * LANE_COUNT;

// 判定线与操作带
export const HIT_LINE_Y = 749;
export const BAND_TOP = 749;
export const BAND_BOTTOM = 960;
// 滑动起手点不能太靠下，避开系统回主屏手势
export const SWIPE_ORIGIN_MAX_Y = 900;

export const NOTE_W = 116;
export const NOTE_H = 36;

// 节拍与下落
// 手指模式的测试谱面用 120 BPM；真实课程用 lessonData 的 100 BPM
export const BPM = 120;
export const BEAT_MS = 60000 / BPM;
export const APPROACH_MS = 1500;

// 手势阈值
export const SWIPE_THRESHOLD = 36;
export const GHOST_MS = 200;

// 判定窗口
export const TAP_WINDOWS = { perfect: 60, good: 120, autoMiss: 120, ghost: 200 };
export const SWIPE_WINDOWS = { perfect: 80, good: 150, autoMiss: 150, ghost: 200 };

// 测试谱面长度
export const TEST_CHART_BEATS = 48;
