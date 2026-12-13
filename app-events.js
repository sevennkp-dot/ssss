const MAX_BULK_PLAYER_CARD_SCANS = 2;
const MAX_BULK_PLAYER_CARD_ATTEMPTS = 2;
const BULK_PLAYER_CARD_RETRY_DELAY_MS = 2000;
const bulkPlayerCardScanQueues = new WeakMap();

function bulkPlayerCardScanCount(form) {
  return form?.querySelectorAll?.('[data-player-id-card-status][data-state="processing"]').length || 0;
}

function bulkPlayerSaveButtons(form) {
  const page = form?.closest?.(".bulk-player-add-page");
  const buttons = page && typeof page.querySelectorAll === "function"
    ? [...page.querySelectorAll("[data-bulk-player-header-save]")]
    : [];
  if (!buttons.length) {
    const submitButton = form?.querySelector?.('[type="submit"]');
    if (submitButton) buttons.push(submitButton);
  }
  return buttons;
}

function canStartBulkPlayerCardScan(form) {
  return bulkPlayerCardScanCount(form) < MAX_BULK_PLAYER_CARD_SCANS;
}

function bulkPlayerCardRetryDelay(error) {
  const message = String(error?.message || "");
  if (/Google HTTP 429/i.test(message)) return 5000;
  if (/Google HTTP 5\d{2}|timed?\s*out|timeout|ใช้เวลาเกิน|failed to fetch|networkerror|load failed|functionsfetcherror|failed to send a request|ไม่ได้ส่งข้อความที่อ่านได้/i.test(message)) {
    return BULK_PLAYER_CARD_RETRY_DELAY_MS;
  }
  return 0;
}

async function processBulkPlayerCardScanWithRetry(entry, file) {
  for (let attempt = 1; attempt <= MAX_BULK_PLAYER_CARD_ATTEMPTS; attempt++) {
    let result;
    let retryDelay = 0;
    try {
      result = await processPlayerIdCardFile(entry, file, attempt > 1);
      if (result?.availableCount > 0 || attempt === MAX_BULK_PLAYER_CARD_ATTEMPTS) return result;
      retryDelay = BULK_PLAYER_CARD_RETRY_DELAY_MS;
    } catch (error) {
      retryDelay = bulkPlayerCardRetryDelay(error);
      if (!retryDelay || attempt === MAX_BULK_PLAYER_CARD_ATTEMPTS) throw error;
    }

    const status = entry.querySelector("[data-player-id-card-status]");
    if (status) {
      status.dataset.state = "processing";
      status.textContent = `อ่านไม่สำเร็จ · กำลังลองใหม่อัตโนมัติ (${attempt + 1}/${MAX_BULK_PLAYER_CARD_ATTEMPTS})`;
    }
    await new Promise((resolve) => setTimeout(resolve, retryDelay));
  }
}

function updateBulkPlayerCardQueueStatus(queue) {
  queue.forEach(({ entry }, index) => {
    const status = entry.querySelector("[data-player-id-card-status]");
    if (status) {
      status.dataset.state = "queued";
      status.textContent = `เข้าคิวแล้ว · ลำดับ ${index + 1} · จะเริ่มอ่านอัตโนมัติเมื่อมีช่องว่าง`;
    }
  });
}

function updateBulkPlayerCardScanSummary(form) {
  const succeeded = Number(form.dataset.bulkPlayerCardScansSucceeded || 0);
  const processing = bulkPlayerCardScanCount(form);
  const queued = bulkPlayerCardScanQueues.get(form)?.length || 0;
  const label = `กรอกสำเร็จ ${succeeded} คน · กำลังอ่าน ${processing} คน · รอคิว ${queued} คน`;
  if (typeof form.querySelectorAll !== "function") return;
  form.querySelectorAll("[data-bulk-player-scan-summary]").forEach((summary) => {
    ["succeeded", "processing", "queued"].forEach((key) => {
      const count = summary.querySelector(`[data-bulk-player-scan-count="${key}"]`);
      if (count) count.textContent = String(key === "succeeded" ? succeeded : key === "processing" ? processing : queued);
    });
    summary.setAttribute("aria-label", label);
  });
}

function releaseBulkPlayerCardScan(form, entry, scanButton, scanButtonWasDisabled) {
  delete entry.dataset.bulkPlayerCardScanQueued;
  if (scanButton) scanButton.disabled = scanButtonWasDisabled;
  const scansRemaining = Math.max(0, Number(form.dataset.bulkPlayerCardScanCount || 1) - 1);
  if (scansRemaining) {
    form.dataset.bulkPlayerCardScanCount = String(scansRemaining);
  } else {
    delete form.dataset.bulkPlayerCardScanCount;
    bulkPlayerSaveButtons(form).forEach((submitButton) => {
      submitButton.disabled = form.dataset.bulkPlayerCardSubmitWasDisabled === "true";
    });
    delete form.dataset.bulkPlayerCardSubmitWasDisabled;
  }
  updateBulkPlayerCardScanSummary(form);
}

function startNextBulkPlayerCardScans(form) {
  const queue = bulkPlayerCardScanQueues.get(form);
  while (queue?.length && canStartBulkPlayerCardScan(form)) {
    const job = queue.shift();
    updateBulkPlayerCardQueueStatus(queue);
    if (form.isConnected === false || job.entry.isConnected === false) {
      releaseBulkPlayerCardScan(form, job.entry, job.scanButton, job.scanButtonWasDisabled);
      continue;
    }

    const status = job.entry.querySelector("[data-player-id-card-status]");
    if (status) {
      status.dataset.state = "processing";
      status.textContent = "กำลังเตรียมภาพเพื่อส่งไปอ่านด้วย Gemini API...";
    }
    let scan;
    try {
      scan = processBulkPlayerCardScanWithRetry(job.entry, job.file);
    } catch (error) {
      scan = Promise.reject(error);
    }
    updateBulkPlayerCardScanSummary(form);
    Promise.resolve(scan).then((result) => {
      if (result?.filledCount > 0 && job.entry.dataset.bulkPlayerCardScanSucceeded !== "true") {
        job.entry.dataset.bulkPlayerCardScanSucceeded = "true";
        form.dataset.bulkPlayerCardScansSucceeded = String(Number(form.dataset.bulkPlayerCardScansSucceeded || 0) + 1);
      }
      updateBulkPlayerCardScanSummary(form);
    }).catch((error) => {
      console.error("Could not read the player ID card.", error);
      showToast(error.message || "อ่านบัตรประชาชนไม่สำเร็จ");
    }).finally(() => {
      releaseBulkPlayerCardScan(form, job.entry, job.scanButton, job.scanButtonWasDisabled);
      startNextBulkPlayerCardScans(form);
    });
  }
}

function enqueueBulkPlayerCardScan(form, entry, file, scanButton) {
  let queue = bulkPlayerCardScanQueues.get(form);
  if (!queue) {
    queue = [];
    bulkPlayerCardScanQueues.set(form, queue);
  }
  const submitButtons = bulkPlayerSaveButtons(form);
  const submitButton = submitButtons[0] || null;
  if (form.dataset.bulkPlayerCardSubmitWasDisabled === undefined) {
    form.dataset.bulkPlayerCardSubmitWasDisabled = String(submitButtons.some((button) => button.disabled));
  }
  submitButtons.forEach((button) => { button.disabled = true; });
  form.dataset.bulkPlayerCardScanCount = String(Number(form.dataset.bulkPlayerCardScanCount || 0) + 1);
  const scanButtonWasDisabled = Boolean(scanButton?.disabled);
  if (scanButton) scanButton.disabled = true;
  entry.dataset.bulkPlayerCardScanQueued = "true";
  queue.push({ entry, file, scanButton, scanButtonWasDisabled });
  updateBulkPlayerCardQueueStatus(queue);
  updateBulkPlayerCardScanSummary(form);
  startNextBulkPlayerCardScans(form);
}

function handleToggle(event) {
  const target=event.target;
  if(target?.classList?.contains("fitness-test-sets-manager"))fitnessTestSetManagerOpen=target.open;
}

