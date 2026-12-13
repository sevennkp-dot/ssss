function renderCollectionPage(route, searchText = "") {
  const config = listConfig[route];
  const rows = data[config.collection] || [];
  const search = searchText.toLocaleLowerCase();
  const visible = rows.filter((record) => Object.values(record).join(" ").toLocaleLowerCase().includes(search)
    && (route !== "players" || (!playerGroupFilter || record.group === playerGroupFilter))
    && (route !== "players" || (!playerBranchFilter || record.branch === playerBranchFilter))
    && (route !== "players" || !playerStatusFilter || record.status === playerStatusFilter)
    && (route !== "matches" || (!matchGroupFilter || record.group === matchGroupFilter)));
  const columns = config.columns;
  return `
    <section class="panel">
      <div class="toolbar">
        <input class="search-input" type="search" data-table-search placeholder="ค้นหา..." value="${escapeHTML(searchText)}" aria-label="ค้นหาในรายการ">
        <span class="spacer"></span><span class="pill">${visible.length} รายการ</span>
        <button type="button" class="button button-primary" data-add-record="${route}">＋ ${escapeHTML(routeInfo[route][3])}</button>
      </div>
      <div class="table-wrap">
        ${visible.length ? `<table><thead><tr>${columns.map((key) => `<th>${escapeHTML(getColumnLabel(config, key))}</th>`).join("")}<th>จัดการ</th></tr></thead><tbody>${visible.map((record) => `<tr data-record-row="${escapeHTML(record.id)}">${columns.map((key) => `<td>${renderCell(config, record, key)}</td>`).join("")}<td>${route==="tactics"?`<button class="table-action" type="button" data-action="tactics-view-saved-plan" data-tactics-plan-id="${escapeHTML(record.id)}" aria-label="ดูตัวอย่างแผน" title="ดูตัวอย่างแผน">◉</button><button class="table-action" type="button" data-action="tactics-load-saved-plan" data-tactics-plan-id="${escapeHTML(record.id)}" aria-label="โหลดแผนลงกระดาน" title="โหลดแผนลงกระดาน">↓</button>`:""}<button class="table-action" type="button" data-edit-id="${escapeHTML(record.id)}" data-edit-route="${route}" aria-label="แก้ไข">✎</button><button class="table-action delete" type="button" data-delete-id="${escapeHTML(record.id)}" data-delete-route="${route}" aria-label="ลบ">×</button></td></tr>`).join("")}</tbody></table>` :
          `<div class="empty-state"><strong>ยังไม่มีข้อมูล${escapeHTML(routeInfo[route][0])}</strong>เพิ่มรายการแรกเพื่อเริ่มใช้งานเมนูนี้<button class="button button-secondary" type="button" data-add-record="${route}">＋ ${escapeHTML(routeInfo[route][3])}</button></div>`}
      </div>
    </section>
    ${route === "players" ? `<div class="notice">ข้อมูลสุขภาพและผู้ปกครองจัดเก็บใน Supabase ภายใต้บัญชีนี้ โปรดดูแลข้อมูลอย่างเหมาะสมและใช้รหัสผ่านบัญชีที่ปลอดภัย</div>` : ""}
  `;
}

