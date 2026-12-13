function isMenuEnabled(route) {
  return canAccessRoute(route) && (route === "settings" || !data.preferences.disabledMenus.includes(route));
}

function firstEnabledMenu() {
  return menuRoutes.find(isMenuEnabled) || "settings";
}

function getCollection(route) {
  return listConfig[route]?.collection;
}

function collectionForOption(field) {
  if (field.optionsFrom === "players") return data.players;
  if (field.optionsFrom === "coaches") return data.coaches;
  if (field.optionsFrom === "branches") return data.branches;
  if (field.optionsFrom === "schedule") return data.schedule;
  if (field.optionsFrom === "groups") {
    return availablePlayerGroups().map((name) => ({ id: name, name }));
  }
  return [];
}

function fieldValue(record, key) {
  if (["playerId", "coachId", "branch"].includes(key)) {
    const collection = key === "playerId" ? "players" : key === "coachId" ? "coaches" : "branches";
    return displayNameFor(collection, record[key]);
  }
  if (key === "amount") return formatMoney(record[key]);
  if (key === "date" || key === "dueDate" || key === "joined") return formatDate(record[key]);
  return record[key] ?? "—";
}

const moreMenuMeta = {
  schedule: { tone: "green", desc: "วางแผนซ้อม-แข่ง ปฏิทินทั้งเดือน ส่งผู้ปกครอง" },
  preclass: { tone: "green", badge: "ใหม่", badgeTone: "red", desc: "ให้ผู้ปกครองแจ้ง มา/ลา ล่วงหน้า · ส่งรูปเข้ากลุ่มไลน์" },
  scores: { tone: "green", desc: "ให้คะแนนรายวัน สรุปอัตโนมัติ รายสัปดาห์/เดือน" },
  teamMaker: { tone: "green", desc: "เลือกกลุ่มหรือผู้มาซ้อม แยก GK/Joker และบาลานซ์ทักษะ ตำแหน่ง หรือ IDP" },
  lineups: { tone: "green", desc: "เลือกนักเตะ จัดตัวจริง ตัวสำรอง และฟอร์เมชัน 5–11 คน" },
  tactics: { tone: "green", desc: "ลากผู้เล่น คู่ต่อสู้ และลูกบอล · บันทึกชุดแทคติก" },
  fitness: { tone: "teal", desc: "บันทึกผลทดสอบ ดูพัฒนาการ เพิ่มรายการเองได้" },
  gym: { tone: "teal", desc: "น้ำหนักเวทรายท่า กรอกทั้งกลุ่ม ดูกราฟพัฒนาการ" },
  timer: { tone: "teal", desc: "ตั้งโปรแกรม จับเวลาอัตโนมัติ ทีละท่า/เซอร์กิต" },
  reports: { tone: "indigo", badge: "แนะนำ ✨", badgeTone: "indigo", desc: "รายงานฉบับพรีเมียม พร้อมกราฟสวยระดับมืออาชีพ ส่งผู้ปกครองได้" },
  attendanceSummary: { tone: "blue", desc: "มา/สาย/ขาด/ลา/เจ็บ แยกรุ่น · โหลดตารางเช็คชื่อแบบ CSV" },
  teamReport: { tone: "blue", desc: "รายงานภาพรวมทีม ส่งเจ้าของ/ผู้สนับสนุน" },
  development: { tone: "violet", desc: "ประเมิน 6 มิติ + แผนพัฒนา IDP + รายงาน" },
  compare: { tone: "blue", desc: "เทียบทักษะ-สถิติ 2 คนเคียงข้างกัน" },
  playerAttendance: { tone: "sky", desc: "ดูวันที่มา/ขาด รายบุคคล + ส่งออกประวัติ" },
  attendanceTrends: { tone: "blue", desc: "เทียบวันต่อวัน · รุ่นไหนเพิ่ม/ลด · กราฟแนวโน้ม" },
  branches: { tone: "amber", desc: "เพิ่ม–ลบสนาม ใช้ร่วมกันทั้งการเงิน เช็คชื่อ และรายงาน" },
  coaches: { tone: "slate", desc: "รายชื่อทีมงาน · ค่าตอบแทน · สลิปเงินเดือน · สรุปยอด" },
  coachHours: { tone: "slate", desc: "บันทึกเวลาเข้า-ออกและกิจกรรมของผู้ฝึกสอน" },
  payroll: { tone: "amber", desc: "สรุปค่าตอบแทนทีมงานและพิมพ์สลิป" },
  payments: { tone: "emerald", desc: "สร้างบิลค่าเรียนประจำเดือน อัปเดตสถานะ และพิมพ์ใบเสร็จ" },
  finance: { tone: "amber", desc: "ติดตามค่าเรียน-ค่าใช้จ่าย ใครจ่าย/ค้าง" },
  inventory: { tone: "orange", desc: "จดว่ามีอะไรกี่ชิ้น ใช้ได้/ชำรุด กันของหาย" },
  groups: { tone: "slate", desc: "ดู/ลบรุ่นหรือกลุ่มที่ตั้งเอง เช่น กลุ่มทักษะ A" },
  pin: { tone: "navy", desc: "ตั้ง PIN ล็อกหน้าจอ ป้องกันการเปิดดูโดยไม่ได้ตั้งใจ" },
  settings: { tone: "navy", desc: "จัดการทีมงาน สิทธิ์ ข้อมูลอคาเดมี สำรองข้อมูล และเมนู" },
  guide: { tone: "sky", desc: "คู่มือเริ่มต้นสำหรับโค้ชและผู้ดูแลอคาเดมี" },
  install: { tone: "violet", desc: "เปิดจากไอคอนได้ทันที เต็มจอเหมือนแอป" },
  feedback: { tone: "rose", desc: "บอกเราว่าอยากให้เพิ่มหรือแก้อะไรในแอป" }
};

