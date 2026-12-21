export const roles = { iz: '伊泽', mq: '麦琪', pa: '爸爸', ma: '妈妈' }
export const ids = Object.keys(roles),
  kids = ids.slice(0, 2),
  adult = (id) => id === 'pa' || id === 'ma'
export const day = 86400000
export function local(t = Date.now()) {
  return new Date(t + 8 * 3600000).toISOString().slice(0, 16)
}
export const date = (t) => local(t).slice(0, 10),
  clock = (t) => local(t).slice(11)
export const shops = [
  ['coat', '落日新装', 8, 'shirt'],
  ['hat', '麦田草帽', 10, 'hat'],
  ['wings', '萤光蝶翼', 18, 'feather'],
  ['lantern', '庭院花灯', 16, 'lamp'],
  ['cat', '奶糖猫', 12, 'cat'],
]
export const games = {
  math: '苹果乘法',
  buy: '集市采购',
  water: '水车工坊',
  garden: '花圃分组',
  sound: '听声画路',
  nature: '果园观察',
}
export const goals = {
  plan: '动手前做计划',
  check: '学会验证想法',
  express: '表达与合作',
  number: '生活中的数学',
}
export const tasks = [
  // name, domain, route, matching directions, two different roles, parent example
  [
    '小院丰收日',
    '生活',
    'math',
    ['number', 'plan'],
    '用 4 个篮子装 12 颗果子，试两种摆法。',
    '写出 20 枚币内的采购清单，再找一种买法。',
    '准备纸和水果，演示分好后再数一遍。',
  ],
  [
    '会唱歌的村子',
    '声音设计',
    'sound',
    ['express', 'plan'],
    '给三个地标挑三种节奏，演给家人猜。',
    '给节奏画图例，请一位家人照图拍一遍。',
    '先拍一段，让孩子指出哪里容易听错。',
  ],
  [
    '磨坊的秘密',
    '工程',
    'water',
    ['check', 'number'],
    '猜猜两个水闸一起开，水流会变多少。',
    '保持一个水闸不变，记下另一个带来的变化。',
    '先说猜想，再让孩子改变水流，比较结果。',
  ],
  [
    '叶子的旅行',
    '自然',
    'nature',
    ['check', 'express'],
    '在安全的散步路线上找两片形状不同的落叶。',
    '给叶子设计两种分类方法，用画告诉家人。',
    '陪同散步，只捡掉落的叶子，示范观察叶脉。',
  ],
  [
    '麦田设计师',
    '空间设计',
    'garden',
    ['plan', 'number'],
    '拿 12 个小物件，摆成几排相同的花圃。',
    '画两种同面积、不同周长的菜圃。',
    '用绳子围一个小长方形，演示怎样量一圈。',
  ],
  [
    '摊主的广告',
    '信息素养',
    'buy',
    ['check', 'number'],
    '算一算买五个、六个苹果各需要多少币。',
    '“大包装更划算”总成立吗？找个例外。',
    '拿两张假想价签，讲一次自己买多的经历。',
  ],
  [
    '给爸爸的无声地图',
    '图形语言',
    'sound',
    ['plan', 'express'],
    '用三种手势告诉家人出发、停下、集合。',
    '做一张不用字的地图，找一个容易走错的地方。',
    '当一次迷路的人，让孩子决定怎么改。',
  ],
  [
    '我的周末小店',
    '协作',
    'buy',
    ['express', 'plan'],
    '决定店名和卖什么，邀请大人来当顾客。',
    '定价并准备一个临时订单，试试换位思考。',
    '按孩子的分工赴约，收店时说一件感谢的事。',
  ],
]
export function question(game, level = 9, n = 0) {
  const a = n ? 1 + ((n * 17 + 2) % level) : 4,
    b = n ? 1 + ((n * 13 + 1 + Math.floor(n / level)) % level) : 3
  if (game === 'math') return { a, b, answer: a * b }
  if (game === 'garden') {
    const row = 2 + (n % 4),
      col = 3 + ((n * 3) % 4)
    return { a: row * col, b: row, answer: col }
  }
  if (game === 'buy') {
    let count = 12 + (n % 6)
    return { a: count, b: 5, answer: Math.floor(count / 5) * 8 + (count % 5) * 2 }
  }
  if (game === 'water') {
    const t = [5, 9, 7, 6, 4, 10, 3, 8][n % 8]
    return { a: t, b: 5, answer: t }
  }
  if (game === 'sound') {
    const code = ['012', '102', '220', '121', '002', '112', '201', '212', '011', '120'][n % 10]
    return { a: code, b: 0, answer: code }
  }
  const quiz = [
    [
      '哪一种昆虫会帮苹果树传粉？',
      '蜜蜂',
      '蚊子',
      '白蚁',
      0,
      '蜜蜂拜访花朵时，身上的花粉会传到别的花上。',
    ],
    [
      '树叶制造养分，主要从哪里获得能量？',
      '土壤',
      '阳光',
      '雨水',
      1,
      '叶片利用光能，吸收二氧化碳和水，合成糖。',
    ],
    [
      '午后的树荫很凉快，和什么有关？',
      '树会制冰',
      '树会吹风',
      '遮挡阳光和蒸腾',
      2,
      '树冠遮阴，叶子蒸腾水分也会带走热量。',
    ],
    [
      '下雨后哪一种行为更能保护果园？',
      '踩过松软的泥地',
      '在小径上观察',
      '折下树枝',
      1,
      '沿小路走能减少对土壤和植物的踩踏。',
    ],
    [
      '想知道种子发芽是否需要水，应该怎么做？',
      '只改变水量',
      '改用两种种子',
      '同时改变光和温度',
      0,
      '对照试验要尽量保持其他条件相同。',
    ],
  ][n % 5]
  return { a: quiz[0], options: quiz.slice(1, 4), answer: quiz[4], explain: quiz[5] }
}
export const devices = [
  'MacBook 01',
  'MacBook 02',
  'Windows PC',
  '华为 01',
  '华为 02',
  '安卓手机',
  'iPhone 01',
  'iPhone 02',
  '小米 AI 音箱第二代',
]
export const zones = ['village', 'living', 'mill', ...ids]
export const colors = ['#247669', '#ba5140', '#5972b5', '#984a84', '#c78a2c']
