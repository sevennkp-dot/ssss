function getParentAttendanceReportBranchPlayers() {
  const isActive=(player)=>!["พักซ้อม","ย้ายอคาเดมี","จบหลักสูตร"].includes(player.status);
  return data.players.filter((player)=>isActive(player)&&(!parentAttendanceReportBranch||player.branch===parentAttendanceReportBranch));
}

function getParentAttendanceReportPlayers() {
  return getParentAttendanceReportBranchPlayers().filter((player)=>!parentAttendanceReportGroup||player.group===parentAttendanceReportGroup);
}

function renderParentAttendanceReportBuilder() {
  const branchPlayers=getParentAttendanceReportBranchPlayers();
  const players=getParentAttendanceReportPlayers();
  const selectedPlayer=players.find((player)=>String(player.id)===String(parentAttendanceReportPlayerId));
  const query=parentAttendanceReportPlayerSearch.trim().toLocaleLowerCase("th");
  const suggestions=!selectedPlayer&&query
    ?players.filter((player)=>[player.nickname,player.name,player.group].filter(Boolean).some((value)=>String(value).toLocaleLowerCase("th").includes(query))).slice(0,8)
    :[];
  const groups=availablePlayerGroups();
  const branchOptions=data.branches.map((branch)=>{
    const count=data.players.filter((player)=>!["พักซ้อม","ย้ายอคาเดมี","จบหลักสูตร"].includes(player.status)&&player.branch===branch.id).length;
    return `<option value="${escapeHTML(branch.id)}" ${branch.id===parentAttendanceReportBranch?"selected":""}>สนาม: ${escapeHTML(branch.name||branch.id)} (${count})</option>`;
  }).join("");
  const groupButtons=`<button type="button" class="parent-report-group-chip ${!parentAttendanceReportGroup?"active":""}" data-action="set-parent-report-group" data-group="">ทั้งหมด <span>${branchPlayers.length}</span></button>${groups.map((group)=>`<button type="button" class="parent-report-group-chip ${parentAttendanceReportGroup===group?"active":""}" data-action="set-parent-report-group" data-group="${escapeHTML(group)}">${escapeHTML(group)} <span>${branchPlayers.filter((player)=>player.group===group).length}</span></button>`).join("")}`;
  const selectedPlayerMarkup=selectedPlayer
    ?`<div class="parent-report-selected-player"><span class="attendance-report-player-mark" aria-hidden="true">♟</span><span><strong>${escapeHTML(selectedPlayer.nickname||selectedPlayer.name||"นักเตะ")}</strong><small>${escapeHTML([selectedPlayer.name&&selectedPlayer.nickname&&selectedPlayer.name!==selectedPlayer.nickname?selectedPlayer.name:"",selectedPlayer.group||"ไม่ระบุรุ่น"].filter(Boolean).join(" · "))}</small></span><button type="button" data-action="clear-parent-report-player" aria-label="ล้างนักเตะที่เลือก">×</button></div>`
    :`<label class="parent-report-player-search"><span aria-hidden="true">⌕</span><input id="parent-report-player-search" type="search" value="${escapeHTML(parentAttendanceReportPlayerSearch)}" aria-label="ค้นหานักเตะสำหรับรายงาน" placeholder="พิมพ์ชื่อเพื่อเลือก 1 คน (เว้นว่าง = ทั้งทีม)" autocomplete="off"></label>
      ${query?`<div class="parent-report-player-suggestions" role="listbox" aria-label="ผลการค้นหานักเตะ">${suggestions.length?suggestions.map((player)=>`<button type="button" role="option" data-action="select-parent-report-player" data-player-id="${escapeHTML(player.id)}"><strong>${escapeHTML(player.nickname||player.name||"นักเตะ")}</strong><small>${escapeHTML([player.name&&player.nickname&&player.name!==player.nickname?player.name:"",player.group||"ไม่ระบุรุ่น"].filter(Boolean).join(" · "))}</small></button>`).join(""):`<p>ไม่พบนักเตะในตัวกรองนี้</p>`}</div>`:""}`;
  return `<section class="parent-report-builder" aria-label="ตัวเลือกรายงานส่งผู้ปกครอง">
    <section class="parent-report-audience-card">
      <label class="parent-report-field-label" for="parent-report-branch">เลือกกลุ่มและสนาม</label>
      <select id="parent-report-branch" class="parent-report-branch-select"><option value="" ${!parentAttendanceReportBranch?"selected":""}>📍 สนาม: ทุกสนาม (${data.players.filter((player)=>!["พักซ้อม","ย้ายอคาเดมี","จบหลักสูตร"].includes(player.status)).length})</option>${branchOptions}</select>
      <div class="parent-report-group-heading"><span aria-hidden="true">👥</span><span>รุ่น</span></div>
      <div class="parent-report-group-chips" role="group" aria-label="เลือกรุ่นนักเตะ">${groupButtons}</div>
      <div class="parent-report-field-label">เลือกเฉพาะรายคน</div>
      <div class="parent-report-player-picker">${selectedPlayerMarkup}</div>
    </section>
    <section class="parent-report-daily-card">
      <header class="parent-report-daily-heading"><span aria-hidden="true">📋</span><div><h3>รายงานรายวัน</h3><p>สรุปการเข้าซ้อมและ RPE ของวันที่เลือก</p></div></header>
      <label class="parent-report-field-label" for="parent-report-date">วันที่รายงาน</label>
      <input id="parent-report-date" class="parent-report-date-input" type="date" value="${escapeHTML(parentAttendanceReportDate)}">
      <div class="parent-report-field-label">แสดงข้อมูล</div>
      <div class="parent-report-mode-options" role="group" aria-label="เลือกข้อมูลในรายงาน">
        <button type="button" class="${parentAttendanceReportMode==="attendance"?"active":""}" data-action="set-parent-report-mode" data-mode="attendance" aria-pressed="${parentAttendanceReportMode==="attendance"}">📋 เช็คชื่อ</button>
        <button type="button" class="${parentAttendanceReportMode==="rpe"?"active":""}" data-action="set-parent-report-mode" data-mode="rpe" aria-pressed="${parentAttendanceReportMode==="rpe"}">🔥 RPE</button>
        <button type="button" class="${parentAttendanceReportMode==="both"?"active":""}" data-action="set-parent-report-mode" data-mode="both" aria-pressed="${parentAttendanceReportMode==="both"}">📋 + 🔥 ทั้งสอง</button>
      </div>
      <label class="parent-report-present-only"><input type="checkbox" ${parentAttendanceReportPresentOnly?"checked":""} data-parent-report-present-only><span>✅ แสดงเฉพาะคนมาซ้อม (รวมสาย)</span></label>
      <div class="parent-report-sort">
        <span class="parent-report-field-label">เรียงรายชื่อตาม</span>
        <div class="parent-report-sort-options" role="group" aria-label="เรียงรายชื่อตาม">
          <button type="button" class="${parentAttendanceReportSort==="nickname"?"active":""}" data-action="set-parent-report-sort" data-sort="nickname" aria-pressed="${parentAttendanceReportSort==="nickname"}">ชื่อเล่น</button>
          <button type="button" class="${parentAttendanceReportSort==="name"?"active":""}" data-action="set-parent-report-sort" data-sort="name" aria-pressed="${parentAttendanceReportSort==="name"}">ชื่อจริง</button>
          <button type="button" class="${parentAttendanceReportSort==="group"?"active":""}" data-action="set-parent-report-sort" data-sort="group" aria-pressed="${parentAttendanceReportSort==="group"}">รุ่น</button>
        </div>
      </div>
      <button type="button" class="parent-report-create-button" data-action="create-parent-attendance-report">สร้างรายงานรายวัน <span aria-hidden="true">→</span></button>
    </section>
    <section class="parent-report-period-card parent-report-weekly-card">
      <header class="parent-report-period-heading"><span aria-hidden="true">🗓️</span><div><h3>สรุปรายสัปดาห์</h3><p>% เข้าอคาเดมี + อันดับ · 7 วันย้อนหลัง</p></div></header>
      <label class="parent-report-field-label" for="parent-report-week-date">วันที่อ้างอิง</label>
      <input id="parent-report-week-date" class="parent-report-date-input" type="date" value="${escapeHTML(parentAttendanceReportWeekDate)}" required>
      <p class="parent-report-period-note">นับ 7 วันย้อนหลังจากวันที่เลือก (รวมวันนั้น)</p>
      <button type="button" class="parent-report-period-button" data-action="create-parent-attendance-weekly-report">สร้างรายงานรายสัปดาห์</button>
    </section>
    <section class="parent-report-period-card parent-report-monthly-card">
      <header class="parent-report-period-heading"><span aria-hidden="true">📊</span><div><h3>สรุปรายเดือน</h3><p>% เข้าอคาเดมี + อันดับ · ต้นเดือนถึงสิ้นเดือน</p></div></header>
      <label class="parent-report-field-label" for="parent-report-month">เดือนที่รายงาน</label>
      <input id="parent-report-month" class="parent-report-date-input" type="month" value="${escapeHTML(parentAttendanceReportMonth)}" required>
      <button type="button" class="parent-report-period-button" data-action="create-parent-attendance-monthly-report">สร้างรายงานรายเดือน</button>
    </section>
    <button type="button" class="button button-secondary parent-report-close-button" data-close-dialog>ปิด</button>
  </section>`;
}