function navIconSvg(route) {
  const icons = {
    dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 12 16 8"/><path d="M12 7v1M7 12h1M16 12h1"/></svg>',
    players: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    attendance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M9 3h6v3H9z"/><path d="m9 13 2 2 4-4"/></svg>',
    wellness: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.5-9-8.7C1.4 7.9 3.6 4.5 7 4.5c2 0 3.6 1.1 5 2.8 1.4-1.7 3-2.8 5-2.8 3.4 0 5.6 3.4 4 6.8C19 15.5 12 20 12 20Z"/><path d="M8 12h2l1.5-2.5L13 14l1.5-2H16"/></svg>',
    matches: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4a2 2 0 0 0-2 2v1a3 3 0 0 0 3 3h2"/><path d="M17 6h3a2 2 0 0 1 2 2v1a3 3 0 0 1-3 3h-2"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>',
    schedule: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/><circle cx="12" cy="15" r="2.2"/></svg>',
    preclass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="m9 11 2 2 4-4M9 16h6"/></svg>',
    scores: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 10h8M8 14h5M12 6l.8 1.6 1.7.2-1.2 1.2.3 1.7L12 9.9l-1.6.8.3-1.7-1.2-1.2 1.7-.2Z"/></svg>',
    teamMaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
    lineups: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23Z"/></svg>',
    tactics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m8 9 3 3m0-3-3 3M14 15l3 3m0-3-3 3M8 16h4"/></svg>',
    fitness: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M17 7h4v4"/></svg>',
    gym: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12"/></svg>',
    timer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6"/></svg>',
    reports: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 17v-3M12 17v-5M16 17v-2"/></svg>',
    attendanceSummary: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><rect x="7" y="10" width="3" height="7" rx="1"/><rect x="12" y="6" width="3" height="11" rx="1"/><rect x="17" y="13" width="3" height="4" rx="1"/></svg>',
    teamReport: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3h18v18H3z"/><path d="M7 15l4-4 3 3 4-5"/></svg>',
    development: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>',
    compare: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M21 3l-7 7M8 21H3v-5M3 21l7-7"/></svg>',
    playerAttendance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
    attendanceTrends: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m7 14 4-4 4 3 5-6"/></svg>',
    branches: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    coaches: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="4"/><path d="M5.5 21a6.5 6.5 0 0 1 13 0"/></svg>',
    coachHours: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    payroll: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/></svg>',
    payments: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M7 15h4"/></svg>',
    finance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>',
    inventory: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/></svg>',
    groups: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82Z"/><circle cx="7" cy="7" r="1.5"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.4 1.11H21a2 2 0 1 1 0 4h-.09c-.63.09-1.14.51-1.51 1.11Z"/></svg>',
    guide: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
    install: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 18h.01M12 7v6m0 0-2.5-2.5M12 13l2.5-2.5"/></svg>',
    feedback: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'
  };
  return icons[route] || icons.dashboard;
}

