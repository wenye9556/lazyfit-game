import { CANVAS_W, CANVAS_H } from '../config/constants.js';
import { drawSpriteCached } from '../render/pixel.js';
import { CUSTOMER_SETS, CUSTOMER_COLORS, LAZY_SETS, LAZY_COLORS, LAZY_EYES, COACH32, COACH_CHEER, COACH_COLORS } from './sprites.js';
import { MODE_LABELS } from './lessonData.js';
import { Particles } from '../render/particles.js';

// 粒子系统单例（固定容量，零逐帧分配）。由 main.js 事件驱动注入爆发，
// 这里负责 update/draw 与低密度的环境尘埃。
export const particles = new Particles(220);
let dustAccumulator = 0;

const FONT = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const C = {
  bg:'#151726', panel:'#24283F', floor:'#1D2033', line:'#373C57', text:'#FFF4DE', dim:'#B8BDD3',
  yellow:'#FFD166', green:'#63D6A4', cyan:'#6FCFDF', orange:'#FF8A5B', purple:'#B58AD9', darkPurple:'#76549A', red:'#E47A86',
};

function roundRect(ctx,x,y,w,h,r) {
  const radius=Math.max(0,Math.min(r,w/2,h/2));
  ctx.beginPath();
  ctx.moveTo(x+radius,y); ctx.arcTo(x+w,y,x+w,y+h,radius); ctx.arcTo(x+w,y+h,x,y+h,radius);
  ctx.arcTo(x,y+h,x,y,radius); ctx.arcTo(x,y,x+w,y,radius); ctx.closePath();
}

function text(ctx,value,x,y,size=20,color=C.text,weight='normal',align='center',maxWidth) {
  ctx.fillStyle=color; ctx.font=`${weight} ${size}px ${FONT}`; ctx.textAlign=align; ctx.textBaseline='middle';
  if (maxWidth) ctx.fillText(String(value),x,y,maxWidth); else ctx.fillText(String(value),x,y);
  ctx.textBaseline='alphabetic';
}

function wrapped(ctx,value,x,y,maxWidth,lineHeight,size=20,color=C.text,weight='normal') {
  ctx.font=`${weight} ${size}px ${FONT}`;
  const lines=[]; let line='';
  for (const char of String(value)) {
    if (ctx.measureText(line+char).width>maxWidth && line) { lines.push(line); line=char; } else line+=char;
  }
  if (line) lines.push(line);
  lines.slice(0,3).forEach((item,index)=>text(ctx,item,x,y+index*lineHeight,size,color,weight));
  return lines.length;
}

function background(ctx,now,reduced=false,beatPhase=0) {
  ctx.fillStyle=C.bg; ctx.fillRect(0,0,CANVAS_W,CANVAS_H);
  // 灯光随 100BPM 呼吸（v3：环境是活的）。beatPhase ∈ [0,1)，衰减包络让每拍
  // 亮一下再暗下去；reducedMotion 时退回静态中等亮度。
  const beatGlow = reduced ? 0.35 : 0.22 + 0.18 * Math.max(0, Math.cos(beatPhase * Math.PI * 2));
  const glow=ctx.createRadialGradient(270,180,20,270,180,380);
  glow.addColorStop(0,`rgba(255,209,102,${beatGlow})`); glow.addColorStop(1,'rgba(255,209,102,0)');
  ctx.fillStyle=glow; ctx.fillRect(0,0,CANVAS_W,610);
  ctx.fillStyle='#20243A'; roundRect(ctx,36,106,108,142,10); ctx.fill();
  ctx.fillStyle='#10182B'; roundRect(ctx,45,115,90,122,6); ctx.fill();
  ctx.fillStyle='rgba(111,207,223,.22)';
  for(let i=0;i<6;i++) { const px=55+(i*37)%70; const py=125+(i*43)%90; ctx.fillRect(px,py,3,3); }
  // 窗外一缕月光（v3：深夜街角的方向感）
  ctx.fillStyle='rgba(111,207,223,.07)';
  ctx.beginPath(); ctx.moveTo(48,118); ctx.lineTo(132,118); ctx.lineTo(210,318); ctx.lineTo(84,318); ctx.closePath(); ctx.fill();
  ctx.strokeStyle=C.line; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(90,115); ctx.lineTo(90,237); ctx.moveTo(45,176); ctx.lineTo(135,176); ctx.stroke();
  ctx.fillStyle=C.panel; roundRect(ctx,396,126,104,48,8); ctx.fill();
  text(ctx,'来',448,145,13,C.yellow,'bold'); text(ctx,'就 好',448,162,13,C.yellow,'bold');
  // 吊灯（v3）：画面顶部一盏暖灯，随节拍轻微明暗——这个健身房的"心跳"
  ctx.strokeStyle='#0D0F1A'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(270,0); ctx.lineTo(270,30); ctx.stroke();
  ctx.fillStyle='#1A1D30'; ctx.beginPath(); ctx.moveTo(246,30); ctx.lineTo(294,30); ctx.lineTo(284,52); ctx.lineTo(256,52); ctx.closePath(); ctx.fill();
  ctx.fillStyle=`rgba(255,209,102,${0.5 + beatGlow * 0.8})`;
  roundRect(ctx,262,52,16,7,3); ctx.fill();
  ctx.fillStyle=C.floor; ctx.fillRect(0,318,CANVAS_W,360);
  ctx.fillStyle=C.line; ctx.fillRect(0,318,CANVAS_W,4);
  ctx.strokeStyle='rgba(184,189,211,.10)'; ctx.lineWidth=2;
  for(let x=-80;x<640;x+=90){ctx.beginPath();ctx.moveTo(270,318);ctx.lineTo(x,600);ctx.stroke();}
  ctx.fillStyle='rgba(255,138,91,.08)'; roundRect(ctx,80,290,250,48,12); ctx.fill();
  ctx.fillStyle=C.panel; roundRect(ctx,438,248,56,70,8); ctx.fill();
  ctx.fillStyle=C.green; ctx.fillRect(464,232,5,22); ctx.fillRect(450,240,10,6); ctx.fillRect(474,238,10,6);
  if(!reduced) {
    const pulse=.4+.15*Math.sin(now/900); ctx.globalAlpha=pulse; ctx.fillStyle=C.yellow; ctx.fillRect(268,36,4,4); ctx.globalAlpha=1;
  }
}

