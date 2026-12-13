const STATUS_OPTIONS = ["มา", "สาย", "ขาด", "ลา", "เจ็บ", "ยังไม่เช็ค"];
const PLAYER_PHOTO_BUCKET = "academy-player-photos";
const PAYROLL_SLIP_BUCKET = "academy-payroll-slips";
const PLAYER_PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const PLAYER_PHOTO_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const FITNESS_TEST_CATEGORIES = ["ความเร็ว", "ความคล่องตัว", "ความแข็งแรง", "พลังและการกระโดด", "ความอึด", "ทักษะฟุตบอล", "องค์ประกอบร่างกาย", "อื่นๆ"];
const FITNESS_TEST_FALLBACK_CATEGORY = "อื่นๆ";
const IDP_CATEGORIES = ["ทักษะฟุตบอล", "สมรรถภาพ", "ความเข้าใจเกม", "วินัย", "ทีมเวิร์ก", "เป้าหมายส่วนบุคคล"];
const DEVELOPMENT_DIMENSION_DEFAULTS = [
  { key: "technique", label: "เทคนิค", icon: "📘", skills: ["ควบคุมบอลและสัมผัสแรก", "เลี้ยงบอล", "ส่งบอล", "ยิงประตู", "โหม่งบอล", "ป้องกันและเข้าสกัด"] },
  { key: "tactics", label: "แท็กติก", icon: "🧩", skills: ["ความกว้าง (Width/Depth/Support)", "การกดดัน (Pressing/Marking/Cover)", "การเปลี่ยนเกม (Transition)", "การมองรอบตัว (Scanning)", "การยืนตำแหน่ง (Positioning)", "การตัดสินใจ (Decision Making)", "การอ่านเกม (Reading the Game)", "ลูกตั้งเตะ (Set-Pieces)"] },
  { key: "physical", label: "ร่างกาย", icon: "💪", skills: ["ความเร็วและความคล่องตัว", "ความอึดและความฟิต", "ความแข็งแรง", "การทรงตัวและประสานงาน"] },
  { key: "psychology", label: "จิตวิทยา", icon: "💗", skills: ["สมาธิและความตั้งใจ", "ความมั่นใจ", "การควบคุมอารมณ์", "ความกล้าตัดสินใจ"] },
  { key: "social", label: "สังคม", icon: "🌐", skills: ["การทำงานเป็นทีม", "การสื่อสาร", "การช่วยเหลือเพื่อนร่วมทีม"] },
  { key: "lifestyle", label: "ไลฟ์สไตล์", icon: "🏅", skills: ["วินัย", "ความรับผิดชอบ", "การดูแลสุขภาพ", "น้ำใจนักกีฬา"] },
  { key: "goalkeeper", label: "ผู้รักษาประตู", icon: "🧤", skills: ["ปฏิกิริยาและการป้องกันประตู", "การรับบอลและควบคุมพื้นที่", "การเปิดบอลและเริ่มเกม"] }
];
const FOOTBALL_SKILL_CATEGORIES = [
  { group: "เทคนิค", label: "ควบคุมบอลและสัมผัสแรก" },
  { group: "เทคนิค", label: "เลี้ยงบอล" },
  { group: "เทคนิค", label: "ส่งบอล" },
  { group: "เทคนิค", label: "ยิงประตู" },
  { group: "เทคนิค", label: "โหม่งบอล" },
  { group: "เทคนิค", label: "ป้องกันและเข้าสกัด" },
  { group: "ร่างกาย", label: "ความเร็วและความคล่องตัว" },
  { group: "ร่างกาย", label: "ความอึดและความฟิต" },
  { group: "แท็กติก", label: "การยืนตำแหน่ง" },
  { group: "แท็กติก", label: "การอ่านเกมและตัดสินใจ" },
  { group: "แท็กติก", label: "ทีมเวิร์กและการสื่อสาร" },
  { group: "ผู้รักษาประตู", label: "ปฏิกิริยาและการป้องกันประตู" },
  { group: "ผู้รักษาประตู", label: "การรับบอลและควบคุมพื้นที่" },
  { group: "ผู้รักษาประตู", label: "การเปิดบอลและเริ่มเกม" }
];
const DEVELOPMENT_CATEGORY_OPTIONS = [...IDP_CATEGORIES, ...FOOTBALL_SKILL_CATEGORIES.map(({ label }) => label)];
const TRAINING_SCORE_CATEGORIES = [
  ["confidence", "ความกล้าแสดงออก"],
  ["sportsmanship", "น้ำใจนักกีฬา"],
  ["movement", "การเคลื่อนไหวร่างกาย"],
  ["focus", "สมาธิและความตั้งใจ"],
  ["rules", "เข้าใจกติกา"],
  ["ballControl", "การควบคุมลูกฟุตบอล"]
];
const LINEUP_FORMATIONS_BY_SIZE = {
  5: ["1-2-1", "2-1-1"],
  6: ["2-2-1", "1-3-1"],
  7: ["2-3-1", "3-2-1", "2-2-2", "3-1-2"],
  8: ["3-3-1", "2-3-2", "3-2-2"],
  9: ["3-3-2", "2-4-2", "3-2-3"],
  11: ["4-4-2", "4-3-3", "4-2-3-1", "3-5-2", "4-1-2-3", "3-4-3", "5-3-2", "4-5-1"]
};
const LINEUP_CUSTOM_FORMATION = "กำหนดเอง";

function trainingScoreValues(record) {
  const values = TRAINING_SCORE_CATEGORIES.map(([key]) => Number(record?.[key]))
    .filter((value) => Number.isFinite(value) && value > 0);
  if (values.length) return values;
  return ["skill", "effort", "teamwork"].map((key) => Number(record?.[key]))
    .filter((value) => Number.isFinite(value) && value > 0)
    .map((value) => value * 2);
}
function getDevelopmentDimensions() {
  const saved = data.preferences?.developmentDimensions;
  const dimensions = Array.isArray(saved) ? saved : DEVELOPMENT_DIMENSION_DEFAULTS.map((dimension) => ({
    ...dimension,
    skills: [...dimension.skills]
  }));
  return dimensions.filter((dimension) => dimension && typeof dimension === "object"
    && typeof dimension.key === "string" && dimension.key
    && typeof dimension.label === "string" && dimension.label)
    .map((dimension) => ({
      key: dimension.key,
      label: dimension.label,
      icon: typeof dimension.icon === "string" ? dimension.icon : "✦",
      skills: Array.isArray(dimension.skills)
        ? dimension.skills.map((skill) => typeof skill === "string" ? { name: skill } : skill)
          .filter((skill) => skill && typeof skill.name === "string" && skill.name.trim())
          .map((skill) => ({ name: skill.name.trim(), description: String(skill.description || "ยังไม่มีข้อมูลรอบก่อน") }))
        : []
    }));
}