function renderGlobalSearchResults(query = "") {
  const container = $("#global-search-results");
  if (!container) return;
  const q = String(query || "").trim().toLocaleLowerCase();
  if (!q) {
    container.innerHTML = `<div class="search-modal-empty">พิมพ์ชื่อ ชื่อเล่น หรือรุ่น เพื่อค้นหา</div>`;
    return;
  }
  const matches = data.players.filter((player) =>
    `${player.name || ""} ${player.nickname || ""} ${player.group || ""} ${player.position || ""} ${branchName(player.branch)}`.toLocaleLowerCase().includes(q)
  ).slice(0, 20);
  if (!matches.length) {
    container.innerHTML = `<div class="search-modal-empty">ไม่พบนักเตะที่ตรงกับ “${escapeHTML(query)}”</div>`;
    return;
  }
  container.innerHTML = matches.map((player) => `
    <button type="button" class="search-result-row" data-player-profile="${escapeHTML(player.id)}">
      ${renderPlayerAvatar(player, "person-avatar")}
      <span><strong>${escapeHTML(player.nickname || player.name)}</strong><small>${escapeHTML(player.name || "")} · ${escapeHTML(player.group || "ไม่ระบุรุ่น")} · ${escapeHTML(branchName(player.branch))}</small></span>
      <span class="pill ${player.status === "พักซ้อม" ? "orange" : "green"}">${escapeHTML(player.status || "กำลังฝึก")}</span>
    </button>
  `).join("");
  refreshPlayerPhotos();
}

function openGlobalSearchDialog() {
  const dialog = $("#search-dialog");
  if (!dialog) return;
  const input = $("#global-search-modal-input");
  if (input) input.value = "";
  renderGlobalSearchResults("");
  dialog.showModal();
  setTimeout(() => input?.focus(), 20);
}

