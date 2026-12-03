// What the player can wear. Each choice is a patch applied to the player's
// look. Add a choice here and it appears in the wardrobe.

const one = (key) => ([label, value]) => ({ label, patch: { [key]: value } });
const set = (label, hat, coat, scarf, legs) => ({ label, patch: { hat, coat, scarf, legs } });

export const WARDROBE = [
  { id: 'set', label: 'ชุดเซ็ต', options: [
    set('ชุดเดิม', 'santa', '#2fa6b8', '#ffd35a', '#3a3560'),
    set('ซานต้า', 'santa', '#c63d4f', '#f7ece8', '#8e2742'),
    set('เรนเดียร์', 'antlers', '#8a5a3c', '#d23f4c', '#5c3a2e'),
    set('วันหิมะ', 'beanie', '#5a6fd0', '#f7ece8', '#2f2c50'),
    set('ชุดนอน', false, '#b9a4f0', null, '#8f7ad0'),
  ] },
  { id: 'hat', label: 'หมวก', options: [
    ['ไม่ใส่', false], ['ซานต้า', 'santa'], ['ไหมพรม', 'beanie'], ['เขากวาง', 'antlers'],
  ].map(one('hat')) },
  { id: 'coat', label: 'เสื้อ', options: [
    ['ฟ้าเขียว', '#2fa6b8'], ['แดง', '#c63d4f'], ['เขียว', '#3f8f6a'], ['น้ำเงิน', '#5a6fd0'],
    ['ชมพู', '#e87a96'], ['ม่วง', '#8f6ad0'], ['ครีม', '#f7e6d8'], ['น้ำตาล', '#8a5a3c'],
  ].map(one('coat')) },
  { id: 'scarf', label: 'ผ้าพันคอ', options: [
    ['ไม่ใส่', null], ['เหลือง', '#ffd35a'], ['แดง', '#d23f4c'], ['ขาว', '#f7ece8'],
    ['เขียว', '#2f8f5c'], ['ม่วง', '#6a5cae'],
  ].map(one('scarf')) },
  { id: 'legs', label: 'กางเกง', options: [
    ['กรมท่า', '#3a3560'], ['ดำ', '#2f2c50'], ['แดง', '#8e2742'], ['น้ำตาล', '#5c3a2e'],
    ['ม่วง', '#8f7ad0'], ['เขียว', '#245c48'],
  ].map(one('legs')) },
  { id: 'style', label: 'ทรงผม', options: [
    ['สั้น', 'short'], ['ยาว', 'long'], ['มัดสองข้าง', 'twin'],
  ].map(one('style')) },
  { id: 'hair', label: 'สีผม', options: [
    ['น้ำตาล', '#6b3a2e'], ['ดำ', '#241b33'], ['น้ำตาลอ่อน', '#a8603c'], ['บลอนด์', '#e2bd7a'],
    ['เงิน', '#cfcbe8'], ['ม่วง', '#5a468a'],
  ].map(one('hair')) },
];

export const isWorn = (look, patch) => Object.keys(patch).every((key) => look[key] === patch[key]);