function renderBranchHub(searchText = "") {
  const search = String(searchText || "").trim().toLocaleLowerCase();
  const branches = (data.branches || []).filter((branch) =>
    `${branch.name || ""} ${branch.location || ""} ${branch.phone || ""} ${branch.note || ""}`.toLocaleLowerCase().includes(search)
  );
  const allBranches = data.branches || [];
  const activeBranches = allBranches.filter((branch) => String(branch.active || "เปิดใช้งาน") !== "ปิดใช้งาน");
  const playerCount = (branchId) => data.players.filter((player) => String(player.branch || "") === String(branchId)).length;
  const coachCount = (branchId) => data.coaches.filter((coach) => String(coach.branch || "") === String(branchId)).length;
  const sessionCount = (branchId) => data.schedule.filter((session) => String(session.branch || "") === String(branchId)).length;
  const equipmentCount = (branchId) => data.equipment.filter((item) => String(item.branch || "") === String(branchId)).length;
  const totalPlayers = data.players.filter((player) => player.branch).length;
  const totalCoaches = data.coaches.filter((coach) => coach.branch).length;

  return `
    <section class="branch-hub" aria-labelledby="branch-hub-title">
      <header class="branch-hub-hero">
        <div class="branch-hub-hero-copy">
          <span class="branch-hub-eyebrow">FACILITY NETWORK</span>
          <h2 id="branch-hub-title">ศูนย์ฝึกและสนามทั้งหมด</h2>
          <p>ภาพรวมโครงสร้างอคาเดมี จำนวนนักเตะ ทีมงาน ตารางฝึก และทรัพยากรในแต่ละสนาม</p>
        </div>
        <button type="button" class="button button-primary branch-hub-add" data-add-record="branches">
          <span aria-hidden="true">＋</span> เพิ่มสนามใหม่
        </button>
      </header>

      <div class="branch-hub-stats" aria-label="สรุปเครือข่ายสนาม">
        <article><span class="branch-hub-stat-icon branch-icon-total" aria-hidden="true">▦</span><div><strong>${allBranches.length}</strong><small>สนามทั้งหมด</small></div></article>
        <article><span class="branch-hub-stat-icon branch-icon-active" aria-hidden="true">●</span><div><strong>${activeBranches.length}</strong><small>เปิดใช้งาน</small></div></article>
        <article><span class="branch-hub-stat-icon branch-icon-player" aria-hidden="true">♟</span><div><strong>${totalPlayers}</strong><small>นักเตะในสนาม</small></div></article>
        <article><span class="branch-hub-stat-icon branch-icon-coach" aria-hidden="true">◎</span><div><strong>${totalCoaches}</strong><small>ทีมงาน / โค้ช</small></div></article>
      </div>

      <div class="branch-hub-toolbar">
        <label class="branch-hub-search">
          <span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span>
          <input type="search" data-table-search value="${escapeHTML(searchText)}" placeholder="ค้นหาชื่อสนาม ที่อยู่ หรือเบอร์โทร" aria-label="ค้นหาสนาม">
        </label>
        <span class="branch-hub-result-count">${branches.length} จาก ${allBranches.length} สนาม</span>
      </div>

      ${branches.length ? `
        <div class="branch-hub-grid">
          ${branches.map((branch, index) => {
            const active = String(branch.active || "เปิดใช้งาน") !== "ปิดใช้งาน";
            const players = playerCount(branch.id);
            const coaches = coachCount(branch.id);
            const sessions = sessionCount(branch.id);
            const equipment = equipmentCount(branch.id);
            const initials = String(branch.name || "ส").trim().slice(0, 1).toLocaleUpperCase();
            return `
              <article class="branch-hub-card ${active ? "is-active" : "is-inactive"}" data-record-row="${escapeHTML(branch.id)}">
                <div class="branch-hub-card-top">
                  <div class="branch-hub-avatar" aria-hidden="true">${escapeHTML(initials)}</div>
                  <span class="branch-hub-status ${active ? "active" : "inactive"}"><i></i>${active ? "เปิดใช้งาน" : "ปิดใช้งาน"}</span>
                </div>
                <div class="branch-hub-card-heading">
                  <h3>${escapeHTML(branch.name || "สนามไม่มีชื่อ")}</h3>
                  <p>${escapeHTML(branch.location || "ยังไม่มีที่อยู่หรือตำแหน่ง")}</p>
                </div>
                ${branch.phone ? `<a class="branch-hub-phone" href="tel:${escapeHTML(branch.phone)}"><span aria-hidden="true">☎</span>${escapeHTML(branch.phone)}</a>` : `<span class="branch-hub-phone is-empty"><span aria-hidden="true">☎</span>ยังไม่มีเบอร์โทร</span>`}
                <div class="branch-hub-metrics">
                  <div><strong>${players}</strong><small>นักเตะ</small></div>
                  <div><strong>${coaches}</strong><small>ทีมงาน / โค้ช</small></div>
                  <div><strong>${sessions}</strong><small>ตาราง</small></div>
                  <div><strong>${equipment}</strong><small>อุปกรณ์</small></div>
                </div>
                ${branch.note ? `<p class="branch-hub-note">${escapeHTML(branch.note)}</p>` : ""}
                <div class="branch-hub-card-actions">
                  <button type="button" class="branch-hub-move" data-action="open-bulk-player-move" data-source-branch-id="${escapeHTML(branch.id)}"><span aria-hidden="true">⇄</span> ย้ายนักเตะ</button>
                  <button type="button" class="branch-hub-edit" data-edit-id="${escapeHTML(branch.id)}" data-edit-route="branches"><span aria-hidden="true">✎</span> แก้ไข</button>
                  <button type="button" class="branch-hub-delete" data-delete-id="${escapeHTML(branch.id)}" data-delete-route="branches" aria-label="ลบ${escapeHTML(branch.name || "สนาม")}">⋯</button>
                </div>
              </article>
            `;
          }).join("")}
        </div>
      ` : `
        <div class="branch-hub-empty">
          <span aria-hidden="true">⌖</span>
          <h3>${search ? "ไม่พบสนามที่ค้นหา" : "ยังไม่มีสนามฝึก"}</h3>
          <p>${search ? "ลองใช้ชื่อสนาม ที่อยู่ หรือเบอร์โทรอีกครั้ง" : "เพิ่มสนามแรกเพื่อเริ่มจัดการนักเตะ โค้ช ตารางฝึก และอุปกรณ์"}</p>
          ${search ? "" : `<button type="button" class="button button-primary" data-add-record="branches">＋ เพิ่มสนามแรก</button>`}
        </div>
      `}
    </section>
  `;
}

