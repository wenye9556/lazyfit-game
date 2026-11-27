// 动作定义：Day 1 先做三个动作，开合跳/平板支撑在后续版本加入

export const ACTIONS = {
  squat: {
    id: 'squat',
    lane: 0,
    label: '深蹲',
    gesture: 'down',
    color: '#FF7A45',
  },
  pull: {
    id: 'pull',
    lane: 1,
    label: '引体',
    gesture: 'up',
    color: '#3DDC97',
  },
  punch: {
    id: 'punch',
    lane: 2,
    label: '出拳',
    gesture: 'tap',
    color: '#FFD447',
  },
};

export const ACTIONS_BY_LANE = [ACTIONS.squat, ACTIONS.pull, ACTIONS.punch];