function trainingScoreAverage(record) {
  const values = trainingScoreValues(record);
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

const routeInfo = {
  dashboard: ["Dashboard", "ภาพรวมการฝึกซ้อมและการจัดการอคาเดมี", "⌂", "ภาพรวม"],
  players: ["นักเตะ", "รายชื่อ ข้อมูลติดต่อ กลุ่มฝึก และสถานะสมาชิก", "♟", "เพิ่มนักเตะ"],
  attendance: ["เช็คชื่อ", "บันทึกการมาเรียน แยกตามวันและกลุ่ม", "✓", "เช็คชื่อ"],
  wellness: ["Wellness", "ประเมินสุขภาพ ความพร้อม และ RPE ของนักเตะ", "♡", "เพิ่มการประเมิน"],
  wellnessReport: ["โหลด · Wellness · การเข้าเรียน", "รายงาน RPE ความพร้อมร่างกาย และการเข้าเรียนรายบุคคล", "♥", "สร้างรายงาน"],
  matches: ["แมตช์", "จัดโปรแกรมและบันทึกผลการแข่งขัน", "⚽", "เพิ่มแมตช์"],
  schedule: ["ตารางฝึกซ้อม", "วางแผนซ้อมและแข่งในปฏิทิน", "▦", "เพิ่มตาราง"],
  preclass: ["ลงชื่อก่อนเรียน", "บันทึกการแจ้งมา ลา หรือไม่เข้าซ้อมล่วงหน้า", "☑", "เพิ่มรายการ"],
  scores: ["คะแนนฝึกซ้อม", "บันทึกคะแนนรายวัน 6 ด้าน เต็ม 10 คะแนน", "★", "ให้คะแนน"],
  teamMaker: ["แบ่งทีมซ้อม", "เลือกกลุ่ม ผู้มาซ้อม ผู้รักษาประตู Joker และวิธีจัดทีม", "⇄", "บันทึกทีม"],
  lineups: ["จัดตัวจริง-สำรอง", "วางแผนฟอร์เมชัน ตัวจริง และตัวสำรอง", "♙", "จัดไลน์อัพ"],
  tactics: ["กระดานแทคติก", "วางตำแหน่งนักเตะบนกระดานสนามและบันทึกแทคติก", "⚑", "บันทึกแทคติก"],
  fitness: ["ทดสอบสมรรถภาพ", "บันทึกผลทดสอบและติดตามพัฒนาการ", "↗", "เพิ่มผลทดสอบ"],
  gym: ["บันทึกการฝึกในยิม", "บันทึกท่า จำนวนเซ็ต ครั้ง และน้ำหนัก", "▤", "เพิ่มบันทึกยิม"],
  timer: ["จับเวลาเวทเทรนนิ่ง", "ตั้งช่วงฝึกและพักสำหรับโปรแกรมเวท", "◷", "เพิ่มโปรแกรม"],
  reports: ["ศูนย์รวมรายงาน", "สรุปและส่งออกข้อมูลอคาเดมี", "▧", "ส่งออกรายงาน"],
  attendanceSummary: ["สรุปการมาซ้อม", "สรุปมา สาย ขาด ลา และเจ็บตามช่วงเวลา", "▥", "ส่งออก CSV"],
  ageGroupSummary: ["สรุปรุ่น", "เลือกรุ่นเพื่อดูแนวโน้มการเข้าเรียนและผลพัฒนาการ", "♟", "สร้างสรุปรุ่น"],
  teamReport: ["Team Report", "ภาพรวมทีมและผลการดำเนินงาน", "▤", "พิมพ์รายงาน"],
  development: ["ศูนย์พัฒนาผู้เล่น", "ประเมินหลายมิติและติดตามเป้าหมายรายบุคคล", "↗", "เพิ่มการประเมิน"],
  compare: ["เปรียบเทียบนักเตะ", "เทียบข้อมูลการเข้าเรียน สุขภาพ และพัฒนาการ", "⇆", "เปรียบเทียบ"],
  playerAttendance: ["รายงานเข้าซ้อมรายคน", "ดูประวัติการเข้าซ้อมของนักเตะแต่ละคน", "♙", "ส่งออก CSV"],
  playerProfile: ["ข้อมูลนักเตะ", "ประวัติการฝึก สุขภาพ และพัฒนาการรายบุคคล", "♟", ""],
  playerProgressReport: ["สรุปพัฒนาการ", "รายงานความคืบหน้ารายบุคคลจากข้อมูลที่บันทึก", "↗", ""],
  scoreProfileReport: ["คะแนนฝึกซ้อม · โปรไฟล์ทักษะ", "รายงานคะแนนฝึกซ้อมและจุดพัฒนาของนักเตะ", "★", "สร้างรายงาน"],
  idpReport: ["แผนพัฒนา IDP · เป้าหมาย", "รายงานเป้าหมายและพัฒนาการรายบุคคล", "◎", "สร้างรายงาน"],
  matchProfileReport: ["โปรไฟล์ผลงานการแข่งขัน", "รายงานสถิติแมตช์และผลงานรายบุคคล", "🏆", "สร้างรายงาน"],
  teamAnalysisReport: ["วิเคราะห์ฟอร์ม / การเล่นของทีม", "รายงานฟอร์ม ผลการแข่งขัน และผลงานทีม", "♧", "สร้างรายงาน"],
  attendanceTrends: ["เทียบ/แนวโน้มการเข้าซ้อม", "ดูแนวโน้มการเข้าซ้อมย้อนหลัง", "▥", "ส่งออกรายงาน"],
  branches: ["จัดการสนาม / สาขา", "จัดการสาขาและสนามที่ใช้ในอคาเดมี", "⌖", "เพิ่มสาขา"],
  coaches: ["ทีมงาน / โค้ช", "จัดการโค้ช ผู้ฝึกสอน และทีมงาน", "♙", "เพิ่มทีมงาน"],
  coachHours: ["เวลาทำงานโค้ช", "บันทึกเวลาเข้า-ออกและกิจกรรมของผู้ฝึกสอน", "◷", "เพิ่มเวลาทำงาน"],
  payroll: ["ค่าตอบแทนทีมงาน", "บันทึกค่าตอบแทนและสถานะการจ่าย", "฿", "เพิ่มค่าตอบแทน"],
  payments: ["ค่าเรียน / ใบเสร็จ", "บิล ค่าเรียน และสถานะการชำระ", "฿", "เพิ่มบิล"],
  finance: ["การเงิน", "ติดตามค่าเรียน รายรับ รายจ่าย และรายการค้างชำระ", "฿", "เพิ่มรายการ"],
  inventory: ["คลังอุปกรณ์", "ติดตามจำนวนและสภาพอุปกรณ์", "▣", "เพิ่มอุปกรณ์"],
  groups: ["จัดการรุ่น / กลุ่ม", "สร้างกลุ่มฝึกและกำหนดช่วงอายุหรือสาขา", "▦", "เพิ่มกลุ่ม"],
  settings: ["ตั้งค่าโปรไฟล์", "แก้ไขชื่อผู้ดูแลและข้อมูลอคาเดมี", "⚙", "บันทึกการตั้งค่า"],
  pin: ["ล็อกหน้าด้วย PIN", "ตั้ง PIN เพื่อช่วยล็อกหน้าจอในเบราว์เซอร์นี้", "▣", "ตั้งค่า PIN"],
  guide: ["คู่มือการใช้งาน", "คู่มือเริ่มต้นสำหรับผู้ดูแลและโค้ช", "?", "เริ่มใช้งาน"],
  install: ["ติดตั้งแอปบนหน้าจอ", "ติดตั้งเป็นเว็บแอปเมื่อเปิดจากเว็บไซต์ที่รองรับ", "⇩", "ติดตั้งแอป"],
  feedback: ["ช่วยเราพัฒนาแอป", "บันทึกข้อเสนอแนะใน Supabase ของบัญชีนี้", "✉", "ส่งข้อเสนอแนะ"]
};

const menuGroups = [
  { title: "เมนูหลัก", items: ["dashboard", "players", "attendance", "wellness", "matches"] },
  { title: "ซ้อม & แข่ง", items: ["schedule", "preclass", "scores", "teamMaker", "lineups", "tactics", "fitness", "gym", "timer"] },
  { title: "รายงาน & วิเคราะห์", items: ["reports", "attendanceSummary", "teamReport", "development", "compare", "playerAttendance", "attendanceTrends"] },
  { title: "จัดการอคาเดมี", items: ["branches", "coaches", "coachHours", "payroll", "finance", "payments", "inventory", "groups", "pin", "settings"] },
  { title: "ช่วยเหลือ", items: ["guide", "install", "feedback"] }
];
const quickMenuRoutes = ["dashboard", "players", "attendance", "wellness", "matches"];
const menuRoutes = menuGroups.reduce((routes, group) => routes.concat(group.items), []);

const listConfig = {
  players: {
    collection: "players",
    fields: [
      ["name", "คำนำหน้า / ชื่อ", "text", true], ["surname", "นามสกุล", "text"], ["nickname", "ชื่อเล่น", "text"], ["age", "อายุ", "number", true, { min: 4, max: 30 }],
      ["birthDate", "วันเกิด", "date"], ["nationalId", "เลขบัตรประชาชน", "text", false, { inputmode: "numeric", maxlength: 13, pattern: "[0-9]{13}", hint: "ข้อมูลนี้จะบันทึกเมื่อกดบันทึกนักเตะ และไม่แสดงในหน้าที่แชร์ให้ผู้ปกครอง" }],
      ["address", "ที่อยู่ตามบัตรประชาชน", "textarea"], ["gender", "เพศ", "select", false, { options: ["ชาย", "หญิง", "ไม่ระบุ"] }],
      ["heightCm", "ส่วนสูง (ซม.)", "number", false, { min: 80, max: 230, step: "any" }],
      ["weightKg", "น้ำหนัก (กก.)", "number", false, { min: 20, max: 200, step: "any" }],
      ["group", "รุ่น / กลุ่ม", "select", true, { optionsFrom: "groups" }], ["position", "ตำแหน่ง", "text"],
      ["jerseyNumber", "เบอร์เสื้อ", "number", false, { min: 0, max: 99, step: 1 }], ["skill", "ระดับทักษะ (1–5)", "number", false, { min: 1, max: 5 }],
      ["school", "โรงเรียน", "text"],
      ["guardian", "ชื่อผู้ปกครอง", "text"], ["phone", "เบอร์โทรผู้ปกครอง", "tel"], ["guardianPhone2", "เบอร์ติดต่อสำรอง", "tel"],
      ["guardianRelationship", "ความสัมพันธ์ผู้ปกครอง", "text"], ["guardianConsent", "ยินยอมรับข้อมูล/PDPA", "select", false, { options: ["รอยืนยัน", "ยินยอม", "ไม่ยินยอม"] }],
      ["lineContact", "LINE ผู้ปกครอง", "text", false, { placeholder: "บัญชีหรือ URL โปรไฟล์" }],
      ["facebook", "Facebook ผู้ปกครอง", "text", false, { placeholder: "URL โปรไฟล์ (ถ้ามี)" }],
      ["branch", "สนาม / สาขา", "select", false, { optionsFrom: "branches" }],
      ["joined", "วันที่สมัคร", "date"], ["monthlyFee", "ค่าเรียนต่อเดือน (บาท)", "number", false, { min: 0, step: "any" }],
      ["status", "สถานะ", "select", false, { options: ["ใบสมัครใหม่", "รอรายละเอียด", "กำลังฝึก", "พักซ้อม", "ย้ายอคาเดมี", "จบหลักสูตร"], default: "กำลังฝึก" }],
      ["restReason", "เหตุผลที่พักซ้อม", "select", false, { options: ["ยังไม่จ่ายค่าคอร์ส", "ติดซ้อมที่อื่น", "บาดเจ็บ / พักฟื้น", "อื่นๆ"] }],
      ["restSince", "เริ่มพักซ้อมตั้งแต่วันที่", "date"],
      ["medical", "สุขภาพ / ข้อควรระวัง", "textarea"]
    ],
    columns: ["name", "nickname", "age", "group", "position", "branch", "status"]
  },
  coaches: {
    collection: "coaches",
    fields: [
      ["name", "ชื่อ-นามสกุล", "text", true], ["role", "ตำแหน่ง", "select", true, { options: ["หัวหน้าผู้ฝึกสอน", "ผู้ฝึกสอน", "ผู้ฝึกสอนผู้รักษาประตู", "ผู้จัดการทีม", "ทีมงานอคาเดมี"] }],
      ["phone", "เบอร์โทร", "tel"], ["email", "อีเมล", "email"], ["branch", "สนาม / สาขา", "select", false, { optionsFrom: "branches" }],
      ["bankName", "ธนาคาร", "text"], ["bankAccountName", "ชื่อบัญชีรับเงิน", "text"], ["bankAccountNumber", "เลขที่บัญชี", "text", false, { inputmode: "numeric", maxlength: 20, placeholder: "เลขบัญชีสำหรับโอนค่าตอบแทน" }]
    ],
    columns: ["name", "role", "phone", "email", "branch", "bankName", "bankAccountName", "bankAccountNumber"]
  },
  schedule: {
    collection: "schedule",
    fields: [
      ["title", "ชื่อกิจกรรม", "text", true], ["type", "ประเภท", "select", true, { options: ["ซ้อม", "แข่ง", "กิจกรรม", "หยุด"] }],
      ["date", "วันที่", "date", true], ["time", "เวลา", "time"], ["group", "รุ่น / กลุ่ม", "select", false, { optionsFrom: "groups" }],
      ["branch", "สนาม / สาขา", "select", false, { optionsFrom: "branches" }], ["location", "สถานที่", "text"], ["note", "หมายเหตุ", "textarea"]
    ],
    columns: ["date", "time", "title", "type", "group", "branch"]
  },
  preclass: {
    collection: "preclass",
    fields: [
      ["date", "วันที่ซ้อม", "date", true], ["scheduleId", "รอบซ้อม", "select", false, { optionsFrom: "schedule", allowEmpty: true }],
      ["playerId", "นักเตะ", "select", true, { optionsFrom: "players" }],
      ["status", "สถานะ", "select", true, { options: ["มา", "ลา", "มาสาย", "ยังไม่ยืนยัน"] }], ["note", "หมายเหตุ", "textarea"]
    ],
    columns: ["date", "playerId", "status", "note"]
  },
  scores: {
    collection: "scores",
    fields: [
      ["date", "วันที่", "date", true], ["playerId", "นักเตะ", "select", true, { optionsFrom: "players" }],
      ...TRAINING_SCORE_CATEGORIES.map(([key, label]) => [key, `${label} (1–10)`, "number", false, { min: 1, max: 10, step: 1 }]),
      ["note", "บันทึกโค้ช", "textarea"]
    ],
    columns: ["date", "playerId", ...TRAINING_SCORE_CATEGORIES.map(([key]) => key), "legacyScores", "note"]
  },
  teamMaker: {
    collection: "teamPlans",
    fields: [
      ["date", "วันที่", "date", true], ["group", "รุ่น / กลุ่ม", "select", true, { optionsFrom: "groups" }],
      ["method", "วิธีจัดทีม", "select", true, { options: ["สุ่ม", "ถ่วงดุลทักษะ"] }], ["teams", "ทีมที่จัด", "textarea", true]
    ],
    columns: ["date", "group", "method", "teams"]
  },
  lineups: {
    collection: "lineups",
    fields: [
      ["date", "วันที่แข่งขัน", "date", true], ["matchName", "รายการ / คู่แข่งขัน", "text", true], ["group", "รุ่น / กลุ่ม", "select", false, { optionsFrom: "groups" }],
      ["teamSize", "รูปแบบทีม", "select", false, { options: ["5 คน", "7 คน", "9 คน", "11 คน"] }],
      ["formation", "ฟอร์เมชัน", "select", false, { options: ["2-3-1", "3-2-1", "2-2-2", "3-1-2", "4-3-3"] }],
      ["starters", "ตัวจริง · เลือกนักเตะ", "multiselect", true, { optionsFrom: "players" }],
      ["substitutes", "ตัวสำรอง · เลือกนักเตะ", "multiselect", false, { optionsFrom: "players" }], ["note", "หมายเหตุ", "textarea"]
    ],
    columns: ["date", "matchName", "group", "teamSize", "formation", "starters", "substitutes"]
  },
  tactics: {
    collection: "tactics",
    fields: [
      ["title", "ชื่อแทคติก", "text", true], ["date", "วันที่", "date"], ["group", "รุ่น / กลุ่ม", "select", false, { optionsFrom: "groups" }],
      ["formation", "ฟอร์เมชัน", "text", false, { placeholder: "เช่น 4-3-3" }], ["note", "แนวทาง / คำอธิบาย", "textarea"]
    ],
    columns: ["title", "date", "group", "formation", "note"]
  },
  fitness: {
    collection: "fitnessTests",
    fields: [
      ["date", "วันที่ทดสอบ", "date", true], ["playerId", "นักเตะ", "select", true, { optionsFrom: "players" }],
      ["test", "รายการทดสอบ", "text", true, { placeholder: "เช่น วิ่ง 20 เมตร", datalistFrom: "fitnessTestCatalog", hint: "เลือกจากรายการที่บันทึกไว้หรือพิมพ์ชื่อรายการใหม่" }], ["result", "ผลทดสอบ", "number", true, { step: "any" }],
      ["unit", "หน่วย", "text", false, { placeholder: "วินาที / เมตร / ครั้ง" }], ["note", "หมายเหตุ", "textarea"]
    ],
    columns: ["date", "playerId", "test", "result", "unit", "note"]
  },
  gym: {
    collection: "gymLogs",
    fields: [
      ["date", "วันที่", "date", true], ["playerId", "นักเตะ", "select", true, { optionsFrom: "players" }],
      ["exercise", "ท่าออกกำลังกาย", "text", true], ["equipment", "อุปกรณ์", "text", false],
      ["sets", "เซ็ต", "number", false], ["reps", "จำนวนครั้ง", "number", false],
      ["weight", "น้ำหนัก", "number", false, { step: "any" }], ["unit", "หน่วยน้ำหนัก", "select", false, { options: ["kg", "lb"] }],
      ["note", "หมายเหตุ", "textarea"]
    ],
    columns: ["date", "playerId", "exercise", "equipment", "sets", "reps", "weight", "unit", "note"]
  },
  timer: {
    collection: "timers",
    fields: [
      ["name", "ชื่อโปรแกรม", "text", true], ["work", "เวลาฝึก (วินาที)", "number", true, { min: 1 }],
      ["rest", "เวลาพัก (วินาที)", "number", true, { min: 0 }], ["rounds", "จำนวนรอบ", "number", true, { min: 1 }]
    ],
    columns: ["name", "work", "rest", "rounds"]
  },
  development: {
    collection: "developments",
    fields: [
      ["date", "วันที่ประเมิน", "date", true], ["playerId", "นักเตะ", "select", true, { optionsFrom: "players" }],
      ["category", "ด้านที่ประเมิน", "select", true, { options: DEVELOPMENT_CATEGORY_OPTIONS }],
      ["rating", "คะแนน (1–5)", "number", true, { min: 1, max: 5 }], ["goal", "เป้าหมายถัดไป", "text"], ["note", "ข้อสังเกต", "textarea"]
    ],
    columns: ["date", "playerId", "category", "rating", "goal", "note"]
  },
  matches: {
    collection: "matches",
    fields: [
      ["date", "วันที่", "date", true], ["time", "เวลา", "time"], ["name", "ชื่อรายการ", "text", true],
      ["matchType", "ประเภทการแข่งขัน", "select", false, { options: ["ลีก", "ถ้วย", "กระชับมิตร"] }],
      ["tournament", "ทัวร์นาเมนต์ / รายการ", "text"], ["opponent", "คู่แข่งขัน", "text", true],
      ["group", "รุ่น / กลุ่ม", "select", false, { optionsFrom: "groups" }],
      ["branch", "สนาม / สาขา", "select", false, { optionsFrom: "branches" }], ["location", "สถานที่", "text"],
      ["homeScore", "ประตูที่ยิงได้", "number", false, { min: 0, max: 99, step: 1 }],
      ["awayScore", "ประตูที่เสีย", "number", false, { min: 0, max: 99, step: 1 }],
      ["players", "นักเตะที่ลงแข่ง", "multiselect", false, { optionsFrom: "players" }],
      ["result", "ผลการแข่งขัน", "select", false, { options: ["กำลังจะมาถึง", "ชนะ", "เสมอ", "แพ้"] }],
      ["note", "บันทึกเกม", "textarea"]
    ],
    columns: ["date", "time", "name", "opponent", "group", "score", "result"]
  },
  branches: {
    collection: "branches",
    fields: [
      ["name", "ชื่อสนาม / สาขา", "text", true], ["location", "ที่อยู่ / ตำแหน่ง", "text"], ["phone", "เบอร์ติดต่อ", "tel"],
      ["active", "สถานะ", "select", false, { options: ["เปิดใช้งาน", "ปิดใช้งาน"] }], ["note", "หมายเหตุ", "textarea"]
    ],
    columns: ["name", "location", "phone", "active", "note"]
  },
  payroll: {
    collection: "payroll",
    fields: [
      ["coachId", "โค้ช / ทีมงาน", "select", true, { optionsFrom: "coaches" }],
      ["payCycle", "รอบการจ่าย", "select", true, { options: ["รายสัปดาห์", "รายเดือน"] }],
      ["periodStart", "วันที่เริ่มรอบ", "date", true], ["periodEnd", "วันที่สิ้นสุดรอบ", "date", true],
      ["amount", "จำนวนเงิน (บาท)", "number", true, { min: 0, step: "any" }],
      ["status", "สถานะ", "select", true, { options: ["รอจ่าย", "จ่ายแล้ว"] }],
      ["date", "วันที่จ่ายจริง", "date"], ["slipNumber", "เลขที่/อ้างอิงสลิป", "text"], ["slipNote", "รายละเอียดสลิป", "textarea"],
      ["note", "หมายเหตุ", "textarea"]
    ],
    columns: ["date", "coachId", "payCycle", "periodStart", "periodEnd", "amount", "status", "slipNumber", "note"]
  },
  finance: {
    collection: "transactions",
    fields: [
      ["date", "วันที่", "date", true], ["type", "ประเภท", "select", true, { options: ["รายรับ", "รายจ่าย"] }],
      ["category", "หมวดหมู่", "text", true], ["amount", "จำนวนเงิน (บาท)", "number", true, { min: 0, step: "any" }],
      ["playerId", "นักเตะ (ถ้ามี)", "select", false, { optionsFrom: "players", allowEmpty: true }],
      ["note", "รายละเอียด", "textarea"]
    ],
    columns: ["date", "type", "category", "amount", "playerId", "note"]
  },
  inventory: {
    collection: "equipment",
    fields: [
      ["name", "ชื่ออุปกรณ์", "text", true], ["category", "หมวดหมู่", "text"], ["quantity", "จำนวน", "number", true, { min: 0 }],
      ["unit", "หน่วย", "text", false, { placeholder: "ชิ้น / ลูก / ชุด" }], ["condition", "สภาพ", "select", false, { options: ["พร้อมใช้", "ชำรุด", "รอตรวจสอบ"] }],
      ["branch", "สนาม / สาขา", "select", false, { optionsFrom: "branches" }], ["note", "หมายเหตุ", "textarea"]
    ],
    columns: ["name", "category", "quantity", "unit", "condition", "branch", "note"]
  },
  groups: {
    collection: "groups",
    fields: [
      ["name", "ชื่อรุ่น / กลุ่ม", "text", true], ["ageRange", "ช่วงอายุ", "text", false, { placeholder: "เช่น 10–12 ปี" }],
      ["coachId", "ผู้ฝึกสอน", "select", false, { optionsFrom: "coaches", allowEmpty: true }],
      ["branch", "สนาม / สาขา", "select", false, { optionsFrom: "branches" }], ["note", "หมายเหตุ", "textarea"]
    ],
    columns: ["name", "ageRange", "coachId", "branch", "note"]
  },
  feedback: {
    collection: "feedback",
    fields: [
      ["subject", "หัวข้อ", "text", true], ["category", "ประเภท", "select", false, { options: ["ข้อเสนอแนะ", "ปัญหาการใช้งาน", "ฟีเจอร์ใหม่", "อื่นๆ"] }],
      ["message", "รายละเอียด", "textarea", true]
    ],
    columns: ["subject", "category", "message"]
  },
  wellness: {
    collection: "wellness",
    fields: [
      ["date", "วันที่", "date", true], ["playerId", "นักเตะ", "select", true, { optionsFrom: "players" }],
      ["sleep", "การนอน (1–5)", "number", false, { min: 1, max: 5 }], ["energy", "พลังงาน (1–5)", "number", false, { min: 1, max: 5 }],
      ["soreness", "อาการล้า (1–5)", "number", false, { min: 1, max: 5 }], ["rpe", "RPE (1–10)", "number", false, { min: 1, max: 10 }],
      ["mood", "อารมณ์ / ความพร้อม", "select", false, { options: ["ดี", "ปกติ", "เหนื่อย", "ไม่สบาย", "บาดเจ็บ"] }], ["note", "หมายเหตุ", "textarea"]
    ],
    columns: ["date", "playerId", "sleep", "energy", "soreness", "rpe", "mood", "note"]
  },
  coachHours: {
    collection: "coachHours",
    fields: [
      ["date", "วันที่", "date", true], ["coachId", "โค้ช", "select", true, { optionsFrom: "coaches" }],
      ["start", "เวลาเริ่ม", "time", true], ["end", "เวลาสิ้นสุด", "time", true], ["activity", "กิจกรรม", "text", true]
    ],
    columns: ["date", "coachId", "start", "end", "activity"]
  },
  payments: {
    collection: "payments",
    fields: [
      ["playerId", "นักเตะ", "select", true, { optionsFrom: "players" }], ["month", "รอบชำระ", "text", true],
      ["amount", "ยอดชำระ (บาท)", "number", true, { min: 0, step: "any" }], ["dueDate", "กำหนดชำระ", "date", true],
      ["status", "สถานะ", "select", false, { options: ["รอชำระ", "ชำระแล้ว", "เกินกำหนด"] }],
      ["paidDate", "วันที่รับชำระ", "date"], ["receiptNumber", "เลขที่ใบเสร็จ", "text", false, { placeholder: "สร้างอัตโนมัติเมื่อรับชำระ" }],
      ["paymentMethod", "ช่องทางรับชำระ", "select", false, { options: ["เงินสด", "โอนเงิน", "อื่นๆ"] }],
      ["note", "หมายเหตุ", "textarea"]
    ],
    columns: ["playerId", "month", "amount", "dueDate", "paidDate", "receiptNumber", "status"]
  }
};

const arrayKeys = ["players", "coaches", "attendance", "wellness", "matches", "schedule", "preclass", "scores", "teamPlans", "lineups", "tactics", "fitnessTests", "gymLogs", "timers", "developments", "branches", "payroll", "transactions", "equipment", "groups", "feedback", "coachHours", "payments"];
const blankData = () => ({
  academy: { name: "อคาเดมีของฉัน", manager: "ผู้ดูแลอคาเดมี", email: "" },
  preferences: { pinHash: "", tacticsBoard: {}, tacticsDrawings: [], disabledMenus: [], parentLinks: [], parentShareDefaults: {}, fitnessTestCatalog: [], fitnessTestCategories: [...FITNESS_TEST_CATEGORIES], fitnessTestSets: [], developmentDimensions: null, developmentPlans: [], coachAttendance: {} },
  players: [], coaches: [], attendance: [], wellness: [], matches: [], schedule: [], preclass: [], scores: [], teamPlans: [],
  lineups: [], tactics: [], fitnessTests: [], gymLogs: [], timers: [], developments: [], branches: [], payroll: [], transactions: [],
  equipment: [], groups: [], feedback: [], coachHours: [], payments: []
});

function currentAcademyId() {
  return academyContext?.academyId || currentUser?.id || "";
}

function academyRole() {
  return academyContext?.role || "owner";
}

function isAcademyOwner() {
  return academyRole() === "owner";
}

function canEditAcademy() {
  return ["owner", "head_coach", "assistant_coach"].includes(academyRole());
}

function canAccessRoute(route) {
  if (!isAcademyOwner() && ["payroll", "payments", "finance"].includes(route)) return false;
  return true;
}

const $ = (selector, root = document) => root.querySelector(selector);
const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const todayISO = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const shiftDate = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const shiftISODate = (value, days) => {
  const date=new Date(`${value}T00:00:00`);
  if(Number.isNaN(date.getTime()))return shiftDate(days);
  date.setDate(date.getDate()+days);
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
};
const createId = () => crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const compareDevelopmentAssessmentRecency = (a,b) => String(b.date||"").localeCompare(String(a.date||""))
  || Number(b.roundOrder||0)-Number(a.roundOrder||0);
const formatDate = (value, options = { day: "numeric", month: "short", year: "numeric" }) => {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("th-TH", options).format(date);
};
const formatDateTime = (value) => {
  const date = value ? new Date(value) : null;
  return !date || Number.isNaN(date.getTime()) ? "—"
    : new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeStyle: "short" }).format(date);
};
const formatMoney = (value) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB", maximumFractionDigits: 0 }).format(Number(value) || 0);