function renderSidebar() {
  const menuTitle = $("#more-menu-title");
  if (menuTitle) menuTitle.textContent = "เพิ่มเติม";
  const nav = $("#sidebar-nav");
  if (nav) {
    nav.innerHTML = menuGroups.map((group) => {
      const items = group.items.filter((route) => !quickMenuRoutes.includes(route) && isMenuEnabled(route));
      if (!items.length) return "";
      const groupTone = group.title.includes("ซ้อม") ? "green" : group.title.includes("รายงาน") ? "blue" : group.title.includes("จัดการ") ? "amber" : "violet";
      return `
        <section class="sidebar-group">
          <h2 class="nav-caption"><span class="nav-caption-dot tone-${groupTone}" aria-hidden="true"></span>${escapeHTML(group.title)}</h2>
          <div class="sidebar-card-list">
          ${items.map((route) => {
            const meta = moreMenuMeta[route] || { tone: "blue", desc: routeInfo[route][1] };
            const badge = meta.badge ? `<span class="more-item-badge tone-${meta.badgeTone || "red"}">${escapeHTML(meta.badge)}</span>` : "";
            const routeAction = route === "teamReport" ? 'data-action="open-team-report-builder"' : `data-page="${route}"`;
            return `
            <button type="button" class="nav-item more-menu-card ${route === currentPage ? "active" : ""}" ${routeAction} aria-current="${route === currentPage ? "page" : "false"}">
              <span class="nav-icon more-icon-tile tone-${meta.tone}">${navIconSvg(route)}</span>
              <span class="more-item-copy"><strong>${escapeHTML(routeInfo[route][0])}${badge}</strong><small>${escapeHTML(meta.desc || routeInfo[route][1])}</small></span>
              <span class="more-item-chevron" aria-hidden="true">›</span>
            </button>`;
          }).join("")}
          </div>
        </section>`;
    }).join("");
  }
  let mobile = $("#mobile-nav");
  if (!mobile) {
    mobile = document.createElement("nav");
    mobile.id = "mobile-nav";
    mobile.className = "mobile-nav";
    mobile.setAttribute("aria-label", "เมนูด่วน");
    document.body.appendChild(mobile);
  }
  const mobileItems = quickMenuRoutes.filter(isMenuEnabled);
  const moreActive = !mobileItems.includes(currentPage);
  const dockColors = { dashboard: "navy", players: "blue", attendance: "green", wellness: "rose", matches: "amber" };
  mobile.style.gridTemplateColumns = `repeat(${mobileItems.length + 1}, minmax(0, 1fr))`;
  mobile.innerHTML = `${mobileItems.map((route) => `
    <button type="button" class="nav-item dock-item ${route === currentPage ? "active" : ""}" data-page="${route}" aria-current="${route === currentPage ? "page" : "false"}">
      <span class="nav-icon dock-icon tone-${dockColors[route] || "blue"}">${navIconSvg(route)}</span><span>${escapeHTML(route === "dashboard" ? "Dashboard" : routeInfo[route][0])}</span>
    </button>`).join("")}
    <button type="button" class="nav-item dock-item ${moreActive ? "active" : ""}" data-more-open aria-controls="sidebar" aria-haspopup="dialog" aria-expanded="${document.body.classList.contains("menu-open")}"><span class="nav-icon dock-icon tone-purple"><em class="dock-new-pill">NEW</em>${navIconSvg("more")}</span><span>เพิ่มเติม</span></button>`;
  window.AcademyPlatformUI.syncSidebar();
}

function setMoreMenu(open, restoreFocus = false) {
  window.AcademyPlatformUI.setMenuOpen(open, restoreFocus);
}

function setAttendanceStatusFilter(status) {
  attendanceStatusFilter = attendanceStatuses.includes(status) ? status : "";
  const url = new URL(location.href);
  if (attendanceStatusFilter) url.searchParams.set("attendanceStatus", attendanceStatusFilter);
  else url.searchParams.delete("attendanceStatus");
  history.replaceState(history.state, "", url);
}

