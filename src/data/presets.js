export const CATEGORIES = [
  'ยางรถยนต์',
  'Battery',
  'เบรก',
  'เช็คระยะ',
  'ถ่ายน้ำมันเครื่อง',
  'ตั้งศูนย์ ถ่วงล้อ',
  'ช่วงล่าง',
  'รถยุโรป',
  'รถ EV',
];

export const VEHICLE_SEGMENTS = [
  'ทุกรุ่น (ญี่ปุ่น / ยุโรป / EV)',
  'รถยุโรป',
  'รถ EV',
  'รถยนต์ทั่วไป',
];

export const BANNER_THEMES = [
  { id: 'aker-ad-blue', label: 'โฆษณา Aker Blue (แบบตัวอย่าง)', bg: '#051a54', accent: '#f97316', text: '#ffffff' },
  { id: 'aker-carbon', label: 'Aker Red Carbon', bg: '#111318', accent: '#dc2626', text: '#ffffff' },
  { id: 'euro-slate', label: 'Euro Platinum', bg: '#1e293b', accent: '#f59e0b', text: '#ffffff' },
  { id: 'ev-electric', label: 'EV Electric Cyan', bg: '#0f172a', accent: '#06b6d4', text: '#ffffff' },
  { id: 'clean-garage', label: 'Studio White', bg: '#f8fafc', accent: '#dc2626', text: '#111827' },
];

export const PROMO_TEMPLATES = [
  {
    id: 'tpl-tire-4',
    label: 'เปลี่ยนยาง 4 เส้น',
    title: 'โปรเปลี่ยนยาง 4 เส้น แถมฟรีตั้งศูนย์ 3D + ถ่วงล้อ',
    category: 'ยางรถยนต์',
    vehicleSegment: 'ทุกรุ่น (ญี่ปุ่น / ยุโรป / EV)',
    offerBadge: 'ผ่อน 0% 10 เดือน',
    promoPrice: 'เริ่มต้น 2,490.- / เส้น',
    originalPrice: '3,200.-',
    cta: 'ทักแชทเช็คไซส์ยาง หรือจองคิวเข้ารับบริการ',
    bannerTheme: 'aker-carbon',
  },
  {
    id: 'tpl-battery',
    label: 'Battery',
    title: 'เปลี่ยนแบตเตอรี่รถยนต์ ทุกรุ่น พร้อมตรวจเช็คระบบไฟฟรี',
    category: 'Battery',
    vehicleSegment: 'ทุกรุ่น (ญี่ปุ่น / ยุโรป / EV)',
    offerBadge: 'รับประกันสูงสุด 24 เดือน',
    promoPrice: 'เริ่มต้น 1,890.-',
    originalPrice: '2,400.-',
    cta: 'ทักแชทเช็คขั้วและรุ่นแบตเตอรี่ได้เลย',
    bannerTheme: 'ev-electric',
  },
  {
    id: 'tpl-brake',
    label: 'เบรก',
    title: 'โปรเช็คระบบเบรก เปลี่ยนผ้าเบรก + เจียรจานเบรก',
    category: 'เบรก',
    vehicleSegment: 'ทุกรุ่น (ญี่ปุ่น / ยุโรป / EV)',
    offerBadge: 'ฟรี! ตรวจเช็คระบบเบรก & น้ำมันเบรก',
    promoPrice: 'เริ่มต้น 1,490.-',
    originalPrice: '1,990.-',
    cta: 'นัดหมายเช็คระบบเบรกเพื่อความปลอดภัย',
    bannerTheme: 'aker-carbon',
  },
  {
    id: 'tpl-maintenance',
    label: 'เช็คระยะ',
    title: 'แพ็กเกจเช็คระยะตามกำหนด ตรวจเช็ค 32 รายการมาตรฐานศูนย์',
    category: 'เช็คระยะ',
    vehicleSegment: 'ทุกรุ่น (ญี่ปุ่น / ยุโรป / EV)',
    offerBadge: 'ลดค่าแรง 15%',
    promoPrice: 'เริ่มต้น 1,590.-',
    originalPrice: '2,100.-',
    cta: 'ทักแชทแจ้งเลขไมล์ เพื่อรับตารางเช็คระยะ',
    bannerTheme: 'clean-garage',
  },
  {
    id: 'tpl-oil',
    label: 'ถ่ายน้ำมันเครื่อง',
    title: 'เปลี่ยนถ่ายน้ำมันเครื่องสังเคราะห์แท้ 100% พร้อมไส้กรอง',
    category: 'ถ่ายน้ำมันเครื่อง',
    vehicleSegment: 'ทุกรุ่น (ญี่ปุ่น / ยุโรป / EV)',
    offerBadge: 'ฟรี! ไส้กรอง + ตรวจเช็ค 25 จุด',
    promoPrice: '1,290.-',
    originalPrice: '1,750.-',
    cta: 'ทักแชทจองคิว ไม่ต้องรอนาน',
    bannerTheme: 'clean-garage',
  },
  {
    id: 'tpl-alignment',
    label: 'ตั้งศูนย์ ถ่วงล้อ',
    title: 'ตั้งศูนย์ 3D + ถ่วงล้อ ด้วยระบบคอมพิวเตอร์ความละเอียดสูง',
    category: 'ตั้งศูนย์ ถ่วงล้อ',
    vehicleSegment: 'ทุกรุ่น (ญี่ปุ่น / ยุโรป / EV)',
    offerBadge: 'ประหยัดทันที 300.-',
    promoPrice: '490.-',
    originalPrice: '790.-',
    cta: 'นัดหมายตั้งศูนย์ ถ่วงล้อ ได้ทุกวัน',
    bannerTheme: 'aker-carbon',
  },
  {
    id: 'tpl-suspension',
    label: 'ช่วงล่าง',
    title: 'ตรวจเช็คและซ่อมช่วงล่าง โช้คอัพ ลูกหมาก บูชปีกนก',
    category: 'ช่วงล่าง',
    vehicleSegment: 'ทุกรุ่น (ญี่ปุ่น / ยุโรป / EV)',
    offerBadge: 'ฟรี! ตรวจเช็คช่วงล่าง 20 จุด',
    promoPrice: 'เริ่มต้น 990.-',
    originalPrice: '1,500.-',
    cta: 'รถมีเสียงดังหรือพวงมาลัยสั่น ทักแชทปรึกษาช่างได้เลย',
    bannerTheme: 'euro-slate',
  },
  {
    id: 'tpl-ev',
    label: 'แพ็กเกจรถ EV',
    title: 'EV Care Package เช็คช่วงล่าง + หล่อเย็นแบตเตอรี่',
    category: 'รถ EV',
    vehicleSegment: 'รถ EV',
    offerBadge: 'EV Specialist',
    promoPrice: '1,590.-',
    originalPrice: '2,200.-',
    cta: 'จองคิวตรวจเช็ครถ EV ล่วงหน้า',
    bannerTheme: 'ev-electric',
  },
];

function formatThaiDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function generateCaption(promo, tone = 'urgent') {
  const title = promo.title?.trim() || 'โปรโมชั่นพิเศษจาก Aker Tech Tire & Auto Center';
  const badge = promo.offerBadge?.trim();
  const price = promo.promoPrice?.trim();
  const orig = promo.originalPrice?.trim();
  const segment = promo.vehicleSegment || 'ทุกรุ่น';
  const validDate = formatThaiDate(promo.validUntil);
  const cta = promo.cta?.trim() || 'ทักแชทจองคิวหรือสอบถามรายละเอียดเพิ่มเติมได้เลยครับ';

  const priceLine = price
    ? `💰 ราคาพิเศษ ${price}${orig ? ` (จากปกติ ${orig})` : ''}`
    : '';
  const validLine = validDate ? `📅 โปรโมชั่นถึงวันที่ ${validDate} เท่านั้น` : '';

  const tagsByCategory = {
    'ยางรถยนต์': '#เปลี่ยนยาง #ตั้งศูนย์ถ่วงล้อ #ยางรถยนต์ราคาพิเศษ',
    'Battery': '#เปลี่ยนแบตเตอรี่ #แบตเตอรี่รถยนต์ #เช็คระบบไฟ',
    'เบรก': '#เปลี่ยนผ้าเบรก #เจียรจานเบรก #เช็คระบบเบรก',
    'เช็คระยะ': '#เช็คระยะ #ตรวจเช็คสภาพรถ #ดูแลรถยนต์',
    'ถ่ายน้ำมันเครื่อง': '#ถ่ายน้ำมันเครื่อง #น้ำมันเครื่องสังเคราะห์แท้ #ดูแลรถยนต์',
    'ตั้งศูนย์ ถ่วงล้อ': '#ตั้งศูนย์3D #ถ่วงล้อ #ตั้งศูนย์ถ่วงล้อ',
    'ช่วงล่าง': '#ซ่อมช่วงล่าง #โช้คอัพ #ตรวจเช็คช่วงล่าง',
    'รถยุโรป': '#ซ่อมรถยุโรป #เช็คระยะBMW #เช็คระยะBenz #อู่รถยุโรป',
    'รถ EV': '#ศูนย์บริการรถEV #รถไฟฟ้า #ยางรถEV #EVSpecialist',
  };
  const extraTags = tagsByCategory[promo.category] || '#ศูนย์บริการรถยนต์';
  const baseTags = `#AkerTech #AkerTechTireAndAuto ${extraTags}`;

  if (tone === 'pro') {
    return [
      `🚘 ${title}`,
      badge ? `✨ สิทธิพิเศษ: ${badge}` : '',
      '',
      `✅ รองรับบริการสำหรับ: ${segment}`,
      `✅ ดูแลโดยทีมช่างผู้เชี่ยวชาญ พร้อมเครื่องมือวิเคราะห์มาตรฐานศูนย์`,
      priceLine,
      validLine,
      '',
      `📩 ${cta}`,
      '',
      baseTags,
    ]
      .filter((line, i, arr) => !(line === '' && arr[i - 1] === ''))
      .join('\n');
  }

  if (tone === 'friendly') {
    return [
      `👋 ดูแลรถคู่ใจให้พร้อมทุกเส้นทางกับ Aker Tech Tire & Auto Center!`,
      `🎉 ${title}${badge ? ` — ${badge}` : ''}`,
      '',
      `🚗 เหมาะสำหรับ: ${segment}`,
      priceLine,
      `🔧 เข้ามาเช็คหรือปรึกษาก่อนได้นะครับ ทีมงานยินดีให้บริการอย่างเต็มที่`,
      validLine,
      '',
      `💬 ${cta}`,
      '',
      baseTags,
    ]
      .filter((line, i, arr) => !(line === '' && arr[i - 1] === ''))
      .join('\n');
  }

  return [
    `🔥 โปรแรงห้ามพลาด! ${title}`,
    badge ? `💥 พิเศษ! ${badge}` : '',
    '',
    `🚘 สำหรับ: ${segment}`,
    priceLine,
    `✅ งานเนี๊ยบ มาตรฐานศูนย์บริการยางและรถยนต์ ญี่ปุ่น ยุโรป EV`,
    validLine,
    '',
    `📩 ${cta}`,
    '',
    baseTags,
  ]
    .filter((line, i, arr) => !(line === '' && arr[i - 1] === ''))
    .join('\n');
}