function comparePlayerRosterOrder(a, b) {
  if (playerRankingMode === "attendance") {
    const stat = (player) => data.attendance.filter((item) => item.playerId === player.id && ["มา", "สาย"].includes(item.status)).length;
    return stat(b) - stat(a);
  }
  if (playerRankingMode === "matches") {
    const stat = (player) => data.matches.filter((match) => Array.isArray(match.players) && match.players.includes(player.id)).length;
    return stat(b) - stat(a);
  }
  if (playerRankingMode === "month") {
    const month = todayISO().slice(0, 7);
    const stat = (player) => data.attendance.filter((item) => item.playerId === player.id && String(item.date || "").startsWith(month) && ["มา", "สาย"].includes(item.status)).length;
    return stat(b) - stat(a);
  }
  if (playerRankingMode === "name") return String(a.name || "").localeCompare(String(b.name || ""), "th");
  return String(a.nickname || a.name || "").localeCompare(String(b.nickname || b.name || ""), "th");
}

function updatePlayerRosterOrder() {
  const playersById = new Map(data.players.map((player) => [String(player.id), player]));
  document.querySelectorAll(".roster-cards-section .player-card-grid").forEach((grid) => {
    const cards = [...grid.children];
    cards.sort((cardA, cardB) => {
      const playerA = playersById.get(cardA.querySelector("[data-player-profile]")?.dataset.playerProfile);
      const playerB = playersById.get(cardB.querySelector("[data-player-profile]")?.dataset.playerProfile);
      return playerA && playerB ? comparePlayerRosterOrder(playerA, playerB) : 0;
    });
    cards.forEach((card) => grid.appendChild(card));
  });
}

function playerRosterSearchText(player) {
  return [
    player.name, player.nickname, player.age, player.birthDate,
    player.birthDate ? formatDate(player.birthDate) : "", player.gender,
    player.group, player.position, player.jerseyNumber, player.school, player.heightCm, player.weightKg,
    player.branch, branchName(player.branch), player.joined,
    player.joined ? formatDate(player.joined) : "", player.status, player.restReason,
    player.restSince, player.guardian, player.guardianRelationship, player.phone,
    player.guardianPhone2, player.guardianConsent, player.lineContact, player.facebook,
    player.medical, player.monthlyFee, player.skill
  ].filter((value) => value !== null && value !== undefined && value !== "")
    .join(" ").toLocaleLowerCase();
}

function playerRosterCardDetails(player) {
  return [
    ["ชื่อ-นามสกุล", player.name],
    ["ชื่อเล่น", player.nickname],
    ["อายุ", player.age ? `${player.age} ปี` : ""],
    ["วันเกิด", player.birthDate ? formatDate(player.birthDate) : ""],
    ["เพศ", player.gender],
    ["รุ่น / กลุ่ม", player.group],
    ["ตำแหน่ง", player.position],
    ["เบอร์เสื้อ", player.jerseyNumber],
    ["โรงเรียน", player.school],
    ["ส่วนสูง", player.heightCm ? `${player.heightCm} ซม.` : ""],
    ["น้ำหนัก", player.weightKg ? `${player.weightKg} กก.` : ""],
    ["สนาม / สาขา", branchName(player.branch)],
    ["วันที่สมัคร", player.joined ? formatDate(player.joined) : ""],
    ["สถานะ", player.status || "กำลังฝึก"],
    ["ผู้ปกครอง", player.guardian],
    ["ความสัมพันธ์", player.guardianRelationship],
    ["เบอร์โทร", player.phone],
    ["เบอร์ติดต่อสำรอง", player.guardianPhone2],
    ["LINE", player.lineContact],
    ["Facebook", player.facebook],
    ["สถานะยินยอม", player.guardianConsent],
    ["ค่าเรียนต่อเดือน", player.monthlyFee !== undefined && player.monthlyFee !== "" ? formatMoney(player.monthlyFee) : ""],
    ["ระดับทักษะ", player.skill ? `${player.skill}/5` : ""],
    ["สุขภาพ / ข้อควรระวัง", player.medical],
    ["เหตุผลพักซ้อม", player.restReason],
    ["เริ่มพักซ้อม", player.restSince ? formatDate(player.restSince) : ""]
  ].filter(([, value]) => value !== null && value !== undefined && value !== "" && value !== "—");
}

