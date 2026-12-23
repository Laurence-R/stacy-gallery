// All the words and work data on the site. Edit here; the walls and the side panels both read from this file.
export const artist = { name: '詹世淳', latin: 'Shi-Chung Chan', born: '2005 生於高雄', show: '詹世淳　個展', line: '無光之境', en: 'Where Light Dissolves' };
const TBD = '待補';
// media, size, year are the only details shown with a work
export const works = [
  { id: 'reach', t: '《雙手》', cat: '繪畫', img: 'img/reach.jpg', m: '油彩、畫布', s: '91 × 116.5 cm', y: '2025' },
  { id: 'cover', t: '《夏天的康乃馨》', cat: '複合媒材', img: 'img/cover-disc.jpg', m: '紙、黏土、美甲凝膠', s: '直徑 74 cm，圓形畫板', y: '2026' },
  { id: 'summer', t: '《夏天的太陽花和繡球花》', cat: '複合媒材', img: 'img/summer.webp', m: '紙、黏土、美甲凝膠', s: '39 × 54 cm，共兩幅', y: '2026' }, // hangs as petal + blind, see layout.js
  { id: 'glow', t: '《曙光》', cat: '繪畫', img: 'img/glow.jpg', m: '油彩、畫布', s: '72.5 × 60.5 cm', y: '2024' },
  ...Array.from({ length: 12 }, (_, i) => { const n = String(i + 1).padStart(2, '0'); return { id: 'bead' + n, t: `《珠珠 ${n}》`, cat: '珠珠', img: `img/beads/b${n}.jpg`, m: TBD, s: TBD, y: TBD }; })
];
export const cats = ['全部', '繪畫', '複合媒材', '珠珠'];
export const featured = ['reach', 'cover', 'glow'];
export const news = [
  ['2026', '完成《夏天的太陽花和繡球花》與《夏天的康乃馨》。'],
  ['2025', '參加聯展「初熟的果子」。'],
  ['2025', '參加聯展「共振混血兒Th3 M!xed」。']
];
// her own wording. An empty year means the same year as the line above
export const cv = [
  ['學歷', [['2027', '國立彰化師範大學美術系創作組 藝術學士'], ['2023', '高雄市立小港高中']]],
  ['獲獎', [['2022', '全國學生美術比賽普通班西畫組，優選'], ['', '全國學生美術比賽普通班平面設計組，優選'], ['', '全國學生美術比賽平面設計組，優選'], ['2021', '全國學生美術比賽普通班西畫組，優選']]],
  ['聯展（部分）', [['2025', '初熟的果子，國立彰化師範大學，彰化，台灣'], ['', '共振混血兒Th3 M!xed，國立彰化師範大學，彰化，台灣'], ['2023', '起藝點，國立彰化師範大學，彰化，台灣']]]
];
// her own words: heading, text, and the same in English
export const about = [
  ['個人簡介', '詹世淳，國立彰化師範大學美術系四年級。將美甲帶進當代創作，探索生活工藝與純藝術之間的對話。',
    'Bio', 'Shih-Chun Chan is a senior in the Department of Fine Arts at National Changhua University of Education. Bringing nail art into contemporary practice, Chan explores the dialogue between everyday craft and fine art.'],
  ['創作理念', '源於藝術來自生活的信念，凝視自我與日常感受，將私密情緒轉化為無邊界的個人宇宙與自由想像。',
    'Artist Statement', 'Rooted in the belief that art comes from life, this practice reflects on the self and everyday sensations, transforming intimate emotions into a boundless personal cosmos and free imagination.'],
  ['創作脈絡和靈感來源', '承接大三八件方形平面繪畫，受美甲與閉眼經驗啟發，逐步演變為蘊含光感層次的微型凝膠創作。',
    'Context & Inspiration', 'Building on eight square paintings from junior year, and inspired by nail artistry and the sensations behind closed eyes, the work evolved into luminous, layered miniature gel pieces.'],
  ['創作媒材與風格', '涵蓋平面繪畫與立體美甲凝膠創作，運用貓眼、碎鑽與暈染技法，風格深邃靜謐，暗色中透出細膩微光。',
    'Medium & Style', 'Spanning 2D painting and three-dimensional nail gel works—using cat-eye, crushed diamond, and gradient techniques—the style is deep and serene, revealing subtle glimmers within the dark.']
];
export const contact = { mail: 'stacychan20050331@gmail.com', links: [['Instagram', '@star_dream_nails', 'https://www.instagram.com/star_dream_nails/']] };
// the five brushes from the videos: handle colour, length, widths, bristle colour, flat or round
export const brushes = [
  { id: 'brush1', handle: 0xd98a1c, len: 3.2, hw: .14, bristle: 0xe8d2a8, bw: .75, bl: .75, flat: 1 },
  { id: 'brush2', handle: 0x1f2b4d, len: 3.6, hw: .08, bristle: 0xb08a5a, bw: .16, bl: .4 },
  { id: 'brush3', handle: 0x1e4a33, len: 3.2, hw: .16, bristle: 0xe7c2a8, bw: .6, bl: .55, flat: 1, noFerrule: 1 },
  { id: 'brush4', handle: 0x262b3b, len: 3.8, hw: .1, bristle: 0xf0e2c6, bw: .4, bl: .6, flat: 1 },
  { id: 'brush5', handle: 0xc8501a, len: 3.4, hw: .07, bristle: 0x5a2a14, bw: .16, bl: .35 }
];