let data = blankData();

function getFitnessTestCategories() {
  const savedCategories = Array.isArray(data.preferences?.fitnessTestCategories)
    ? data.preferences.fitnessTestCategories
    : [];
  const categories = savedCategories.length ? savedCategories : FITNESS_TEST_CATEGORIES;
  return [...new Set([...categories, FITNESS_TEST_FALLBACK_CATEGORY])];
}
const standardPlayerGroups = Array.from({ length: 11 }, (_, index) => `U-${index + 5}`);
function availablePlayerGroups() {
  const names = [...new Set([
    ...standardPlayerGroups,
    ...data.groups.map((group) => group.name),
    ...data.players.map((player) => player.group)
  ].filter((name) => typeof name === "string" && name.trim()))];
  const ageNumber = (name) => {
    const match = String(name).match(/^U\s*[-–]?\s*(\d{1,2})$/i);
    return match ? Number(match[1]) : null;
  };
  return names.sort((a, b) => {
    const ageA = ageNumber(a);
    const ageB = ageNumber(b);
    if (ageA !== null && ageB !== null) return ageA - ageB;
    if (ageA !== null) return -1;
    if (ageB !== null) return 1;
    return a.localeCompare(b, "th");
  });
}
let supabaseClient = null;
let currentUser = null;
let academyContext = null;
let academyMemberships = [];
let academyInvites = [];
let parentAttendanceRequests = [];
let parentRequestsLoaded = false;
let parentRequestsLoading = false;
let parentRequestsError = "";
let pendingStaffInviteToken = new URLSearchParams(location.search).get("staff-invite") || "";
let acceptedStaffInviteUserId = "";
let newStaffInvite = null;
const playerPhotoUrlCache = new Map();
let playerPhotoLoadErrorNotified = false;
let saveQueue = Promise.resolve();
let saveRevision = 0;
let saveStatus = "saved";
let currentPage = document.body?.dataset?.page || "dashboard";
let selectedPlayerProfileId = "";
let playerProfileReturnPage = "players";
let playerProfileTab = "info";
let selectedLineupStatsId = "";
let playerProfileMonth = todayISO().slice(0, 7);
let parentReportPeriod = "6months";
let parentReportFormat = "portrait";
let parentReportSections = new Set(["profile","attendance","development","wellness","rpe","physics","match","coach"]);
let calendarMonth = todayISO().slice(0, 7);
let calendarMode = "month";
let calendarWeek = todayISO();
let calendarSelectedDate = todayISO();
let scheduleTypeFilter = "";
let scheduleBranchFilter = "";
let dashboardBranchFilter = "";
let dashboardRankingGroupFilter = "";
let dashboardDetailsOpen = false;
let dashboardLoadDetailsOpen = false;
const UNASSIGNED_BRANCH_FILTER = "__unassigned__";
let attendanceRankingMode = "rate";
let playerGroupFilter = "";
let playerBranchFilter = "";
let playerSearchText = "";
let bulkPlayerAddPageOpen = false;
let playerStatusFilter = "";
let playerShowRestingOnly = false;
let playerFiltersOpen = null;
let playerRankingMode = "nickname";
let playerApplicationsLoaded = false;
let attendanceSelectedDate = todayISO();
let attendanceGroupFilter = "";
let attendanceBranchFilter = "";
const attendanceStatuses = ["มา", "ขาด", "ลา", "เจ็บ", "สาย", "ยังไม่เช็ค"];
const initialAttendanceStatusFilter = new URLSearchParams(location.search).get("attendanceStatus") || "";
let attendanceStatusFilter = attendanceStatuses.includes(initialAttendanceStatusFilter) ? initialAttendanceStatusFilter : "";
let attendanceMode = "attendance";
let attendanceShowUncheckedOnly = false;
let attendanceShowResting = false;
let attendanceSortBy = "nickname";
let attendanceShareBannerDismissed = false;
let attendanceTrendMode = "compare";
let attendanceTrendBranch = "";
let attendanceTrendGroup = typeof location !== "undefined"
  ? new URLSearchParams(location.search).get("attendanceGroup") || ""
  : "";