function setPage(route) {
  if (!routeInfo[route]) return;
  if(route==="playerAttendance"&&currentPage!==route)playerAttendanceSelectedPlayerId="";
  if(currentPage==="wellness"&&route!=="wellness")wellnessMode="assess";
  if (!canAccessRoute(route)) {
    showToast("เมนูนี้สำหรับเจ้าของอคาเดมีเท่านั้น");
    return;
  }
  if(currentPage==="matches"&&route!=="matches")captureMatchDraft();
  if (!isMenuEnabled(route)) {
    showToast("เมนูนี้ปิดอยู่ เปิดได้จากตั้งค่าโปรไฟล์");
    return;
  }
  if(currentPage==="players"&&route==="players"&&bulkPlayerAddPageOpen){
    bulkPlayerAddPageOpen=false;
    renderPage();
    return;
  }
  if(currentPage==="players"&&route!=="players")bulkPlayerAddPageOpen=false;
  const cameFromMoreMenu = document.body.classList.contains("menu-open");
  closeProfileMenu();
  const onRoutePage = /\/routes\/(?:pages|features)-/.test(location.pathname);
  if(route !== currentPage){
    let targetQuery = "";
    if(route==="wellness"&&wellnessMode==="load")targetQuery="?view=weekly-load";
    if(route === "attendance" && attendanceStatusFilter) targetQuery = `?attendanceStatus=${encodeURIComponent(attendanceStatusFilter)}`;
    if(route === "playerProfile" && selectedPlayerProfileId) targetQuery = `?player=${encodeURIComponent(selectedPlayerProfileId)}`;
    if(route === "playerProgressReport" && selectedPlayerProfileId) targetQuery = `?player=${encodeURIComponent(selectedPlayerProfileId)}`;
    if(route === "development" && developmentPlayerFilter) targetQuery = `?player=${encodeURIComponent(developmentPlayerFilter)}`;
    if(route === "fitness" && fitnessPlayerFilter) targetQuery = `?player=${encodeURIComponent(fitnessPlayerFilter)}`;
    if(onRoutePage || route !== "dashboard"){
      const appScript = document.querySelector('script[src$="/app.js"],script[src="app.js"]');
      const appRoot = appScript ? new URL("./", appScript.src) : new URL("/", location.href);
      location.href = new URL(`pages-${route}.html${targetQuery}`, appRoot).href;
      return;
    }
  }
  currentPage = route;
  setMoreMenu(false);
  renderPage();
  if (cameFromMoreMenu) $("#mobile-nav [data-more-open]")?.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function syncWellnessModeUrl() {
  if(currentPage!=="wellness")return;
  const url=new URL(location.href);
  if(wellnessMode==="load")url.searchParams.set("view","weekly-load");
  else url.searchParams.delete("view");
  history.replaceState(history.state,"",url.href);
}

function renderPage() {
  if(tacticsAnimationState&&typeof stopTacticsAnimation==="function")stopTacticsAnimation();
  if (!isMenuEnabled(currentPage)) currentPage = canAccessRoute("dashboard") ? firstEnabledMenu() : "dashboard";
  const [title, subtitle, icon, addLabel] = routeInfo[currentPage];
  const isBulkPlayerAddPage=currentPage==="players"&&bulkPlayerAddPageOpen;
  document.body.dataset.appPage = currentPage;
  document.body.dataset.bulkPlayerAddOpen = String(isBulkPlayerAddPage);
  const pageEyebrow = $("#page-eyebrow");
  if (pageEyebrow) pageEyebrow.textContent = menuGroups.find((group) => group.items.includes(currentPage))?.title || "อคาเดมี";
  const pageTitle = $("#page-title");
  if (pageTitle) pageTitle.textContent = isBulkPlayerAddPage ? "เพิ่มชื่อหลายคน"
    : currentPage === "dashboard" ? (data.academy.name || "อคาเดมีของฉัน")
    : currentPage === "wellness" && wellnessMode === "load" ? "สรุปโหลดรายสัปดาห์" : title;
  const pageSubtitle = $("#page-subtitle");
  if (pageSubtitle) pageSubtitle.textContent = isBulkPlayerAddPage
    ? "ภาพที่เลือกจะเข้าคิวและเริ่มอ่านอัตโนมัติ · พร้อมกันสูงสุด 2 ภาพ"
    : currentPage === "wellness" && wellnessMode === "load"
      ? "ติดตามภาระการฝึกจาก RPE และระยะเวลาซ้อม"
      : subtitle;
  const topAddRoute = currentPage === "dashboard" ? "players" : currentPage;
  const topAddBtn = $("#top-add");
  if (topAddBtn) {
    topAddBtn.hidden = !listConfig[topAddRoute] || !canEditAcademy()
      || isBulkPlayerAddPage
      || (currentPage==="wellness"&&wellnessMode==="load");
    topAddBtn.dataset.addRecord = topAddRoute;
    topAddBtn.setAttribute("aria-label", `เพิ่ม${routeInfo[topAddRoute][0]}`);
    topAddBtn.title = `เพิ่ม${routeInfo[topAddRoute][0]}`;
  }
  const roleBadge = $("#topbar-role-badge");
  if (roleBadge) roleBadge.textContent = staffRoleLabel(academyRole());
  document.querySelectorAll("[data-academy-name]").forEach((element) => { element.textContent = data.academy.name || "อคาเดมีของฉัน"; });
  const profileAvatar = $("[data-manager-initial]");
  const profileInitial = (data.academy.name || data.academy.manager || "A").trim().charAt(0).toUpperCase();
  const profilePhotoPath = typeof data.academy.profilePhotoPath === "string" ? data.academy.profilePhotoPath : "";
  if (profileAvatar) {
    profileAvatar.textContent = profileInitial;
    profileAvatar.classList.remove("has-photo");
    if (profilePhotoPath) {
      profileAvatar.classList.add("player-photo");
      profileAvatar.dataset.playerPhotoPath = profilePhotoPath;
      profileAvatar.dataset.playerPhotoInitial = profileInitial;
    } else {
      profileAvatar.classList.remove("player-photo");
      delete profileAvatar.dataset.playerPhotoPath;
      delete profileAvatar.dataset.playerPhotoInitial;
    }
  }
  renderSidebar();

  const renderers = {
    dashboard: renderDashboard, players: renderPlayers, attendance: renderAttendance,
    wellness: renderWellness, matches: renderMatches,
    schedule: renderSchedule, preclass: renderPreclass, scores: renderScores,
    teamMaker: renderTeamMaker, lineups: renderLineups, tactics: renderTactics,
    fitness: renderFitness, gym: renderGym, timer: renderTimer,
    reports: renderReports, attendanceSummary: renderAttendanceSummary, teamReport: renderTeamReport,
    development: renderDevelopment, compare: renderCompare,
    playerAttendance: renderPlayerAttendance, playerProfile: renderPlayerProfile, playerProgressReport: renderPlayerProgressReport, attendanceTrends: renderAttendanceTrends,
    branches: renderBranchHub, coaches: renderCoachHub,
    coachHours: renderCoachHours, payroll: renderPayroll, finance: renderFinance, inventory: renderInventory,
    payments: renderPayments,
    groups: () => renderCollectionPage("groups"), settings: renderSettings, pin: renderPinSettings,
    guide: renderGuide, install: renderInstall, feedback: () => renderCollectionPage("feedback")
  };
  const pageContent = $("#page-content");
  if (!pageContent) throw new Error("App shell is missing the #page-content element");
  pageContent.innerHTML = renderers[currentPage]();
  refreshPlayerPhotos();
  if((currentPage==="dashboard"||currentPage==="players")&&canEditAcademy()&&!playerApplicationsLoaded)preloadPendingApplications();
  if(currentPage==="settings"&&isAcademyOwner()&&!academyStaffLoaded)loadAcademyStaff();
}

async function preloadPendingApplications() {
  if (!supabaseClient || !currentUser || playerApplicationsLoaded) return;
  playerApplicationsLoaded = true;
  try {
    const { data: apps, error } = await supabaseClient
      .from("player_applications")
      .select("id,player_name,group_name,status,submitted_at")
      .eq("academy_id", currentAcademyId())
      .eq("status", "pending")
      .order("submitted_at", { ascending: false })
      .limit(100);
    if (!error && Array.isArray(apps)) {
      playerApplications = apps;
      if (currentPage === "dashboard" || (currentPage === "players" && !bulkPlayerAddPageOpen)) renderPage();
    }
  } catch (error) {
    console.warn("Could not preload pending player applications.", error);
  }
}