function handleChange(event) {
  const target=event.target;
  if(target.name==="enabledMenus"){
    updateMenuVisibilitySummary(target.closest("#menu-visibility-form"));
    return;
  }
  if(target.matches?.("[data-coach-hours-date]")){
    if(/^\d{4}-\d{2}-\d{2}$/.test(target.value)){coachHoursSelectedDate=target.value;renderPage();}
    return;
  }
  if(target.matches?.("[data-bulk-player-move-checkbox]")){
    refreshBulkPlayerMoveSelection(target.closest("#bulk-player-move-form"));
  }
  if(target.closest?.("#bulk-player-form")) {
    refreshBulkPlayerIntakeStatus(target.closest("#bulk-player-form"));
  }
  if(target.dataset.developmentAssessmentNote!==undefined){
    developmentAssessmentNote=target.value;
    const existing=data.developments.find((item)=>String(item.playerId)===String(developmentPlayerFilter)&&item.category===developmentMetricLabel);
    if(existing){existing.note=target.value;saveData("บันทึกข้อสังเกตแล้ว");}
    return;
  }
  if(target.dataset?.wellnessReportStart!==undefined){
    reportCenterWellnessStartDate=target.value;
    if(reportCenterWellnessEndDate<reportCenterWellnessStartDate)reportCenterWellnessEndDate=reportCenterWellnessStartDate;
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(target.dataset?.wellnessReportEnd!==undefined){
    reportCenterWellnessEndDate=target.value;
    if(reportCenterWellnessStartDate>reportCenterWellnessEndDate)reportCenterWellnessStartDate=reportCenterWellnessEndDate;
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(target.id==="gym-bulk-exercise"){
    gymBulkExercise=target.value;
    gymBulkResults={};
    renderPage();return;
  }
  if(target.id==="gym-bulk-equipment"){
    gymBulkEquipment=target.value;
    return;
  }
  if(target.id==="gym-bulk-unit"){
    gymBulkUnit=target.value;
    renderPage();return;
  }
  if(target.id==="gym-bulk-date"){
    gymBulkDateValue=target.value;
    gymBulkResults={};
    renderPage();return;
  }
  if(target.id==="gym-bulk-branch-filter"){
    gymBulkBranchFilter=target.value;
    gymBulkGroupFilter="";
    renderPage();return;
  }
  if(target.id==="gym-attendance-only"){
    gymBulkAttendanceOnly=target.checked;
    renderPage();return;
  }
  if(target.id==="gym-ranking-exercise"){
    gymRankingExercise=target.value;
    gymRankingEquipment="";
    renderPage();return;
  }
  if(target.id==="gym-ranking-equipment"){
    gymRankingEquipment=target.value;
    renderPage();return;
  }
  if(!canEditAcademy()&&(target.id==="tactics-team-size"||target.id==="tactics-formation")){
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    renderPage();return;
  }
  if(!canEditAcademy()&&target.matches("[data-attendance-rpe],[data-attendance-player],[data-payment-status],[data-preclass-player]")){
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    renderPage();return;
  }
  if(target.id==="fitness-branch-filter"){
    fitnessBranchFilter=target.value;
    fitnessGroupFilter="";
    fitnessPlayerFilter="";
    renderPage();return;
  }
  if(target.id==="fitness-ranking-test"){
    fitnessRankingTest=target.value;
    renderPage();return;
  }
  if(target.id==="fitness-bulk-test-set"){
    stopFitnessBulkTimers();
    fitnessBulkTestSetId=target.value;
    fitnessBulkSetResults={};
    renderPage();return;
  }
  if(target.name==="status"&&target.form?.dataset.route==="players"){
    const restReason=target.form.elements.namedItem("restReason");
    const restSince=target.form.elements.namedItem("restSince");
    if(target.value==="พักซ้อม"){
      if(restSince&&!restSince.value)restSince.value=todayISO();
    }else{
      if(restReason)restReason.value="";
      if(restSince)restSince.value="";
    }
    syncPlayerRestFields(target.form);
    return;
  }
  if(target.name==="test"&&target.form?.dataset.route==="fitness"){
    const catalogItem=data.preferences.fitnessTestCatalog.find((item)=>item.name.toLocaleLowerCase()===String(target.value||"").trim().toLocaleLowerCase());
    const unitInput=target.closest("[data-fitness-test-entry]")?.querySelector('[name="unit"]')
      || target.form.elements.namedItem("unit");
    if(catalogItem&&unitInput&&!unitInput.value.trim())unitInput.value=catalogItem.unit||"";
    return;
  }
  if(target.name==="test"&&target.form?.id==="bulk-fitness-form"){
    stopFitnessBulkTimers();
    fitnessBulkTestValue=target.value;
    fitnessBulkResults={};
    refreshFitnessBulkEntryRoster();
    return;
  }
  if(target.id==="fitness-bulk-date"){
    stopFitnessBulkTimers();
    fitnessBulkDateValue=target.value;
    fitnessBulkResults={};
    fitnessBulkSetResults={};
    refreshFitnessBulkEntryRoster();
    return;
  }
  if(target.id==="fitness-bulk-branch-filter"){
    stopFitnessBulkTimers();
    fitnessBranchFilter=target.value;
    refreshFitnessBulkEntryRoster();
    return;
  }
  if(target.id==="fitness-bulk-stopwatch"){
    fitnessBulkStopwatchEnabled=target.checked;
    if(!fitnessBulkStopwatchEnabled)stopFitnessBulkTimers();
    refreshFitnessBulkEntryRoster();
    return;
  }
  if(target.name==="scheduleId"&&target.form?.dataset.route==="preclass"&&target.value){
    const session=data.schedule.find((item)=>String(item.id)===String(target.value));
    const dateInput=target.form.elements.namedItem("date");
    if(session&&dateInput)dateInput.value=session.date||"";
    return;
  }
  if(["date","playerId"].includes(target.name)&&target.form?.dataset.route==="scores"){
    const form=target.form;
    const date=form.elements.namedItem("date")?.value;
    const playerId=form.elements.namedItem("playerId")?.value;
    const existing=data.scores.find((item)=>item.date===date&&String(item.playerId)===String(playerId));
    TRAINING_SCORE_CATEGORIES.forEach(([key])=>{
      const input=form.elements.namedItem(key);
      if(input)input.value=existing?.[key]??"";
    });
    const noteInput=form.elements.namedItem("note");
    if(noteInput)noteInput.value=existing?.note||"";
    return;
  }
  if(currentPage==="matches"&&target.closest("#match-inline-form")){
    captureMatchDraft();
    if(target.name==="group"){
      setMatchGroupFilter(target.value);
      renderPage();return;
    }
    if(target.name==="players"){renderPage();return;}
  }
  if(target.id==="import-file"){importBackup(event);return;}
  if(target.id==="roster-import-file"){
    if(!canEditAcademy()){target.value="";showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");return;}
    importRosterFile(event);return;
  }
  if(target.id==="player-photo-file"){
    const filename=target.files?.[0]?.name||"ยังไม่ได้เลือกไฟล์";
    const label=target.closest(".player-photo-field")?.querySelector("[data-player-photo-filename]");
    if(label)label.textContent=filename;
    return;
  }
  if(target.id==="payroll-slip-file"){
    const filename=target.files?.[0]?.name||"ยังไม่ได้เลือกไฟล์";
    const label=target.closest(".payroll-slip-field")?.querySelector("[data-payroll-slip-filename]");
    if(label)label.textContent=filename;
    return;
  }
  if(target.matches("[data-bulk-player-card-file]")){
    const file=target.files?.[0];
    target.value="";
    if(!file)return;
    const entry=target.closest("[data-bulk-player-entry]");
    const form=target.closest("#bulk-player-form");
    if(!entry||!form){showToast("ไม่พบรายการนักเตะสำหรับอ่านบัตร");return;}
    if(!canEditAcademy()){showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");return;}
    const status=entry.querySelector("[data-player-id-card-status]");
    const scanIsProcessing=status?.dataset.state==="processing";
    if(scanIsProcessing||entry.dataset.bulkPlayerCardScanQueued==="true"){
      showToast(scanIsProcessing?"กำลังอ่านบัตรของนักเตะคนนี้อยู่":"ภาพบัตรนี้อยู่ในคิวแล้ว");
      return;
    }
    const cloudConsent=entry.querySelector("[data-player-id-card-cloud-consent]");
    if(!cloudConsent?.checked){
      if(status){status.dataset.state="warning";status.textContent="ต้องติ๊กยินยอมส่งภาพไป Gemini API ก่อนเริ่มอ่านบัตร";}
      showToast("กรุณายินยอมส่งภาพไป Gemini API ก่อนอ่านบัตร");
      return;
    }
    const scanButton=entry.querySelector('[data-action="open-id-card-picker"]');
    enqueueBulkPlayerCardScan(form,entry,file,scanButton);
    return;
  }
  if(target.id==="player-id-card-file"){
    const file=target.files?.[0];
    target.value="";
    if(file)processPlayerIdCardFile(target.form,file).catch((error)=>{
      console.error("Could not read the player ID card.",error);
      showToast(error.message||"อ่านบัตรประชาชนไม่สำเร็จ");
    });
    return;
  }
  if(target.id==="academy-profile-photo-file"){
    const filename=target.files?.[0]?.name||"ยังไม่ได้เลือกไฟล์";
    const label=target.closest(".profile-photo-field")?.querySelector("[data-profile-photo-filename]");
    if(label)label.textContent=filename;
    const removeCheckbox=target.form?.elements.namedItem("removeProfilePhoto");
    if(target.files?.length&&removeCheckbox)removeCheckbox.checked=false;
    return;
  }
  if(target.id==="bulk-gym-group"){
    const form=$("#bulk-gym-form");
    const selected=new FormData(form).getAll("playerIds").map(String);
    $("#bulk-gym-player-list").innerHTML=bulkGymPlayers(target.value,selected);
    return;
  }
  if(target.matches("[data-attendance-rpe]")){
    const {attendanceRpe:playerId,attendanceDate:date}=target.dataset;
    if(!isAttendanceRpeEligible(playerId,date)){showToast("กรุณาเช็คชื่อเป็น มา หรือ สาย ก่อนกรอก RPE");renderPage();return;}
    let record=data.wellness.find((item)=>item.date===date&&item.playerId===playerId);
    if(!record){
      if(!target.value)return;
      record={id:createId(),date,playerId,rpe:Number(target.value)};
      data.wellness.push(record);
    }else record.rpe=target.value?Number(target.value):"";
    saveData("บันทึก RPE แล้ว");renderPage();return;
  }
  if(target.matches("[data-attendance-player]")){
    const {attendancePlayer:playerId,attendanceDate:date}=target.dataset;
    let record=data.attendance.find((item)=>item.date===date&&item.playerId===playerId);
    if(!record){record={id:createId(),date,playerId,status:target.value};data.attendance.push(record);}
    else record.status=target.value;
    saveData();renderPage();return;
  }
  if(target.matches("[data-payment-status]")){
    const item=data.payments.find((record)=>record.id===target.dataset.paymentStatus);
    if(item){
      item.status=target.value;
      if(target.value==="ชำระแล้ว"){
        item.paidDate=item.paidDate||todayISO();
        item.receiptNumber=item.receiptNumber||`RC-${todayISO().replace(/-/g,"")}-${createId().slice(0,8).toUpperCase()}`;
      }
      saveData("อัปเดตสถานะค่าสมาชิกแล้ว");renderPage();
    }
    return;
  }
  if(target.id==="schedule-type-filter"){scheduleTypeFilter=target.value;renderPage();return;}
  if(target.id==="schedule-branch-filter"){scheduleBranchFilter=target.value;renderPage();return;}
  if(target.id==="dashboard-branch-filter"){dashboardBranchFilter=target.value;renderPage();return;}
  if(target.id==="player-branch-filter"){playerBranchFilter=target.value;renderPage();return;}
  if(target.id==="player-ranking-mode"){
    playerRankingMode=target.value;
    updatePlayerRosterOrder();
    return;
  }
  if(target.id==="parent-report-branch"){
    parentAttendanceReportBranch=target.value||"";
    if(!getParentAttendanceReportPlayers().some((player)=>String(player.id)===String(parentAttendanceReportPlayerId)))parentAttendanceReportPlayerId="";
    refreshParentAttendanceReportDialog();return;
  }
  if(target.id==="parent-report-date"){parentAttendanceReportDate=target.value||todayISO();return;}
  if(target.id==="parent-report-week-date"){parentAttendanceReportWeekDate=target.value;return;}
  if(target.id==="parent-report-month"){parentAttendanceReportMonth=target.value;return;}
  if(target.matches("[data-parent-report-present-only]")){parentAttendanceReportPresentOnly=target.checked;return;}
  if(target.id==="attendance-trend-branch"){attendanceTrendBranch=target.value||"";renderPage();return;}
  if(target.id==="attendance-trend-previous-date"){attendanceTrendPreviousDate=target.value;renderPage();return;}
  if(target.id==="attendance-trend-current-date"){attendanceTrendCurrentDate=target.value;renderPage();return;}
  if(target.id==="attendance-trend-roster-date"){
    if(/^\d{4}-\d{2}-\d{2}$/.test(target.value)&&target.value<=todayISO()){
      attendanceTrendRosterDialogDate=target.value;
      renderAttendanceTrendGroupPeriodDialog();
    }
    return;
  }
  if(target.id==="attendance-roster-previous-date"||target.id==="attendance-roster-current-date"){
    if(target.id==="attendance-roster-previous-date")attendanceTrendPreviousDate=target.value;
    else attendanceTrendCurrentDate=target.value;
    attendanceTrendPreset="custom";
    renderPage();
    openAttendanceTrendRosterDialog("custom");
    return;
  }
  if(target.id==="attendance-date"){attendanceSelectedDate=target.value||todayISO();renderPage();return;}
  if(target.id==="attendance-branch"){attendanceBranchFilter=target.value;renderPage();return;}
  if(target.id==="attendance-group"){attendanceGroupFilter=target.value;renderPage();return;}
  if(target.id==="wellness-date"){wellnessSelectedDate=target.value||todayISO();renderPage();return;}
  if(target.id==="wellness-branch-filter"){wellnessBranchFilter=target.value;renderPage();return;}
  if(target.id==="live-match-select")return;
  if(target.id==="match-history-group-filter"){
    setMatchGroupFilter(target.value);
    matchesHistoryCompareIds=[];
    renderPage();return;
  }
  if(target.id==="match-history-result-filter"){
    matchesHistoryResultFilter=target.value;
    renderPage();return;
  }
  if(target.matches("[data-match-compare]")){
    const matchId=String(target.dataset.matchCompare);
    const selected=new Set((Array.isArray(matchesHistoryCompareIds)?matchesHistoryCompareIds:[]).map(String));
    if(target.checked){
      if(selected.size>=2){target.checked=false;showToast("เลือกได้สูงสุด 2 เกมเพื่อเปรียบเทียบ");return;}
      selected.add(matchId);
    }else selected.delete(matchId);
    matchesHistoryCompareIds=[...selected];
    renderPage();return;
  }
  if(target.id==="scores-period"){scoresPeriod=target.value;renderPage();return;}
  if(target.id==="fitness-player-filter"){fitnessPlayerFilter=target.value;renderPage();return;}
  if(target.id==="development-branch-filter"){
    developmentBranchFilter=target.value||"";
    developmentGroupFilter="";
    renderPage();return;
  }
  if(target.id==="development-player"){developmentPlayerFilter=target.value;renderPage();return;}
  if(target.id==="development-follow-metric"){developmentFollowMetric=target.value;renderPage();return;}
  if(target.id==="development-follow-compare-from"){developmentFollowCompareFrom=target.value;renderPage();return;}
  if(target.id==="development-follow-compare-to"){developmentFollowCompareTo=target.value;renderPage();return;}
  if(target.id==="development-search"){
    developmentSearchText=target.value;
    renderPage();
    const refreshed=$("#development-search");
    if(refreshed){refreshed.focus();refreshed.setSelectionRange(target.value.length,target.value.length);}
    return;
  }
  if(target.id==="development-status-filter"){developmentStatusFilter=target.value;renderPage();return;}
  if(target.id==="payment-month-filter"){paymentMonthFilter=target.value;renderPage();return;}
  if(target.id==="payment-billing-month"){paymentBillingMonth=target.value;return;}
  if(target.id==="payment-due-date"){paymentDueDate=target.value;return;}
  if(target.id==="team-branch"){teamBranchFilter=target.value;renderPage();return;}
  if(target.id==="team-count"){
    teamCount=Math.max(2,Math.min(8,Number(target.value)||2));
    renderPage();return;
  }
  if(target.id==="team-exclude-gk"){teamExcludeGoalkeepers=target.checked;renderPage();return;}
  if(target.id==="team-exact-size"){teamExactSize=target.checked;renderPage();return;}
  if(target.hasAttribute("data-team-player")){
    const playerId=String(target.dataset.teamPlayer);
    const selected=new Set(teamManualPlayerIds.map(String));
    if(target.checked)selected.add(playerId);else selected.delete(playerId);
    teamManualPlayerIds=[...selected];
    renderPage();return;
  }
  if(target.id==="tactics-lineup-select"){
    const loadButton=$('[data-action="tactics-load-saved-lineup"]');
    if(loadButton)loadButton.disabled=!target.value;
    return;
  }
  if(target.id==="tactics-group-filter"){tacticsGroupFilter=target.value;renderPage();return;}
  if(target.id==="tactics-team-size"||target.id==="tactics-formation"){
    const key=target.id==="tactics-team-size"?"teamSize":"formation";
    data.preferences.tacticsSetup={...(data.preferences.tacticsSetup||{}),[key]:target.value};
    saveData("บันทึกแผนกระดานแล้ว");renderPage();return;
  }
  if(target.id==="compare-branch-filter"){
    compareBranchFilter=target.value||"";
    compareGroupNames=["","","",""];
    renderPage();return;
  }
  if(target.id==="player-attendance-branch"){
    playerAttendanceBranchFilter=target.value||"";
    playerAttendanceGroupFilter="";
    playerAttendanceSelectedPlayerId="";
    renderPage();return;
  }
  if(target.id==="player-attendance-month"){
    if(/^\d{4}-\d{2}$/.test(target.value))playerAttendanceMonth=target.value;
    renderPage();return;
  }
  if(target.id==="player-attendance-range-start"){
    if(/^\d{4}-\d{2}-\d{2}$/.test(target.value))playerAttendanceDraftRangeStart=target.value;
    return;
  }
  if(target.id==="player-attendance-range-end"){
    if(/^\d{4}-\d{2}-\d{2}$/.test(target.value))playerAttendanceDraftRangeEnd=target.value;
    return;
  }
  if(target.id==="attendance-date"||target.id==="attendance-group"||target.id==="summary-from"||target.id==="summary-to"||target.id==="summary-group"||target.id==="individual-player"){
    renderPage();return;
  }
  if(target.id==="timer-preset"){
    const preset=data.timers.find((item)=>item.id===target.value);
    if(preset&&$("#timer-clock"))$("#timer-clock").textContent=formatClock(Number(preset.work)||45);
  }
}

async function handleSubmit(event) {
  const form=event.target;
  if(form.id==="fitness-test-catalog-form"){
    event.preventDefault();
    if(form.reportValidity())await saveFitnessTestCatalog(form);
    return;
  }
  if(form.id==="parent-share-link-form"){
    event.preventDefault();
    if(!form.reportValidity())return;
    const linkId=form.dataset.linkId||"";
    const scope=form.dataset.scope;
    const value=form.dataset.value;
    const sections=[...form.querySelectorAll('input[name="shareSections"]:checked')].map((input)=>input.value);
    const shareMode=form.dataset.shareMode||"all";
    const creatingReplacement=Boolean(linkId&&form.dataset.linkUrlAvailable!=="1");
    if(!scope||!value){showToast("ไม่พบข้อมูลสำหรับสร้างลิงก์");return;}
    const submitButton=form.querySelector(".parent-share-create");
    if(submitButton){submitButton.disabled=true;submitButton.textContent="กำลังสร้างลิงก์...";}
    if(linkId&&form.dataset.linkUrlAvailable==="1"){
      updateExistingParentLinkSettings(form).then((saved)=>{
        if(saved!==false){
          if(showParentShareLinkResult(form)){
            if(submitButton){submitButton.disabled=false;submitButton.textContent="บันทึกการตั้งค่า";}
            showToast("ลิงก์พร้อมแล้ว · คัดลอกได้จากช่องด้านบน");
          }else{
            $("#record-dialog")?.close();
            showToast("บันทึกการตั้งค่าลิงก์ผู้ปกครองแล้ว");
          }
        }else if(submitButton){
          submitButton.disabled=false;
          submitButton.textContent="บันทึกการตั้งค่า";
        }
      });
      return;
    }
    createParentLink(scope,value,sections,{mode:shareMode}).then((created)=>{
      if(created){
        form.dataset.linkId=newParentShare?.id||"";
        form.dataset.linkUrlAvailable="1";
        const resultVisible=showParentShareLinkResult(form);
        if(submitButton){
          submitButton.disabled=false;
          submitButton.textContent="บันทึกการตั้งค่า";
        }
        showToast(resultVisible
          ?creatingReplacement
            ?"ลิงก์ใหม่พร้อมแล้ว · ลิงก์เดิมยังใช้ได้ โปรดเพิกถอนลิงก์เก่าหากไม่ต้องการให้ใช้ต่อ"
            :"สร้างลิงก์แล้ว · คัดลอกได้จากช่องด้านบน"
          :"สร้างลิงก์สำหรับผู้ปกครองแล้ว");
      }else if(submitButton){
        submitButton.disabled=false;
        submitButton.textContent=creatingReplacement?"สร้างลิงก์ใหม่":"สร้างลิงก์";
      }
    });
    return;
  }
  if(form.id==="public-player-application-form"){event.preventDefault();submitPublicPlayerApplication(form);return;}
  if(form.id==="auth-form"){event.preventDefault();authenticate(form);return;}
  if(form.id==="parent-attendance-request-form"){event.preventDefault();if(form.reportValidity())submitParentAttendance(form);return;}
  if(form.id==="staff-invite-form"){event.preventDefault();if(form.reportValidity())createAcademyInvite(form);return;}
  if(form.id==="lineup-stats-form"){event.preventDefault();if(form.reportValidity())submitLineupStats(form);return;}
  if(form.id==="lineup-player-picker-form"){event.preventDefault();return;}
  if(!canEditAcademy()){
    event.preventDefault();
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  if(form.id==="bulk-player-form"){
    event.preventDefault();
    refreshBulkPlayerIntakeStatus(form);
    if(form.dataset.bulkPlayerReviewConfirmed!=="true"){
      openBulkPlayerReview();
      return;
    }
    delete form.dataset.bulkPlayerReviewConfirmed;
    if(Number(form.dataset.bulkPlayerCardScanCount||0)>0){
      showToast("รอให้ Gemini อ่านบัตรในคิวให้เสร็จก่อนเพิ่มรายชื่อ");
      return;
    }
    const values=new FormData(form);
    const group=String(values.get("group")||"");
    const branch=String(values.get("branch")||"");
    const status="กำลังฝึก";
    const players=[...form.querySelectorAll("[data-bulk-player-entry]")].map((entry)=>({
      name:String(entry.querySelector('[name="name"]')?.value||"").trim(),
      surname:String(entry.querySelector('[name="surname"]')?.value||"").trim(),
      nickname:String(entry.querySelector('[name="nickname"]')?.value||"").trim(),
      age:String(entry.querySelector('[name="age"]')?.value||"").trim(),
      birthDate:String(entry.querySelector('[name="birthDate"]')?.value||"").trim()
    }));
    if(!group||!players.length||players.some((player)=>!player.name||!player.age)){
      showToast("กรุณาเลือกรุ่น และกรอกชื่อกับอายุของนักเตะแต่ละคน");
      return;
    }
    const records=players.map((player)=>({
      id:createId(),
      ...player,
      nickname:player.nickname||player.name.split(/\s+/)[0]||player.name,
      group,
      branch,
      status,
      phone:"",
      guardian:"",
      guardianConsent:"รอยืนยัน"
    }));
    data.players.unshift(...records);
    bulkPlayerAddPageOpen=false;
    saveData(`เพิ่มนักเตะ ${records.length} คนแล้ว`);
    renderPage();
    return;
  }
  if(form.id==="bulk-player-move-form"){
    event.preventDefault();
    const values=new FormData(form);
    const playerIds=values.getAll("playerIds").map(String);
    const group=String(values.get("group")||"");
    const branch=String(values.get("branch")||"");
    const moveCoaches=values.get("moveCoaches")==="on";
    const moveSchedule=values.get("moveSchedule")==="on";
    const moveEquipment=values.get("moveEquipment")==="on";
    const moveGroups=values.get("moveGroups")==="on";
    if(!playerIds.length&&!moveCoaches&&!moveSchedule&&!moveEquipment&&!moveGroups){showToast("กรุณาเลือกนักเตะหรือข้อมูลที่ต้องย้ายอย่างน้อย 1 รายการ");return;}
    if(form.dataset.sourceBranchId&&(!branch||branch===form.dataset.sourceBranchId)){showToast("กรุณาเลือกสนามปลายทางที่ต่างจากสนามต้นทาง");return;}
    let movedPlayers=0;
    let movedCoaches=0;
    let movedSchedule=0;
    let movedEquipment=0;
    let movedGroups=0;
    let movedMatches=0;
    data.players.forEach((player)=>{
      if(playerIds.includes(player.id)){
        movedPlayers++;
        if(group)player.group=group;
        if(branch)player.branch=branch;
      }
    });
    if(moveCoaches&&branch){
      data.coaches.forEach((coach)=>{
        if(String(coach.branch||"")===String(form.dataset.sourceBranchId)){coach.branch=branch;movedCoaches++;}
      });
    }
    if(moveSchedule&&branch){
      data.schedule.forEach((item)=>{
        if(String(item.branch||"")===String(form.dataset.sourceBranchId)){item.branch=branch;movedSchedule++;}
      });
      data.matches.forEach((item)=>{
        if(String(item.branch||"")===String(form.dataset.sourceBranchId)){item.branch=branch;movedMatches++;}
      });
    }
    if(moveEquipment&&branch){
      data.equipment.forEach((item)=>{
        if(String(item.branch||"")===String(form.dataset.sourceBranchId)){item.branch=branch;movedEquipment++;}
      });
    }
    if(moveGroups&&branch){
      data.groups.forEach((item)=>{
        if(String(item.branch||"")===String(form.dataset.sourceBranchId)){item.branch=branch;movedGroups++;}
      });
    }
    $("#record-dialog").close();
    const summary=[
      movedPlayers?`นักเตะ ${movedPlayers} คน`:"",
      movedCoaches?`ทีมงาน / โค้ช ${movedCoaches} คน`:"",
      movedSchedule?`ตารางฝึก ${movedSchedule} รายการ`:"",
      movedMatches?`แมตช์ ${movedMatches} รายการ`:"",
      movedEquipment?`อุปกรณ์ ${movedEquipment} รายการ`:"",
      movedGroups?`รุ่น/กลุ่ม ${movedGroups} รายการ`:""
    ].filter(Boolean).join(", ");
    saveData(summary?`ย้าย ${summary} ไปสนามปลายทางแล้ว`:"ย้ายข้อมูลไปสนามปลายทางแล้ว");
    renderPage();
    return;
  }
  if(form.id==="parent-report-form"){
    event.preventDefault();
    const values=new FormData(form);
    parentReportPeriod=String(values.get("period")||"6months");
    parentReportFormat=String(values.get("format")||"portrait");
    parentReportSections=new Set(values.getAll("sections").map(String));
    $("#record-dialog").close();
    setPage("playerProgressReport");
    return;
  }
  if(form.id==="player-measurement-form"){
    event.preventDefault();
    const player=data.players.find((item)=>item.id===form.dataset.playerId);
    if(!player)return;
    const values=new FormData(form);
    const h=String(values.get("heightCm")||"").trim();
    const w=String(values.get("weightKg")||"").trim();
    player.heightCm=h?Number(h):"";
    player.weightKg=w?Number(w):"";
    saveData("บันทึกส่วนสูง/น้ำหนักแล้ว");renderPage();return;
  }
  if(form.id==="move-attendance-form"){
    event.preventDefault();
    const values=new FormData(form);
    const fromDate=String(values.get("fromDate")||"");
    const toDate=String(values.get("toDate")||"");
    const overwrite=values.get("overwrite")==="on";
    if(!fromDate||!toDate||fromDate===toDate){showToast("กรุณาเลือกวันที่ต้นทางและปลายทางให้ต่างกัน");return;}
    const poolIds=new Set(getAttendanceFilteredPool().map((p)=>p.id));
    let moved=0;
    data.attendance.forEach((rec)=>{
      if(rec.date===fromDate&&poolIds.has(rec.playerId)){
        const existingIndex=data.attendance.findIndex((other)=>other.date===toDate&&other.playerId===rec.playerId);
        if(existingIndex>=0){
          if(overwrite){
            data.attendance[existingIndex].status=rec.status;
            data.attendance[existingIndex].note=rec.note||"";
          }
          rec._remove=true;
        }else rec.date=toDate;
        moved++;
      }
    });
    data.attendance=data.attendance.filter((rec)=>!rec._remove);
    attendanceSelectedDate=toDate;
    $("#record-dialog").close();
    saveData(`ย้ายข้อมูลเช็คชื่อ ${moved} รายการไปวันที่ ${formatDate(toDate)} แล้ว`);
    renderPage();return;
  }
  if(form.id==="attendance-extra-form"){
    event.preventDefault();
    const {playerId,recordDate:date}=form.dataset;
    const values=new FormData(form);
    const status=String(values.get("status")||"มา");
    const note=String(values.get("note")||"").trim();
    let rec=data.attendance.find((item)=>item.date===date&&item.playerId===playerId);
    if(!rec){rec={id:createId(),date,playerId,status,note};data.attendance.push(rec);}
    else Object.assign(rec,{status,note});
    $("#record-dialog").close();
    saveData("อัปเดตสถานะและหมายเหตุแล้ว");renderPage();return;
  }
  if(form.id==="rpe-set-all-form"){
    event.preventDefault();
    const date=form.dataset.recordDate||todayISO();
    const values=new FormData(form);
    const rpe=Math.max(1,Math.min(10,Number(values.get("rpe")||6)));
    const duration=Number(values.get("duration")||0);
    if(duration>0)rpeTeamMinutes=String(duration);
    const targets=getAttendanceRpeEligiblePlayers(date);
    if(!targets.length){showToast("กรุณาเช็คชื่อเป็น มา หรือ สาย ก่อนกรอก RPE");return;}
    targets.forEach((p)=>{
      let rec=data.wellness.find((w)=>w.date===date&&w.playerId===p.id);
      if(!rec){rec={id:createId(),date,playerId:p.id,rpe};data.wellness.push(rec);}
      else rec.rpe=rpe;
      if(duration>0)rec.duration=duration;
    });
    $("#record-dialog").close();
    saveData(`ตั้ง RPE ${rpe} ให้ ${targets.length} คนแล้ว`);renderPage();return;
  }
  if(form.id==="player-rpe-duration-form"){
    event.preventDefault();
    const {playerId,recordDate:date}=form.dataset;
    if(!isAttendanceRpeEligible(playerId,date)){showToast("กรุณาเช็คชื่อเป็น มา หรือ สาย ก่อนบันทึกเวลา RPE");$("#record-dialog").close();return;}
    const duration=Math.max(1,Number(new FormData(form).get("duration")||60));
    let rec=data.wellness.find((w)=>w.date===date&&w.playerId===playerId);
    if(!rec){rec={id:createId(),date,playerId,duration};data.wellness.push(rec);}
    else rec.duration=duration;
    $("#record-dialog").close();
    saveData(`บันทึกเวลาซ้อม ${duration} นาทีแล้ว`);renderPage();return;
  }
  if(form.id==="fitness-test-set-form"){
    event.preventDefault();
    saveFitnessTestSet(form);
    return;
  }
  if(form.id==="gym-bulk-form"){
    event.preventDefault();
    if(form.reportValidity())submitGymBulkEntry(form);
    return;
  }
  if(form.id==="bulk-gym-form"){event.preventDefault();if(form.reportValidity())submitBulkGym(form);return;}
  if(form.id==="bulk-fitness-form"){event.preventDefault();if(form.reportValidity())submitBulkFitness(form);return;}
  if(form.id==="record-form"&&form.dataset.fitnessBatch==="true"){
    event.preventDefault();
    if(form.reportValidity())submitFitnessTestBatch(form);
    return;
  }
  if(form.id==="record-form"||form.id==="match-inline-form"){event.preventDefault();if(form.reportValidity())handleRecordSubmit(form);return;}
  if(form.id==="menu-visibility-form"){
    event.preventDefault();
    const enabled=new Set(new FormData(form).getAll("enabledMenus").map(String));
    data.preferences.disabledMenus=menuRoutes.filter((route)=>route!=="settings"&&!enabled.has(route));
    saveData("บันทึกการแสดงเมนูแล้ว");
    renderPage();return;
  }
  if(form.id==="settings-form"){
    event.preventDefault();const values=new FormData(form);
    data.academy.name=String(values.get("name")||"").trim();
    data.academy.manager=String(values.get("manager")||"").trim();
    data.academy.email=String(values.get("email")||"").trim();
    const previousProfilePhotoPath = typeof data.academy.profilePhotoPath === "string" ? data.academy.profilePhotoPath : "";
    const selectedPhoto = values.get("profilePhotoFile");
    let uploadedProfilePhotoPath = "";
    try {
      let nextProfilePhotoPath = previousProfilePhotoPath;
      if (selectedPhoto instanceof File && selectedPhoto.size) {
        const extension = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[selectedPhoto.type] || "img";
        uploadedProfilePhotoPath = `${currentAcademyId()}/profile/${createId()}.${extension}`;
        await uploadPlayerPhoto(selectedPhoto, uploadedProfilePhotoPath);
        nextProfilePhotoPath = uploadedProfilePhotoPath;
      } else if (values.has("removeProfilePhoto")) {
        nextProfilePhotoPath = "";
      }
      data.academy.profilePhotoPath = nextProfilePhotoPath;
      const saved = await saveData("บันทึกการตั้งค่าแล้ว");
      if (!saved) {
        data.academy.profilePhotoPath = previousProfilePhotoPath;
        if (uploadedProfilePhotoPath) {
          try { await removePlayerPhotoPaths([uploadedProfilePhotoPath]); }
          catch (cleanupError) { console.error("Could not remove an unsaved profile photo.", cleanupError); }
        }
        renderPage();
        return;
      }
      if (previousProfilePhotoPath && previousProfilePhotoPath !== nextProfilePhotoPath) {
        try { await removePlayerPhotoPaths([previousProfilePhotoPath]); }
        catch (cleanupError) {
          console.error("Could not remove the replaced profile photo.", cleanupError);
          showToast("บันทึกโปรไฟล์แล้ว แต่ลบรูปเดิมไม่สำเร็จ");
        }
      }
      renderPage();
    } catch (error) {
      data.academy.profilePhotoPath = previousProfilePhotoPath;
      if (uploadedProfilePhotoPath) {
        try { await removePlayerPhotoPaths([uploadedProfilePhotoPath]); }
        catch (cleanupError) { console.error("Could not clean up the failed profile photo upload.", cleanupError); }
      }
      console.error("Could not save the academy profile photo.", error);
      showToast(error.message || "บันทึกรูปโปรไฟล์ไม่สำเร็จ");
      renderPage();
    }
    return;
  }
  if(form.id==="pin-settings-form"){
    event.preventDefault();const values=new FormData(form);
    const pin=String(values.get("pin")||"");const confirmPin=String(values.get("confirmPin")||"");
    if(pin!==confirmPin){showToast("PIN ที่ยืนยันไม่ตรงกัน");return;}
    hashPin(pin).then((hash)=>{data.preferences.pinHash=hash;sessionStorage.setItem("academy-unlocked","1");saveData("ตั้งค่า PIN แล้ว");renderPage();})
      .catch((error)=>{console.error("Could not set PIN.",error);showToast(error.message);});
    return;
  }
  if(form.id==="pin-form"){
    event.preventDefault();const pin=String(new FormData(form).get("pin")||"");
    hashPin(pin).then((hash)=>{
      if(hash===data.preferences.pinHash){sessionStorage.setItem("academy-unlocked","1");$("#pin-dialog").close();showToast("ปลดล็อกแล้ว");}
      else $("#pin-message").textContent="PIN ไม่ถูกต้อง";
    }).catch((error)=>{$("#pin-message").textContent=error.message;});
  }
}

function updateMenuVisibilitySummary(form) {
  if(!form)return;
  const boxes=[...form.querySelectorAll('input[name="enabledMenus"]')];
  const enabled=boxes.filter((box)=>box.checked).length;
  const summary=form.querySelector("[data-menu-enabled-count]");
  if(summary)summary.textContent=`${enabled}/${boxes.length} รายการ`;
  form.querySelectorAll("[data-menu-setting-group]").forEach((group)=>{
    const groupBoxes=[...group.querySelectorAll('input[name="enabledMenus"]')];
    const groupEnabled=groupBoxes.filter((box)=>box.checked).length;
    const count=group.querySelector("[data-menu-group-count]");
    if(count)count.textContent=`${groupEnabled}/${groupBoxes.length} รายการที่แสดง`;
  });
}

function handleInput(event) {
  const target=event.target;
  if(target.matches?.("[data-menu-setting-search]")){
    const query=String(target.value||"").trim().toLocaleLowerCase();
    const form=target.closest("#menu-visibility-form");
    form?.querySelectorAll("[data-menu-setting-card]").forEach((card)=>{
      card.hidden=Boolean(query)&&!String(card.dataset.menuSearch||"").includes(query);
    });
    form?.querySelectorAll("[data-menu-setting-group]").forEach((group)=>{
      const visible=[...group.querySelectorAll("[data-menu-setting-card]")].some((card)=>!card.hidden);
      group.hidden=!visible;
    });
    return;
  }
  if(target.matches?.("[data-coach-finance-search]")){
    const query=String(target.value||"").trim().toLocaleLowerCase();
    target.closest(".coach-finance-dashboard")?.querySelectorAll("[data-coach-finance-name]").forEach((row)=>{
      row.hidden=Boolean(query)&&!String(row.dataset.coachFinanceName||"").includes(query);
    });
    return;
  }
  if(target.matches?.("[data-bulk-player-move-search]")){
    const form=target.closest("#bulk-player-move-form");
    const query=String(target.value||"").trim().toLocaleLowerCase();
    form?.querySelectorAll("[data-bulk-player-move-player]").forEach((row)=>{
      row.hidden=Boolean(query)&&!String(row.dataset.playerSearch||"").includes(query);
    });
    refreshBulkPlayerMoveSelection(form);
    return;
  }
  if(target.closest?.("#bulk-player-form")) {
    refreshBulkPlayerIntakeStatus(target.closest("#bulk-player-form"));
  }
  if(target.id==="compare-picker-search"){
    comparePickerSearch=target.value;
    renderPage();
    const refreshed=$("#compare-picker-search");
    if(refreshed){refreshed.focus();refreshed.setSelectionRange(target.value.length,target.value.length);}
    return;
  }
  if(target.dataset.developmentAssessmentNote!==undefined){
    developmentAssessmentNote=target.value;
    return;
  }
  if(target.dataset.developmentPlanMilestone!==undefined){
    const index=Number(target.dataset.developmentPlanMilestone);
    if(Number.isInteger(index)&&index>=0){
      const milestones=Array.isArray(developmentPlanDraft?.milestones)?[...developmentPlanDraft.milestones]:[""];
      milestones[index]=target.value;
      developmentPlanDraft={...(developmentPlanDraft||{}),playerId:String(developmentPlayerFilter),milestones};
    }
    return;
  }
  if(target.dataset.developmentPlanDrills!==undefined){
    developmentPlanDraft={...(developmentPlanDraft||{}),playerId:String(developmentPlayerFilter),drills:target.value};
    return;
  }
  if(target.dataset.action==="report-center-schedule-note"){
    reportCenterScheduleNote=target.value;
    return;
  }
  if(target.hasAttribute("data-gym-bulk-value")){
    const playerId=String(target.dataset.playerId||"");
    const field=String(target.dataset.field||"");
    if(playerId&&["weight","reps","sets"].includes(field)){
      gymBulkResults[playerId]=gymBulkResults[playerId]||{};
      gymBulkResults[playerId][field]=target.value;
    }
    updateGymBulkEntryProgress();
    return;
  }
  if(target.id==="gym-player-search"){
    const caret=target.selectionStart;
    gymBulkSearch=target.value;
    renderPage();
    const refreshed=$("#gym-player-search");
    if(refreshed){
      refreshed.focus();
      if(Number.isInteger(caret))refreshed.setSelectionRange(caret,caret);
    }
    return;
  }
  if(target.hasAttribute("data-fitness-bulk-set-result")){
    const playerId=String(target.dataset.playerId||"");
    const testName=String(target.dataset.testName||"");
    if(playerId&&testName){
      fitnessBulkSetResults[playerId]=fitnessBulkSetResults[playerId]||{};
      fitnessBulkSetResults[playerId][testName]=target.value;
    }
    updateFitnessBulkEntryProgress();
    return;
  }
  if(target.hasAttribute("data-fitness-bulk-result")){
    fitnessBulkResults[String(target.dataset.fitnessBulkResult)]=target.value;
    updateFitnessBulkEntryProgress();
    return;
  }
  if(target.id==="fitness-player-search"){
    const value=target.value;
    const caret=target.selectionStart;
    fitnessSearch=value;
    renderPage();
    const refreshed=$("#fitness-player-search");
    if(refreshed){
      refreshed.focus();
      if(Number.isInteger(caret))refreshed.setSelectionRange(caret,caret);
    }
    return;
  }
  if(target.id==="lineup-player-picker-search"){
    const value=target.value;
    lineupPickerSearch=value;
    renderLineupPlayerPicker();
    const refreshed=$("#lineup-player-picker-search");
    if(refreshed){refreshed.focus();refreshed.setSelectionRange(value.length,value.length);}
    return;
  }
  if(target.id==="lineup-player-search"){
    const value=target.value;
    lineupBuilderSearch=value;
    renderPage();
    const refreshed=$("#lineup-player-search");
    if(refreshed){refreshed.focus();refreshed.setSelectionRange(value.length,value.length);}
    return;
  }
  if(target.id==="lineup-builder-match-name"){
    if(!lineupBuilderSaving)lineupBuilderName=target.value;
    return;
  }
  if(target.id==="lineup-custom-formation-name"){
    lineupBuilderCustomFormationName=target.value;
    return;
  }
  if(target.id==="global-search-modal-input"){
    renderGlobalSearchResults(target.value);
    return;
  }
  if(target.id==="player-inline-search"){
    const value=target.value;
    playerSearchText=value;
    renderPage();
    const refreshed=$("#player-inline-search");
    if(refreshed){refreshed.focus();refreshed.setSelectionRange(value.length,value.length);}
    return;
  }
  if(target.id==="rpe-team-minutes"){
    rpeTeamMinutes=target.value;
    return;
  }
  if(target.id==="match-player-chip-search"){
    const value=target.value;
    captureMatchDraft();
    renderPage();
    const refreshed=$("#match-player-chip-search");
    if(refreshed){refreshed.focus();refreshed.setSelectionRange(value.length,value.length);}
    return;
  }
  if(target.id==="match-history-search"){
    const value=target.value;
    matchesHistorySearch=value;
    renderPage();
    const refreshed=$("#match-history-search");
    if(refreshed){refreshed.focus();refreshed.setSelectionRange(value.length,value.length);}
    return;
  }
  if(target.id==="attendance-search"){
    const value=target.value;
    renderPage();
    const refreshed=$("#attendance-search");
    if(refreshed){refreshed.focus();refreshed.setSelectionRange(value.length,value.length);}
    return;
  }
  if(target.id==="parent-report-player-search"){
    const value=target.value;
    parentAttendanceReportPlayerSearch=value;
    refreshParentAttendanceReportDialog();
    const refreshed=$("#parent-report-player-search");
    if(refreshed){refreshed.focus();refreshed.setSelectionRange(value.length,value.length);}
    return;
  }
  if(target.matches("[data-table-search]")){
    renderDynamicList(currentPage,target.value);
    const refreshed=$("[data-table-search]");
    refreshed?.focus();
    if(refreshed){refreshed.setSelectionRange(refreshed.value.length,refreshed.value.length);}
  }
}

function lineupBuilderPointerPosition(event,pitch){
  const rect=pitch.getBoundingClientRect();
  return {
    x:Math.max(5,Math.min(95,((event.clientX-rect.left)/rect.width)*100)),
    y:Math.max(5,Math.min(95,((event.clientY-rect.top)/rect.height)*100))
  };
}

function prepareLineupBuilderFormationForDrag(pitch){
  if(lineupBuilderFormation===LINEUP_CUSTOM_FORMATION)return false;
  const positions=lineupBuilderPositions(lineupBuilderTeamSize,lineupBuilderFormation);
  lineupBuilderCustomLines=lineupBuilderDefaultCustomLines(lineupBuilderTeamSize,lineupBuilderFormation);
  lineupBuilderCustomPositions=positions.map(({role,x,y})=>({role,x,y}));
  lineupBuilderFormation=LINEUP_CUSTOM_FORMATION;
  lineupBuilderCustomFormationId="";
  lineupBuilderCustomFormationName="";
  lineupBuilderPlacementMode=false;
  lineupBuilderMovingPositionIndex=-1;
  lineupBuilderTargetSlot=-1;
  pitch.classList.add("custom-layout");
  return true;
}

function handleLineupPitchPointerDown(event){
  const slot=event.target.closest("#lineup-builder-pitch .lineup-pitch-slot.movable");
  if(!slot||event.button!==0||lineupBuilderPlacementMode||!canEditAcademy())return;
  const pitch=slot.closest("#lineup-builder-pitch");
  const index=Number(slot.dataset.lineupPositionIndex);
  if(!pitch||!Number.isInteger(index))return;
  lineupBuilderDragIndex=index;
  lineupBuilderDragPointerId=event.pointerId;
  lineupBuilderDragPitch=pitch;
  lineupBuilderDragStartX=event.clientX;
  lineupBuilderDragStartY=event.clientY;
  lineupBuilderDragMoved=false;
  lineupBuilderDragConverted=false;
  slot.classList.add("dragging");
  slot.setPointerCapture?.(event.pointerId);
}

function handleLineupPitchPointerMove(event){
  if(lineupBuilderDragIndex<0||event.pointerId!==lineupBuilderDragPointerId||!lineupBuilderDragPitch)return;
  const dx=event.clientX-lineupBuilderDragStartX;
  const dy=event.clientY-lineupBuilderDragStartY;
  if(!lineupBuilderDragMoved&&Math.hypot(dx,dy)<4)return;
  lineupBuilderDragMoved=true;
  event.preventDefault();
  if(prepareLineupBuilderFormationForDrag(lineupBuilderDragPitch))lineupBuilderDragConverted=true;
  const {x,y}=lineupBuilderPointerPosition(event,lineupBuilderDragPitch);
  const slot=lineupBuilderDragPitch.querySelector(`[data-lineup-position-index="${lineupBuilderDragIndex}"]`);
  if(slot){
    slot.style.setProperty("--slot-x",`${x}%`);
    slot.style.setProperty("--slot-y",`${y}%`);
  }
}

function handleLineupPitchPointerEnd(event){
  if(lineupBuilderDragIndex<0||event.pointerId!==lineupBuilderDragPointerId)return;
  const dx=event.clientX-lineupBuilderDragStartX;
  const dy=event.clientY-lineupBuilderDragStartY;
  const moved=lineupBuilderDragMoved||Math.hypot(dx,dy)>=4;
  if(moved&&lineupBuilderDragPitch&&prepareLineupBuilderFormationForDrag(lineupBuilderDragPitch))lineupBuilderDragConverted=true;
  if(moved&&lineupBuilderDragPitch){
    const {x,y}=lineupBuilderPointerPosition(event,lineupBuilderDragPitch);
    if(moveLineupBuilderPosition(lineupBuilderDragIndex,x,y)){
      const slot=lineupBuilderDragPitch.querySelector(`[data-lineup-position-index="${lineupBuilderDragIndex}"]`);
      if(slot){
        slot.style.setProperty("--slot-x",`${x}%`);
        slot.style.setProperty("--slot-y",`${y}%`);
      }
      lineupBuilderIgnorePitchClick=true;
      setTimeout(()=>{lineupBuilderIgnorePitchClick=false;},0);
    }
  }
  const shouldRenderConvertedFormation=lineupBuilderDragConverted;
  lineupBuilderDragPitch.querySelector(`[data-lineup-position-index="${lineupBuilderDragIndex}"]`)?.classList.remove("dragging");
  lineupBuilderDragIndex=-1;
  lineupBuilderDragPointerId=null;
  lineupBuilderDragPitch=null;
  lineupBuilderDragMoved=false;
  lineupBuilderDragConverted=false;
  if(shouldRenderConvertedFormation)renderPage();
}

function handleDragStart(event) {
  const token=event.target.closest("[data-player-token]");
  if(token&&event.dataTransfer)event.dataTransfer.setData("text/plain",token.dataset.playerToken);
}

function handleDrop(event) {
  const pitch=event.target.closest("#tactics-pitch");
  if(!pitch)return;
  event.preventDefault();
  const id=event.dataTransfer?.getData("text/plain");
  if(!id)return;
  if(!canEditAcademy()){
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  const rect=pitch.getBoundingClientRect();
  updateBoardPosition(id,((event.clientX-rect.left)/rect.width)*100,((event.clientY-rect.top)/rect.height)*100);
  renderPage();
}

function tacticsAnimationPoints(drawing){
  const source=drawing.type==="pen"&&Array.isArray(drawing.points)&&drawing.points.length
    ?drawing.points
    :[{x:drawing.x1,y:drawing.y1},{x:drawing.x2??drawing.x1,y:drawing.y2??drawing.y1}];
  return source.map((point)=>({
    x:Math.max(2,Math.min(98,Number(point.x))),
    y:Math.max(2,Math.min(98,Number(point.y)))
  })).filter((point)=>Number.isFinite(point.x)&&Number.isFinite(point.y));
}

function tacticsAnimationPointAt(points,progress){
  if(!points.length)return {x:50,y:50};
  if(points.length===1)return points[0];
  const lengths=[];
  let total=0;
  for(let index=1;index<points.length;index++){
    const length=Math.hypot(points[index].x-points[index-1].x,points[index].y-points[index-1].y);
    lengths.push(length);
    total+=length;
  }
  if(total===0)return points[0];
  let distance=total*Math.max(0,Math.min(1,progress));
  for(let index=0;index<lengths.length;index++){
    const length=lengths[index];
    if(distance<=length||index===lengths.length-1){
      const ratio=length?distance/length:0;
      return {
        x:points[index].x+(points[index+1].x-points[index].x)*ratio,
        y:points[index].y+(points[index+1].y-points[index].y)*ratio
      };
    }
    distance-=length;
  }
  return points[points.length-1];
}

function tacticsNearestPlayerWrapper(pitch,point){
  let nearest=null;
  let nearestDistance=Infinity;
  pitch.querySelectorAll(".pitch-player").forEach((wrapper)=>{
    if(!wrapper.querySelector("[data-player-token]"))return;
    const x=Number.parseFloat(wrapper.style.left);
    const y=Number.parseFloat(wrapper.style.top);
    if(!Number.isFinite(x)||!Number.isFinite(y))return;
    const distance=Math.hypot(x-point.x,y-point.y);
    if(distance<nearestDistance){
      nearest=wrapper;
      nearestDistance=distance;
    }
  });
  return nearest;
}

function stopTacticsAnimation(){
  const animation=tacticsAnimationState;
  if(!animation)return;
  if(animation.frameId)window.cancelAnimationFrame(animation.frameId);
  if(animation.timerId)window.clearTimeout(animation.timerId);
  animation.playerPositions.forEach((position,wrapper)=>{
    wrapper.style.left=position.left;
    wrapper.style.top=position.top;
    wrapper.style.zIndex=position.zIndex;
  });
  animation.pitch.querySelectorAll(".tactics-drawing-group").forEach((group)=>group.classList.remove("is-animation-active"));
  animation.marker.remove();
  tacticsAnimationState=null;
  const button=$('[data-action="tactics-play-animation"]');
  if(button)button.textContent="▶ เล่นแผน";
}

function startTacticsAnimation(){
  const drawings=(data.preferences.tacticsDrawings||[])
    .filter((drawing)=>["run","pass","shot","dribble","pen"].includes(drawing.type));
  if(!drawings.length)return showToast("วาดเส้นวิ่ง เส้นจ่าย เส้นยิง หรือเส้นเลี้ยงก่อนเล่นแผน");
  const pitch=$("#tactics-pitch");
  if(!pitch)return;
  stopTacticsAnimation();
  const marker=document.createElement("span");
  marker.className="tactics-animation-marker";
  marker.setAttribute("aria-hidden","true");
  pitch.appendChild(marker);
  const animation={pitch,marker,drawings,index:0,startedAt:null,frameId:0,timerId:0,playerPositions:new Map(),activeRunner:null};
  tacticsAnimationState=animation;
  const button=$('[data-action="tactics-play-animation"]');
  if(button)button.textContent="■ หยุด";
  const playNext=()=>{
    if(tacticsAnimationState!==animation)return;
    if(animation.index>=animation.drawings.length){
      stopTacticsAnimation();
      return;
    }
    const drawing=animation.drawings[animation.index++];
    animation.pitch.querySelectorAll(".tactics-drawing-group").forEach((group)=>{
      group.classList.toggle("is-animation-active",String(group.dataset.tacticsDrawingId)===String(drawing.id));
    });
    const points=tacticsAnimationPoints(drawing);
    if(points.length<2){
      animation.timerId=window.setTimeout(playNext,220);
      return;
    }
    animation.activeRunner=["run","dribble"].includes(drawing.type)
      ?tacticsNearestPlayerWrapper(animation.pitch,points[0])
      :null;
    if(animation.activeRunner&&!animation.playerPositions.has(animation.activeRunner)){
      const wrapper=animation.activeRunner;
      animation.playerPositions.set(wrapper,{left:wrapper.style.left,top:wrapper.style.top,zIndex:wrapper.style.zIndex});
    }
    if(animation.activeRunner)animation.activeRunner.style.zIndex="7";
    animation.startedAt=null;
    animation.marker.className=`tactics-animation-marker ${drawing.type==="run"||drawing.type==="pen"?"runner":"ball"}`;
    animation.marker.style.display=animation.activeRunner&&drawing.type==="run"?"none":"grid";
    animation.marker.textContent=drawing.type==="run"||drawing.type==="pen"?"●":"⚽";
    const playButton=$('[data-action="tactics-play-animation"]');
    if(playButton)playButton.textContent=`■ หยุด · ${animation.index}/${animation.drawings.length}`;
    const animateFrame=(timestamp)=>{
      if(tacticsAnimationState!==animation)return;
      if(animation.startedAt===null)animation.startedAt=timestamp;
      const progress=Math.min(1,(timestamp-animation.startedAt)/900);
      const point=tacticsAnimationPointAt(points,progress);
      if(animation.activeRunner){
        animation.activeRunner.style.left=`${point.x}%`;
        animation.activeRunner.style.top=`${point.y}%`;
      }
      if(!animation.activeRunner||drawing.type==="dribble"){
        const markerPoint=drawing.type==="dribble"
          ?tacticsAnimationPointAt(points,Math.min(1,progress+0.025))
          :point;
        animation.marker.style.left=`${markerPoint.x}%`;
        animation.marker.style.top=`${markerPoint.y}%`;
      }
      if(progress<1)animation.frameId=window.requestAnimationFrame(animateFrame);
      else animation.timerId=window.setTimeout(playNext,240);
    };
    animation.frameId=window.requestAnimationFrame(animateFrame);
  };
  playNext();
}

function stopTacticsPreviewAnimation(){
  const animation=tacticsPreviewAnimationState;
  if(!animation)return;
  if(animation.frameId)window.cancelAnimationFrame(animation.frameId);
  if(animation.timerId)window.clearTimeout(animation.timerId);
  animation.playerPositions.forEach((position,player)=>{
    player.style.left=position.left;
    player.style.top=position.top;
    player.style.zIndex=position.zIndex;
  });
  animation.pitch.querySelectorAll("[data-preview-drawing-id]").forEach((drawing)=>drawing.classList.remove("is-animation-active"));
  animation.marker.remove();
  tacticsPreviewAnimationState=null;
  const button=animation.dialog.querySelector(".tactics-preview-play-button");
  if(button)button.textContent="▶ เล่นแผน";
}

function tacticsNearestPreviewPlayer(pitch,point){
  let nearest=null;
  let nearestDistance=Infinity;
  pitch.querySelectorAll(".tactics-preview-player").forEach((player)=>{
    const x=Number.parseFloat(player.style.left);
    const y=Number.parseFloat(player.style.top);
    if(!Number.isFinite(x)||!Number.isFinite(y))return;
    const distance=Math.hypot(x-point.x,y-point.y);
    if(distance<nearestDistance){
      nearest=player;
      nearestDistance=distance;
    }
  });
  return nearest;
}

function startTacticsPreviewAnimation(){
  if(tacticsPreviewAnimationState){
    stopTacticsPreviewAnimation();
    return;
  }
  const dialog=$("#tactics-preview-dialog");
  const pitch=dialog?.querySelector(".tactics-preview-pitch");
  if(!dialog||!pitch)return;
  const plan=Array.isArray(data.tactics)
    ?data.tactics.find((item)=>String(item.id)===String(dialog.dataset.tacticsPlanId))
    :null;
  const drawings=Array.isArray(plan?.boardState?.drawings)
    ?plan.boardState.drawings.filter((drawing)=>["run","pass","shot","dribble","pen"].includes(drawing.type))
    :[];
  if(!drawings.length)return showToast("แผนนี้ยังไม่มีเส้นที่เล่นแอนิเมชันได้");
  const marker=document.createElement("span");
  marker.className="tactics-preview-animation-marker";
  marker.setAttribute("aria-hidden","true");
  pitch.appendChild(marker);
  const animation={
    dialog,
    pitch,
    marker,
    drawings,
    index:0,
    startedAt:null,
    frameId:0,
    timerId:0,
    playerPositions:new Map(),
    activeRunner:null
  };
  tacticsPreviewAnimationState=animation;
  const button=dialog.querySelector(".tactics-preview-play-button");
  if(button)button.textContent="■ หยุด";
  const playNext=()=>{
    if(tacticsPreviewAnimationState!==animation)return;
    if(animation.index>=animation.drawings.length){
      stopTacticsPreviewAnimation();
      return;
    }
    const drawing=animation.drawings[animation.index++];
    animation.pitch.querySelectorAll("[data-preview-drawing-id]").forEach((group)=>{
      group.classList.toggle("is-animation-active",String(group.dataset.previewDrawingId)===String(drawing.id));
    });
    const points=tacticsAnimationPoints(drawing);
    if(points.length<2){
      animation.timerId=window.setTimeout(playNext,220);
      return;
    }
    animation.activeRunner=["run","dribble"].includes(drawing.type)
      ?tacticsNearestPreviewPlayer(animation.pitch,points[0])
      :null;
    if(animation.activeRunner&&!animation.playerPositions.has(animation.activeRunner)){
      const player=animation.activeRunner;
      animation.playerPositions.set(player,{left:player.style.left,top:player.style.top,zIndex:player.style.zIndex});
    }
    if(animation.activeRunner)animation.activeRunner.style.zIndex="5";
    animation.startedAt=null;
    animation.marker.style.display=animation.activeRunner&&drawing.type==="run"?"none":"grid";
    animation.marker.textContent=["run","pen"].includes(drawing.type)?"●":"⚽";
    if(button)button.textContent=`■ หยุด · ${animation.index}/${animation.drawings.length}`;
    const animateFrame=(timestamp)=>{
      if(tacticsPreviewAnimationState!==animation)return;
      if(animation.startedAt===null)animation.startedAt=timestamp;
      const progress=Math.min(1,(timestamp-animation.startedAt)/1100);
      const point=tacticsAnimationPointAt(points,progress);
      if(animation.activeRunner){
        animation.activeRunner.style.left=`${point.x}%`;
        animation.activeRunner.style.top=`${point.y}%`;
      }
      if(!animation.activeRunner||drawing.type==="dribble"){
        const markerPoint=drawing.type==="dribble"
          ?tacticsAnimationPointAt(points,Math.min(1,progress+0.025))
          :point;
        animation.marker.style.left=`${markerPoint.x}%`;
        animation.marker.style.top=`${markerPoint.y}%`;
      }
      if(progress<1)animation.frameId=window.requestAnimationFrame(animateFrame);
      else animation.timerId=window.setTimeout(playNext,240);
    };
    animation.frameId=window.requestAnimationFrame(animateFrame);
  };
  playNext();
}

function tacticsPointerPosition(event,pitch){
  const rect=pitch.getBoundingClientRect();
  if(rect.width<=0||rect.height<=0)return null;
  return {
    x:Math.max(2,Math.min(98,((event.clientX-rect.left)/rect.width)*100)),
    y:Math.max(2,Math.min(98,((event.clientY-rect.top)/rect.height)*100))
  };
}

function tacticsEditDrawing(drawing,handle,startPoint,pointerPoint){
  const updated={...drawing};
  const delta={x:pointerPoint.x-startPoint.x,y:pointerPoint.y-startPoint.y};
  const clamp=(value)=>Math.max(2,Math.min(98,value));
  if(handle==="move"){
    ["x1","x2"].forEach((key)=>{if(Number.isFinite(Number(drawing[key])))updated[key]=clamp(Number(drawing[key])+delta.x);});
    ["y1","y2"].forEach((key)=>{if(Number.isFinite(Number(drawing[key])))updated[key]=clamp(Number(drawing[key])+delta.y);});
    if(Array.isArray(drawing.points)){
      updated.points=drawing.points.map((point)=>({x:clamp(Number(point.x)+delta.x),y:clamp(Number(point.y)+delta.y)}));
    }
    return updated;
  }
  const xKey=handle==="end"?"x2":"x1";
  const yKey=handle==="end"?"y2":"y1";
  updated[xKey]=clamp(pointerPoint.x);
  updated[yKey]=clamp(pointerPoint.y);
  if(drawing.type==="pen"&&Array.isArray(drawing.points)&&drawing.points.length){
    updated.points=drawing.points.map((item)=>({...item}));
    const index=handle==="end"?updated.points.length-1:0;
    updated.points[index]={...updated.points[index],x:clamp(pointerPoint.x),y:clamp(pointerPoint.y)};
  }
  if(handle==="point"){
    updated.x2=updated.x1;
    updated.y2=updated.y1;
  }
  return updated;
}

function handleTacticsPointerDown(event){
  const pitch=event.target.closest("#tactics-pitch");
  if(!pitch||event.button!==0)return;
  if(tacticsAnimationState)stopTacticsAnimation();
  const drawingHit=event.target.closest(".tactics-drawing-group,[data-tactics-handle]");
  if(drawingHit&&tacticsTool!=="select"){
    if(!canEditAcademy()){
      showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
      return;
    }
    tacticsTool="select";
  }
  if(tacticsTool==="select"){
    if(!canEditAcademy()){
      showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
      return;
    }
    if(event.target.closest(".pitch-player-remove"))return;
    if(event.target.closest(".pitch-player,.opponent-token,.ball-marker"))return;
    const handle=event.target.closest("[data-tactics-handle]");
    const drawingTarget=event.target.closest(".tactics-drawing-group");
    const drawingId=String(handle?.dataset.tacticsDrawingId||drawingTarget?.dataset.tacticsDrawingId||"");
    const drawingElement=handle
      ? [...pitch.querySelectorAll(".tactics-drawing-group")].find((element)=>String(element.dataset.tacticsDrawingId)===drawingId)
      : drawingTarget;
    if(!drawingElement){
      if(tacticsSelectedDrawingId){
        tacticsSelectedDrawingId="";
        renderPage();
      }
      return;
    }
    const drawings=Array.isArray(data.preferences.tacticsDrawings)?data.preferences.tacticsDrawings:[];
    const drawing=drawings.find((item)=>String(item.id)===drawingId);
    if(!drawing)return;
    if(String(tacticsSelectedDrawingId)!==drawingId){
      tacticsSelectedDrawingId=drawingId;
      renderPage();
      return;
    }
    const point=tacticsPointerPosition(event,pitch);
    if(!point)return;
    event.preventDefault();
    tacticsPointerState={
      kind:"edit",
      pointerId:event.pointerId,
      pitch,
      drawingId,
      drawing,
      drawingElement,
      handle:handle?.dataset.tacticsHandle||"move",
      startPoint:point,
      startX:event.clientX,
      startY:event.clientY,
      moved:false
    };
    return;
  }
  if(tacticsTool==="move"){
    const token=event.target.closest("[data-player-token]");
    if(!token)return;
    if(!canEditAcademy())return;
    tacticsPointerState={
      kind:"move",
      pointerId:event.pointerId,
      pitch,
      token,
      playerId:token.dataset.playerToken,
      startX:event.clientX,
      startY:event.clientY,
      moved:false
    };
    return;
  }
  if(!canEditAcademy()){
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  if(event.target.closest(".pitch-player-remove"))return;
  const point=tacticsPointerPosition(event,pitch);
  if(!point)return;
  event.preventDefault();
  tacticsPointerState={
    kind:"draw",
    pointerId:event.pointerId,
    pitch,
    type:tacticsTool,
    x1:point.x,
    y1:point.y,
    x2:point.x,
    y2:point.y,
    points:[point],
    moved:false
  };
}

function handleTacticsPointerMove(event){
  const state=tacticsPointerState;
  if(!state||event.pointerId!==state.pointerId)return;
  const point=tacticsPointerPosition(event,state.pitch);
  if(!point)return;
  if(state.kind==="edit"){
    if(!state.moved&&Math.hypot(event.clientX-state.startX,event.clientY-state.startY)<4)return;
    state.moved=true;
    event.preventDefault();
    state.preview=tacticsEditDrawing(state.drawing,state.handle,state.startPoint,point);
    state.drawingElement.style.display="none";
    state.pitch.querySelectorAll(".tactics-edit-handle").forEach((element)=>element.remove());
    state.pitch.querySelector("#tactics-live-shape")?.remove();
    state.pitch.querySelector(".tactics-drawing-layer")?.insertAdjacentHTML("beforeend",renderTacticsDrawing({...state.preview,id:state.drawingId},true,true));
    return;
  }
  if(state.kind==="move"){
    if(!state.moved&&Math.hypot(event.clientX-state.startX,event.clientY-state.startY)<4){
      state.startX=event.clientX;
      state.startY=event.clientY;
      return;
    }
    state.moved=true;
    event.preventDefault();
    const rect=state.pitch.getBoundingClientRect();
    const wrapper=state.token.closest(".pitch-player");
    if(wrapper){
      wrapper.style.left=`${point.x}%`;
      wrapper.style.top=`${point.y}%`;
    }
    state.lastPoint=point;
    state.rect=rect;
    return;
  }
  event.preventDefault();
  state.moved=state.moved||Math.hypot(point.x-state.x1,point.y-state.y1)>=1;
  state.x2=point.x;
  state.y2=point.y;
  if(state.type==="pen"){
    const last=state.points[state.points.length-1];
    if(Math.hypot(point.x-last.x,point.y-last.y)>=1.2)state.points.push(point);
  }
  const liveShape=state.pitch.querySelector("#tactics-live-shape");
  if(liveShape)liveShape.remove();
  state.pitch.querySelector(".tactics-drawing-layer")?.insertAdjacentHTML("beforeend",renderTacticsDrawing(state,true));
}

function handleTacticsPointerEnd(event){
  const state=tacticsPointerState;
  if(!state||event.pointerId!==state.pointerId)return;
  tacticsPointerState=null;
  if(state.kind==="move"){
    if(state.moved&&state.lastPoint){
      updateBoardPosition(state.playerId,state.lastPoint.x,state.lastPoint.y);
      renderPage();
    }
    return;
  }
  if(state.kind==="edit"){
    state.pitch.querySelector("#tactics-live-shape")?.remove();
    state.drawingElement.style.display="";
    if(state.moved&&state.preview){
      const drawings=[...(data.preferences.tacticsDrawings||[])];
      const index=drawings.findIndex((drawing)=>String(drawing.id)===String(state.drawingId));
      if(index<0){
        showToast("ไม่พบเส้นแทคติกที่ต้องการแก้ไข");
        renderPage();
        return;
      }
      drawings[index]=state.preview;
      data.preferences.tacticsDrawings=drawings;
      tacticsSelectedDrawingId=String(state.drawingId);
      saveData("บันทึกการแก้ไขบนกระดานแล้ว");
    }
    renderPage();
    return;
  }
  const shape=state.pitch.querySelector("#tactics-live-shape");
  if(shape)shape.remove();
  if(["run","pass","shot","dribble","area"].includes(state.type)&&!state.moved)return;
  const drawings=[...(data.preferences.tacticsDrawings||[])];
  drawings.push({
    id:createId(),
    type:state.type,
    x1:state.x1,
    y1:state.y1,
    x2:state.x2,
    y2:state.y2,
    ...(state.type==="pen"?{points:state.points}: {})
  });
  data.preferences.tacticsDrawings=drawings;
  saveData("บันทึกแผนบนกระดานแล้ว");
  renderPage();
}

function handleTacticsPointerCancel(event){
  if(!tacticsPointerState||event.pointerId!==tacticsPointerState.pointerId)return;
  const state=tacticsPointerState;
  const pitch=state.pitch;
  const wasMove=state.kind==="move";
  tacticsPointerState=null;
  pitch.querySelector("#tactics-live-shape")?.remove();
  if(state.kind==="edit")state.drawingElement.style.display="";
  if(wasMove||state.kind==="edit")renderPage();
}

function setupEvents() {
  document.addEventListener("click",handleClick);
  window.addEventListener("beforeunload",(event)=>{
    const form=$("#bulk-player-form");
    if(!bulkPlayerAddPageOpen||!form)return;
    const hasDraft=[...form.querySelectorAll("[data-bulk-player-entry]")].some((entry)=>
      [...entry.querySelectorAll("input,textarea,select")].some((field)=>String(field.value||"").trim())
    );
    if(hasDraft){event.preventDefault();event.returnValue="";}
  });
  document.addEventListener("change",handleChange);
  document.addEventListener("toggle",handleToggle,true);
  document.addEventListener("submit",handleSubmit);
  document.addEventListener("input",handleInput);
  document.addEventListener("dragstart",handleDragStart);
  document.addEventListener("pointerdown",handleLineupPitchPointerDown);
  document.addEventListener("pointermove",handleLineupPitchPointerMove);
  document.addEventListener("pointerup",handleLineupPitchPointerEnd);
  document.addEventListener("pointercancel",handleLineupPitchPointerEnd);
  document.addEventListener("pointerdown",handleTacticsPointerDown);
  document.addEventListener("pointermove",handleTacticsPointerMove);
  document.addEventListener("pointerup",handleTacticsPointerEnd);
  document.addEventListener("pointercancel",handleTacticsPointerCancel);
  document.addEventListener("dragover",(event)=>{if(event.target.closest("#tactics-pitch"))event.preventDefault();});
  document.addEventListener("drop",handleDrop);
  document.addEventListener("fullscreenchange",()=>{
    const button=$('[data-action="tactics-fullscreen"]');
    if(button){
      const isFullscreen=Boolean(document.fullscreenElement);
      button.setAttribute("aria-label",isFullscreen?"ออกจากเต็มจอ":"เปิดเต็มจอ");
      button.title=isFullscreen?"ออกจากเต็มจอ":"เปิดเต็มจอ";
    }
  });
  $("#mobile-scrim").addEventListener("click",()=>setMoreMenu(false,true));
  $("#record-dialog").addEventListener("click",(event)=>{if(event.target===$("#record-dialog"))$("#record-dialog").close();});
  $("#record-dialog").addEventListener("close",()=>{
    const form=$("#record-dialog form");
    if(form){
      const playerIdCardText=form.querySelector("[data-player-id-card-ocr-text]");
      if(playerIdCardText)playerIdCardText.textContent="";
      const playerIdCardDebug=form.querySelector("[data-player-id-card-debug]");
      if(playerIdCardDebug){playerIdCardDebug.hidden=true;playerIdCardDebug.open=false;}
      if(form.id==="roster-import-preview-form")pendingRosterImport=null;
      if(form.id==="lineup-player-picker-form"){
        lineupPickerSearch="";
        lineupBuilderTargetSlot=-1;
      }
      form.id="record-form";
      form.dataset.pending="";
      ["route","recordId","pendingRecordId","originalPhotoPath","pendingPhotoPath","originalSlipPath","pendingSlipPath","lineupId","lineupSlot","saving"].forEach((key)=>delete form.dataset[key]);
    }
    $("#record-dialog").classList.remove("parent-report-dialog","parent-share-dialog","roster-import-dialog","player-roster-details-dialog","lineup-player-picker-dialog","bulk-fitness-dialog","fitness-batch-dialog","player-form-dialog");
  });
  $("#global-search").addEventListener("keydown",(event)=>{
    if(event.key==="Enter"){
      event.preventDefault();
      const query=event.target.value.trim();
      if(!query)return;
      setPage("players");
      const search=$("[data-table-search]");
      if(search){search.value=query;search.dispatchEvent(new Event("input",{bubbles:true}));}
    }
  });
  document.addEventListener("keydown",(event)=>{
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="k"){event.preventDefault();openGlobalSearchDialog();}
    if(event.key==="Escape"&&document.body.classList.contains("menu-open"))setMoreMenu(false,true);
    if(tacticsTool==="select"){
      const drawingElement=event.target.closest?.("[data-tactics-drawing-id]");
      if(drawingElement&&(event.key==="Enter"||event.key===" ")){
        event.preventDefault();
        tacticsSelectedDrawingId=String(drawingElement.dataset.tacticsDrawingId);
        renderPage();
      }else if((event.key==="Delete"||event.key==="Backspace")&&tacticsSelectedDrawingId&&!event.target.closest("input,textarea,select,[contenteditable='true']")){
        event.preventDefault();
        document.querySelector('[data-action="tactics-delete-selected-drawing"]')?.click();
      }
    }
  });
  window.addEventListener("beforeinstallprompt",(event)=>{event.preventDefault();installPrompt=event;if(currentPage==="install")renderPage();});
  window.addEventListener("appinstalled",()=>showToast("ติดตั้งแอปแล้ว"));
  window.addEventListener("online",()=>{if((saveStatus==="error"||saveStatus==="partial")&&currentUser)saveData("เชื่อมต่อและบันทึกข้อมูลแล้ว");});
  window.addEventListener("academy-platform-change",()=>{
    setMoreMenu(false);
    if(currentUser)renderPage();
  });
  window.addEventListener("academy-platform-error",(event)=>{
    console.error("Could not switch platform UI.",event.detail?.error);
    showToast("เปลี่ยนหน้าจอตามอุปกรณ์ไม่สำเร็จ");
  });
}

function importBackup(event) {
  const file=event.target.files?.[0];
  if(!file)return;
  const reader=new FileReader();
  reader.onload=()=>{
    try {
      const parsed=JSON.parse(String(reader.result));
      if(!parsed||!Array.isArray(parsed.players))throw new Error("รูปแบบไฟล์สำรองไม่ถูกต้อง");
      if(!confirm("นำเข้าข้อมูลนี้และแทนที่ข้อมูลปัจจุบันของบัญชีนี้ใน Supabase ใช่หรือไม่?"))return;
      data=normalizeData(parsed);saveData("นำเข้าข้อมูลสำรองแล้ว");renderPage();
    } catch(error) {
      console.error("Could not import academy backup.",error);
      showToast(error.message||"อ่านไฟล์สำรองไม่สำเร็จ");
    } finally { event.target.value=""; }
  };
  reader.onerror=()=>showToast("อ่านไฟล์ไม่สำเร็จ");
  reader.readAsText(file);
}