// 角色姿态选择：返回 [帧矩阵, 帧键后缀]
function customerPose(kind, progress, phaseType) {
  if (phaseType === 'set') {
    if (kind === 'squat') {
      return progress > 0.12 && progress < 0.78
        ? [CUSTOMER_SETS.squatDown, 'squat']
        : [CUSTOMER_SETS.idle, 'idle'];
    }
    const step = Math.floor(progress * 2) % 2;
    return step === 0 ? [CUSTOMER_SETS.marchL, 'marchL'] : [CUSTOMER_SETS.marchR, 'marchR'];
  }
  return [CUSTOMER_SETS.idle, 'idle'];
}

function lazyPose(lazySet, kind, progress, phaseType, lazyStage) {
  if (lazyStage < 2 || phaseType !== 'set') return [lazySet.idle, 'idle'];
  if (kind === 'march' || kind === 'seated') {
    const step = Math.floor(progress * 2) % 2;
    return step === 0 ? [lazySet.marchL, 'marchL'] : [lazySet.marchR, 'marchR'];
  }
  return [lazySet.idle, 'idle'];
}

// 眼睛状态机（v3）：眨眼每 3.2–5.4s 一次、闭眼约 130ms；
// 视线：阶段1 偶尔偷看阿辰（右），收到动作反馈时看向玩家（左 = 屏幕方向）。
// 纯时间推导，无状态分配；reducedMotion 时禁用眨眼/视线（保持静态睁眼）。
function lazyEyeFrame(stage, now, repPulse, reduced) {
  const eyes = LAZY_EYES[stage];
  if (!eyes || reduced) return eyes?.center;
  // 眨眼：相位噪声周期，xorshift 风格的确定性抖动
  const cycle = 3800 + ((stage * 977) % 1600);
  const phase = now % cycle;
  if (phase < 130) return eyes.blink;
  // 偷看：阶段1 的懒惰怪每 6 秒瞄一眼阿辰（向右），停 700ms
  if (stage === 1 && (now % 6000) > 4900 && (now % 6000) < 5600) return eyes.lookR;
  // 动作反馈后的 900ms 它看向玩家方向（左 = 屏幕）——"你刚才那下，它看见了"
  if (repPulse) return eyes.lookL;
  return eyes.center;
}

