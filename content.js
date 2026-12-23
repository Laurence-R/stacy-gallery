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
export const about = [
  ['個人簡介', '喜歡在畫面裡「長出」東西：在粉彩畫上捏出立體的手指，讓指甲真的伸出畫框；也把亮粉、金箔和蕾絲封進樹脂，做成一顆顆能握在手心的小宇宙。'],
  ['創作理念', '手是最誠實的身體部位。焦慮時會抓、害羞時會遮、珍惜時會捧著。我用重複、堆疊與變形的手，描繪人在壓力、期待與溫柔之間的拉扯。'],
  ['創作脈絡與靈感來源', '日常裡的小動作、美甲文化中「被裝飾的手」、超現實主義繪畫中身體的變形，以及夜空。'],
  ['創作媒材與風格', '油彩、畫布、紙、黏土、美甲凝膠與樹脂。']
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
