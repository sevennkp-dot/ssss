function renderWeeklyLoadSummary() {
  const isActivePlayer = (player) => !["พักซ้อม", "ย้ายอคาเดมี", "จบหลักสูตร"].includes(player.status);
  const activePlayers = data.players.filter(isActivePlayer);
  if (!data.branches.some((branch) => branch.id === wellnessBranchFilter)) wellnessBranchFilter = "";
  const branchScopedPlayers = activePlayers.filter((player) => !wellnessBranchFilter || String(player.branch) === wellnessBranchFilter);
  const groups = [...new Set(branchScopedPlayers.map((player) => String(player.group || "").trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "th"));
  if (!groups.includes(wellnessGroupFilter)) wellnessGroupFilter = "";
  const players = branchScopedPlayers.filter((player) => !wellnessGroupFilter || String(player.group || "").trim() === wellnessGroupFilter);
  const playerIds = new Set(players.map((player) => String(player.id)));
  const branchOptions = data.branches.map((branch) => ({
    id: String(branch.id),
    label: branch.name || branch.id,
    count: activePlayers.filter((player) => String(player.branch) === String(branch.id)).length
  }));
  const groupOptions = groups.map((group) => ({
    label: group,
    count: branchScopedPlayers.filter((player) => String(player.group || "").trim() === group).length
  }));
  const endDate = weeklyLoadRange === "previous"
    ? shiftISODate(todayISO(), -7)
    : todayISO();
  const startDate = shiftISODate(endDate, -6);
  const periodDates = Array.from({ length: 7 }, (_, index) => shiftISODate(startDate, index));
  const previousEndDate = shiftISODate(startDate, -1);
  const previousStartDate = shiftISODate(previousEndDate, -6);
  const validRpe = (record) => Number.isFinite(Number(record.rpe)) && Number(record.rpe) >= 1 && Number(record.rpe) <= 10;
  const keyFor = (record) => `${String(record.playerId)}\u001f${String(record.date)}`;
  const rpeBySession = new Map();
  data.wellness.filter((record) => periodDates.includes(String(record.date))
    && playerIds.has(String(record.playerId))
    && validRpe(record)).forEach((record) => rpeBySession.set(keyFor(record), record));
  const rpeRecords = [...rpeBySession.values()];
  const durationFor = (record) => Number.isFinite(Number(record.duration)) && Number(record.duration) > 0
    ? Number(record.duration)
    : 0;
  const loadFor = (record) => Number(record.rpe) * durationFor(record);
  const loadRecords = rpeRecords.filter((record) => durationFor(record) > 0);
  const weeklyLoad = Math.round(loadRecords.reduce((sum, record) => sum + loadFor(record), 0));
  const averageRpe = rpeRecords.length
    ? (rpeRecords.reduce((sum, record) => sum + Number(record.rpe), 0) / rpeRecords.length).toFixed(1)
    : "—";
  const attendanceBySession = new Map();
  data.attendance.filter((record) => periodDates.includes(String(record.date))
    && playerIds.has(String(record.playerId))
    && ["มา", "สาย"].includes(record.status))
    .forEach((record) => attendanceBySession.set(keyFor(record), record));
  const attendedCount = attendanceBySession.size;
  const rpeCoverageCount = [...attendanceBySession.keys()].filter((key) => rpeBySession.has(key)).length;
  const rpeCoverage = attendedCount ? Math.round(rpeCoverageCount / attendedCount * 100) : 0;
  const durationMissingCount = rpeRecords.filter((record) => !durationFor(record)).length;
  const previousDates = Array.from({ length: 7 }, (_, index) => shiftISODate(previousStartDate, index));
  const previousLoad = Math.round(data.wellness.filter((record) => previousDates.includes(String(record.date))
    && playerIds.has(String(record.playerId))
    && validRpe(record))
    .reduce((sum, record) => sum + loadFor(record), 0));
  const dailyLoads = periodDates.map((date) => ({
    date,
    load: Math.round(loadRecords.filter((record) => record.date === date)
      .reduce((sum, record) => sum + loadFor(record), 0))
  }));
  const maxDailyLoad = Math.max(0, ...dailyLoads.map((item) => item.load));
  const historyStartDate = shiftISODate(endDate, -27);
  const historyDates = Array.from({ length: 28 }, (_, index) => shiftISODate(historyStartDate, index));
  const historyDaysByPlayer = new Map(players.map((player) => [String(player.id), new Set()]));
  data.wellness.filter((record) => historyDates.includes(String(record.date))
    && playerIds.has(String(record.playerId))
    && validRpe(record))
    .forEach((record) => historyDaysByPlayer.get(String(record.playerId))?.add(String(record.date)));
  const readyPlayers = players.filter((player) => (historyDaysByPlayer.get(String(player.id))?.size || 0) >= 4).length;
  const notReadyPlayers = Math.max(0, players.length - readyPlayers);
  const playersWithLoad = players.map((player) => {
    const records = rpeRecords.filter((record) => String(record.playerId) === String(player.id));
    const playerLoad = Math.round(records.reduce((sum, record) => sum + loadFor(record), 0));
    const playerRpe = records.length
      ? (records.reduce((sum, record) => sum + Number(record.rpe), 0) / records.length).toFixed(1)
      : "—";
    return { player, records, load: playerLoad, average: playerRpe };
  }).filter((item) => item.records.length)
    .sort((a, b) => b.load - a.load || String(a.player.nickname || a.player.name).localeCompare(String(b.player.nickname || b.player.name), "th"));
  const formatRangeDate = (date) => new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short" })
    .format(new Date(`${date}T00:00:00`));
  const periodLabel = `${formatRangeDate(startDate)} – ${formatRangeDate(endDate)}`;
  const academyName = data.academy?.name || "อคาเดมีของฉัน";
  const academyInitial = String(academyName).trim().charAt(0).toLocaleUpperCase() || "A";
  const academyLogoPath = String(data.academy?.profilePhotoPath || "");
  const branchChips = `<button type="button" class="${!wellnessBranchFilter ? "is-selected" : ""}" data-wellness-branch="" aria-pressed="${!wellnessBranchFilter}">ทุกสนาม <i>${activePlayers.length}</i></button>${branchOptions.map((branch) => `<button type="button" class="${wellnessBranchFilter === branch.id ? "is-selected" : ""}" data-wellness-branch="${escapeHTML(branch.id)}" aria-pressed="${wellnessBranchFilter === branch.id}">${escapeHTML(branch.label)} <i>${branch.count}</i></button>`).join("")}`;
  const groupChips = `<button type="button" class="${!wellnessGroupFilter ? "is-selected" : ""}" data-wellness-group="" aria-pressed="${!wellnessGroupFilter}">ทุกรุ่น <i>${branchScopedPlayers.length}</i></button>${groupOptions.map((group) => `<button type="button" class="${wellnessGroupFilter === group.label ? "is-selected" : ""}" data-wellness-group="${escapeHTML(group.label)}" aria-pressed="${wellnessGroupFilter === group.label}">${escapeHTML(group.label)} <i>${group.count}</i></button>`).join("")}`;
  const dailyBars = dailyLoads.map((item) => {
    const height = maxDailyLoad ? Math.max(5, item.load / maxDailyLoad * 100) : 0;
    const dayLabel = new Intl.DateTimeFormat("th-TH", { weekday: "short" }).format(new Date(`${item.date}T00:00:00`));
    return `<div class="weekly-load-day"><div class="weekly-load-bar-track"><span class="${item.load ? "" : "is-empty"}" style="height:${height}%"></span></div><strong>${item.load || "—"}</strong><small>${escapeHTML(dayLabel)}</small></div>`;
  }).join("");
  const playerRows = playersWithLoad.map(({ player, records, load, average }) => `<tr>
    <td><span class="weekly-load-player">${renderPlayerAvatar(player, "weekly-load-avatar")}<span><strong>${escapeHTML(player.nickname || player.name || "ไม่ระบุชื่อ")}</strong><small>${escapeHTML(player.group || "ไม่ระบุรุ่น")}</small></span></span></td>
    <td>${records.length} ครั้ง</td><td>${average}</td><td>${load ? `${load} AU` : "—"}</td>
  </tr>`).join("");
  return `<div class="weekly-load-page">
    <header class="weekly-load-print-header">
      <div class="weekly-load-print-brand"><span class="weekly-load-print-crest player-photo" ${academyLogoPath ? `data-player-photo-path="${escapeHTML(academyLogoPath)}"` : ""} data-player-photo-initial="${escapeHTML(academyInitial)}">${escapeHTML(academyInitial)}</span><div><small>TRAINING LOAD REPORT · รายงานโหลดฝึกซ้อม</small><h2>${escapeHTML(academyName)}</h2><p>${escapeHTML(periodLabel)} · ${escapeHTML(wellnessBranchFilter ? branchOptions.find((branch) => branch.id === wellnessBranchFilter)?.label || "ทุกสนาม" : "ทุกสนาม")} · ${escapeHTML(wellnessGroupFilter || "ทุกรุ่น")}</p></div></div>
      <div class="weekly-load-print-issued"><small>ISSUED</small><strong>${escapeHTML(formatRangeDate(todayISO()))}</strong></div>
    </header>
    <header class="weekly-load-heading"><div><span>TRAINING LOAD</span><h2>สรุปโหลดรายสัปดาห์</h2><p>${escapeHTML(periodLabel)}</p></div><div class="weekly-load-heading-actions"><button type="button" data-wellness-mode="assess">ประเมิน Wellness</button><button type="button" data-wellness-mode="overview">ภาพรวมทีม</button><button type="button" data-action="weekly-load-print">พิมพ์ / บันทึก PDF</button></div></header>
    <div class="weekly-load-period-tabs" role="group" aria-label="ช่วงเวลารายงาน"><button type="button" class="${weeklyLoadRange === "last7" ? "is-selected" : ""}" data-weekly-load-range="last7">7 วันล่าสุด</button><button type="button" class="${weeklyLoadRange === "previous" ? "is-selected" : ""}" data-weekly-load-range="previous">สัปดาห์ก่อน</button></div>
    <section class="weekly-load-filter-card"><div class="weekly-load-filter-row"><strong>สนาม</strong><div class="weekly-load-chips">${branchChips}</div></div><div class="weekly-load-filter-row"><strong>รุ่น</strong><div class="weekly-load-chips">${groupChips}</div></div></section>
    <section class="weekly-load-coverage ${attendedCount && rpeCoverage >= 80 ? "is-good" : ""}">
      <span class="weekly-load-coverage-icon" aria-hidden="true">${attendedCount && rpeCoverage >= 80 ? "✓" : "!"}</span>
      <div><strong>${attendedCount ? `กรอก RPE แล้ว ${rpeCoverage}% ของการมาซ้อม` : "ยังไม่มีข้อมูลเช็คชื่อในช่วงนี้"}</strong><small>${attendedCount ? `${rpeCoverageCount} จาก ${attendedCount} ครั้ง · ${attendedCount - rpeCoverageCount} ครั้งยังไม่มี RPE` : `มีผล RPE ${rpeRecords.length} รายการในช่วง ${escapeHTML(periodLabel)}`}</small></div>
      <button type="button" data-action="open-rpe-mode">ไปกรอก RPE</button>
    </section>
    <section class="weekly-load-kpis">
      <article><span>โหลดรวม</span><strong>${weeklyLoad.toLocaleString("th-TH")} <small>AU</small></strong><small>RPE × นาที ${durationMissingCount ? `· ขาดเวลา ${durationMissingCount} ครั้ง` : ""}</small></article>
      <article><span>RPE เฉลี่ย</span><strong>${averageRpe}<small>/10</small></strong><small>${rpeRecords.length} ครั้งที่บันทึก</small></article>
      <article><span>นักเตะที่มี RPE</span><strong>${new Set(rpeRecords.map((record) => String(record.playerId))).size}<small>/${players.length} คน</small></strong><small>ในช่วงเวลาที่เลือก</small></article>
      <article><span>ข้อมูลย้อนหลังครบ</span><strong>${readyPlayers}<small>/${players.length} คน</small></strong><small>อย่างน้อย 4 วันใน 4 สัปดาห์</small></article>
    </section>
    <section class="panel weekly-load-chart-card"><div class="panel-heading"><div><h3>โหลดรายวัน</h3><p>${escapeHTML(periodLabel)} · เปรียบเทียบสัปดาห์ก่อน ${previousLoad.toLocaleString("th-TH")} AU</p></div></div><div class="weekly-load-chart">${dailyBars}</div><small class="weekly-load-chart-note">คำนวณจาก RPE × ระยะเวลาฝึก (นาที) · ไม่นับรายการที่ไม่มีระยะเวลา</small></section>
    <section class="weekly-load-readiness"><span class="weekly-load-readiness-icon" aria-hidden="true">i</span><div><strong>${notReadyPlayers ? `ข้อมูลยังไม่พอ ${notReadyPlayers} คน` : "ข้อมูลย้อนหลังเพียงพอ"}</strong><small>ใช้ผล RPE อย่างน้อย 4 วันในช่วง 4 สัปดาห์ เพื่อให้มีข้อมูลพื้นฐานสำหรับติดตามโหลด</small></div></section>
    ${rpeRecords.length ? `<section class="panel weekly-load-player-card"><div class="panel-heading"><div><h3>โหลดรายนักเตะ</h3><p>เรียงจากโหลดรวมสูงสุดในช่วงที่เลือก</p></div></div><div class="weekly-load-table-wrap"><table class="weekly-load-table"><thead><tr><th>นักเตะ</th><th>ครั้ง</th><th>RPE เฉลี่ย</th><th>โหลด</th></tr></thead><tbody>${playerRows}</tbody></table></div></section>` : `<section class="weekly-load-empty"><span aria-hidden="true">◔</span><h3>ยังไม่มีข้อมูลโหลดในช่วงนี้</h3><p>บันทึก RPE และระยะเวลาหลังซ้อม เพื่อคำนวณโหลดรายสัปดาห์</p><small>สำหรับข้อมูลพื้นฐาน ให้บันทึก RPE อย่างน้อย 4 วันใน 4 สัปดาห์</small></section>`}
    <footer class="weekly-load-print-footer"><div><strong>หมายเหตุจากโค้ช</strong><span>—</span></div><div><small>ผู้จัดทำ / ผู้จัดการอคาเดมี</small><strong>${escapeHTML(data.academy?.manager || "ผู้จัดการอคาเดมี")}</strong><span>${escapeHTML(academyName)}</span></div></footer>
  </div>`;
}

function renderWellness() {
  if (wellnessMode === "load") return renderWeeklyLoadSummary();
  const date = $("#wellness-date")?.value || wellnessSelectedDate || todayISO();
  const isActivePlayer = (player) => !["พักซ้อม", "ย้ายอคาเดมี", "จบหลักสูตร"].includes(player.status);
  const activeAll = data.players.filter(isActivePlayer);
  const groups = [...new Set(activeAll.map((player) => player.group).filter(Boolean))].sort((a, b) => a.localeCompare(b, "th"));
  if (!groups.includes(wellnessGroupFilter)) wellnessGroupFilter = "";
  if (!data.branches.some((branch) => branch.id === wellnessBranchFilter)) wellnessBranchFilter = "";
  const branch = $("#wellness-branch-filter")?.value ?? wellnessBranchFilter;
  const branchFiltered = activeAll.filter((player) => !branch || player.branch === branch);
  let players = branchFiltered.filter((player) => !wellnessGroupFilter || player.group === wellnessGroupFilter);
  const playerIds = new Set(players.map((player) => player.id));
  const records = data.wellness.filter((item) => item.date === date && playerIds.has(item.playerId));
  const byPlayer = new Map(records.map((item) => [item.playerId, item]));
  const hasFiveDims = (record) => record && [record.sleep, record.energy, record.soreness, record.stress, record.readiness].some((v) => Number(v) > 0);
  const assessed = players.map((player) => ({ player, record: byPlayer.get(player.id) })).filter((item) => hasFiveDims(item.record));
  const unassessedCount = Math.max(0, players.length - assessed.length);
  if (wellnessShowUnassessedOnly) {
    players = players.filter((player) => !hasFiveDims(byPlayer.get(player.id)));
  }
  players = [...players].sort((a, b) => {
    if (wellnessSortBy === "name") return String(a.name || "").localeCompare(String(b.name || ""), "th");
    if (wellnessSortBy === "group") return String(a.group || "").localeCompare(String(b.group || ""), "th") || String(a.nickname || a.name).localeCompare(String(b.nickname || b.name), "th");
    return String(a.nickname || a.name || "").localeCompare(String(b.nickname || b.name || ""), "th");
  });
  const branchOptions = data.branches.map((item) => {
    const cnt = activeAll.filter((p) => p.branch === item.id).length;
    return `<option value="${escapeHTML(item.id)}" ${item.id === branch ? "selected" : ""}>สนาม: ${escapeHTML(item.name || item.id)} (${cnt})</option>`;
  }).join("");
  const groupButtons = `<button type="button" class="${wellnessGroupFilter ? "" : "active"}" data-wellness-group="" aria-pressed="${!wellnessGroupFilter}">ทั้งหมด <span>${branchFiltered.length}</span></button>${groups.map((group) => `<button type="button" class="${wellnessGroupFilter === group ? "active" : ""}" data-wellness-group="${escapeHTML(group)}" aria-pressed="${wellnessGroupFilter === group}">${escapeHTML(group)} <span>${branchFiltered.filter((player) => player.group === group).length}</span></button>`).join("")}`;

  const dims = [
    ["sleep", "การนอน", ["แย่มาก", "ไม่ค่อยดี", "พอใช้", "ดี", "หลับสนิท"]],
    ["energy", "ความสดชื่น", ["ล้ามาก", "ค่อนข้างล้า", "พอใช้", "สดชื่น", "สดชื่นมาก"]],
    ["soreness", "กล้ามเนื้อ", ["ปวดมาก", "ปวดพอควร", "ปวดเล็กน้อย", "เกือบปกติ", "ไม่ปวดเลย"]],
    ["stress", "ความเครียด", ["เครียดมาก", "ค่อนข้างเครียด", "ปานกลาง", "สบายๆ", "ผ่อนคลายมาก"]],
    ["readiness", "ความพร้อมซ้อม", ["พร้อมน้อย", "ไม่ค่อยพร้อม", "พอใช้", "พร้อม", "พร้อมเต็มที่"]]
  ];
  const faces = ["😣", "😕", "😐", "🙂", "😄"];

  const score100 = (rec) => {
    if (!rec) return null;
    const vals = dims.map(([k]) => Number(rec[k])).filter((n) => Number.isFinite(n) && n > 0);
    return vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 20) : null;
  };

  // Overview calculations across selected range
  const rangeDates = wellnessOverviewRange === "month"
    ? Array.from({ length: 30 }, (_, i) => shiftISODate(date, i - 29))
    : wellnessOverviewRange === "7d"
      ? Array.from({ length: 7 }, (_, i) => shiftISODate(date, i - 6))
      : [date];
  const allFilteredIds = new Set(branchFiltered.filter((p) => !wellnessGroupFilter || p.group === wellnessGroupFilter).map((p) => p.id));
  const rangeRecords = data.wellness.filter((item) => rangeDates.includes(item.date) && allFilteredIds.has(item.playerId));
  const rangeRated = rangeRecords.filter(hasFiveDims);
  const dimAvg = (key) => {
    const vals = rangeRated.map((item) => Number(item[key])).filter((n) => Number.isFinite(n) && n > 0);
    return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : "-";
  };
  const allDimVals = rangeRated.flatMap((rec) => dims.map(([k]) => Number(rec[k])).filter((n) => Number.isFinite(n) && n > 0));
  const teamScore100 = allDimVals.length ? Math.round((allDimVals.reduce((a, b) => a + b, 0) / allDimVals.length) * 20) : "-";
  const alertPlayers = branchFiltered.filter((p) => !wellnessGroupFilter || p.group === wellnessGroupFilter)
    .map((player) => ({ player, score: score100(byPlayer.get(player.id)) }))
    .filter((item) => item.score !== null && item.score < 60);

  return `
    <section class="wellness-hero"><span class="wellness-hero-mark">💚</span><div><h2>Wellness Monitoring</h2><p>เช็คความพร้อมก่อนซ้อม · แตะรูปหน้าให้ครบ 5 ด้าน</p></div><button type="button" class="button wellness-add-button" data-add-record="wellness">＋ ฟอร์มละเอียด</button></section>
    <section class="wellness-date-card">
      <button type="button" class="date-step-button" data-wellness-step="-1" aria-label="วันก่อนหน้า">‹</button>
      <label class="attendance-date-input"><span>วันที่ประเมิน</span><input id="wellness-date" type="date" value="${escapeHTML(date)}"></label>
      <button type="button" class="date-step-button" data-wellness-step="1" aria-label="วันถัดไป">›</button>
    </section>
    ${wellnessMode === "overview" ? `
    <div class="wellness-range-tabs" role="group" aria-label="ช่วงเวลาภาพรวม">
      <button type="button" class="${wellnessOverviewRange === "today" ? "active" : ""}" data-wellness-range="today">วันนี้</button>
      <button type="button" class="${wellnessOverviewRange === "7d" ? "active" : ""}" data-wellness-range="7d">7 วัน</button>
      <button type="button" class="${wellnessOverviewRange === "month" ? "active" : ""}" data-wellness-range="month">เดือนนี้</button>
    </div>
    <button type="button" class="wellness-share-report-btn" data-action="share-wellness-report">📤 สร้างรายงาน Wellness ส่งผู้ปกครอง</button>
    ` : ""}
    <div class="wellness-mode-tabs" role="group" aria-label="มุมมอง Wellness">
      <button type="button" class="${wellnessMode === "assess" ? "active" : ""}" data-wellness-mode="assess">📝 ประเมิน <span class="tab-badge-amber">${assessed.length}/${allFilteredIds.size}</span></button>
      <button type="button" class="${wellnessMode === "overview" ? "active" : ""}" data-wellness-mode="overview">📊 ภาพรวมทีม</button>
    </div>
    <section class="wellness-filter-panel">
      <div class="wellness-filter-row">
        <select id="wellness-branch-filter" class="venue-pill-select" aria-label="กรองตามสนาม"><option value="">สนาม: ทุกสนาม (${activeAll.length})</option>${branchOptions}</select>
        <div class="wellness-group-filters" role="group" aria-label="กรองตามรุ่น">${groupButtons}</div>
      </div>
      ${wellnessMode === "assess" ? `
        <div class="wellness-view-controls">
          <span>มุมมอง</span>
          <button type="button" class="${wellnessLayout === "full" ? "active" : ""}" data-wellness-layout="full">แบบเต็ม</button>
          <button type="button" class="${wellnessLayout === "compact" ? "active" : ""}" data-wellness-layout="compact">แบบย่อ</button>
        </div>
        <div class="wellness-legend-banner">ทุกด้าน: <strong>5 = ดีที่สุด</strong> (นอนดี · สดชื่น · ไม่ปวด · ไม่เครียด · พร้อม)</div>
      ` : ""}
    </section>
    ${wellnessMode === "overview" ? `
      <section class="panel wellness-team-score-card">
        <div class="panel-heading"><div><h3>Wellness Score เฉลี่ยของทีม</h3><p>เฉลี่ย 5 ด้าน คิดเป็นเต็ม 100 · ต่ำกว่า 60 = เฝ้าระวัง</p></div></div>
        <div class="wellness-score-banner">
          <div class="wellness-score-big"><strong>${teamScore100}</strong><small>คะแนนทีม (${rangeRated.length} รายการ)</small></div>
          <div class="wellness-5dim-grid">
            <div><small>นอน</small><strong>${dimAvg("sleep")}</strong></div>
            <div><small>สดชื่น</small><strong>${dimAvg("energy")}</strong></div>
            <div><small>กล้ามเนื้อ</small><strong>${dimAvg("soreness")}</strong></div>
            <div><small>เครียด</small><strong>${dimAvg("stress")}</strong></div>
            <div><small>พร้อม</small><strong>${dimAvg("readiness")}</strong></div>
          </div>
        </div>
      </section>
      <section class="panel">
        <div class="panel-heading"><div><h3>⚠️ ต้องเฝ้าระวัง (คะแนน &lt; 60)</h3><p>ข้อมูลวันที่ ${formatDate(date)}</p></div></div>
        ${alertPlayers.length ? `<div class="wellness-alert-list">${alertPlayers.map(({ player, score }) => `<button type="button" class="wellness-alert-row" data-player-profile="${escapeHTML(player.id)}">${renderPlayerAvatar(player, "person-avatar")}<span><strong>${escapeHTML(player.nickname || player.name)}</strong><small>${escapeHTML(player.group || "—")}</small></span><strong class="pill red">${score}/100</strong></button>`).join("")}</div>` : `<div class="wellness-all-clear">ไม่มีนักเตะที่ต้องเฝ้าระวัง ✅</div>`}
      </section>
    ` : `
      <section class="wellness-bulk-card">
        <div class="wellness-bulk-head">
          <strong>💚 ประเมินทั้งรุ่นรวดเดียว</strong>
          <small>ประเมินแล้ว ${assessed.length}/${allFilteredIds.size} คน · กดตั้งปกติ แล้วแก้เฉพาะคนที่ผิดปกติ</small>
        </div>
        <button type="button" class="wellness-bulk-normal-btn" data-action="wellness-set-normal" ${unassessedCount ? "" : "disabled"}>😐 ตั้งทุกคนเป็น "ปกติ" 3/5 (${unassessedCount} คน)</button>
        <button type="button" class="wellness-bulk-filter-btn ${wellnessShowUnassessedOnly ? "active" : ""}" data-action="wellness-toggle-unassessed">👀 ดูเฉพาะคนที่ยังไม่ได้ประเมิน (${unassessedCount})</button>
      </section>
      <div class="sort-pill-row">
        <span>เรียง:</span>
        <button type="button" class="${wellnessSortBy === "nickname" ? "active" : ""}" data-wellness-sort="nickname">ชื่อเล่น</button>
        <button type="button" class="${wellnessSortBy === "name" ? "active" : ""}" data-wellness-sort="name">ชื่อจริง</button>
        <button type="button" class="${wellnessSortBy === "group" ? "active" : ""}" data-wellness-sort="group">รุ่น</button>
      </div>
      <section class="wellness-cards-list ${wellnessLayout === "compact" ? "compact" : ""}">
        ${players.length ? players.map((player) => {
          const record = byPlayer.get(player.id);
          const s100 = score100(record);
          const stateText = s100 === null ? "ยังไม่ประเมิน" : s100 < 60 ? `เฝ้าระวัง (${s100})` : s100 >= 80 ? `พร้อมฝึก (${s100})` : `ปกติ (${s100})`;
          const stateClass = s100 === null ? "" : s100 < 60 ? "caution" : "ready";
          if (wellnessLayout === "compact") {
            return `<article class="wellness-compact-card">
              <div class="wellness-card-head">${renderPlayerAvatar(player, "person-avatar")}<div><strong>${renderPlayerNameLink(player)}</strong><small>${escapeHTML(player.name || "")} · ${escapeHTML(player.group || "ไม่ระบุรุ่น")}</small></div><span class="wellness-player-state ${stateClass}">${stateText}</span><button type="button" class="button button-secondary button-small" ${record ? `data-edit-id="${escapeHTML(record.id)}" data-edit-route="wellness"` : `data-add-record="wellness" data-player-id="${escapeHTML(player.id)}" data-record-date="${escapeHTML(date)}"`}>${record ? "แก้ไข" : "ประเมิน"}</button></div>
            </article>`;
          }
          return `<article class="wellness-tap-card">
            <div class="wellness-card-head">
              ${renderPlayerAvatar(player, "person-avatar")}
              <div><strong>${renderPlayerNameLink(player)}</strong><small>${escapeHTML(player.nickname || player.name)} · ${escapeHTML(player.group || "ไม่ระบุรุ่น")}</small></div>
              <span class="wellness-player-state ${stateClass}">${stateText}</span>
            </div>
            <div class="wellness-dims-grid">
              ${dims.map(([key, label, tips]) => {
                const currentVal = Number(record?.[key] || 0);
                return `<div class="wellness-dim-row">
                  <span class="wellness-dim-label">${label}</span>
                  <div class="wellness-face-group" role="group" aria-label="${label} ${escapeHTML(player.nickname || player.name)}">
                    ${[1, 2, 3, 4, 5].map((val) => `<button type="button" class="wellness-face-btn ${currentVal === val ? `active val-${val}` : ""}" data-wellness-rate="${key}" data-wellness-val="${val}" data-player-id="${escapeHTML(player.id)}" data-record-date="${escapeHTML(date)}" title="${label} ${val} ${tips[val - 1]}"><span>${faces[val - 1]}</span><small>${val}</small></button>`).join("")}
                  </div>
                </div>`;
              }).join("")}
            </div>
          </article>`;
        }).join("") : `<section class="panel"><div class="empty-state"><strong>${data.players.length ? "ไม่พบนักเตะในตัวกรองนี้" : "ยังไม่มีนักเตะ"}</strong><button type="button" class="button button-secondary" data-page="players">ไปหน้านักเตะ</button></div></section>`}
      </section>
    `}`;
}

