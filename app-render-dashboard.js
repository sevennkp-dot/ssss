function renderDashboard() {
  const today = todayISO();
  const hour = new Date().getHours();
  const greetingText = hour < 12 ? "สวัสดีตอนเช้า" : hour < 17 ? "สวัสดีตอนบ่าย" : "สวัสดีตอนเย็น";
  if (dashboardBranchFilter !== UNASSIGNED_BRANCH_FILTER && !data.branches.some((branch) => branch.id === dashboardBranchFilter)) dashboardBranchFilter = "";
  const matchesDashboardBranch = (item) => !dashboardBranchFilter
    || (dashboardBranchFilter === UNASSIGNED_BRANCH_FILTER ? !item.branch : item.branch === dashboardBranchFilter);
  const players = data.players.filter(matchesDashboardBranch);
  const isRestingPlayer = (player) => player.status === "พักซ้อม";
  const isActivePlayer = (player) => !["พักซ้อม", "ย้ายอคาเดมี", "จบหลักสูตร"].includes(player.status);
  const activePlayers = players.filter(isActivePlayer);
  const restingPlayers = players.filter(isRestingPlayer).sort((a, b) => String(a.nickname || a.name).localeCompare(String(b.nickname || b.name), "th"));
  const medicalAlertPlayers = activePlayers.filter((player) => {
    const note = String(player.medical || "").trim();
    return note && !/^ไม่มี/.test(note) && note !== "-";
  });
  const playerIds = new Set(activePlayers.map((player) => player.id));
  const todayRecords = data.attendance.filter((item) => item.date === today && playerIds.has(item.playerId));
  const countAttendance = (status) => todayRecords.filter((item) => item.status === status).length;
  const checked = todayRecords.filter((item) => item.status && item.status !== "ยังไม่เช็ค").length;
  const attended = countAttendance("มา") + countAttendance("สาย");
  const uncheckedCount = Math.max(0, activePlayers.length - checked);
  const attendancePct = checked ? Math.round(attended / checked * 100) : 0;
  const completion = activePlayers.length ? Math.round(checked / activePlayers.length * 100) : 0;
  const wellnessToday = data.wellness.filter((item) => item.date === today && playerIds.has(item.playerId));
  const wellnessRatedToday = wellnessToday.filter((item) => [item.sleep, item.energy, item.soreness, item.stress, item.readiness].some((v) => Number(v) > 0));
  const wellnessAvgScore = (() => {
    const vals = wellnessRatedToday.flatMap((item) => [item.sleep, item.energy, item.soreness, item.stress, item.readiness].map(Number).filter((n) => Number.isFinite(n) && n > 0));
    return vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 20) : null;
  })();
  const wellnessCompletionPct = activePlayers.length ? Math.min(100, Math.round(wellnessRatedToday.length / activePlayers.length * 100)) : 0;
  const rpeValues = wellnessToday.map((item) => Number(item.rpe)).filter((value) => Number.isFinite(value) && value > 0);
  const avgRpe = rpeValues.length ? (rpeValues.reduce((sum, value) => sum + value, 0) / rpeValues.length).toFixed(1) : "—";
  const loadDates = Array.from({ length: 7 }, (_, index) => shiftISODate(today, index - 6));
  const rpeLoadRecords = data.wellness.filter((item) => loadDates.includes(item.date) && playerIds.has(item.playerId)
    && Number.isFinite(Number(item.rpe)) && Number(item.rpe) > 0);
  const dailyLoads = loadDates.map((date) => {
    const records = rpeLoadRecords.filter((item) => item.date === date);
    const total = records.reduce((sum, item) => sum + Number(item.rpe) * (Number(item.duration) || 1), 0);
    const avg = records.length ? (records.reduce((sum, item) => sum + Number(item.rpe), 0) / records.length).toFixed(1) : "";
    return { date, total: Math.round(total), count: records.length, avg };
  });
  const weeklyLoadTotal = dailyLoads.reduce((sum, item) => sum + item.total, 0);
  const loadedPlayerIds = new Set(rpeLoadRecords.map((item) => item.playerId));
  const weeklyRpeAverage = rpeLoadRecords.length ? (rpeLoadRecords.reduce((sum, item) => sum + Number(item.rpe), 0) / rpeLoadRecords.length).toFixed(1) : "—";
  const averageLoadPerPlayer = loadedPlayerIds.size ? Math.round(weeklyLoadTotal / loadedPlayerIds.size) : "—";
  const loadByPlayer = activePlayers.map((player) => {
    const records = rpeLoadRecords.filter((item) => item.playerId === player.id);
    const total = records.reduce((sum, item) => sum + Number(item.rpe) * (Number(item.duration) || 1), 0);
    const rpeAverage = records.length ? records.reduce((sum, item) => sum + Number(item.rpe), 0) / records.length : null;
    const intensity = rpeAverage === null ? "unknown" : rpeAverage <= 4 ? "light" : rpeAverage <= 6 ? "moderate" : "heavy";
    const intensityLabel = intensity === "unknown" ? "ไม่มีข้อมูล" : intensity === "light" ? "เบา" : intensity === "moderate" ? "ปานกลาง" : "หนัก";
    return { player, total: Math.round(total), count: records.length, average: rpeAverage === null ? "—" : rpeAverage.toFixed(1), intensity, intensityLabel };
  }).sort((a, b) => b.total - a.total || String(a.player.nickname || a.player.name).localeCompare(String(b.player.nickname || b.player.name), "th"));
  const maxPlayerLoad = Math.max(1, ...loadByPlayer.map((item) => item.total));
  const maxDailyLoad = Math.max(0, ...dailyLoads.map((item) => item.total));
  const scoresToday = data.scores.filter((item) => item.date === today && playerIds.has(item.playerId));
  const sessionsToday = data.schedule.filter((item) => item.date === today && matchesDashboardBranch(item));
  const nextSession = [...sessionsToday].sort((a, b) => String(a.time || "").localeCompare(String(b.time || "")))[0];
  const pendingPreclass = data.preclass.filter((item) => item.date === today && item.status === "ยังไม่ยืนยัน" && playerIds.has(item.playerId)).length;
  const pendingApplicationsCount = playerApplications.filter((item) => item.status === "pending").length + data.players.filter((player) => player.status === "ใบสมัครใหม่").length;
  const monthStart = today.slice(0, 7);
  const rankingGroups = [...new Set(activePlayers.map((p) => p.group).filter(Boolean))].sort((a, b) => a.localeCompare(b, "th"));
  if (dashboardRankingGroupFilter && !rankingGroups.includes(dashboardRankingGroupFilter)) dashboardRankingGroupFilter = "";
  const monthAttendance = data.attendance.filter((item) => String(item.date || "").startsWith(monthStart) && playerIds.has(item.playerId) && item.status !== "ยังไม่เช็ค");
  const ranking = activePlayers
    .filter((player) => !dashboardRankingGroupFilter || player.group === dashboardRankingGroupFilter)
    .map((player) => {
      const records = monthAttendance.filter((item) => item.playerId === player.id);
      const present = records.filter((item) => item.status === "มา" || item.status === "สาย").length;
      return { player, total: records.length, present, rate: records.length ? Math.round(present / records.length * 100) : 0 };
    }).filter((item) => item.total > 0)
    .sort((a, b) => attendanceRankingMode === "rate" ? b.rate - a.rate || b.present - a.present : b.present - a.present || b.rate - a.rate)
    .slice(0, 3);
  const dashboardBranches = [
    ...data.branches.map((branch) => ({ id: branch.id, name: branch.name || branch.id, location: branch.location || "" })),
    { id: UNASSIGNED_BRANCH_FILTER, name: "ไม่ระบุสนาม", location: "" }
  ].map((branch) => ({ ...branch, players: data.players.filter((player) => branch.id === UNASSIGNED_BRANCH_FILTER ? !player.branch : player.branch === branch.id) }))
    .filter((branch) => branch.players.length)
    .sort((a, b) => a.name.localeCompare(b.name, "th"));
  const dashboardGroups = [...new Set(data.players.map((player) => player.group || "ไม่ระบุรุ่น"))]
    .sort((a, b) => a.localeCompare(b, "th"))
    .map((group) => {
      const members = data.players.filter((player) => (player.group || "ไม่ระบุรุ่น") === group);
      return { group, total: members.length, active: members.filter(isActivePlayer).length, resting: members.filter(isRestingPlayer).length };
    });
  const maxGroupPlayers = Math.max(1, ...dashboardGroups.map((group) => group.active + group.resting));
  const maxBranchPlayers = Math.max(1, ...dashboardBranches.map((b) => b.players.length));
  const branchNameLabel = dashboardBranchFilter === UNASSIGNED_BRANCH_FILTER ? "ไม่ระบุสนาม" : dashboardBranchFilter ? branchName(dashboardBranchFilter) : "ทุกสนาม";
  const dashboardActiveCount = data.players.filter(isActivePlayer).length;
  const dashboardRestingCount = data.players.filter(isRestingPlayer).length;
  const restDuration = (player) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(player.restSince || ""))) return "ไม่ระบุวัน";
    const start = new Date(`${player.restSince}T00:00:00`);
    const current = new Date(`${today}T00:00:00`);
    if (Number.isNaN(start.getTime())) return "ไม่ระบุวัน";
    const days = Math.floor((current.getTime() - start.getTime()) / 86400000);
    return days < 0 ? `เริ่มใน ${Math.abs(days)} วัน` : `${days} วัน`;
  };
  const checklist = [
    { label: "เช็คชื่อ", count: checked, total: activePlayers.length, sub: activePlayers.length ? (uncheckedCount ? `เหลือ ${uncheckedCount} คน` : "ครบแล้ว ✓") : "เพิ่มนักเตะ", tone: "green", page: "attendance" },
    { label: "Wellness", count: wellnessRatedToday.length, total: activePlayers.length, sub: wellnessRatedToday.length ? `เฉลี่ย ${wellnessAvgScore ?? "—"}` : "ยังไม่เริ่ม", tone: "rose", page: "wellness" },
    { label: "RPE", count: rpeValues.length, total: attended || activePlayers.length, sub: rpeValues.length ? `เฉลี่ย ${avgRpe}` : "ยังไม่เริ่ม", tone: "purple", action: "open-rpe-mode" },
    { label: "คะแนนซ้อม", count: scoresToday.length, total: attended || activePlayers.length, sub: scoresToday.length ? "บันทึกแล้ว" : "ยังไม่เริ่ม", tone: "teal", page: "scores" }
  ];
  const tasksDone = checklist.filter((c) => c.total > 0 && c.count >= c.total).length;
  const attBarPct = (count) => activePlayers.length ? (count / activePlayers.length * 100).toFixed(2) : "0";
  return `
    <section class="dashboard-hero">
      <div class="dashboard-hero-head">
        <div>
          <p>${greetingText}, ${escapeHTML(data.academy.manager || "ผู้ดูแลอคาเดมี")} · ${formatDate(today, { weekday: "short", day: "numeric", month: "short" })}</p>
          <h2>${escapeHTML(data.academy.name || "อคาเดมีของฉัน")} <small>· ${escapeHTML(branchNameLabel)}</small></h2>
        </div>
        <span class="dashboard-hero-mark" aria-hidden="true">${escapeHTML((data.academy.name || "A").trim().charAt(0).toUpperCase())}</span>
      </div>
      <div class="dashboard-hero-content">
        <button class="hero-attendance" type="button" data-page="${activePlayers.length ? "attendance" : "players"}" aria-label="ดูสรุปการมาซ้อมวันนี้">
          <span class="hero-progress" style="--progress:${checked ? attendancePct : completion}%"><strong>${checked ? `${attendancePct}%` : activePlayers.length ? `${completion}%` : "—"}</strong><small>${checked ? "มาซ้อมวันนี้" : activePlayers.length ? "เช็คชื่อ" : "ไม่มีข้อมูล"}</small></span>
          <span class="hero-attendance-copy"><strong>สรุปการมาซ้อม</strong><span>${activePlayers.length ? `มา/สาย ${attended} จาก ${activePlayers.length} คน` : "ยังไม่มีรายชื่อนักเตะ"}</span><em>${activePlayers.length ? `${checked}/${activePlayers.length} คนเช็คชื่อแล้ว` : "เพิ่มนักเตะเพื่อเริ่มใช้งาน"}</em></span>
        </button>
        <div class="hero-metrics">
          <button type="button" class="hero-mini-metric" data-page="attendance"><span>มาซ้อม</span><strong>${attended} <small>/ ${checked || activePlayers.length}</small></strong></button>
          <button type="button" class="hero-mini-metric" data-page="wellness"><span>Wellness ทีม</span><strong>${wellnessAvgScore !== null ? `${wellnessAvgScore}%` : "ยังไม่ประเมิน"}</strong></button>
          <button type="button" class="hero-mini-metric" data-action="open-rpe-mode"><span>RPE วันนี้</span><strong>${avgRpe !== "—" ? avgRpe : "ยังไม่กรอก"}</strong></button>
        </div>
      </div>
      <div class="dashboard-hero-footer">
        <span class="hero-calendar-icon">📅</span>
        <span><strong>${nextSession ? `${escapeHTML(nextSession.title || "กิจกรรมวันนี้")} · ${escapeHTML(nextSession.time || "")}` : "วันนี้ยังไม่มีตารางซ้อม"}</strong></span>
        <button type="button" data-page="schedule">ดูตาราง ›</button>
      </div>
    </section>

    ${pendingApplicationsCount ? `
    <button class="dashboard-alert dashboard-alert-apply" type="button" data-action="open-player-application">
      <span class="dashboard-alert-icon">📝</span>
      <span><strong>ใบสมัครใหม่ ${pendingApplicationsCount} ใบ</strong><small>กดเพิ่มเป็นนักเตะได้ทีเดียว</small></span>
      <span class="dashboard-alert-action">เพิ่มเลย ›</span>
    </button>` : ""}

    ${pendingPreclass ? `
    <button class="dashboard-alert" type="button" data-page="preclass">
      <span class="dashboard-alert-icon">◷</span>
      <span><strong>รายการแจ้งก่อนฝึกวันนี้</strong><small>มี ${pendingPreclass} รายการรอตรวจสอบ</small></span>
      <span class="dashboard-alert-action">เปิดรายการ ›</span>
    </button>` : ""}

    <div class="dashboard-venue-pill-bar">
      <select id="dashboard-branch-filter" class="venue-pill-select" aria-label="กรองภาพรวมตามสนาม">
        <option value="">สนาม: ทุกสนาม (${data.players.length})</option>
        ${data.branches.map((branch) => {
          const cnt = data.players.filter((p) => p.branch === branch.id).length;
          return `<option value="${escapeHTML(branch.id)}" ${branch.id === dashboardBranchFilter ? "selected" : ""}>สนาม: ${escapeHTML(branch.name || branch.id)} (${cnt})</option>`;
        }).join("")}
        <option value="${UNASSIGNED_BRANCH_FILTER}" ${dashboardBranchFilter === UNASSIGNED_BRANCH_FILTER ? "selected" : ""}>สนาม: ไม่ระบุสนาม</option>
      </select>
    </div>

    <section class="dashboard-section">
      <div class="dashboard-section-heading">
        <div><h2>ต้องทำวันนี้</h2></div>
        <span class="checklist-done-pill">เสร็จ ${tasksDone} จาก 4</span>
      </div>
      <div class="dashboard-checklist-grid">
        ${checklist.map((item) => {
          const pct = item.total ? Math.min(100, Math.round(item.count / item.total * 100)) : 0;
          const isComplete = item.total > 0 && item.count >= item.total;
          const attr = item.action ? `data-action="${item.action}"` : `data-page="${item.page}"`;
          return `<button type="button" class="checklist-card tone-${item.tone}${isComplete ? " is-complete" : ""}" ${attr}>
            <span class="checklist-ring" style="--ring-pct:${pct}%"><strong>${item.count}/${item.total}</strong></span>
            <span class="checklist-copy"><strong>${escapeHTML(item.label)}</strong><small>${escapeHTML(item.sub)}</small></span>
          </button>`;
        }).join("")}
      </div>
    </section>

    <div class="dashboard-section-label">วันนี้</div>
    <div class="dashboard-panels">
      <div class="dashboard-panel-column">
        <section class="dashboard-card">
          <div class="dashboard-card-heading"><div><span class="dashboard-card-icon attendance-icon">✓</span><span><strong>การเข้าซ้อมวันนี้</strong></span></div><button type="button" data-page="attendance">เช็คชื่อ ›</button></div>
          ${activePlayers.length ? `
            <div class="attendance-stacked-bar" aria-hidden="true">
              <span class="seg-present" style="width:${attBarPct(countAttendance("มา"))}%"></span>
              <span class="seg-late" style="width:${attBarPct(countAttendance("สาย"))}%"></span>
              <span class="seg-leave" style="width:${attBarPct(countAttendance("ลา"))}%"></span>
              <span class="seg-injured" style="width:${attBarPct(countAttendance("เจ็บ"))}%"></span>
              <span class="seg-absent" style="width:${attBarPct(countAttendance("ขาด"))}%"></span>
            </div>
            <div class="attendance-breakdown-grid">
              <button type="button" class="att-stat-row" data-attendance-quick-filter="มา" aria-label="ดูรายชื่อสถานะ มา ${countAttendance("มา")} คน" aria-pressed="${attendanceStatusFilter === "มา"}"><span class="dot green"></span><span>มา</span><strong>${countAttendance("มา")}</strong></button>
              <button type="button" class="att-stat-row" data-attendance-quick-filter="ขาด" aria-label="ดูรายชื่อสถานะ ขาด ${countAttendance("ขาด")} คน" aria-pressed="${attendanceStatusFilter === "ขาด"}"><span class="dot red"></span><span>ขาด</span><strong>${countAttendance("ขาด")}</strong></button>
              <button type="button" class="att-stat-row" data-attendance-quick-filter="ลา" aria-label="ดูรายชื่อสถานะ ลา ${countAttendance("ลา")} คน" aria-pressed="${attendanceStatusFilter === "ลา"}"><span class="dot amber"></span><span>ลา</span><strong>${countAttendance("ลา")}</strong></button>
              <button type="button" class="att-stat-row" data-attendance-quick-filter="เจ็บ" aria-label="ดูรายชื่อสถานะ เจ็บ ${countAttendance("เจ็บ")} คน" aria-pressed="${attendanceStatusFilter === "เจ็บ"}"><span class="dot pink"></span><span>เจ็บ</span><strong>${countAttendance("เจ็บ")}</strong></button>
              <button type="button" class="att-stat-row" data-attendance-quick-filter="สาย" aria-label="ดูรายชื่อสถานะ สาย ${countAttendance("สาย")} คน" aria-pressed="${attendanceStatusFilter === "สาย"}"><span class="dot slate"></span><span>สาย</span><strong>${countAttendance("สาย")}</strong></button>
              <button type="button" class="att-stat-row" data-attendance-quick-filter="ยังไม่เช็ค" aria-label="ดูรายชื่อสถานะ ยังไม่เช็ค ${uncheckedCount} คน" aria-pressed="${attendanceStatusFilter === "ยังไม่เช็ค"}"><span class="dot gray"></span><span>ยังไม่เช็ค</span><strong>${uncheckedCount}</strong></button>
            </div>` : `<div class="dashboard-empty"><strong>${players.length ? "ไม่มีนักเตะที่กำลังฝึกในสนามนี้" : "ยังไม่มีรายชื่อนักเตะ"}</strong><button type="button" data-page="players">${players.length ? "ดูรายชื่อนักเตะ" : "เพิ่มนักเตะ"} ›</button></div>`}
        </section>

        <section class="dashboard-card">
          <div class="dashboard-card-heading"><div><span class="dashboard-card-icon wellness-icon">♥</span><span><strong>Wellness และสุขภาพวันนี้</strong></span></div><button type="button" data-page="wellness">ประเมิน →</button></div>
          <div class="wellness-inline-summary">
            <div class="wellness-summary-metric wellness-score-metric">
              <span class="wellness-summary-label">Wellness เฉลี่ย</span>
              <strong>${wellnessAvgScore !== null ? `${wellnessAvgScore}<small>%</small>` : "—"}</strong>
              <span class="wellness-summary-caption">คะแนนวันนี้</span>
            </div>
            <div class="wellness-summary-metric wellness-completion-metric">
              <div class="wellness-completion-heading"><span class="wellness-summary-label">ประเมินแล้ว</span><strong>${wellnessRatedToday.length}<small>/${activePlayers.length}</small></strong></div>
              <div class="wellness-completion-track" role="progressbar" aria-label="ความคืบหน้าการประเมิน Wellness" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${wellnessCompletionPct}"><span style="width:${wellnessCompletionPct}%"></span></div>
              <span class="wellness-summary-caption">${wellnessCompletionPct}% ของทีม</span>
            </div>
          </div>
          <div class="resting-player-summary ${restingPlayers.length ? "has-resting" : "all-clear"}">
            <div class="resting-player-heading">
              <div class="resting-player-title"><span class="resting-status-mark" aria-hidden="true">${restingPlayers.length ? "Ⅱ" : "✓"}</span><span><strong>พักซ้อม / ฟื้นฟู</strong><small>${restingPlayers.length ? "ติดตามก่อนกลับมาฝึก" : "ทุกคนพร้อมฝึกซ้อม"}</small></span></div>
              <span class="resting-count">${restingPlayers.length ? `${restingPlayers.length} คน` : "ปกติ"}</span>
            </div>
            ${restingPlayers.length ? `<div class="resting-chip-wrap">${restingPlayers.slice(0, 24).map((player) => {
              const name = player.nickname || player.name || "นักเตะ";
              return `<button type="button" class="resting-chip" data-player-profile="${escapeHTML(player.id)}"><span class="resting-chip-copy"><strong>${escapeHTML(name)}</strong><small>${escapeHTML(player.restReason || "พักซ้อม")}</small></span><span class="resting-chip-duration">${escapeHTML(restDuration(player))}</span><span class="resting-chip-arrow" aria-hidden="true">›</span></button>`;
            }).join("")}${restingPlayers.length > 24 ? `<button type="button" class="resting-chip more" data-page="players">+ อีก ${restingPlayers.length - 24} คน</button>` : ""}</div>` : `<small class="resting-player-empty">ไม่มีนักเตะพักซ้อมในตัวกรองนี้</small>`}
          </div>
          ${medicalAlertPlayers.length ? `
          <div class="medical-alert-summary">
            <div class="resting-player-heading"><div class="resting-player-title"><span class="medical-status-mark" aria-hidden="true">+</span><span><strong>ประวัติสุขภาพ</strong><small>ควรดูแลต่อเนื่อง</small></span></div><span class="resting-count medical-count">${medicalAlertPlayers.length} คน</span></div>
            <div class="medical-chip-wrap">${medicalAlertPlayers.slice(0, 10).map((player) => `<button type="button" class="medical-chip" data-player-profile="${escapeHTML(player.id)}">${escapeHTML(player.nickname || player.name)} (${escapeHTML(player.group || "—")}) · ${escapeHTML(String(player.medical).slice(0, 28))}</button>`).join("")}</div>
          </div>` : ""}
        </section>

        <div class="dashboard-section-label">7 วันล่าสุด</div>
        <section class="dashboard-card dashboard-load-card">
          <div class="dashboard-card-heading"><div><span class="dashboard-card-icon load-icon">◔</span><span><strong>ภาระซ้อม (AU)</strong></span></div><button type="button" data-action="open-rpe-mode">RPE →</button></div>
          <div class="load-total-headline"><strong>${weeklyLoadTotal}</strong> <small>AU · 7 วัน</small></div>
          <div class="dashboard-load-boxes" role="group" aria-label="โหลด RPE รายวัน 7 วัน">
            ${dailyLoads.map((item) => {
              const height = maxDailyLoad ? Math.max(12, item.total / maxDailyLoad * 100) : 0;
              const isToday = item.date === today;
              const dayLabel = isToday ? "วันนี้" : formatDate(item.date, { weekday: "short" });
              return `<button type="button" class="load-day-box ${isToday ? "is-today" : ""}" data-dashboard-load-date="${item.date}" aria-label="${formatDate(item.date)} · ${item.total ? `${item.total} AU` : "ยังไม่มี RPE"}">
                <span class="load-day-inner">${item.total ? `<span class="load-day-fill" style="height:${height}%"></span><strong>${item.total}</strong>` : `<span class="load-day-empty" aria-hidden="true">—</span>`}</span>
                <small>${escapeHTML(dayLabel)}</small>
              </button>`;
            }).join("")}
          </div>
          <small class="dashboard-load-note">แท่งสูง = AU รวมมาก · RPE เฉลี่ยใช้แยกระดับความเหนื่อย</small>
          <div class="dashboard-load-summary"><div><small>RPE เฉลี่ย 7 วัน</small><strong>${weeklyRpeAverage}</strong></div><div><small>Load เฉลี่ย</small><strong>${averageLoadPerPlayer} <i>AU/คน (${loadedPlayerIds.size} คน)</i></strong></div></div>
          <button type="button" class="dashboard-load-toggle" data-dashboard-load-toggle aria-controls="dashboard-load-individuals" aria-expanded="${dashboardLoadDetailsOpen}"><span>📊 รายคน: ดูโหลดของแต่ละคน</span><span>${dashboardLoadDetailsOpen ? "⌃" : "›"}</span></button>
          <div id="dashboard-load-individuals" class="dashboard-load-individuals" ${dashboardLoadDetailsOpen ? "" : "hidden"}>
            <small class="dashboard-load-intensity-note">ระดับจาก RPE เฉลี่ย: เบา 1–4 · ปานกลาง 5–6 · หนัก 7–10 · แถบ AU เทียบกับค่าสูงสุดในทีม</small>
            ${loadByPlayer.length ? loadByPlayer.map(({ player, total, count, average, intensity, intensityLabel }) => {
              const loadPct = total / maxPlayerLoad * 100;
              return `<div class="dashboard-load-person">
                <span class="dashboard-load-avatar">${renderPlayerAvatar(player, "wellness-player-mark")}</span>
                <span class="dashboard-load-person-copy">
                  <strong>${renderPlayerNameLink(player)}</strong>
                  <small>${escapeHTML(player.group || "ไม่ระบุรุ่น")} · ${count ? `${count} รายการ RPE · เฉลี่ย ${average}` : "ยังไม่มีข้อมูล RPE"}</small>
                  <span class="dashboard-load-meter" aria-hidden="true"><span class="is-${intensity}" style="width:${loadPct}%"></span></span>
                </span>
                <span class="dashboard-load-person-side"><strong class="dashboard-load-person-total">${total || "—"}<small>AU</small></strong><span class="dashboard-load-intensity is-${intensity}">${intensityLabel}</span></span>
              </div>`;
            }).join("") : `<div class="dashboard-empty"><strong>ยังไม่มีนักเตะที่กำลังฝึก</strong></div>`}
          </div>
        </section>
      </div>

      <div class="dashboard-panel-column">
        <section class="dashboard-card ranking-card">
          <div class="dashboard-card-heading"><div><span class="dashboard-card-icon ranking-icon">🏅</span><span><strong>Top 3 เข้าซ้อมสม่ำเสมอ <small>(เดือนนี้)</small></strong></span></div><button type="button" data-page="attendanceSummary">ดูทั้งหมด →</button></div>
          <div class="ranking-tabs" role="group" aria-label="จัดอันดับนักเตะ">
            <button type="button" class="${attendanceRankingMode === "rate" ? "active" : ""}" data-dashboard-ranking="rate" aria-pressed="${attendanceRankingMode === "rate"}">% สม่ำเสมอ</button>
            <button type="button" class="${attendanceRankingMode === "count" ? "active" : ""}" data-dashboard-ranking="count" aria-pressed="${attendanceRankingMode === "count"}">มาเยอะสุด</button>
          </div>
          ${rankingGroups.length ? `<div class="ranking-group-pills" role="group" aria-label="กรองอันดับตามรุ่น">
            <button type="button" class="${!dashboardRankingGroupFilter ? "active" : ""}" data-dashboard-ranking-group="" aria-pressed="${!dashboardRankingGroupFilter}">ทั้งหมด</button>
            ${rankingGroups.map((group) => `<button type="button" class="${dashboardRankingGroupFilter === group ? "active" : ""}" data-dashboard-ranking-group="${escapeHTML(group)}" aria-pressed="${dashboardRankingGroupFilter === group}">${escapeHTML(group)}</button>`).join("")}
          </div>` : ""}
          ${ranking.length ? `<div class="ranking-list">${ranking.map((item, index) => {
            const medal = index === 0 ? "🥇" : index === 1 ? "🥈" : "🥉";
            const pct = attendanceRankingMode === "rate" ? item.rate : Math.min(100, item.present * 10);
            return `<div class="ranking-item-rich">
              <span class="ranking-medal rank-${index + 1}" aria-label="อันดับ ${index + 1}">${medal}</span>
              ${renderPlayerAvatar(item.player, "ranking-player-mark")}
              <div class="ranking-rich-body">
                <div class="ranking-rich-top">${renderPlayerNameLink(item.player)}<strong>${attendanceRankingMode === "rate" ? `${item.rate}%` : `${item.present} ครั้ง`}</strong></div>
                <div class="ranking-rich-bar"><span style="width:${pct}%"></span></div>
                <small>${escapeHTML(item.player.group || "ไม่ระบุรุ่น")} · ${item.present}/${item.total}</small>
              </div>
            </div>`;
          }).join("")}</div>` : `<div class="dashboard-empty ranking-empty"><strong>ยังไม่มีข้อมูลการเข้าเรียนเดือนนี้</strong><button type="button" data-page="attendance">ไปเช็คชื่อ ›</button></div>`}
        </section>

        <section class="dashboard-card dashboard-breakdown">
          <div class="dashboard-card-heading">
            <div><span class="dashboard-card-icon team-icon">👥</span><span><strong>ทีมของฉัน</strong><small>สมาชิกและโครงสร้างทีม</small></span></div>
          </div>
          <div class="my-team-compact-bar">
            <div class="team-chip dark"><span>นักเตะ</span><strong>${data.players.length}<small>คน</small></strong></div>
            <div class="team-chip"><span>รุ่น</span><strong>${dashboardGroups.length}</strong></div>
            <div class="team-chip"><span>สนาม</span><strong>${data.branches.length}</strong></div>
            <div class="team-chip amber"><span>พักซ้อม</span><strong>${dashboardRestingCount}</strong></div>
            <button type="button" class="dashboard-detail-toggle" data-dashboard-details-toggle aria-controls="dashboard-detail-panel" aria-expanded="${dashboardDetailsOpen}"><span>${dashboardDetailsOpen ? "ซ่อนรายละเอียดทีม" : "ดูรายละเอียดทีม"}</span><span class="team-detail-chevron" aria-hidden="true">${dashboardDetailsOpen ? "⌃" : "⌄"}</span></button>
          </div>
          <div id="dashboard-detail-panel" class="dashboard-breakdown-content" ${dashboardDetailsOpen ? "" : "hidden"}>
            ${data.players.length ? `
              <div class="my-team-status-boxes">
                <div class="team-status-tile active"><strong>${dashboardActiveCount}</strong><small>กำลังเรียน</small></div>
                <div class="team-status-tile rest"><strong>${dashboardRestingCount}</strong><small>หยุดพัก</small></div>
              </div>
              <div class="dashboard-breakdown-list">
                <h3>🏟️ แยกตามสนาม</h3>
                ${dashboardBranches.map((branch) => {
                  const pct = Math.round(branch.players.length / maxBranchPlayers * 100);
                  return `<button type="button" class="branch-bar-row ${dashboardBranchFilter === branch.id ? "active" : ""}" data-dashboard-detail-branch="${escapeHTML(branch.id)}" aria-pressed="${dashboardBranchFilter === branch.id}" aria-label="${escapeHTML(branch.name)}${branch.location ? `, ${escapeHTML(branch.location)}` : ""}: ${branch.players.length} คน">
                    <span class="branch-bar-info"><strong>${escapeHTML(branch.name)}</strong>${branch.location ? `<small>${escapeHTML(branch.location)}</small>` : ""}</span>
                    <span class="branch-bar-track" aria-hidden="true"><span style="width:${pct}%"></span></span>
                    <strong class="branch-bar-count">${branch.players.length}<small>คน</small></strong>
                  </button>`;
                }).join("")}
                <small class="branch-bar-hint">รวมทุกสนาม <strong>${data.players.length}</strong> คน · แตะเพื่อดูเฉพาะสนามนั้น (แตะซ้ำ = ทั้งหมด)</small>
              </div>
              <div class="dashboard-breakdown-list">
                <h3>🏷️ แยกตามรุ่น</h3>
                <div class="group-distribution-legend" aria-label="คำอธิบายแถบจำนวน">
                  <span><i class="group-legend-active" aria-hidden="true"></i>กำลังฝึก</span>
                  <span><i class="group-legend-resting" aria-hidden="true"></i>พักซ้อม</span>
                </div>
                <div class="group-distribution-list" role="list">
                  ${dashboardGroups.map((group) => {
                    const activePct = group.active / maxGroupPlayers * 100;
                    const restingPct = group.resting / maxGroupPlayers * 100;
                    return `<div class="group-distribution-row" role="listitem" aria-label="รุ่น ${escapeHTML(group.group)}: กำลังฝึก ${group.active} คน, พักซ้อม ${group.resting} คน">
                      <strong class="group-distribution-label">${escapeHTML(group.group)}</strong>
                      <span class="group-distribution-track" aria-hidden="true"><span class="group-active-segment" style="width:${activePct}%"></span><span class="group-resting-segment" style="width:${restingPct}%"></span></span>
                      <strong class="group-distribution-count">${group.active}</strong>
                      ${group.resting ? `<span class="group-resting-count">+${group.resting} พัก</span>` : ""}
                    </div>`;
                  }).join("")}
                </div>
              </div>` : `<div class="dashboard-empty"><strong>ยังไม่มีรายชื่อนักเตะ</strong><button type="button" data-page="players">เพิ่มนักเตะ ›</button></div>`}
          </div>
        </section>
      </div>
    </div>`;
}

function statCard(label, value, icon, foot, color = "green") {
  return `<article class="stat-card"><div class="stat-top"><span>${escapeHTML(label)}</span><span class="stat-icon ${color}">${icon}</span></div><strong class="stat-value">${escapeHTML(value)}</strong><div class="stat-foot">${escapeHTML(foot)}</div></article>`;
}

function reportStat(label, value) {
  return `<div class="metric-row" style="grid-template-columns:1fr auto;border-bottom:1px solid #edf1f3;padding:8px 0"><span>${escapeHTML(label)}</span><strong>${escapeHTML(value)}</strong></div>`;
}