function renderAttendance() {
  const date = $("#attendance-date")?.value || attendanceSelectedDate || todayISO();
  const isRestingPlayer = (player) => player.status === "พักซ้อม";
  const isActivePlayer = (player) => !["พักซ้อม", "ย้ายอคาเดมี", "จบหลักสูตร"].includes(player.status);
  const poolPlayers = attendanceShowResting ? data.players.filter((p) => !["ย้ายอคาเดมี", "จบหลักสูตร"].includes(p.status)) : data.players.filter(isActivePlayer);
  const restingCount = data.players.filter(isRestingPlayer).length;
  const groups = [...new Set(poolPlayers.map((item) => item.group).filter(Boolean))].sort((a, b) => a.localeCompare(b, "th"));
  if (!groups.includes(attendanceGroupFilter)) attendanceGroupFilter = "";
  if (!data.branches.some((branch) => branch.id === attendanceBranchFilter)) attendanceBranchFilter = "";
  const group = attendanceGroupFilter;
  const branch = $("#attendance-branch")?.value ?? attendanceBranchFilter;
  const branchPlayers = poolPlayers.filter((player) => !branch || player.branch === branch);
  let players = branchPlayers.filter((player) => !group || player.group === group);
  const playerIds = new Set(players.map((player) => player.id));
  const dayRecords = data.attendance.filter((item) => item.date === date && playerIds.has(item.playerId));
  const count = (status) => dayRecords.filter((item) => item.status === status).length;
  const checked = dayRecords.filter((item) => item.status && item.status !== "ยังไม่เช็ค").length;
  const getPlayerAttendanceStatus = (player) => {
    const rec = dayRecords.find((item) => item.playerId === player.id);
    return !rec || !rec.status ? "ยังไม่เช็ค" : rec.status;
  };
  const uncheckedList = players.filter((player) => getPlayerAttendanceStatus(player) === "ยังไม่เช็ค");
  const presentPlayers = players.filter((player) => {
    const rec = dayRecords.find((item) => item.playerId === player.id);
    return rec && ["มา", "สาย"].includes(rec.status);
  });
  const rpeTargetPlayers = presentPlayers;
  const rpeTargetIds = new Set(rpeTargetPlayers.map((p) => p.id));
  const rpeRecords = data.wellness.filter((item) => item.date === date && rpeTargetIds.has(item.playerId) && Number(item.rpe) > 0);
  const branches = data.branches.map((item) => {
    const cnt = poolPlayers.filter((p) => p.branch === item.id).length;
    return `<option value="${escapeHTML(item.id)}" ${item.id === branch ? "selected" : ""}>สนาม: ${escapeHTML(item.name || item.id)} (${cnt})</option>`;
  }).join("");
  const sortList = (list, mode) => [...list].sort((a, b) => {
    if (mode === "name") return String(a.name || "").localeCompare(String(b.name || ""), "th");
    if (mode === "group") return String(a.group || "").localeCompare(String(b.group || ""), "th") || String(a.nickname || a.name).localeCompare(String(b.nickname || b.name), "th");
    return String(a.nickname || a.name || "").localeCompare(String(b.nickname || b.name || ""), "th");
  });
  const statusFilteredPlayers = attendanceStatusFilter ? players.filter((player) => getPlayerAttendanceStatus(player) === attendanceStatusFilter) : players;
  let visibleAttendancePlayers = sortList(attendanceShowUncheckedOnly ? uncheckedList : statusFilteredPlayers, attendanceSortBy);
  const visibleRpePlayers = sortList(rpeTargetPlayers, rpeSortBy);
  const groupButtons = `<button type="button" class="${!group ? "active" : ""}" data-attendance-group="">ทั้งหมด <span>${branchPlayers.length}</span></button>${groups.map((item) => `<button type="button" class="${group === item ? "active" : ""}" data-attendance-group="${escapeHTML(item)}">${escapeHTML(item)} <span>${branchPlayers.filter((p) => p.group === item).length}</span></button>`).join("")}`;
  const isToday = date === todayISO();
  const dateSubtitle = `${formatDate(date, { weekday: "long" })}${isToday ? " · วันนี้" : ` · ${formatDate(date, { day: "numeric", month: "short" })}`}`;
  const rpeScaleLegend = [
    ["1-2", "เบามาก", "tier-1"],
    ["3-4", "เบา-กลาง", "tier-2"],
    ["5-6", "ค่อนข้างหนัก", "tier-3"],
    ["7-8", "หนัก", "tier-4"],
    ["9-10", "หนักสุด", "tier-5"]
  ];
  return `
    <section class="attendance-date-card">
      <button type="button" class="date-step-button" data-attendance-step="-1" aria-label="วันก่อนหน้า">‹</button>
      <label class="attendance-date-input"><input id="attendance-date" type="date" value="${escapeHTML(date)}" aria-label="วันที่เช็คชื่อ"></label>
      <button type="button" class="date-step-button" data-attendance-step="1" aria-label="วันถัดไป">›</button>
      <p>${escapeHTML(dateSubtitle)}</p>
      <div class="attendance-shortcuts">
        <button type="button" class="attendance-shortcut shortcut-green" data-action="open-parent-attendance-report"><span class="shortcut-badge">📩</span><div><strong>รายงานผู้ปกครอง</strong><small>เลือกข้อมูลแล้วส่งทาง LINE</small></div></button>
        <button type="button" class="attendance-shortcut shortcut-blue" data-page="attendanceTrends"><span class="shortcut-badge">📈</span><div><strong>เทียบ/แนวโน้ม</strong><small>สถิติการเข้าซ้อม</small></div></button>
        <button type="button" class="attendance-shortcut shortcut-navy" data-page="attendanceSummary"><span class="shortcut-badge">📊</span><div><strong>ภาพรวมสัปดาห์</strong><small>ทั้งทีม · ส่งกลุ่มโค้ช</small></div></button>
        <button type="button" class="attendance-shortcut" data-action="open-move-attendance"><span class="shortcut-badge">📅</span><div><strong>เช็คผิดวัน?</strong><small>ย้ายข้อมูลไปอีกวัน</small></div></button>
      </div>
    </section>

    <button type="button" class="attendance-rpe-notice" data-attendance-mode="rpe">
      <span class="attendance-rpe-icon">🎯</span><span><strong>RPE วันนี้ · ${rpeRecords.length ? `กรอกแล้ว ${rpeRecords.length} คน` : "ยังไม่มีข้อมูล"}</strong><small>กรอกหลังซ้อมในโหมด "กรอก RPE"</small></span><span>ดู ▾</span>
    </button>

    <div class="attendance-mode-tabs" role="group" aria-label="เลือกงานเช็คชื่อ">
      <button type="button" class="${attendanceMode === "attendance" ? "active" : ""}" data-attendance-mode="attendance">📋 เช็คชื่อ</button>
      <button type="button" class="${attendanceMode === "rpe" ? "active" : ""}" data-attendance-mode="rpe">🎯 กรอก RPE ${presentPlayers.length ? `<span class="tab-badge-purple">มา ${presentPlayers.length} คน</span>` : ""}</button>
    </div>

    <div class="attendance-filter-card">
      <select id="attendance-branch" class="venue-pill-select" aria-label="กรองตามสนาม"><option value="">สนาม: ทุกสนาม (${poolPlayers.length})</option>${branches}</select>
      <div class="roster-group-filters" role="group" aria-label="กรองตามรุ่น">${groupButtons}</div>
    </div>

    ${attendanceMode === "attendance" ? `
      <section class="panel attendance-panel">
        <div class="attendance-summary-heading">
          <div><strong>เช็คแล้ว ${checked}/${players.length} คน</strong><span>เหลือ ${uncheckedList.length} คน</span></div>
          <button type="button" class="unchecked-pill-btn ${attendanceShowUncheckedOnly ? "active" : ""}" data-action="attendance-toggle-unchecked">👀 ยังไม่เช็ค (${uncheckedList.length})</button>
        </div>
        <div class="attendance-progress"><span style="width:${players.length ? Math.round(checked / players.length * 100) : 0}%"></span></div>
        ${uncheckedList.length ? `<p class="unchecked-preview">${escapeHTML(uncheckedList.slice(0, 6).map((p) => p.nickname || p.name).join(", "))}${uncheckedList.length > 6 ? ` และอีก ${uncheckedList.length - 6} คน` : ""}</p>` : ""}
        <div class="attendance-4boxes">
          <div class="att-box green"><strong>${count("มา") + count("สาย")}</strong><span>มา</span></div>
          <div class="att-box red"><strong>${count("ขาด")}</strong><span>ขาด</span></div>
          <div class="att-box amber"><strong>${count("ลา")}</strong><span>ลา</span></div>
          <div class="att-box pink"><strong>${count("เจ็บ")}</strong><span>🤕 เจ็บ</span></div>
        </div>
        <div class="attendance-bulk-actions">
          <button type="button" class="button button-secondary button-small ${attendanceShowResting ? "active" : ""}" data-action="attendance-toggle-resting">⏸️ ดูนักเตะพักซ้อม (${restingCount} คน)</button>
          <button type="button" class="att-all-present-btn" data-action="attendance-all-present" ${uncheckedList.length ? "" : "disabled"}>✅ มาทุกคน (${uncheckedList.length} ที่เหลือ)</button>
          <button type="button" class="button button-secondary button-small" data-action="attendance-clear" ${checked ? "" : "disabled"}>🚫 ล้าง/ไม่มีซ้อม</button>
          <button type="button" class="button button-secondary button-small" data-action="export-attendance">CSV</button>
        </div>
        <div class="sort-pill-row">
          <span>เรียง:</span>
          <button type="button" class="${attendanceSortBy === "nickname" ? "active" : ""}" data-attendance-sort="nickname">ชื่อเล่น</button>
          <button type="button" class="${attendanceSortBy === "name" ? "active" : ""}" data-attendance-sort="name">ชื่อจริง</button>
          <button type="button" class="${attendanceSortBy === "group" ? "active" : ""}" data-attendance-sort="group">รุ่น</button>
        </div>
        ${attendanceStatusFilter ? `<div class="attendance-status-filter-note"><span>แสดงสถานะ <strong>${escapeHTML(attendanceStatusFilter)}</strong> · ${visibleAttendancePlayers.length} คน</span><button type="button" data-action="clear-attendance-status-filter">ล้างตัวกรอง</button></div>` : ""}
        ${visibleAttendancePlayers.length ? `<div class="attendance-tap-list">${visibleAttendancePlayers.map((player) => {
          const record = dayRecords.find((item) => item.playerId === player.id);
          const status = record?.status || "ยังไม่เช็ค";
          return `<article class="attendance-tap-row">
            <div class="attendance-tap-person">
              ${renderPlayerAvatar(player, "person-avatar")}
              <div><strong>${renderPlayerNameLink(player)}</strong><small>${escapeHTML(player.group || "ไม่ระบุรุ่น")}${status === "สาย" ? " · ⏰ มาสาย" : ""}${record?.note ? ` · ${escapeHTML(record.note)}` : ""}</small></div>
            </div>
            <div class="attendance-tap-buttons" role="group" aria-label="สถานะ ${escapeHTML(player.nickname || player.name)}">
              <button type="button" class="tap-status-btn s-present ${status === "มา" ? "active" : ""}" data-attendance-status="มา" data-attendance-player="${escapeHTML(player.id)}" data-attendance-date="${escapeHTML(date)}">มา</button>
              <button type="button" class="tap-status-btn s-absent ${status === "ขาด" ? "active" : ""}" data-attendance-status="ขาด" data-attendance-player="${escapeHTML(player.id)}" data-attendance-date="${escapeHTML(date)}">ขาด</button>
              <button type="button" class="tap-status-btn s-leave ${status === "ลา" ? "active" : ""}" data-attendance-status="ลา" data-attendance-player="${escapeHTML(player.id)}" data-attendance-date="${escapeHTML(date)}">ลา</button>
              <button type="button" class="tap-status-btn s-injured ${status === "เจ็บ" ? "active" : ""}" data-attendance-status="เจ็บ" data-attendance-player="${escapeHTML(player.id)}" data-attendance-date="${escapeHTML(date)}" title="บันทึกอาการบาดเจ็บ (ไม่นับเป็นขาดซ้อม)">บาดเจ็บ</button>
              <button type="button" class="tap-status-more" data-action="attendance-extra" data-player-id="${escapeHTML(player.id)}" data-record-date="${escapeHTML(date)}" aria-label="ตัวเลือกเพิ่ม — ${escapeHTML(player.nickname || player.name)}">⋯</button>
            </div>
          </article>`;
        }).join("")}</div>` : `<div class="empty-state"><strong>ไม่พบนักเตะในตัวกรองนี้</strong><button type="button" class="button button-primary" data-action="clear-attendance-filters">ล้างตัวกรอง</button></div>`}
      </section>
      ${checked && !attendanceShareBannerDismissed ? `
      <div class="floating-share-bar">
        <div><strong>${escapeHTML(group || branchName(branch) || "ทั้งทีม")} · เช็คชื่อแล้ว ${checked}/${players.length} คน</strong><small>ส่งสรุปการมาซ้อมวันนี้ทาง LINE</small></div>
        <button type="button" class="floating-share-btn" data-action="share-attendance-today">📲 แชร์ผ่าน LINE</button>
        <button type="button" class="floating-bar-close" data-action="dismiss-attendance-share" aria-label="ซ่อน">×</button>
      </div>` : ""}
    ` : `
      <section class="panel rpe-panel">
        <button type="button" class="rpe-set-all-btn" data-action="rpe-set-all" ${presentPlayers.length ? "" : "disabled"}>⚡ ใส่ RPE เท่ากันทั้งทีม</button>
        <div class="rpe-scale-legend">${rpeScaleLegend.map(([num, label, cls]) => `<div class="rpe-legend-chip ${cls}"><strong>${num}</strong><small>${label}</small></div>`).join("")}</div>
        <div class="sort-pill-row">
          <span>เรียง:</span>
          <button type="button" class="${rpeSortBy === "nickname" ? "active" : ""}" data-rpe-sort="nickname">ชื่อเล่น</button>
          <button type="button" class="${rpeSortBy === "name" ? "active" : ""}" data-rpe-sort="name">ชื่อจริง</button>
          <button type="button" class="${rpeSortBy === "group" ? "active" : ""}" data-rpe-sort="group">รุ่น</button>
        </div>
        <div class="rpe-list-header"><strong>รายชื่อกรอก RPE · ${visibleRpePlayers.length} คน</strong><span>กรอกแล้ว ${rpeRecords.length}/${visibleRpePlayers.length}</span></div>
        <p class="notice">กรอก RPE ได้เฉพาะนักเตะที่เช็คชื่อ “มา” หรือ “สาย” แล้ว</p>
        ${visibleRpePlayers.length ? `<div class="rpe-player-cards">
          ${visibleRpePlayers.map((player) => {
            const wellness = data.wellness.find((item) => item.date === date && item.playerId === player.id);
            const currentRpe = Number(wellness?.rpe || 0);
            const dur = wellness?.duration || rpeTeamMinutes || "";
            return `<article class="rpe-player-card">
              <div class="rpe-card-top">
                ${renderPlayerAvatar(player, "person-avatar")}
                <div><strong>${renderPlayerNameLink(player)}</strong><small>${escapeHTML(player.group || "ไม่ระบุรุ่น")}</small></div>
                <button type="button" class="rpe-duration-pill" data-action="edit-player-rpe-duration" data-player-id="${escapeHTML(player.id)}" data-record-date="${escapeHTML(date)}">⏱ ${dur ? `${escapeHTML(dur)} นาที` : "— นาที"}</button>
                <span class="rpe-status-pill ${currentRpe ? "filled" : ""}">${currentRpe ? `RPE ${currentRpe}` : "ยังไม่กรอก"}</span>
              </div>
              <div class="rpe-10-grid" role="group" aria-label="RPE ${escapeHTML(player.nickname || player.name)}">
                ${Array.from({ length: 10 }, (_, idx) => {
                  const val = idx + 1;
                  const tier = val <= 2 ? "t1" : val <= 4 ? "t2" : val <= 6 ? "t3" : val <= 8 ? "t4" : "t5";
                  return `<button type="button" class="rpe-num-btn ${tier} ${currentRpe === val ? "active" : ""}" data-rpe-tap="${val}" data-player-id="${escapeHTML(player.id)}" data-record-date="${escapeHTML(date)}">${val}</button>`;
                }).join("")}
              </div>
            </article>`;
          }).join("")}
        </div>` : `<div class="empty-state"><strong>ยังไม่มีนักเตะที่เช็คชื่อมา/สาย</strong><p>กรุณาเช็คชื่อก่อน แล้วจึงกรอก RPE ได้</p></div>`}
      </section>
      <div class="floating-rpe-save-bar">
        <div class="floating-rpe-label">🔥 กรอก RPE รายคน → ใส่เวลารวม → บันทึกทีเดียว</div>
        <div class="floating-rpe-controls">
          <input id="rpe-team-minutes" type="number" min="1" max="300" placeholder="เวลาซ้อมรวม (นาที)" value="${escapeHTML(rpeTeamMinutes)}" aria-label="เวลาซ้อมรวม (นาที)">
          <button type="button" class="floating-rpe-save-btn" data-action="save-bulk-rpe">💾 บันทึก</button>
        </div>
      </div>
    `}`;
}

