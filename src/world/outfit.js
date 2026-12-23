// What the player can wear. Each choice is a patch applied to the player's
// look. Add a choice here and it appears in the wardrobe.

const one = (key, extra = null) => ([label, value]) => ({
  label,
  patch: extra ? { [key]: value, ...extra } : { [key]: value },
});
const set = (label, hat, coat, scarf, legs, acc = null, outfit = null) => ({
  label,
  patch: { hat, coat, scarf, legs, acc, outfit },
});

export const MASCOT_COSTUMES = [
  { id: 'chicken', label: 'ไก่กุ๊กๆ' },
  { id: 'cat', label: 'แมวส้ม' },
  { id: 'penguin', label: 'เพนกวิน' },
  { id: 'dino', label: 'ไดโนเสาร์' },
  { id: 'frog', label: 'กบตาโต' },
  { id: 'polar', label: 'หมีขั้วโลก' },
  { id: 'tree', label: 'ต้นคริสต์มาส' },
  { id: 'ginger', label: 'ขนมปังขิง' },
];
export const MASCOT_IDS = MASCOT_COSTUMES.map((m) => m.id);

export const WARDROBE = [
  { id: 'set', label: 'ชุดเซ็ต', options: [
    set('ชุดเดิม', 'santa', '#2fa6b8', '#ffd35a', '#3a3560'),
    set('ซานต้า', 'santa', '#c63d4f', '#f7ece8', '#8e2742'),
    set('เรนเดียร์', 'antlers', '#8a5a3c', '#d23f4c', '#5c3a2e'),
    set('วันหิมะ', 'beanie', '#5a6fd0', '#f7ece8', '#2f2c50'),
    set('ชุดนอน', false, '#b9a4f0', null, '#8f7ad0'),
    set('เอลฟ์น้อย', 'elf', '#3f8f6a', '#d23f4c', '#245c48', 'bell'),
    set('เจ้าหญิงหิมะ', 'crown', '#70b8ff', '#f7ece8', '#5a6fd0', 'sparkle'),
    set('หมีน้อย', 'bear', '#8a5a3c', '#f7ece8', '#5c3a2e', 'blush'),
    set('แมวคริสต์มาส', 'cat', '#e87a96', '#f7ece8', '#2f2c50', 'blush'),
    set('พ่อมดหนาว', 'beret', '#8f6ad0', '#8ef2ff', '#3a3560', 'glasses'),
  ] },
  { id: 'mascot', label: 'มาสคอต', options: MASCOT_COSTUMES.map((m) => ({
    label: m.label,
    patch: { hat: m.id, outfit: m.id },
  })) },
  { id: 'hat', label: 'หมวก', options: [
    ['ไม่ใส่', false], ['ซานต้า', 'santa'], ['ไหมพรม', 'beanie'], ['เขากวาง', 'antlers'],
    ['เอลฟ์', 'elf'], ['มงกุฎ', 'crown'], ['เบเรต์', 'beret'], ['หูหมี', 'bear'],
    ['ที่ปิดหู', 'earmuffs'],
    ...MASCOT_COSTUMES.map((m) => [m.label, m.id]),
  ].map(one('hat')) },
  { id: 'outfit', label: 'ชุด', options: [
    ['ไม่ใส่', null],
    ...MASCOT_COSTUMES.map((m) => [m.label, m.id]),
  ].map(one('outfit')) },
  { id: 'coat', label: 'เสื้อ', options: [
    ['ฟ้าเขียว', '#2fa6b8'], ['แดง', '#c63d4f'], ['เขียว', '#3f8f6a'], ['น้ำเงิน', '#5a6fd0'],
    ['ชมพู', '#e87a96'], ['ม่วง', '#8f6ad0'], ['ครีม', '#f7e6d8'], ['น้ำตาล', '#8a5a3c'],
    ['ฟ้าหิมะ', '#70b8ff'], ['เบอร์กันดี', '#8e2742'], ['ลาเวนเดอร์', '#b9a4f0'],
  ].map(one('coat', { outfit: null })) },
  { id: 'scarf', label: 'ผ้าพันคอ', options: [
    ['ไม่ใส่', null], ['เหลือง', '#ffd35a'], ['แดง', '#d23f4c'], ['ขาว', '#f7ece8'],
    ['เขียว', '#2f8f5c'], ['ม่วง', '#6a5cae'], ['ชมพู', '#e87a96'], ['ฟ้าน้ำแข็ง', '#8ef2ff'],
  ].map(one('scarf', { outfit: null })) },
  { id: 'legs', label: 'กางเกง', options: [
    ['กรมท่า', '#3a3560'], ['ดำ', '#2f2c50'], ['แดง', '#8e2742'], ['น้ำตาล', '#5c3a2e'],
    ['ม่วง', '#8f7ad0'], ['เขียว', '#245c48'], ['น้ำเงิน', '#5a6fd0'],
  ].map(one('legs', { outfit: null })) },
  { id: 'style', label: 'ทรงผม', options: [
    ['สั้น', 'short'], ['ยาว', 'long'], ['มัดสองข้าง', 'twin'], ['บ๊อบ', 'bob'], ['มวยผม', 'bun'],
  ].map(one('style')) },
  { id: 'hair', label: 'สีผม', options: [
    ['น้ำตาล', '#6b3a2e'], ['ดำ', '#241b33'], ['น้ำตาลอ่อน', '#a8603c'], ['บลอนด์', '#e2bd7a'],
    ['เงิน', '#cfcbe8'], ['ม่วง', '#5a468a'], ['ชมพูพาสเทล', '#f09cb8'], ['แดงไวน์', '#a8384a'],
  ].map(one('hair')) },
  { id: 'acc', label: 'เครื่องประดับ', options: [
    ['ไม่ใส่', null], ['แว่นกลม', 'glasses'], ['แว่นกันแดด', 'shades'], ['แก้มแดง', 'blush'],
    ['กระดิ่ง', 'bell'], ['ประกายวิ้ง', 'sparkle'], ['ปีกนางฟ้า', 'wings'],
  ].map(one('acc')) },
];

export const isWorn = (look, patch) => Object.keys(patch).every(
  (key) => (look[key] ?? null) === (patch[key] ?? null),
);
