import { roles, ids } from '../shared/core.js'
export const destinations = [
  ['home', '蓝门小院', 'House', -6.4, 10.9],
  ['math', '苹果小摊', 'Apple', -3, -3.6],
  ['buy', '溪风集市', 'ShoppingBasket', 3, -4],
  ['water', '水车磨坊', 'Waves', 7.6, 1.28],
  ['garden', '向阳花圃', 'Sprout', 4.8, 10],
  ['sound', '风声麦田', 'Music', -11, -8],
  ['nature', '青苹果园', 'TreePine', 12, -10],
  ['shop', '旅人衣橱', 'Shirt', 0, -9],
]
export const bridges = [0, 15, -16]
export const locations = (z) =>
  z === 'village'
    ? [...destinations, ...outings]
    : z === 'mill'
      ? [
          ['millExit', '回到溪边', 'DoorOpen', 0, 4.6],
          ['gates', '调节水闸', 'Waves', 0, -2.1],
          ['grain', '分装面粉', 'ShoppingBasket', 4, -2],
        ]
      : z === 'living'
        ? [
            ['outside', '去院子', 'Sun', 0, 4.6],
            ['screen', '客厅大屏', 'Monitor', 0, -3.6],
            ['speaker', '小爱同学', 'Volume2', 2, -3.6],
            ...ids.map((id, i) => [
              id,
              roles[id] + '的房间',
              'DoorOpen',
              i < 2 ? -5.6 : 5.6,
              i % 2 ? 2.6 : -2.6,
            ]),
          ]
        : [
            ['living', '回客厅', 'House', 0, 4.6],
            ['room', '房间布置', 'Paintbrush', 0, -2.8],
            ['shop', '衣橱', 'Shirt', 4, -2.7],
          ]
export const zoneName = (z) =>
  ({ village: '溪风村', living: '家 · 客厅', mill: '磨坊里间' })[z] || roles[z] + '的房间'
export const height = (x, z) =>
  z > 2 && z < 6
    ? 0.34 * Math.sin(((z - 2) * Math.PI) / 4)
    : Math.min(2.9, Math.max(0, -z - 12) ** 1.5 * 0.08)

// Persistent locations use the village layout grid, indoors one unit is 1 m.
export const metres = 2
export const surface = (x, z) => height(x / metres, z / metres) * metres
export const outings = [
  ['windhill', '风车山丘', 'Compass', -17.3, -25.8],
  ['cedars', '松林石拱', 'TreePine', 31, -21],
  ['wildflowers', '彩虹花田', 'Sprout', 25, 28],
]