function characters(ctx, state, now, report = false) {
  const session = state.session;
  const phase = session?.phase;
  const set = session?.currentSet;
  const stage = state.lesson?.lazyStage || 1;
  const lazySet = LAZY_SETS[Math.min(3, stage)] || LAZY_SETS[1];
  const reduced = state.reducedMotion;

  // ---- 布局：阿辰中左、懒惰怪、教练右侧 ----
  const cs = report ? 4.5 : 4.8;   // 阿辰比例（32px 矩阵 → 约 150px）
  const ks = report ? 3.2 : 3.6;   // 教练比例
  // 第1课懒惰怪趴在阿辰肩上（design §6.2 的标志性构图），约肩宽一半；
  // 第2/3课下地独立站立
  const onShoulder = stage === 1 && !report && phase?.type !== 'transform';
  const ls = report ? 2.1 : onShoulder ? 1.3 : 2.3;

  let customerX = report ? 130 : 96;
  let customerY = report ? 132 : 138;
  let lazyX = report ? 250 : 268;
  let lazyY = report ? 158 : 168;
  let coachX = report ? 330 : 396;
  let coachY = report ? 148 : 178;

  let cPoseKey = 'idle';
  let cPose = CUSTOMER_SETS.idle;
  let lPoseKey = 'idle';
  let lPose = lazySet.idle;

  const phaseType = phase?.type;
  let progress = 0;

  if (phaseType === 'set' && set) {
    progress = (session.phaseElapsed % set.repMs) / set.repMs;
    if (!reduced) {
      [cPose, cPoseKey] = customerPose(set.kind, progress, phaseType);
      // 懒惰怪慢半拍跟练（design §6.2）：用延迟的进度
      const lazyP = (((session.phaseElapsed - 240) % set.repMs) + set.repMs) % set.repMs / set.repMs;
      [lPose, lPoseKey] = lazyPose(lazySet, set.kind, lazyP, phaseType, stage);
    }
    // 最后一组 / 毕业课：教练退到画面右侧（design §7.4）
    if ((set.customerLead && session.totalCurrentReps >= Math.max(0, (phase.target || 0) - 4)) || state.lesson.customerLeadAll) {
      coachX += 30;
    }
  }

  if (state.repPulse && stage >= 2 && !reduced) lazyY -= 4;

  if (phaseType === 'rest' && !reduced) {
    const breath = Math.sin(Math.min(1, session.phaseElapsed / 6000) * Math.PI * 2) * 2.5;
    customerY += breath;
    if (!onShoulder) lazyY += breath * 0.7;
  }

  // 待机呼吸：轻微的上下浮动，让角色"活着"
  if (!reduced && !report && phaseType !== 'set' && phaseType !== 'transform') {
    const idle = Math.sin(now / 620) * 1.6;
    customerY += idle;
    if (!onShoulder) lazyY += Math.sin(now / 780 + 1.2) * 1.3;
    coachY += Math.sin(now / 700 + 0.5) * 1.2;
  }

  // 肩上姿态：懒惰怪锚定在阿辰右肩，随身体起伏（深蹲时肩膀下沉约 3 行像素）
  if (onShoulder) {
    lazyX = customerX + 17.5 * cs - 20 * ls;
    lazyY = customerY + 17 * cs - 31 * ls + 2;
    if (cPoseKey === 'squat') lazyY += 3 * cs;
  }

  // 转变演出：懒惰怪走向阿辰，俯身又起身
  let bandVisible = stage === 3 || report;
  if (phaseType === 'transform') {
    const p = Math.min(1, session.phaseElapsed / 3000);
    lazyX -= Math.min(1, p * 1.35) * 62;
    lazyY += Math.sin(Math.min(1, p * 1.5) * Math.PI) * 8;
    // 头带在演出 55% 时戴上（俯身捡起的时刻）
    if (session.phaseElapsed > 1650) bandVisible = true;
    else bandVisible = false;
    [lPose, lPoseKey] = [lazySet.idle, 'idle'];
  }
  if (phaseType !== 'transform' && !report) bandVisible = stage === 3;

  // 阴影（肩上的懒惰怪没有地面投影）
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  const shadows = [
    [customerX + 16 * cs, customerY + 31 * cs, 15 * cs],
    [coachX + 16 * ks, coachY + 24.5 * ks, 13 * ks],
  ];
  if (!onShoulder) shadows.splice(1, 0, [lazyX + 20 * ls, lazyY + 30.5 * ls, 16 * ls]);
  for (const [sx, sy, rx] of shadows) {
    ctx.beginPath(); ctx.ellipse(sx, sy, rx, rx * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  }

  // 眼睛变体：只有 idle 帧换眼（跟练动作帧节奏太快，眨眼反而糊）
  let lPoseFinal = lPose;
  let lKeyFinal = lPoseKey;
  if (lPoseKey === 'idle' && !report) {
    lPoseFinal = lazyEyeFrame(stage, now, state.repPulse, reduced) || lPose;
    if (lPoseFinal !== lPose) {
      lKeyFinal = lPoseFinal === LAZY_EYES[stage].blink ? 'idle-blink'
        : lPoseFinal === LAZY_EYES[stage].lookL ? 'idle-lookL'
        : lPoseFinal === LAZY_EYES[stage].lookR ? 'idle-lookR' : 'idle';
    }
  }

  // 深蹲挤压拉伸（v3 卡通物理）：阿辰在蹲底压缩 8%、起身瞬间拉伸 5%，
  // 懒惰怪肩上只随动不形变（它趴着的体态本身就是"被压"）。
  let squash = null;
  if (!reduced && cPoseKey === 'squat') {
    squash = { sx: 1.06, sy: 0.9 };
  } else if (!reduced && phaseType === 'set' && set?.kind === 'squat') {
    // 起身段的 15% 窗口给一点回弹拉伸
    const rebound = progress > 0.78 && progress < 0.93;
    if (rebound) squash = { sx: 0.97, sy: 1.045 };
  }

  // 教练欢呼：组完成收束瞬间与转变演出举臂（v3 情绪反馈）
  const cheering = !reduced && !report && (
    phaseType === 'setEnd' || phaseType === 'transform'
    || (phaseType === 'set' && set && state.repPulse
      && session.totalCurrentReps >= (phase.target || 99) - 0) // 最后一下命中
  );
  const coachFrame = cheering ? COACH_CHEER : COACH32;
  const coachKey = cheering ? 'coach-cheer' : 'coach32';

  // 绘制顺序：教练后景 → 阿辰 → 懒惰怪压肩（肩上）/ 或懒惰怪在前景（地面）
  drawSpriteCached(ctx, coachFrame, coachX, coachY, ks, COACH_COLORS, coachKey);
  drawSpriteCached(ctx, cPose, customerX, customerY, cs, CUSTOMER_COLORS, `customer-${cPoseKey}`, squash);
  drawSpriteCached(ctx, lPoseFinal, lazyX, lazyY, ls, lazySet.colors, `lazy-s${stage}-${lKeyFinal}`);

  // 未拆封的毛巾（1-1 搭在阿辰肩上，之后搭在手臂上）
  ctx.fillStyle = '#FFF4DE';
  if (stage === 1 && !report) {
    ctx.fillRect(customerX + 21 * cs, customerY + 16 * cs, 2.2 * cs, 7 * cs);
  } else if (!report) {
    ctx.fillRect(customerX + 7.5 * cs, customerY + 17 * cs, 2.4 * cs, 9 * cs);
  }

  // 头带：阶段2 捧在手里；转变演出后段/阶段3/报告照 戴在头上
  if (stage === 2 && !report && phaseType !== 'transform') {
    ctx.fillStyle = C.yellow;
    ctx.fillRect(lazyX + 26 * ls, lazyY + 21 * ls, 5.5 * ls, 1.6 * ls);
  }
  if ((bandVisible || report) && stage < 3) {
    // 阶段1/2 的头带是叠加绘制（阶段3 已画进像素矩阵）
    ctx.fillStyle = C.yellow;
    ctx.fillRect(lazyX + 12 * ls, lazyY + 10.5 * ls, 17 * ls, 2.2 * ls);
    // 头带结
    ctx.fillRect(lazyX + 28 * ls, lazyY + 9.6 * ls, 2.4 * ls, 3.6 * ls);
  }
}

function topBar(ctx,state) {
  const lesson=state.lesson;
  text(ctx,`${lesson.customer} · 第 ${lesson.number} 课`,24,34,23,C.text,'bold','left');
  text(ctx,lesson.title,24,62,16,C.dim,'normal','left');
  const completed=state.session?.completedSets || 0;
  for(let i=0;i<3;i++) {
    ctx.beginPath();ctx.arc(250+i*28,46,7,0,Math.PI*2);
    ctx.fillStyle=i<completed?C.green:C.line;ctx.fill();
  }
  ctx.fillStyle='rgba(36,40,63,.88)';roundRect(ctx,414,22,102,38,12);ctx.fill();
  text(ctx,MODE_LABELS[state.mode],465,41,14,state.mode==='motion'?C.green:C.dim);
}

function home(ctx,state,now) {
  text(ctx,'一 间 不 评 姿 势 的 健 身 房',270,30,15,C.dim);
  text(ctx,'动起来！懒惰怪',270,82,43,C.text,'bold');
  text(ctx,`第 ${state.lesson.number} 课 · ${state.lesson.title}  /  《${state.lesson.trackTitle}》`,270,124,20,C.yellow,'bold');
  characters(ctx,state,now);
  // 毕业彩蛋：三课全完成后，首页的阿辰身边站着戴头带的它
  if (state.graduated) {
    text(ctx,'🎓 你和它，都毕业了',270,150,19,C.green,'bold');
    text(ctx,'它已经不用谁带了——就像你一样。',270,316,14,C.dim);
  }
  wrapped(ctx,`阿辰：“${state.lesson.introCustomer}”`,270,334,470,26,18,C.dim);
  wrapped(ctx,`教练：“${state.lesson.introCoach}”`,270,368,470,26,18,C.text);
  if(state.memoryLine) wrapped(ctx,state.memoryLine,270,416,470,22,15,C.green);
  else text(ctx,'一分钟正式训练 · 没有失败 · 随时可停',270,420,15,C.dim);
  // 注：累计会话计数（v3）在 HTML 层 #visits 渲染——canvas 在 y≈451 起
  // 被 .home-controls 控件区覆盖，画在这里会被按钮压住（踩过坑，勿改回 canvas）。
}

function ring(ctx,state,phase) {
  const radius=128; const cy=505;
  ctx.strokeStyle='rgba(255,209,102,.16)';ctx.lineWidth=9;ctx.beginPath();ctx.arc(270,cy,radius,0,Math.PI*2);ctx.stroke();
  const set=state.session.currentSet;
  const p=Math.min(1,state.session.phaseElapsed/phase.ms);
  ctx.strokeStyle=state.session.currentAssisted?C.cyan:C.green;ctx.lineWidth=9;ctx.beginPath();ctx.arc(270,cy,radius,-Math.PI/2,-Math.PI/2+p*Math.PI*2);ctx.stroke();
  // 拍点游走（v3：三种模式统一开放——音乐帮所有人对齐节奏，
  // 以前只给 motion/finger 是对引导模式用户的隐形惩罚）
  if(!state.reducedMotion) {
    const beatMs=60000/state.lesson.bpm;const beat=(state.session.elapsed%beatMs)/beatMs;const a=-Math.PI/2+beat*Math.PI*2;
    // 拍点呼吸：刚过拍点大、远离拍点小
    const beatPulse=1+0.5*Math.max(0,1-beat*3);
    ctx.fillStyle=C.yellow;ctx.beginPath();ctx.arc(270+Math.cos(a)*radius,cy+Math.sin(a)*radius,5.5*beatPulse,0,Math.PI*2);ctx.fill();
  }
  // 动作节奏刻度（v3）：把 repMs 映射成环上的刻度，看见"下一次该动"的位置
  if(set && phase.type==='set') {
    const repFrac=Math.min(1,set.repMs/phase.ms);
    ctx.fillStyle='rgba(255,244,222,.30)';
    const ticks=Math.min(phase.target,24);
    for(let i=1;i<=ticks;i++){
      const a=-Math.PI/2+repFrac*i*Math.PI*2;
      const x1=270+Math.cos(a)*(radius-7),y1=cy+Math.sin(a)*(radius-7);
      const x2=270+Math.cos(a)*(radius+7),y2=cy+Math.sin(a)*(radius+7);
      ctx.strokeStyle='rgba(255,244,222,.22)';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
    }
  }
}

function center(ctx,state) {
  const session=state.session;if(!session)return;
  const phase=session.phase;const set=session.currentSet;
  if(phase?.type==='intro') {
    text(ctx,`第 ${state.lesson.number} 课 · ${state.lesson.title}`,270,364,20,C.dim);
    wrapped(ctx,state.lesson.lines.intro,270,424,460,46,34,C.text,'bold');
    text(ctx,'不用做对，先开始。',270,514,20,C.dim);return;
  }
  if(phase?.type==='prep' && set) {
    text(ctx,'准备',270,405,46,C.yellow,'bold');text(ctx,set.label,270,468,30,C.text,'bold');
    text(ctx,state.bodyMode==='standing'?'手机握在胸前':'按自己的能力跟做',270,518,19,C.dim);return;
  }
  if(phase?.type==='set' && set) {
    text(ctx,set.label,270,348,34,C.text,'bold');ring(ctx,state,phase);
    text(ctx,`${session.totalCurrentReps} / ${phase.target}`,270,500,state.repPulse&&!state.reducedMotion?94:88,state.repPulse?C.green:C.yellow,'bold');
    // 节奏口令（v3）：跟随动作周期分相显示，不再是静态装饰——
    // 深蹲前半拍"下"后半拍"上"，踏步跟随左右相位；颜色随相位呼吸。
    const repProgress=(session.phaseElapsed % set.repMs)/set.repMs;
    let cue; let cueColor=C.text;
    if(session.currentAssisted){cue='已改引导计数 · 动作不用停';cueColor=C.cyan;}
    else if(state.mode==='finger'){cue=(set.kind==='march'||set.kind==='seated')?'左右交替点击 / A D':'在画面上向下滑';}
    else if(set.kind==='squat'){
      const downPhase=repProgress<0.5;
      cue=downPhase?'下 —— 慢慢蹲':'上 —— 起来了';
      cueColor=downPhase?C.text:C.green;
    } else {
      const leftPhase=Math.floor(repProgress*2)%2===0;
      cue=leftPhase?'左 ——':'—— 右';
    }
    text(ctx,cue,270,674,state.mode==='finger'?23:27,session.currentAssisted?C.cyan:cueColor,'bold');
    const leader=(set.customerLead && session.totalCurrentReps>=Math.max(0,phase.target-4))||state.lesson.customerLeadAll;
    text(ctx,leader?'阿辰带拍':'第 '+session.currentSetNumber+' 组 · 不用追拍',270,724,18,leader?C.green:C.dim);return;
  }
  if(phase?.type==='setEnd') {
    const result=session.setResults[session.setResults.length-1];
    text(ctx,'这组到了',270,422,40,C.green,'bold');
    text(ctx,result?`${result.label} · ${result.reps}/${result.target}`:'',270,482,23,C.text);
    if(result?.guidedReps>0 && result?.measuredReps>0) text(ctx,`实测 ${result.measuredReps} · 引导 ${result.guidedReps}`,270,522,17,C.cyan);
    return;
  }
  if(phase?.type==='rest') { breathing(ctx,state);return; }
  if(phase?.type==='transform') {
    const copy=session.phaseElapsed<700?'它低头看了看自己':session.phaseElapsed<1600?'它试着跟了一次':session.phaseElapsed<2300?'头带，戴好了':'不是被打败，是愿意一起练';
    text(ctx,copy,270,420,copy.length>12?23:32,C.yellow,'bold');
    text(ctx,'今天，一起动了。',270,474,20,C.dim);
  }
}

function breathing(ctx,state) {
  const t=state.session.phaseElapsed%6000;const inhale=t<2000;
  const p=inhale?t/2000:1-(t-2000)/4000;const radius=70+Math.max(0,Math.min(1,p))*32;
  text(ctx,'休息 · 不评分',270,354,21,C.dim);
  ctx.strokeStyle='rgba(99,214,164,.20)';ctx.lineWidth=12;ctx.beginPath();ctx.arc(270,490,116,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle=C.green;ctx.lineWidth=12;ctx.beginPath();ctx.arc(270,490,radius,0,Math.PI*2);ctx.stroke();
  text(ctx,inhale?'吸气':'呼气',270,490,48,C.text,'bold');text(ctx,'不用按屏幕',270,618,19,C.dim);
}

// 真实动作信号波形 HUD：把"我们真的在读传感器"变成可视化证据
// 设计意图（评审记忆点支撑）：信号翻动 → 计数+1 → 怪物跟练，三联因果无需解说
function waveHud(ctx, state) {
  const ring = state.signalRing;
  if (!ring || ring.size < 2 || state.screen !== 'playing') return;
  const x = 40, w = 460, y = 764, h = 56;
  const mid = y + h / 2;

  ctx.fillStyle = 'rgba(21,23,38,.72)';
  roundRect(ctx, x - 8, y - 8, w + 16, h + 16, 10);
  ctx.fill();

  // 幅度自适应：取近期最大绝对值，下限 2
  let maxAbs = 2;
  for (const pt of ring) maxAbs = Math.max(maxAbs, Math.abs(pt.s));
  maxAbs = Math.min(maxAbs, 12);

  // 零线 + 阈值线
  ctx.strokeStyle = 'rgba(255,255,255,.10)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x, mid); ctx.lineTo(x + w, mid); ctx.stroke();
  if (state.motionThreshold) {
    const scale = (h * 0.44) / maxAbs;
    ctx.strokeStyle = 'rgba(255,209,102,.38)';
    ctx.setLineDash([5, 5]);
    for (const sign of [-1, 1]) {
      const ty = mid - sign * state.motionThreshold * scale;
      if (ty > y && ty < y + h) {
        ctx.beginPath(); ctx.moveTo(x, ty); ctx.lineTo(x + w, ty); ctx.stroke();
      }
    }
    ctx.setLineDash([]);
  }

  // 信号波形
  const scale = (h * 0.44) / maxAbs;
  ctx.strokeStyle = '#63D6A4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < ring.size; i++) {
    const px = x + (i / (ring.size - 1)) * w;
    const py = mid - ring.at(i).s * scale;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // 有效动作的闪光标记
  for (let i = 0; i < ring.size; i++) {
    if (!ring.at(i).hit) continue;
    const px = x + (i / (ring.size - 1)) * w;
    ctx.fillStyle = 'rgba(255,209,102,.85)';
    ctx.fillRect(px - 1.5, y + 2, 3, h - 4);
  }

  text(ctx, '身体信号', x + 4, y + h + 16, 11, C.dim, 'normal', 'left');
}

function bottom(ctx,state) {
  const phase=state.session?.phase;
  let title=phase?.type==='rest'?'站好，慢慢呼吸':phase?.type==='transform'?'转变':'娱乐向运动体验 · 量力而行';
  const compact = state.mode === 'guided' && phase?.type === 'set';
  const hasWave = state.signalRing && state.signalRing.size > 1 && state.mode === 'motion';
  if (!hasWave) text(ctx,title,270,compact?770:808,18,C.dim);
  text(ctx,'如有疼痛、头晕或气短，请立即停止',270,compact?798:(hasWave?866:840),15,C.dim);
}

function report(ctx,state,now,forShare=false) {
  const r=state.report;if(!r)return;
  ctx.fillStyle='rgba(15,17,28,.78)';ctx.fillRect(0,0,CANVAS_W,CANVAS_H);
  ctx.fillStyle=C.panel;roundRect(ctx,24,40,492,800,20);ctx.fill();
  ctx.strokeStyle=r.earlyExit?C.line:C.yellow;ctx.lineWidth=2;roundRect(ctx,24,40,492,800,20);ctx.stroke();
  const title=r.earlyExit?'今天到这里':r.lessonNumber===3?'毕业 · 我也能开始':'第 '+r.lessonNumber+' 课完成';
  text(ctx,title,270,76,32,r.earlyExit?C.text:C.yellow,'bold');
  const gradient=ctx.createLinearGradient(52,104,488,286);gradient.addColorStop(0,'#302B50');gradient.addColorStop(1,'#60503F');
  ctx.fillStyle=gradient;roundRect(ctx,50,104,440,202,14);ctx.fill();
  characters(ctx,{...state,session:null},now,true);
  text(ctx,`《${r.trackTitle}》`,270,332,27,C.yellow,'bold');
  text(ctx,r.earlyExit?'能回来，就已经在继续':'今天，一起动了',270,378,29,C.text,'bold');
  const kindTotals = {};
  for (const set of r.sets) kindTotals[set.kind] = (kindTotals[set.kind] || 0) + set.reps;
  const kindNames = { squat: ['深蹲', '次'], march: ['踏步', '步'], seated: ['坐姿动作', '次'] };
  const countText = Object.entries(kindTotals).map(([kind, count]) => {
    const [label, unit] = kindNames[kind] || [kind, '次'];
    return `${label} ${count} ${unit}`;
  }).join(' · ');
  text(ctx,countText || '今天，来过了',270,424,23,C.text,'bold','center',420);
  const measured=Object.values(r.measuredReps).reduce((a,b)=>a+b,0);
  const guided=Object.values(r.guidedReps).reduce((a,b)=>a+b,0);
  const finger=Object.values(r.fingerReps).reduce((a,b)=>a+b,0);
  const source=r.mode==='finger'?`安静跟拍 ${finger} 次`:r.mode==='guided'?`自主跟练 · 自我记录 ${guided} 次`:`实测 ${measured}${guided?` · 引导 ${guided}`:''}`;
  text(ctx,source,270,462,18,r.assisted?C.cyan:C.dim);

  // 逐组明细（v3 升级：诚实来源标记是核心叙事，值得一个明细卡）
  // 每组一行：完成点 ●/○ + 组名 + 次数 + 来源拆分；提前结束未完成的组也在场
  ctx.fillStyle='rgba(21,23,38,.6)';roundRect(ctx,50,486,440,66,12);ctx.fill();
  const rowY = 534;
  const rowW = 132;
  r.sets.slice(0, 3).forEach((set, i) => {
    const cx = 116 + i * 154;
    ctx.beginPath(); ctx.arc(cx - rowW / 2 + 10, rowY - 4, 5, 0, Math.PI * 2);
    ctx.fillStyle = set.completed ? C.green : C.line; ctx.fill();
    text(ctx, set.label, cx - rowW / 2 + 24, rowY, 14, C.dim, 'normal', 'left');
    const parts = [];
    if (set.measuredReps) parts.push(`测${set.measuredReps}`);
    if (set.guidedReps) parts.push(`引${set.guidedReps}`);
    if (set.fingerReps) parts.push(`拍${set.fingerReps}`);
    const detail = parts.length ? parts.join(' ') : `${set.reps}`;
    text(ctx, `${detail}`, cx + rowW / 2 - 2, rowY, 15, set.completed ? C.text : C.dim, 'bold', 'right');
    text(ctx, `/${set.target}`, cx + rowW / 2 + 22, rowY, 12, C.dim, 'normal', 'right');
  });
  const rhythm=r.rhythmCv==null?'样本不足时不评价节奏':r.rhythmCv<=.2?'节奏稳，保持自己的速度':'有点急也没关系，不用补拍';
  text(ctx,`完成 ${r.completedSets}/${r.totalSets} 组 · ${r.mode==='guided'?'不评价节奏':rhythm}`,270,508,13,C.dim);
  wrapped(ctx,`阿辰：“${r.customerLine}”`,270,584,416,28,20,C.text,'bold');
  wrapped(ctx,`教练：“${r.coachLine}”`,270,650,416,26,17,C.dim);
  if(r.earlyExit) text(ctx,'没有失败。下次不用补，直接再来。',270,710,17,C.green);
  else if(r.lessonNumber===3) text(ctx,'毕业不是结束，是你能带自己开始。',270,710,17,C.green);
  else text(ctx,`${new Date(r.createdAt).toLocaleDateString('zh-CN')} · 记录只保存在本机`,270,710,15,C.dim);
  text(ctx,'娱乐向运动体验 · 不提供姿势、健康或医疗建议',270,744,11,C.dim);
  if(forShare) text(ctx,'动起来！懒惰怪 · wenye9556.github.io/lazyfit-game',270,814,12,C.dim);
}

// 节拍相位：训练时锚定课程墙钟（与音乐同源），首页用氛围时钟。
// 返回 [0,1)，0 = 拍点。
function beatPhaseOf(state, now) {
  const beatMs = 60000 / (state.lesson?.bpm || 100);
  const t = state.session && state.screen !== 'home' ? state.session.elapsed : now % 60000;
  return (t % beatMs) / beatMs;
}

export function drawLesson(ctx,state,now=performance.now()) {
  // 粒子推进与低密度环境尘埃（v3：健身房的空气是活的）
  if (state.lastFrameNow != null) particles.update((now - state.lastFrameNow) / 1000);
  state.lastFrameNow = now;
  if (!state.reducedMotion && state.screen !== 'report') {
    dustAccumulator += 1;
    if (dustAccumulator >= 22) { dustAccumulator = 0; particles.dust(CANVAS_W, 620); }
  }
  const beatPhase = beatPhaseOf(state, now);
  ctx.clearRect(0,0,CANVAS_W,CANVAS_H);background(ctx,now,state.reducedMotion,beatPhase);
  if(state.screen==='home'){home(ctx,state,now);particles.draw(ctx);return;}
  if(state.screen==='report'&&state.report){report(ctx,state,now);return;}
  topBar(ctx,state);characters(ctx,state,now);center(ctx,state);waveHud(ctx,state);bottom(ctx,state);
  particles.draw(ctx);
  if(state.stopHoldProgress>0){
    ctx.fillStyle='rgba(255,255,255,.14)';roundRect(ctx,120,884,300,8,4);ctx.fill();
    ctx.fillStyle=C.yellow;roundRect(ctx,120,884,300*state.stopHoldProgress,8,4);ctx.fill();
  }
  if(state.screen==='countdown'){
    ctx.fillStyle='rgba(10,12,20,.66)';ctx.fillRect(0,0,CANVAS_W,CANVAS_H);
    text(ctx,String(state.countdownValue),270,430,120,C.yellow,'bold');text(ctx,'准备继续',270,520,22,C.dim);
  }
  if(state.screen==='preflight'){
    text(ctx,'先让手机认识你的动作',270,360,28,C.text,'bold');
    text(ctx,'不用蹲深，也不需要跳',270,402,19,C.dim);
  }
}

export function renderShareCard(state) {
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920;
  const ctx=canvas.getContext('2d');ctx.scale(2,2);
  background(ctx,0,true);report(ctx,state,0,true);
  return canvas;
}