let attendanceTrendPreset = "day";
let attendanceTrendChartType = "bar";
let attendanceTrendPreviousDate = shiftDate(-1);
let attendanceTrendCurrentDate = todayISO();
let attendanceTrendRosterDialogGroup = "";
let attendanceTrendRosterDialogDate = "";
let parentAttendanceReportBranch = "";
let parentAttendanceReportGroup = "";
let parentAttendanceReportPlayerId = "";
let parentAttendanceReportPlayerSearch = "";
let parentAttendanceReportDate = todayISO();
let parentAttendanceReportWeekDate = todayISO();
let parentAttendanceReportMonth = todayISO().slice(0, 7);
let parentAttendanceReportMode = "attendance";
let parentAttendanceReportPresentOnly = false;
let parentAttendanceReportSort = "nickname";
let rpeTeamMinutes = "";
let rpeSortBy = "nickname";
let wellnessSelectedDate = todayISO();
let wellnessGroupFilter = "";
let wellnessBranchFilter = "";
let wellnessMode = typeof location !== "undefined" && /(?:\?|&)view=weekly-load(?:&|$)/.test(location.search) ? "load" : "assess";
let wellnessLayout = "full";
let wellnessShowUnassessedOnly = false;
let wellnessSortBy = "nickname";
let wellnessOverviewRange = "today";
let wellnessTrendRange = "7d";
let coachHoursSelectedDate = todayISO();
let coachHoursBranchFilter = "";
let coachHoursView = "attendance";
let coachHoursFinanceSubview = "month";
let weeklyLoadRange = "last7";
let matchesMode = "record";
let matchesHistorySubTab = "matches";
let matchesHistorySearch = "";
let matchesHistoryResultFilter = "";
let matchesHistoryCompareIds = [];
let matchGroupFilter = "";
let matchDraft = null;
let liveMatchId = "";
let liveMatchPlayerId = "";
let liveMatchFinalize = false;
let timerInterval = null;
let timerRemaining = 0;
let timerCycle = null;
let installPrompt = null;
let toastTimeout = null;
let authRequestId = 0;
let authMode = "sign-in";
let authLanguage = "th";
let scoresPeriod = "week";
let paymentBillingMonth = todayISO().slice(0, 7);
let paymentDueDate = todayISO();
let paymentMonthFilter = "";
let fitnessPlayerFilter = "";
let fitnessGroupFilter = "";
let fitnessBranchFilter = "";
let fitnessSearch = "";
let fitnessSort = "nickname";
let fitnessPlayerDetailId = "";
let fitnessPlayerDetailReturnToReport = false;
let fitnessRankingTest = "";
let fitnessRankingOpen = false;
let fitnessTestCatalogSavePending = false;
let fitnessTestSetSavePending = false;
let fitnessTestSetEditing = "";
let fitnessTestSetManagerOpen = false;
let fitnessCategoryEditing = "";
let fitnessCategoryManagerOpen = false;
let fitnessBulkEntryOpen = false;
let fitnessBulkStopwatchEnabled = false;
let fitnessBulkSavePending = false;
let fitnessBulkResults = {};
let fitnessBulkTimers = new Map();
let fitnessBulkTestValue = "";
let fitnessBulkTestSetId = "";
let fitnessBulkSetResults = {};
let fitnessBulkDateValue = todayISO();
let gymActiveTab = "entry";
let gymBulkExercise = "";
let gymBulkEquipment = "Barbell";
let gymBulkUnit = "kg";
let gymBulkDateValue = todayISO();
let gymBulkBranchFilter = "";
let gymBulkGroupFilter = "";
let gymBulkSearch = "";
let gymBulkAttendanceOnly = false;
let gymBulkStatusFilter = "all";
let gymBulkResults = {};
let gymExerciseManagerOpen = false;
let gymRankingExercise = "";
let gymRankingEquipment = "";
let reportCenterPendingRoute = "";
let reportCenterBuilderRoute = "";
let reportCenterPeriod = "month";
let reportCenterMonth = todayISO().slice(0, 7);
let reportCenterBranch = "";
let reportCenterGroup = "";
let reportCenterTeamGroups = null;
let reportCenterSections = {};
let reportCenterFitnessSelectedPlayerIds = [];
let reportCenterPreviewHtml = "";
let reportCenterScheduleMode = "month";
let reportCenterScheduleAnchor = todayISO();
let reportCenterScheduleNote = "";
let reportCenterScheduleShowCoaches = true;
let reportCenterScheduleShowDetails = true;
let reportCenterPendingGroup = "";
let reportCenterAttendanceFrom = "";
let reportCenterAttendanceTo = "";
let reportCenterAttendanceGroups = [];
let reportCenterAttendanceMode = "combined";
let reportCenterAttendanceShowPlayers = true;
let reportCenterWellnessMode = "monthly";
let reportCenterWellnessMonth = todayISO().slice(0, 7);
let reportCenterWellnessStartDate = shiftISODate(todayISO(), -6);
let reportCenterWellnessEndDate = todayISO();
let compareMode = "players";
let compareBranchFilter = "";
let comparePlayerIds = ["", "", "", ""];
let compareGroupNames = ["", "", "", ""];
let comparePickerSlot = -1;
let comparePickerSearch = "";
let playerAttendanceSelectedPlayerId = "";
let playerAttendanceBranchFilter = "";
let playerAttendanceGroupFilter = "";
let playerAttendanceSort = "nickname";
let playerAttendancePeriodMode = "month";
let playerAttendanceMonth = todayISO().slice(0, 7);
let playerAttendanceRangeStart = shiftISODate(todayISO(), -29);
let playerAttendanceRangeEnd = todayISO();
let playerAttendanceDraftRangeStart = playerAttendanceRangeStart;
let playerAttendanceDraftRangeEnd = playerAttendanceRangeEnd;
let developmentPlayerFilter = "";
let developmentBranchFilter = "";
let developmentGroupFilter = "";
let developmentStatusFilter = "";
let developmentSearchText = "";
let developmentPrioritySort = false;
let developmentOverviewOpen = false;
let developmentDetailOpen = false;
let developmentDetailTab = "assess";
let developmentPlanMode = "new";
let developmentPlanDraft = null;
let developmentPlanSavePending = false;
let developmentPlanChartOpen = false;
let developmentAssessmentRoundId = "";
let developmentAssessmentRoundDate = "";
let developmentAssessmentRoundPlayerId = "";
let developmentAssessmentRoundOrder = 0;
let developmentFollowMetric = "overall";
let developmentFollowCompareFrom = "";
let developmentFollowCompareTo = "";
let developmentFollowHistoryPlayerId = "";
let developmentMetricFilter = "technique";
let developmentMetricLabel = "ควบคุมบอลและสัมผัสแรก";
let developmentAssessmentNote = "";
let developmentDimensionManagerOpen = false;
let developmentDimensionEditingKey = "";
let developmentDimensionSavePending = false;
let tacticsGroupFilter = "";
let teamBranchFilter = "";
let teamRosterMode = "group";
let teamSelectedGroups = [];
let teamManualPlayerIds = [];
let teamJokerPlayerIds = [];
let teamExcludeGoalkeepers = false;
let teamExactSize = false;
let teamCount = 2;
let teamBalanceMethod = "ถ่วงดุลทักษะ";
let teamPlanSwapPlanId = "";
let teamPlanSwapSelection = null;
let teamPlanSwapSaving = false;
let lineupBuilderMode = "group";
let lineupBuilderGroup = "";
let lineupBuilderTeamSize = 11;
let lineupBuilderFormation = "4-4-2";
let lineupBuilderCustomLines = [4, 4, 2];
let lineupBuilderCustomPositions = [];
let lineupBuilderCustomFormationId = "";
let lineupBuilderCustomFormationName = "";
let lineupBuilderFormationSaving = false;
let lineupBuilderPickMode = "starter";
let lineupBuilderName = "";
let lineupBuilderSearch = "";
let lineupPickerSearch = "";
let lineupPickerPositionFilter = "all";
let lineupBuilderStarters = [];
let lineupBuilderSubstitutes = [];
let lineupBuilderTargetSlot = -1;
let lineupBuilderSaving = false;
let lineupBuilderDragIndex = -1;
let lineupBuilderDragPointerId = null;
let lineupBuilderDragPitch = null;
let lineupBuilderDragStartX = 0;
let lineupBuilderDragStartY = 0;
let lineupBuilderDragMoved = false;
let lineupBuilderDragConverted = false;
let lineupBuilderIgnorePitchClick = false;
let lineupBuilderPlacementMode = false;
let lineupBuilderMovingPositionIndex = -1;
let tacticsShowOpponents = true;
let tacticsView = "full";
let tacticsZoom = 1;
let tacticsTool = "move";
let tacticsSelectedDrawingId = "";
let tacticsPointerState = null;
let tacticsAnimationState = null;
let tacticsPreviewAnimationState = null;
let newParentShare = null;
let playerApplicationInvites = [];
let playerApplications = [];
let newPlayerApplicationShare = null;
const parentPreviewToken = new URLSearchParams(location.search).get("parent-preview");
const publicApplicationToken = new URLSearchParams(location.search).get("apply");
const authCopy = {
  th: {
    title: "ห้องเรียนฟุตบอล", tagline: "จัดการอคาเดมีครบในที่เดียว", signInTab: "เข้าสู่ระบบ", signUpTab: "สมัครใหม่",
    email: "อีเมล", password: "รหัสผ่าน", confirmPassword: "ยืนยันรหัสผ่าน", forgot: "ลืมรหัสผ่าน?",
    signInButton: "เข้าสู่ระบบ", signUpButton: "สมัครใหม่", resetPasswordButton: "บันทึกรหัสผ่านใหม่",
    emailPlaceholder: "coach@email.com", passwordPlaceholder: "รหัสผ่าน", confirmPlaceholder: "ยืนยันรหัสผ่าน",
    showPassword: "แสดงรหัสผ่าน", hidePassword: "ซ่อนรหัสผ่าน", resetPrompt: "ตั้งรหัสผ่านใหม่สำหรับบัญชีของคุณ",
    passwordUpdated: "เปลี่ยนรหัสผ่านแล้ว", emailRequired: "กรอกอีเมลก่อนขอรีเซ็ตรหัสผ่าน",
    passwordMismatch: "รหัสผ่านที่กรอกไม่ตรงกัน", signupSuccess: "สร้างบัญชีแล้ว โปรดยืนยันอีเมลก่อนเข้าสู่ระบบ",
    resetSent: "ส่งลิงก์รีเซ็ตรหัสผ่านไปยังอีเมลแล้ว"
  },
  en: {
    title: "Football Classroom", tagline: "Manage your academy in one place", signInTab: "Log in", signUpTab: "Sign up",
    email: "Email", password: "Password", confirmPassword: "Confirm password", forgot: "Forgot password?",
    signInButton: "Log in", signUpButton: "Create account", resetPasswordButton: "Save new password",
    emailPlaceholder: "coach@email.com", passwordPlaceholder: "Password", confirmPlaceholder: "Confirm password",
    showPassword: "Show password", hidePassword: "Hide password", resetPrompt: "Set a new password for your account",
    passwordUpdated: "Password updated", emailRequired: "Enter your email to reset your password",
    passwordMismatch: "The passwords do not match", signupSuccess: "Account created. Confirm your email before logging in.",
    resetSent: "A password reset link has been sent to your email."
  }
};