function getPlayerAgeGroupPromotion(player, asOfDate = todayISO()) {
  const currentGroup = String(player?.group || "").trim();
  const currentGroupMatch = currentGroup.match(/^U\s*[-–]?\s*(\d{1,2})$/i);
  if (!currentGroupMatch) return null;
  const currentGroupAge = Number(currentGroupMatch[1]);
  if (currentGroupAge < 5 || currentGroupAge > 15) return null;

  let age = null;
  const birthDateMatch = String(player.birthDate || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const todayMatch = String(asOfDate || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (birthDateMatch && todayMatch) {
    const [, birthYearText] = birthDateMatch;
    const [, todayYearText] = todayMatch;
    const birthYear = Number(birthYearText);
    const todayYear = Number(todayYearText);
    if (Number.isInteger(birthYear) && Number.isInteger(todayYear)) age = todayYear - birthYear;
  }
  if (age === null && player.age !== "" && player.age !== null && player.age !== undefined) {
    const storedAge = Number(player.age);
    if (Number.isInteger(storedAge) && storedAge >= 0) age = storedAge;
  }
  if (age === null || age < 5 || age > 15 || age === currentGroupAge) return null;
  return {
    age,
    currentGroup,
    nextGroup: `U-${age}`,
    direction: age > currentGroupAge ? "up" : "down"
  };
}

function renderBulkPlayerAddPage() {
  return `<section class="bulk-player-add-page" aria-labelledby="bulk-player-add-page-title">
    <header class="bulk-player-add-page-header">
      <div class="bulk-player-add-title-block">
        <div class="bulk-player-add-title-kicker"><span class="bulk-player-add-page-eyebrow">PLAYER INTAKE</span><span class="bulk-player-add-secure-label">ตรวจทานก่อนบันทึก</span></div>
        <h2 id="bulk-player-add-page-title">เพิ่มนักเตะหลายคน</h2>
        <p>จัดการรายชื่อเป็นชุดเดียว กำหนดรุ่นและสนามครั้งเดียว แล้วกรอกเองหรือสแกนบัตรพร้อมกันได้สูงสุด 2 ภาพ</p>
      </div>
      <button type="button" class="button button-primary bulk-player-header-save" data-action="review-bulk-player-add" data-bulk-player-header-save>ตรวจทานและบันทึก</button>
    </header>
    <ol class="bulk-player-add-steps" aria-label="ขั้นตอนเพิ่มนักเตะ">
      <li><span>01</span><div><strong>ตั้งค่าชุด</strong><small>เลือกรุ่นและสนาม</small></div></li>
      <li><span>02</span><div><strong>เพิ่มรายชื่อ</strong><small>กรอกเองหรือสแกน</small></div></li>
      <li><span>03</span><div><strong>ตรวจทาน</strong><small>บันทึกเมื่อพร้อม</small></div></li>
    </ol>
    <form id="bulk-player-form" class="bulk-player-add-form" data-next-player-entry-id="1">
      <section class="bulk-player-add-meta-panel field-span" aria-labelledby="bulk-player-add-meta-title">
        <div class="bulk-player-section-heading"><div><h3 id="bulk-player-add-meta-title">ข้อมูลที่ใช้ร่วมกัน</h3><p>กำหนดครั้งเดียวสำหรับรายชื่อทั้งหมดในชุดนี้</p></div><span>SETUP</span></div>
        <div class="bulk-player-add-meta">
          <label class="field">รุ่น<select name="group" class="filter-select" required><option value="">เลือกรุ่น</option>${availablePlayerGroups().map((group)=>`<option>${escapeHTML(group)}</option>`).join("")}</select></label>
          <label class="field">สนาม<select name="branch" class="filter-select"><option value="">ไม่ระบุสนาม</option>${data.branches.map((branch)=>`<option value="${escapeHTML(branch.id)}">${escapeHTML(branch.name)}</option>`).join("")}</select></label>
        </div>
      </section>
      <section class="bulk-player-progress-panel field-span" aria-labelledby="bulk-player-progress-title">
        <div class="bulk-player-section-heading"><div><h3 id="bulk-player-progress-title">ความคืบหน้าการสแกน</h3><p>ติดตามการอ่านแบบเรียลไทม์</p></div><span class="bulk-player-live-indicator"><i></i> LIVE</span></div>
        <div class="bulk-player-scan-summary" data-bulk-player-scan-summary role="status" aria-live="polite" aria-atomic="true" aria-label="กรอกสำเร็จ 0 คน · กำลังอ่าน 0 คน · รอคิว 0 คน">
          <div class="bulk-player-scan-stat is-success"><span class="bulk-player-scan-icon" aria-hidden="true">✓</span><span class="bulk-player-scan-number" data-bulk-player-scan-count="succeeded">0</span><span class="bulk-player-scan-label">กรอกสำเร็จ</span></div>
          <div class="bulk-player-scan-stat is-processing"><span class="bulk-player-scan-icon" aria-hidden="true"><i></i></span><span class="bulk-player-scan-number" data-bulk-player-scan-count="processing">0</span><span class="bulk-player-scan-label">กำลังอ่าน</span></div>
          <div class="bulk-player-scan-stat is-queued"><span class="bulk-player-scan-icon" aria-hidden="true">↗</span><span class="bulk-player-scan-number" data-bulk-player-scan-count="queued">0</span><span class="bulk-player-scan-label">รอคิว</span></div>
        </div>
        <p class="bulk-player-scan-definition">นับกรอกสำเร็จเมื่อสแกนแล้วเติมข้อมูลได้อย่างน้อย 1 ช่อง · ภาพเกิน 2 ภาพจะเข้าคิว · ข้อผิดพลาดชั่วคราวลองใหม่อัตโนมัติ 1 ครั้ง</p>
      </section>
      <div class="bulk-player-validation-summary field-span" data-bulk-player-review-summary>
        <div><span data-bulk-player-ready-count>0</span><small>พร้อมบันทึก</small></div>
        <div><span data-bulk-player-needs-fix-count>0</span><small>ต้องแก้ไข</small></div>
        <button type="button" class="button button-secondary button-small" data-action="review-bulk-player-add">ตรวจทานรายชื่อ</button>
      </div>
      <div class="bulk-player-list-heading field-span">
        <div><h3>รายชื่อนักเตะ</h3><p>ตรวจชื่อและอายุก่อนบันทึก · ข้อมูลจากบัตรต้องตรวจทานกับบัตรจริง</p></div>
        <span class="bulk-player-entry-count"><strong data-bulk-player-entry-count>1</strong> คน</span>
      </div>
      <div class="bulk-player-entry-list field-span" id="bulk-player-entry-list">${bulkPlayerAddEntryMarkup(0, 1)}</div>
      <button type="button" class="bulk-player-entry-add field-span" data-action="bulk-player-add-entry"><span aria-hidden="true">＋</span> เพิ่มนักเตะอีกคน</button>
      <section class="bulk-player-review-panel field-span" data-bulk-player-review-panel hidden>
        <div class="bulk-player-review-heading">
          <div><span>FINAL REVIEW</span><h3>ตรวจทานก่อนบันทึก</h3><p data-bulk-player-review-notice>ตรวจรายการทั้งหมดก่อนบันทึก</p></div>
          <button type="button" class="bulk-player-review-close" data-action="close-bulk-player-review" aria-label="ปิดหน้าตรวจทาน">×</button>
        </div>
        <div class="bulk-player-review-rows" data-bulk-player-review-rows></div>
        <div class="bulk-player-review-actions">
          <button type="button" class="button button-secondary" data-action="close-bulk-player-review">แก้ไขเพิ่มเติม</button>
          <button type="button" class="button button-primary" data-action="confirm-bulk-player-save" data-bulk-player-confirm-save>ยืนยันบันทึกทั้งหมด</button>
        </div>
      </section>
    </form>
  </section>`;
}

function renderPlayers(searchText = playerSearchText) {
  if (bulkPlayerAddPageOpen) return renderBulkPlayerAddPage();
  playerSearchText = searchText;
  const groups = [...new Set(data.players.map((player) => player.group).filter(Boolean))].sort((a, b) => a.localeCompare(b, "th"));
  if (!groups.includes(playerGroupFilter)) playerGroupFilter = "";
  if (!data.branches.some((branch) => branch.id === playerBranchFilter)) playerBranchFilter = "";
  const isArchived = (player) => ["ย้ายอคาเดมี", "จบหลักสูตร"].includes(player.status);
  const active = data.players.filter((player) => !["พักซ้อม", "ย้ายอคาเดมี", "จบหลักสูตร"].includes(player.status)).length;
  const resting = data.players.filter((player) => player.status === "พักซ้อม").length;
  const pendingApps = playerApplications.filter((item) => item.status === "pending").length + data.players.filter((player) => player.status === "ใบสมัครใหม่").length;
  const totalPlayers = data.players.length;
  const search = String(searchText || "").trim().toLocaleLowerCase();
  const activeFilterLabels = [
    search ? `ค้นหา ${String(searchText).trim()}` : "",
    playerBranchFilter ? `สนาม ${branchName(playerBranchFilter)}` : "",
    playerGroupFilter ? `รุ่น ${playerGroupFilter}` : "",
    playerStatusFilter ? `สถานะ ${playerStatusFilter}` : "",
    playerShowRestingOnly && playerStatusFilter !== "พักซ้อม" ? "เฉพาะผู้พักซ้อม" : ""
  ].filter(Boolean).map(escapeHTML);
  const hasPlayerFilters = activeFilterLabels.length > 0;
  const filterPanelOpen = playerFiltersOpen === null
    ? !window.matchMedia("(max-width: 760px)").matches
    : playerFiltersOpen;
  const baseList = data.players.filter((player) => {
    if (playerShowRestingOnly && player.status !== "พักซ้อม") return false;
    if (playerStatusFilter && player.status !== playerStatusFilter) return false;
    if (playerGroupFilter && player.group !== playerGroupFilter) return false;
    if (playerBranchFilter && player.branch !== playerBranchFilter) return false;
    if (search && !playerRosterSearchText(player).includes(search)) return false;
    return true;
  });
  const sortPlayers = (list) => [...list].sort(comparePlayerRosterOrder);
  const showArchivedSeparate = !playerStatusFilter && !playerShowRestingOnly;
  const visiblePlayers = sortPlayers(showArchivedSeparate ? baseList.filter((p) => !isArchived(p)) : baseList);
  const archivedPlayers = showArchivedSeparate ? sortPlayers(baseList.filter(isArchived)) : [];
  const ageGroupPromotions = isAcademyOwner()
    ? data.players.filter((player) => !isArchived(player))
      .map((player) => ({ player, promotion: getPlayerAgeGroupPromotion(player) }))
      .filter(({ promotion }) => promotion)
    : [];
  const ageGroupReviewPanel = ageGroupPromotions.length ? `
    <section class="panel player-age-group-review" aria-labelledby="player-age-group-review-title">
      <div class="panel-heading">
        <div><h3 id="player-age-group-review-title">ตรวจเปลี่ยนรุ่น U ตามอายุ</h3><p>คำนวณอายุที่ 1 มกราคมของปีปัจจุบันจากปีเกิดหรืออายุที่บันทึก · ทั้งเลื่อนขึ้นและลดรุ่น · ยังไม่เปลี่ยนจนกว่าจะอนุมัติ</p></div>
        <span class="pill orange">${ageGroupPromotions.length} คน</span>
      </div>
      <div class="player-age-group-review-list">
        ${ageGroupPromotions.map(({ player, promotion }) => `<article class="player-age-group-review-row">
          <div class="player-age-group-review-copy">
            <strong>${escapeHTML(player.nickname || player.name || "นักเตะ")}</strong>
            <small>อายุ ${promotion.age} ปี · ${escapeHTML(promotion.currentGroup)} <span aria-hidden="true">→</span> <b>${escapeHTML(promotion.nextGroup)}</b></small>
          </div>
          <button type="button" class="button ${promotion.direction === "down" ? "button-secondary" : "button-primary"} button-small" data-action="approve-player-age-group" data-player-id="${escapeHTML(player.id)}" aria-label="อนุมัติเปลี่ยน ${escapeHTML(player.nickname || player.name || "นักเตะ")} จาก ${escapeHTML(promotion.currentGroup)} เป็น ${escapeHTML(promotion.nextGroup)}">อนุมัติ${promotion.direction === "down" ? "ลด" : "เลื่อน"}รุ่น</button>
        </article>`).join("")}
      </div>
    </section>` : "";
  const renderCard = (player) => {
    const isRest = player.status === "พักซ้อม";
    const badgeClass = isRest ? "orange" : isArchived(player) ? "slate" : "green";
    const displayName = player.nickname || player.name || "นักเตะ";
    const rawGroup = String(player.group || "").trim();
    const groupMatch = rawGroup.match(/\bU\s*[-–]?\s*(\d{1,2})\b/i);
    const groupLabel = groupMatch ? `U${Number(groupMatch[1])}` : rawGroup || "ไม่ระบุรุ่น";
    const groupBadge = groupMatch ? `U-${Number(groupMatch[1])}` : rawGroup;
    const attendance = data.attendance.filter((item) => item.playerId === player.id && item.status !== "ยังไม่เช็ค");
    const present = attendance.filter((item) => ["มา", "สาย"].includes(item.status)).length;
    const attendanceRate = attendance.length ? `${Math.round(present / attendance.length * 100)}%` : "";
    const cardSubtitle = player.nickname && player.name && player.name !== player.nickname
      ? `“${player.nickname}” · ${player.name}`
      : displayName;
    return `<article class="player-roster-card ${isRest ? "is-resting" : ""}">
      <button type="button" class="player-roster-card-main" data-player-profile="${escapeHTML(player.id)}">
        <span class="player-roster-avatar-wrap">
          ${renderPlayerAvatar(player, "player-roster-avatar")}
          ${groupBadge ? `<span class="player-roster-group-badge" aria-hidden="true">${escapeHTML(groupBadge)}</span>` : ""}
        </span>
        <div class="player-roster-copy">
          <strong>${escapeHTML(groupLabel)}</strong>
          <small>${escapeHTML(cardSubtitle)}</small>
          <span class="player-roster-attendance${attendanceRate ? "" : " is-empty"}">${attendanceRate ? `เข้าเรียน ${attendanceRate}` : "ยังไม่มีข้อมูลเข้าเรียน"}</span>
        </div>
        <span class="pill ${badgeClass}">${escapeHTML(player.status || "กำลังฝึก")}</span>
      </button>
      <div class="player-roster-card-actions" role="group" aria-label="จัดการนักเตะ">
        <button type="button" class="table-action" data-player-profile="${escapeHTML(player.id)}" aria-label="เปิดโปรไฟล์ ${escapeHTML(player.nickname || player.name)}"><span aria-hidden="true">◉</span><span>โปรไฟล์</span></button>
        <button type="button" class="table-action player-details-action" data-action="open-player-roster-details" data-player-id="${escapeHTML(player.id)}" aria-label="ดูข้อมูลเกี่ยวกับนักเตะ ${escapeHTML(player.nickname || player.name)}"><span aria-hidden="true">▤</span><span>ข้อมูลเกี่ยวกับนักเตะ</span></button>
        <button type="button" class="table-action" data-edit-id="${escapeHTML(player.id)}" data-edit-route="players" aria-label="แก้ไข ${escapeHTML(player.nickname || player.name)}" title="แก้ไขข้อมูล"><span aria-hidden="true">✎</span><span>แก้ไข</span></button>
        <button type="button" class="table-action delete" data-delete-id="${escapeHTML(player.id)}" data-delete-route="players" aria-label="ลบ ${escapeHTML(player.nickname || player.name)}" title="ลบรายชื่อนักเตะ"><span aria-hidden="true">×</span><span>ลบ</span></button>
      </div>
    </article>`;
  };
  return `
    ${ageGroupReviewPanel}
    <section class="roster-summary roster-capacity-card">
      <div class="roster-capacity-top">
        <div class="roster-capacity-academy">
          <span class="roster-capacity-icon" aria-hidden="true">⚽</span>
          <span><small>รายชื่อนักเตะ</small><strong title="${escapeHTML(data.academy.name || "อคาเดมี")}">${escapeHTML(data.academy.name || "อคาเดมี")}</strong></span>
        </div>
        <div class="roster-capacity-total" aria-label="นักเตะทั้งหมด ${totalPlayers} คน"><strong>${totalPlayers}</strong><small>คนทั้งหมด</small></div>
      </div>
      <div class="roster-capacity-stat active"><span class="roster-capacity-stat-dot" aria-hidden="true"></span><span>กำลังเรียน</span><strong>${active}<small>คน</small></strong></div>
      <div class="roster-capacity-stat resting"><span class="roster-capacity-stat-dot" aria-hidden="true"></span><span>พักซ้อม</span><strong>${resting}<small>คน</small></strong></div>
      ${resting || playerShowRestingOnly ? `<button type="button" class="resting-only-toggle ${playerShowRestingOnly ? "active" : ""}" data-action="toggle-players-resting" aria-pressed="${playerShowRestingOnly}"><span class="resting-toggle-icon" aria-hidden="true">${playerShowRestingOnly ? "↩" : "Ⅱ"}</span><span>${playerShowRestingOnly ? "แสดงนักเตะทั้งหมด" : "ดูรายชื่อพักซ้อม"}</span><strong>${playerShowRestingOnly ? "ทั้งหมด" : resting}</strong></button>` : `<div class="roster-capacity-clear"><span aria-hidden="true">✓</span> ทุกคนพร้อมฝึกซ้อม</div>`}
    </section>

    <div class="roster-search-bar" role="search" aria-label="ค้นหานักเตะ">
      <span class="roster-search-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path></svg></span>
      <input id="player-inline-search" type="search" value="${escapeHTML(searchText)}" placeholder="ค้นหาชื่อนักเตะ..." aria-label="ค้นหาชื่อนักเตะ">
    </div>

    <div class="roster-primary-row" aria-label="การดำเนินการหลัก">
      <button type="button" class="roster-btn-add" data-add-record="players"><span class="roster-primary-icon" aria-hidden="true">＋</span><strong>เพิ่มนักเตะ</strong></button>
      <button type="button" class="roster-btn-apply" data-action="open-player-application">
        <span class="roster-apply-icon" aria-hidden="true">📝</span>
        <span class="roster-apply-copy"><strong>ใบสมัคร</strong><small>สำหรับผู้ปกครอง</small></span>
        ${pendingApps ? `<em class="roster-badge-count" aria-label="ใบสมัครใหม่ ${pendingApps} รายการ">${pendingApps}</em>` : ""}
      </button>
    </div>

    <div class="roster-actions-2col">
      <button type="button" class="roster-tint-btn mint" data-action="open-bulk-player-add"><span aria-hidden="true">👥</span><strong>เพิ่มชื่อหลายคน</strong></button>
      <button type="button" class="roster-tint-btn sky" data-action="open-roster-import"><span aria-hidden="true">📥</span><strong>นำเข้า Excel / Form</strong></button>
      <input id="roster-import-file" type="file" accept=".csv,.tsv,.txt,.xlsx,.xls" hidden>
      <button type="button" class="roster-tint-btn sky" data-action="export-player-evaluations"><span aria-hidden="true">📊</span><strong>Export รายงานประเมิน</strong></button>
      <button type="button" class="roster-tint-btn mint" data-action="open-bulk-player-move"><span aria-hidden="true">⇄</span><strong>ย้ายรุ่น / สนาม</strong></button>
    </div>

    <section class="roster-filter-disclosure ${filterPanelOpen ? "is-open" : ""}">
      <button type="button" class="roster-filter-summary" data-action="toggle-player-filters" aria-controls="roster-filter-content" aria-expanded="${filterPanelOpen}">
        <span class="roster-filter-summary-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16l-6.2 7.1v5.1l-3.6 1.8v-6.9z"></path></svg></span>
        <span class="roster-filter-summary-copy"><strong>ตัวกรองรายชื่อ</strong><small>${activeFilterLabels.length ? activeFilterLabels.join(" · ") : "สนาม · รุ่น · สถานะ"}</small></span>
        <span class="roster-filter-summary-count">${activeFilterLabels.length ? `${activeFilterLabels.length} ใช้งาน` : "ปรับ"}</span>
        <span class="roster-filter-summary-chevron" aria-hidden="true">⌄</span>
      </button>
      <section id="roster-filter-content" class="roster-filter-panel" aria-label="ตัวกรองรายชื่อนักเตะ" ${filterPanelOpen ? "" : "hidden"}>
      <div class="roster-filter-heading">
        <div><strong>ตัวเลือกเพิ่มเติม</strong><small>เลือกสนาม รุ่น หรือสถานะ</small></div>
        ${hasPlayerFilters ? `<button type="button" class="roster-filter-clear" data-action="clear-player-filters">ล้างตัวกรอง</button>` : ""}
      </div>
      <div class="roster-filter-inline">
        <label class="roster-branch-filter"><span>สนามฝึกซ้อม</span><select id="player-branch-filter" class="venue-pill-select" aria-label="กรองตามสนาม">
          <option value="">ทุกสนาม</option>${data.branches.map((branch) => `<option value="${escapeHTML(branch.id)}" ${branch.id === playerBranchFilter ? "selected" : ""}>${escapeHTML(branch.name || branch.id)}</option>`).join("")}
        </select></label>
        <div class="roster-filter-section">
          <div class="roster-filter-label"><strong>รุ่น / กลุ่ม</strong><small>เลือกได้หนึ่งรายการ</small></div>
          <div class="roster-group-filters" role="group" aria-label="กรองตามรุ่น">
          <button type="button" class="${playerGroupFilter ? "" : "active"}" data-player-group="" aria-pressed="${!playerGroupFilter}">ทั้งหมด <span>${data.players.length}</span></button>
          ${groups.map((group) => `<button type="button" class="${playerGroupFilter === group ? "active" : ""}" data-player-group="${escapeHTML(group)}" aria-pressed="${playerGroupFilter === group}">${escapeHTML(group)} <span>${data.players.filter((player) => player.group === group).length}</span></button>`).join("")}
          ${!groups.length ? `<button type="button" class="roster-group-empty" data-page="groups">สร้างรุ่น / กลุ่ม ›</button>` : ""}
          </div>
        </div>
      </div>
      <div class="roster-filter-section roster-filter-status-section">
        <div class="roster-filter-label"><strong>สถานะนักเตะ</strong><small>เลือกเพื่อกรองรายชื่อ</small></div>
        <div class="roster-status-filters" role="group" aria-label="สถานะนักเตะ">
          ${["", "กำลังฝึก", "พักซ้อม", "ใบสมัครใหม่", "รอรายละเอียด", "ย้ายอคาเดมี", "จบหลักสูตร"].map((status) => `<button type="button" class="${playerStatusFilter === status ? "active" : ""}" data-player-status="${escapeHTML(status)}" aria-pressed="${playerStatusFilter === status}">${status || "ทั้งหมด"} <span>${status ? data.players.filter((player) => player.status === status).length : data.players.length}</span></button>`).join("")}
        </div>
      </div>
      </section>
    </section>
    <div class="roster-sort-bar">
      <label class="roster-sort-control"><span>เรียงลำดับ</span><select id="player-ranking-mode" class="filter-select" aria-label="เรียงลำดับนักเตะ">
        <option value="nickname" ${playerRankingMode === "nickname" ? "selected" : ""}>ชื่อเล่น</option>
        <option value="name" ${playerRankingMode === "name" ? "selected" : ""}>ชื่อจริง</option>
        <option value="matches" ${playerRankingMode === "matches" ? "selected" : ""}>แมตช์มากที่สุด</option>
        <option value="attendance" ${playerRankingMode === "attendance" ? "selected" : ""}>เข้าซ้อมมากที่สุด</option>
        <option value="month" ${playerRankingMode === "month" ? "selected" : ""}>เข้าเดือนนี้มากที่สุด</option>
      </select></label>
      <div class="roster-sort-meta">
        <span class="roster-result-count">พบ <strong>${visiblePlayers.length}</strong> คน</span>
        <button type="button" class="text-link-btn" data-action="export-csv" aria-label="ส่งออกรายชื่อนักเตะเป็น CSV">CSV</button>
        <button type="button" class="text-link-btn" data-action="print" aria-label="พิมพ์รายชื่อนักเตะ">พิมพ์</button>
      </div>
    </div>

    <section class="roster-cards-section">
      ${visiblePlayers.length ? `<div class="player-card-grid">${visiblePlayers.map(renderCard).join("")}</div>` : `<section class="panel"><div class="empty-state"><strong>ไม่พบนักเตะในตัวกรองนี้</strong>เพิ่มนักเตะใหม่หรือล้างตัวกรองเพื่อดูทั้งหมด<button type="button" class="button button-primary" data-add-record="players">＋ เพิ่มนักเตะ</button></div></section>`}
      ${archivedPlayers.length ? `<details class="panel archived-players-box"><summary>🗂️ รายชื่อเก่า (${archivedPlayers.length}) · เก็บไว้เพื่อรายรับย้อนหลัง</summary><div class="player-card-grid">${archivedPlayers.map(renderCard).join("")}</div></details>` : ""}
    </section>
    <div class="notice">ข้อมูลสุขภาพและผู้ปกครองจัดเก็บใน Supabase ภายใต้บัญชีนี้ โปรดดูแลข้อมูลอย่างเหมาะสม</div>
  `;
}

