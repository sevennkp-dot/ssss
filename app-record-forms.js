function renderCategorySelect(field, selectedValue = "") {
  if (field.optionsFrom) {
    const list=collectionForOption(field);
    const empty=field.allowEmpty?`<option value="">ไม่ระบุ</option>`:"";
    return `${empty}${list.map((item)=>{
      const label=field.optionsFrom==="schedule"
        ?`${formatDate(item.date)}${item.time?` · ${item.time}`:""} · ${item.type||"ซ้อม"} · ${item.title||"ตารางซ้อม"}${item.group?` · ${item.group}`:""}`
        :item.nickname||item.title||item.name;
      const selected=Array.isArray(selectedValue)
        ?selectedValue.some((value)=>String(value)===String(item.id))
        :String(item.id)===String(selectedValue);
      return `<option value="${escapeHTML(item.id)}" ${selected?"selected":""}>${escapeHTML(label)}</option>`;
    }).join("")}`;
  }
  return (field.options||[]).map((item)=>`<option value="${escapeHTML(item)}" ${item===selectedValue?"selected":""}>${escapeHTML(item)}</option>`).join("");
}

function bulkGymPlayers(group = "", selectedIds = []) {
  const players=data.players.filter((player)=>!group||player.group===group);
  return players.length ? players.map((player)=>`<div class="bulk-gym-player-row"><label class="bulk-gym-player"><input type="checkbox" name="playerIds" value="${escapeHTML(player.id)}" ${selectedIds.includes(player.id)?"checked":""}><span>${escapeHTML(player.nickname||player.name)}<small>${escapeHTML(player.group||"ไม่ระบุรุ่น")}</small></span></label><button type="button" class="player-profile-shortcut" data-player-profile="${escapeHTML(player.id)}" aria-label="ดูข้อมูลนักเตะ ${escapeHTML(player.nickname||player.name)}">↗</button></div>`).join("")
    : `<div class="empty-state">${data.players.length?"ไม่มีนักเตะในรุ่นนี้":"เพิ่มนักเตะก่อนเริ่มบันทึก"}</div>`;
}

function syncPlayerRestFields(form) {
  const isResting = form.querySelector('[name="status"]')?.value === "พักซ้อม";
  form.querySelectorAll(".player-rest-field").forEach((field) => { field.hidden = !isResting; });
}

function getRecordDialogForm() {
  const form=$("#record-dialog form");
  if(!form)throw new Error("ไม่พบฟอร์มในหน้าต่างจัดการข้อมูล");
  form.id="record-form";
  return form;
}

function fitnessTestEntryMarkup(test = "", unit = "", removeHidden = true) {
  return `<div class="fitness-test-entry" data-fitness-test-entry>
    <label class="field">รายการทดสอบ<input name="test" type="text" maxlength="80" list="record-fitness-test-options" required value="${escapeHTML(test)}" placeholder="เช่น วิ่ง 20 เมตร"></label>
    <label class="field">ผลทดสอบ<input name="result" type="number" step="any" required></label>
    <label class="field">หน่วย<input name="unit" type="text" maxlength="40" value="${escapeHTML(unit)}" placeholder="วินาที / เมตร / ครั้ง"></label>
    <button type="button" class="fitness-test-entry-remove" data-action="fitness-test-remove-entry" aria-label="ลบรายการทดสอบ" ${removeHidden ? "hidden" : ""}>ลบ</button>
  </div>`;
}

function addFitnessTestEntry(form) {
  const list = form?.querySelector("#fitness-test-entry-list");
  if (!list) return;
  list.insertAdjacentHTML("beforeend", fitnessTestEntryMarkup());
  const entries = [...list.querySelectorAll("[data-fitness-test-entry]")];
  entries.forEach((entry) => {
    const removeButton = entry.querySelector('[data-action="fitness-test-remove-entry"]');
    if (removeButton) removeButton.hidden = entries.length === 1;
  });
  entries[entries.length - 1]?.querySelector('[name="test"]')?.focus();
}

function removeFitnessTestEntry(button) {
  const form = button.closest("#record-form");
  const list = form?.querySelector("#fitness-test-entry-list");
  const entries = list?.querySelectorAll("[data-fitness-test-entry]");
  if (!list || !entries || entries.length <= 1) return;
  button.closest("[data-fitness-test-entry]")?.remove();
  const remaining = [...list.querySelectorAll("[data-fitness-test-entry]")];
  remaining.forEach((entry) => {
    const removeButton = entry.querySelector('[data-action="fitness-test-remove-entry"]');
    if (removeButton) removeButton.hidden = remaining.length === 1;
  });
}

function applyFitnessTestSetToForm(form, testSetId) {
  const set = (Array.isArray(data.preferences.fitnessTestSets) ? data.preferences.fitnessTestSets : [])
    .find((item) => String(item.id) === String(testSetId));
  const list = form?.querySelector("#fitness-test-entry-list");
  const setSelect = form?.querySelector('[name="testSetId"]');
  if (!set || !list) {
    showToast("ไม่พบชุดทดสอบที่เลือก");
    return false;
  }
  const hasResults = [...form.querySelectorAll('[data-fitness-test-entry] [name="result"]')]
    .some((input) => String(input.value || "").trim());
  if (hasResults && !confirm("การโหลดชุดทดสอบจะแทนที่รายการที่กรอกอยู่ ต้องการดำเนินการต่อหรือไม่?")) {
    if (setSelect) setSelect.value = form.dataset.appliedFitnessTestSetId || "";
    return false;
  }
  const catalog = Array.isArray(data.preferences.fitnessTestCatalog) ? data.preferences.fitnessTestCatalog : [];
  list.innerHTML = set.tests.map((test, index) => {
    const catalogItem = catalog.find((item) => item.name.toLocaleLowerCase() === test.toLocaleLowerCase());
    return fitnessTestEntryMarkup(test, catalogItem?.unit || "", set.tests.length === 1);
  }).join("");
  if (setSelect) setSelect.value = set.id;
  form.dataset.appliedFitnessTestSetId = String(set.id);
  return true;
}

function openPlayerRosterDetailsDialog(playerId) {
  const player=data.players.find((item)=>String(item.id)===String(playerId));
  if(!player){showToast("ไม่พบนักเตะที่ต้องการดูรายละเอียด");return;}
  const form=getRecordDialogForm();
  const dialog=$("#record-dialog");
  const details=playerRosterCardDetails(player);
  const isResting=player.status==="พักซ้อม";
  const isArchived=["ย้ายอคาเดมี","จบหลักสูตร"].includes(player.status);
  const badgeClass=isResting?"orange":isArchived?"slate":"green";
  const detailSections=[
    {title:"ข้อมูลพื้นฐาน",fields:["ชื่อ-นามสกุล","ชื่อเล่น","อายุ","วันเกิด","เพศ","รุ่น / กลุ่ม","ตำแหน่ง","เบอร์เสื้อ","โรงเรียน","ส่วนสูง","น้ำหนัก","สนาม / สาขา"]},
    {title:"ผู้ปกครองและการติดต่อ",fields:["ผู้ปกครอง","ความสัมพันธ์","เบอร์โทร","เบอร์ติดต่อสำรอง","LINE","Facebook","สถานะยินยอม"]},
    {title:"การฝึกและสมาชิก",fields:["วันที่สมัคร","สถานะ","ค่าเรียนต่อเดือน","ระดับทักษะ","เหตุผลพักซ้อม","เริ่มพักซ้อม"]},
    {title:"สุขภาพและข้อควรระวัง",className:"health",fields:["สุขภาพ / ข้อควรระวัง"]}
  ].map((section,index)=>({
    ...section,
    number:String(index+1).padStart(2,"0"),
    items:details.filter(([label])=>section.fields.includes(label))
  })).filter((section)=>section.items.length);
  const avatarMarkup=player.photoPath
    ?`<button type="button" class="player-roster-photo-button" data-action="open-player-photo-viewer" data-player-id="${escapeHTML(player.id)}" aria-label="ขยายรูป ${escapeHTML(player.nickname||player.name||"นักเตะ")}">${renderPlayerAvatar(player,"player-roster-details-avatar")}<span aria-hidden="true">⌕</span></button>`
    :renderPlayerAvatar(player,"player-roster-details-avatar");
  dialog.classList.remove("parent-report-dialog","parent-share-dialog","roster-import-dialog");
  dialog.classList.add("player-roster-details-dialog");
  form.id="player-roster-details-form";
  form.dataset.pending="";
  $("#dialog-eyebrow").textContent="ACADEMY · PLAYER PROFILE";
  $("#dialog-title").textContent="โปรไฟล์นักเตะ";
  $("#dialog-description").textContent=player.name&&player.nickname&&player.name!==player.nickname?`ชื่อ-นามสกุล ${player.name}`:"ตรวจสอบข้อมูลนักเตะและผู้ปกครอง";
  form.innerHTML=`<div class="player-roster-details-profile">
      ${avatarMarkup}
      <div><strong>${escapeHTML(player.nickname||player.name||"นักเตะ")}</strong><small>${escapeHTML(player.name&&player.name!==player.nickname?player.name:"ชื่อเล่นและชื่อจริง")}</small><span>${escapeHTML([player.group,player.position,player.branch?branchName(player.branch):""].filter(Boolean).join(" · ")||"ยังไม่มีข้อมูลรุ่น")}</span></div>
      <span class="pill ${badgeClass}">${escapeHTML(player.status||"กำลังฝึก")}</span>
    </div>
    <div class="player-roster-detail-sections">${detailSections.map((section)=>`
      <section class="player-roster-detail-section ${section.className||""}">
        <h3><span>${section.number}</span>${section.title}</h3>
        <dl class="player-roster-details-grid">${section.items.map(([label,value])=>`<div><dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value)}</dd></div>`).join("")}</dl>
      </section>`).join("")}
    </div>
    <div class="form-actions"><button type="button" class="button button-primary" data-close-dialog>ปิดรายละเอียด</button></div>`;
  if(!dialog.open)dialog.showModal();
  refreshPlayerPhotos(dialog);
}

function getPlayerPhotoViewerDialog() {
  let dialog=$("#player-photo-viewer");
  if(dialog)return dialog;
  dialog=document.createElement("dialog");
  dialog.id="player-photo-viewer";
  dialog.className="player-photo-viewer";
  dialog.setAttribute("aria-label","ดูรูปนักเตะ");
  dialog.innerHTML=`<button type="button" class="player-photo-viewer-close" data-close-dialog aria-label="ปิดรูป">×</button>
    <figure><img alt=""><figcaption></figcaption></figure>`;
  dialog.addEventListener("click",(event)=>{if(event.target===dialog)dialog.close();});
  document.body.appendChild(dialog);
  return dialog;
}

async function openPlayerPhotoViewer(playerId) {
  const player=data.players.find((item)=>String(item.id)===String(playerId));
  if(!player?.photoPath){showToast("นักเตะคนนี้ยังไม่มีรูปภาพ");return;}
  let photo=playerPhotoUrlCache.get(player.photoPath);
  if(!photo||photo.expiresAt<=Date.now()){
    await refreshPlayerPhotos(document);
    photo=playerPhotoUrlCache.get(player.photoPath);
  }
  if(!photo||photo.expiresAt<=Date.now()){showToast("โหลดรูปไม่สำเร็จ กรุณาลองอีกครั้ง");return;}
  const dialog=getPlayerPhotoViewerDialog();
  const image=dialog.querySelector("img");
  image.src=photo.url;
  image.alt=`รูปของ ${player.nickname||player.name||"นักเตะ"}`;
  dialog.querySelector("figcaption").textContent=[player.nickname,player.name&&player.name!==player.nickname?player.name:""].filter(Boolean).join(" · ");
  dialog.showModal();
}

function openBulkFitnessDialog() {
  if (!canEditAcademy()) {
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  stopFitnessBulkTimers();
  fitnessBulkEntryOpen = true;
  fitnessBulkStopwatchEnabled = false;
  fitnessBulkSavePending = false;
  fitnessBulkResults = {};
  fitnessBulkTestValue = "";
  fitnessBulkTestSetId = "";
  fitnessBulkSetResults = {};
  fitnessBulkDateValue = todayISO();
  renderPage();
}

async function submitBulkFitnessTestSet(form, values, testSetId) {
  const testSet = (Array.isArray(data.preferences.fitnessTestSets) ? data.preferences.fitnessTestSets : [])
    .find((item) => String(item.id) === String(testSetId));
  const date = String(values.get("date") || "").trim();
  if (!testSet) {
    showToast("ไม่พบชุดทดสอบที่เลือก กรุณาเลือกชุดใหม่");
    return;
  }
  if (!date) {
    showToast("เลือกวันที่ทดสอบก่อนบันทึก");
    return;
  }
  stopFitnessBulkTimers();
  const drafts = JSON.parse(JSON.stringify(fitnessBulkSetResults));
  [...form.querySelectorAll("[data-fitness-bulk-set-result]")].forEach((input) => {
    const playerId = String(input.dataset.playerId || "");
    const testName = String(input.dataset.testName || "");
    if (!playerId || !testName) return;
    drafts[playerId] = drafts[playerId] || {};
    drafts[playerId][testName] = input.value;
  });
  const validPlayerIds = new Set(data.players.map((player) => String(player.id)));
  const allowedTests = new Set(testSet.tests);
  const updates = [];
  for (const [playerId, results] of Object.entries(drafts)) {
    if (!validPlayerIds.has(playerId)) continue;
    for (const [test, rawResult] of Object.entries(results || {})) {
      if (!allowedTests.has(test) || String(rawResult || "").trim() === "") continue;
      const result = Number(rawResult);
      if (!Number.isFinite(result)) {
        showToast(`ผลของรายการ “${test}” ต้องเป็นตัวเลข`);
        return;
      }
      updates.push({ playerId, test, result });
    }
  }
  if (!updates.length) {
    showToast("กรอกผลทดสอบให้นักเตะอย่างน้อยหนึ่งรายการก่อนบันทึก");
    return;
  }
  const previousTests = JSON.parse(JSON.stringify(data.fitnessTests));
  const previousSets = data.preferences.fitnessTestSets;
  const catalog = Array.isArray(data.preferences.fitnessTestCatalog) ? data.preferences.fitnessTestCatalog : [];
  updates.forEach(({ playerId, test, result }) => {
    const unit = catalog.find((item) => item.name === test)?.unit
      || data.fitnessTests.find((item) => String(item.playerId) === playerId
        && item.date === date && item.test === test)?.unit
      || "";
    const existing = data.fitnessTests.find((item) => String(item.playerId) === playerId
      && item.date === date && item.test === test);
    if (existing) Object.assign(existing, { result, unit });
    else data.fitnessTests.unshift({ id: createId(), playerId, date, test, result, unit, note: "" });
  });
  data.preferences.fitnessTestSets = previousSets.map((item) => (
    String(item.id) === String(testSetId) ? { ...item, lastUsedDate: date } : item
  ));
  fitnessBulkSavePending = true;
  form.dataset.saving = "true";
  const submitButton = form.querySelector('[type="submit"]');
  const backButton = document.querySelector(".fitness-bulk-back");
  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "กำลังบันทึก...";
  }
  if (backButton) backButton.disabled = true;
  const saved = await saveData(`บันทึกผลชุดทดสอบ ${updates.length} รายการแล้ว`);
  fitnessBulkSavePending = false;
  form.dataset.saving = "";
  if (submitButton) {
    submitButton.disabled = false;
    submitButton.textContent = "บันทึกผล";
  }
  if (backButton) backButton.disabled = false;
  if (!saved) {
    data.fitnessTests = previousTests;
    data.preferences.fitnessTestSets = previousSets;
    return;
  }
  stopFitnessBulkTimers();
  fitnessBulkEntryOpen = false;
  fitnessBulkResults = {};
  fitnessBulkSetResults = {};
  fitnessBulkTestSetId = "";
  renderPage();
}

async function submitBulkFitness(form) {
  if (fitnessBulkSavePending || form.dataset.saving === "true") return;
  stopFitnessBulkTimers();
  const values = new FormData(form);
  const testSetId = String(values.get("testSetId") || "").trim();
  if (testSetId) {
    await submitBulkFitnessTestSet(form, values, testSetId);
    return;
  }
  const test = String(values.get("test") || "").trim();
  const date = String(values.get("date") || "").trim();
  const catalogUnit = data.preferences.fitnessTestCatalog.find((item) => item.name === test)?.unit || "";
  const unit = catalogUnit;
  const playerIds = values.getAll("playerIds").map(String);
  const results = values.getAll("results").map((value) => String(value || "").trim());
  if (!test || !date) {
    showToast("เลือกรายการทดสอบและวันที่ก่อนบันทึก");
    return;
  }
  const visibleResults = new Map(playerIds.map((playerId, index) => [playerId, results[index]]));
  const updatePlayerIds = [...new Set([...Object.keys(fitnessBulkResults), ...playerIds])];
  const updates = updatePlayerIds.map((playerId) => {
    const rawResult = Object.prototype.hasOwnProperty.call(fitnessBulkResults, playerId)
      ? String(fitnessBulkResults[playerId] || "").trim()
      : visibleResults.get(playerId);
    if (!rawResult) return null;
    const result = Number(rawResult);
    if (!Number.isFinite(result)) return null;
    return { playerId, result };
  }).filter(Boolean);
  if (!updates.length) {
    showToast("กรอกผลให้นักเตะอย่างน้อยหนึ่งคนก่อนบันทึก");
    return;
  }
  const previousTests = JSON.parse(JSON.stringify(data.fitnessTests));
  updates.forEach(({ playerId, result }) => {
    const existing = data.fitnessTests.find((item) => String(item.playerId) === playerId
      && item.date === date && item.test === test);
    if (existing) {
      existing.result = result;
      existing.unit = unit;
    } else {
      data.fitnessTests.unshift({ id: createId(), playerId, date, test, result, unit, note: "" });
    }
  });
  fitnessBulkSavePending = true;
  form.dataset.saving = "true";
  const submitButton = form.querySelector('[type="submit"]');
  const backButton = document.querySelector(".fitness-bulk-back");
  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "กำลังบันทึก...";
  }
  if (backButton) backButton.disabled = true;
  const saved = await saveData("บันทึกผลทดสอบทั้งรุ่นแล้ว");
  fitnessBulkSavePending = false;
  form.dataset.saving = "";
  if (submitButton) {
    submitButton.disabled = false;
    submitButton.textContent = "บันทึกผล";
  }
  if (backButton) backButton.disabled = false;
  if (!saved) {
    data.fitnessTests = previousTests;
    return;
  }
  stopFitnessBulkTimers();
  fitnessBulkEntryOpen = false;
  fitnessBulkResults = {};
  renderPage();
}

function openBulkGymDialog() {
  $("#dialog-title").textContent="บันทึกการฝึกทั้งกลุ่ม";
  $("#dialog-description").textContent="ข้อมูลชุดเดียวจะสร้างบันทึกแยกให้กับนักเตะที่เลือก";
  const form=getRecordDialogForm();
  form.id="bulk-gym-form";
  form.dataset.pending="";
  form.innerHTML=`<label class="field">วันที่<input name="date" type="date" value="${todayISO()}" required></label>
    <label class="field">รุ่น / กลุ่ม<select id="bulk-gym-group"><option value="">ทุกกลุ่ม</option>${availablePlayerGroups().map((group)=>`<option>${escapeHTML(group)}</option>`).join("")}</select></label>
    <label class="field field-span">ท่าออกกำลังกาย<input name="exercise" maxlength="150" required></label>
    <label class="field">อุปกรณ์<input name="equipment" maxlength="80"></label>
    <label class="field">หน่วยน้ำหนัก<select name="unit"><option>kg</option><option>lb</option></select></label>
    <label class="field">เซ็ต<input name="sets" type="number" min="0" step="1"></label>
    <label class="field">จำนวนครั้ง<input name="reps" type="number" min="0" step="1"></label>
    <label class="field">น้ำหนัก<input name="weight" type="number" min="0" step="any"></label>
    <label class="field field-span">หมายเหตุ<textarea name="note" maxlength="1000"></textarea></label>
    <div class="field field-span"><span>เลือกนักเตะ</span><div class="toolbar"><button type="button" class="button button-secondary button-small" data-action="bulk-gym-select-all">เลือกทั้งหมด</button><span class="pill">${data.players.length} คนในบัญชี</span></div><div class="bulk-gym-player-list" id="bulk-gym-player-list">${bulkGymPlayers()}</div></div>
    <div class="form-actions"><button type="button" class="button button-secondary" data-close-dialog>ยกเลิก</button><button type="submit" class="button button-primary">บันทึกกลุ่ม</button></div>`;
  const dialog=$("#record-dialog");
  dialog.classList.add("bulk-player-move-dialog");
  dialog.showModal();
  refreshBulkPlayerMoveSelection(form);
  if(typeof refreshPlayerPhotos==="function")refreshPlayerPhotos(dialog);
}

async function submitBulkGym(form) {
  const values=new FormData(form);
  const playerIds=values.getAll("playerIds").map(String);
  if(!form.dataset.pending&&!playerIds.length){showToast("เลือกนักเตะอย่างน้อยหนึ่งคนก่อนบันทึก");return;}
  if(!form.dataset.pending){
    const shared={date:String(values.get("date")||todayISO()),exercise:String(values.get("exercise")||"").trim(),
      equipment:String(values.get("equipment")||"").trim(),unit:String(values.get("unit")||"kg").trim(),
      sets:values.get("sets")?Number(values.get("sets")):"",reps:values.get("reps")?Number(values.get("reps")):"",
      weight:values.get("weight")?Number(values.get("weight")):"",note:String(values.get("note")||"").trim()};
    const records=playerIds.map((playerId)=>({id:createId(),playerId,...shared}));
    data.gymLogs.unshift(...records);
    form.dataset.pending=records.map((item)=>item.id).join(",");
    form.querySelectorAll("input,select,textarea").forEach((input)=>{input.disabled=true;});
    form.querySelector('[data-action="bulk-gym-select-all"]')?.setAttribute("disabled","");
  }
  if(await saveData("บันทึกการฝึกทั้งกลุ่มแล้ว")){
    $("#record-dialog").close();
    form.id="record-form";
    renderPage();
  }
}

async function submitGymBulkEntry(form) {
  if (!canEditAcademy()) {
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  const values = new FormData(form);
  const date = String(values.get("date") || "").trim();
  const exercise = String(values.get("exercise") || "").trim();
  if (!date || !exercise) {
    showToast("เลือกวันที่และท่าฝึกก่อนบันทึก");
    return;
  }
  gymBulkDateValue = date;
  gymBulkExercise = exercise;
  gymBulkEquipment = String(values.get("equipment") || "").trim();
  gymBulkUnit = String(values.get("unit") || "kg").trim();

  const drafts = JSON.parse(JSON.stringify(gymBulkResults));
  const updates = [];
  const createdIds = [];
  let savedPlayerCount = 0;
  for (const [playerId, draft] of Object.entries(drafts)) {
    const existing = getGymExistingLog(playerId, date, exercise);
    const existingValues = gymPlayerEntryValues(playerId, existing);
    const result = {
      weight: Object.prototype.hasOwnProperty.call(draft, "weight") ? draft.weight : existingValues.weight,
      reps: Object.prototype.hasOwnProperty.call(draft, "reps") ? draft.reps : existingValues.reps,
      sets: Object.prototype.hasOwnProperty.call(draft, "sets") ? draft.sets : existingValues.sets
    };
    if (!Object.values(result).some((value) => String(value ?? "").trim() !== "")) continue;
    const recordValues = {
      equipment: gymBulkEquipment,
      unit: gymBulkUnit,
      weight: String(result.weight ?? "").trim() ? Number(result.weight) : "",
      reps: String(result.reps ?? "").trim() ? Number(result.reps) : "",
      sets: String(result.sets ?? "").trim() ? Number(result.sets) : ""
    };
    if (Object.values(recordValues).some((value) => typeof value === "number" && !Number.isFinite(value))) {
      showToast("ตรวจสอบช่องน้ำหนัก จำนวนครั้ง และเซ็ตให้เป็นตัวเลข");
      return;
    }
    if (existing) {
      updates.push({ record: existing, original: { ...existing } });
      Object.assign(existing, recordValues);
    } else {
      const record = { id: createId(), playerId, date, exercise, ...recordValues };
      data.gymLogs.unshift(record);
      createdIds.push(record.id);
    }
    savedPlayerCount += 1;
  }
  if (!savedPlayerCount) {
    showToast("กรอกน้ำหนัก จำนวนครั้ง หรือเซ็ตอย่างน้อยหนึ่งรายการก่อนบันทึก");
    return;
  }
  if (await saveData(`บันทึกการฝึก ${savedPlayerCount} คนแล้ว`)) {
    gymBulkResults = {};
    renderPage();
    return;
  }
  data.gymLogs = data.gymLogs.filter((item) => !createdIds.includes(item.id));
  updates.forEach(({ record, original }) => Object.assign(record, original));
}

async function addGymExerciseCatalogItem() {
  if (!canEditAcademy()) {
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  const input = $("#gym-exercise-new-name");
  const name = String(input?.value || "").trim();
  if (!name) {
    showToast("กรอกชื่อท่าฝึกก่อนเพิ่ม");
    input?.focus();
    return;
  }
  const previous = data.preferences.gymExerciseCatalog;
  const hadPrevious = Array.isArray(previous);
  const exercises = getGymExerciseCatalog();
  if (exercises.some((exercise) => exercise.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    showToast("มีท่าฝึกนี้อยู่แล้ว");
    return;
  }
  data.preferences.gymExerciseCatalog = [...exercises, name];
  if (!await saveData("เพิ่มท่าฝึกแล้ว")) {
    if (hadPrevious) data.preferences.gymExerciseCatalog = previous;
    else delete data.preferences.gymExerciseCatalog;
    return;
  }
  gymBulkExercise = name;
  gymBulkResults = {};
  gymExerciseManagerOpen = true;
  renderPage();
}

async function removeGymExerciseCatalogItem(name) {
  if (!canEditAcademy()) {
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  const exercise = String(name || "").trim();
  const previous = data.preferences.gymExerciseCatalog;
  const hadPrevious = Array.isArray(previous);
  const remaining = getGymExerciseCatalog().filter((item) => item !== exercise);
  if (remaining.length === getGymExerciseCatalog().length) return;
  data.preferences.gymExerciseCatalog = remaining;
  if (!await saveData("ลบท่าฝึกออกจากรายการแล้ว")) {
    if (hadPrevious) data.preferences.gymExerciseCatalog = previous;
    else delete data.preferences.gymExerciseCatalog;
    return;
  }
  if (gymBulkExercise === exercise) {
    gymBulkExercise = remaining[0] || "";
    gymBulkResults = {};
  }
  if (gymRankingExercise === exercise) gymRankingExercise = remaining[0] || "";
  gymExerciseManagerOpen = true;
  renderPage();
}

function openParentReportDialog() {
  const player=data.players.find((item)=>item.id===selectedPlayerProfileId);
  if(!player)return;
  const form=getRecordDialogForm();
  form.id="parent-report-form";
  form.dataset.route="parent-report";
  $("#dialog-eyebrow").textContent="รายงานผู้ปกครอง";
  $("#dialog-title").textContent="สร้างรายงานส่งผู้ปกครอง";
  $("#dialog-description").textContent="กำหนดช่วงเวลา รูปแบบ และข้อมูลที่ต้องการแชร์";
  const periodOptions=[
    ["month","เดือนนี้"],
    ["3months","3 เดือนล่าสุด"],
    ["6months","6 เดือนล่าสุด"],
    ["all","ทั้งหมด"]
  ];
  const sectionGroups=[
    {title:"ข้อมูลนักเตะ",items:[
      ["profile","ข้อมูลพื้นฐาน","รุ่น อายุ และตำแหน่ง",true],
      ["attendance","การเข้าซ้อม","อัตราและสถิติการเข้าเรียน",true],
      ["discipline","วินัยการฝึก","มา สาย ขาด ลา และเจ็บ",true]
    ]},
    {title:"พัฒนาการและผลงาน",items:[
      ["development","พัฒนาการรายบุคคล","กราฟพัฒนาการจากการประเมิน",true],
      ["scores","คะแนนการฝึก","คะแนนผลงานแต่ละด้าน",true],
      ["goal","เป้าหมายพัฒนาการ","ส่วนนี้ยังไม่พร้อมใช้งาน",false]
    ]},
    {title:"ความพร้อมและการแข่งขัน",items:[
      ["wellness","ความพร้อมร่างกาย","ข้อมูล Wellness ล่าสุด",true],
      ["rpe","ภาระการฝึก","ค่า RPE และ Training Load",true],
      ["physics","ข้อมูลร่างกาย","ส่วนสูง น้ำหนัก และ BMI",true],
      ["fitness","สมรรถภาพ","ผลทดสอบและสถิติเปรียบเทียบ",true],
      ["match","การแข่งขัน","การเข้าร่วมและสถิติการแข่งขัน",true],
      ["coach","บันทึกจากโค้ช","หมายเหตุและข้อสังเกต",true]
    ]}
  ];
  const displayName=player.nickname||player.name||"นักเตะ";
  const identityDetails=[player.nickname&&player.name&&player.nickname!==player.name?player.name:"",player.position||""].filter(Boolean);
  form.innerHTML=`
    <section class="parent-report-player-card" aria-label="นักเตะที่เลือก">
      <span class="parent-report-player-mark" aria-hidden="true">♟</span>
      <div class="parent-report-player-copy"><small>รายงานสำหรับ</small><strong>${escapeHTML(displayName)}</strong><span>${escapeHTML(identityDetails.join(" · ")||"ข้อมูลนักเตะรายบุคคล")}</span></div>
      <span class="parent-report-player-group">${escapeHTML(player.group||"ไม่ระบุรุ่น")}</span>
    </section>
    <section class="parent-report-block">
      <div class="parent-report-block-heading"><span>01</span><div><h3>ช่วงข้อมูล</h3><p>กำหนดช่วงเวลาที่ใช้สรุปในรายงาน</p></div></div>
    <label class="field parent-report-period"><span>ช่วงข้อมูลรายงาน</span><select name="period" class="filter-select">
      ${periodOptions.map(([value,label])=>`<option value="${value}" ${parentReportPeriod===value?"selected":""}>${label}</option>`).join("")}
    </select></label>
    </section>
    <fieldset class="parent-report-format">
      <legend><span>02</span><span><strong>รูปแบบรายงาน</strong><small>เลือกวิธีจัดวางข้อมูลที่เหมาะกับการแชร์</small></span></legend>
      <label class="parent-report-format-option"><input type="radio" name="format" value="portrait" ${parentReportFormat==="portrait"?"checked":""}><span class="parent-report-format-copy"><strong>ภาพเดียว</strong><small>แนวตั้ง แชร์สะดวกในแชต</small></span></label>
      <label class="parent-report-format-option"><input type="radio" name="format" value="mixed" ${parentReportFormat==="mixed"?"checked":""}><span class="parent-report-format-copy"><strong>แบ่งหน้ากระชับ</strong><small>แบ่งเนื้อหาให้อ่านง่าย</small></span></label>
    </fieldset>
    <section class="parent-report-sections" aria-labelledby="parent-report-sections-heading">
      <div class="parent-report-block-heading"><span>03</span><div><h3 id="parent-report-sections-heading">เนื้อหาในรายงาน</h3><p>เลือกหัวข้อที่ต้องการแสดงแก่ผู้ปกครอง</p></div></div>
      ${sectionGroups.map((group)=>`<section class="parent-report-section-group"><h4>${escapeHTML(group.title)}</h4>${group.items.map(([value,label,description,checked])=>`<label class="parent-report-section ${!checked?"disabled":""}"><input type="checkbox" name="sections" value="${value}" ${parentReportSections.has(value)&&checked?"checked":""} ${!checked?"disabled":""}><span class="parent-report-section-copy"><strong>${escapeHTML(label)}</strong><small>${escapeHTML(description)}</small></span>${!checked?'<em>เร็ว ๆ นี้</em>':""}</label>`).join("")}</section>`).join("")}
    </section>
    <p class="parent-report-warning"><strong>ข้อมูลจริงจากอคาเดมี</strong><span>รายงานใช้ข้อมูลที่บันทึกไว้เท่านั้น หากหัวข้อใดไม่มีข้อมูล จะแสดงเป็น “—”</span></p>
    <div class="form-actions parent-report-actions"><button type="button" class="button button-secondary" data-close-dialog>ยกเลิก</button><button type="submit" class="button button-primary">สร้างรายงาน <span aria-hidden="true">→</span></button></div>`;
  const dialog=$("#record-dialog");
  dialog.classList.add("parent-report-dialog");
  dialog.showModal();
}

function openParentAttendanceReportDialog() {
  const form=getRecordDialogForm();
  const dialog=$("#record-dialog");
  dialog.classList.remove("parent-share-dialog","roster-import-dialog","player-roster-details-dialog");
  form.id="parent-attendance-report-form";
  $("#dialog-eyebrow").textContent="รายงานผู้ปกครอง";
  $("#dialog-title").textContent="รายงานส่งผู้ปกครอง";
  $("#dialog-description").textContent="เลือกสนาม รุ่น หรือรายคน แล้วกำหนดข้อมูลที่จะส่งทาง LINE";
  form.innerHTML=renderParentAttendanceReportBuilder();
  dialog.classList.add("parent-report-dialog");
  dialog.showModal();
}

function refreshParentAttendanceReportDialog() {
  const dialog=$("#record-dialog");
  const form=dialog?.querySelector("#parent-attendance-report-form");
  if(!dialog?.open||!form)return false;
  form.innerHTML=renderParentAttendanceReportBuilder();
  return true;
}

function bulkPlayerAddEntryMarkup(entryId, number) {
  const fileId = `bulk-player-id-card-${entryId}`;
  return `<fieldset class="bulk-player-entry" data-bulk-player-entry>
    <legend><span class="bulk-player-entry-index" data-bulk-player-entry-number>${String(number).padStart(2, "0")}</span><span class="bulk-player-entry-title">รายชื่อนักเตะ</span><span class="bulk-player-entry-hint" data-bulk-player-entry-hint>DRAFT · รอกรอกข้อมูล</span></legend>
    <div class="bulk-player-entry-grid">
      <section class="bulk-player-details-panel">
        <div class="bulk-player-panel-heading"><div><span>PLAYER DETAILS</span><h4>ข้อมูลหลัก</h4></div><b>จำเป็น</b></div>
        <div class="bulk-player-details-grid">
          <label class="field">คำนำหน้า / ชื่อ<input name="name" type="text" maxlength="120" required autocomplete="off" placeholder="เช่น นาย สมชาย"></label>
          <label class="field">นามสกุล<input name="surname" type="text" maxlength="120" autocomplete="off" placeholder="นามสกุล"></label>
          <label class="field">ชื่อเล่น<input name="nickname" type="text" maxlength="80" autocomplete="off" placeholder="ชื่อที่เรียก"></label>
          <label class="field">อายุ (ปี)<input name="age" type="number" min="4" max="30" step="1" required placeholder="10"></label>
          <label class="field">วันเกิด<input name="birthDate" type="date"></label>
        </div>
      </section>
      <div class="bulk-player-entry-scan">
        <div class="bulk-player-panel-heading"><div><span>ID CARD AI</span><h4>สแกนบัตรประชาชน</h4></div><b class="bulk-player-ai-badge">GEMINI</b></div>
        <div class="bulk-player-scan-zone">
          <button type="button" class="bulk-player-card-picker" data-action="open-id-card-picker" aria-controls="${fileId}">
            <span class="bulk-player-card-picker-icon" aria-hidden="true">▣</span>
            <span><strong>ถ่ายภาพ / เลือกรูปบัตร</strong><small>รองรับภาพแนวนอนและแนวตั้ง</small></span>
          </button>
          <input id="${fileId}" class="photo-picker-input" type="file" accept="image/*" capture="environment" data-bulk-player-card-file>
          <label class="player-id-card-cloud-consent">
            <input type="checkbox" data-player-id-card-cloud-consent>
            <span><strong>ยินยอมส่งภาพไป Gemini API</strong><small>ข้อมูลส่วนบุคคลถูกส่งเฉพาะเมื่ออนุญาต</small></span>
          </label>
        </div>
        <span class="player-id-card-status" data-player-id-card-status data-state="idle" role="status" aria-live="polite">พร้อมสแกน · กรุณาติ๊กยินยอมและเลือกบัตร</span>
        <button type="button" class="bulk-player-entry-remove" data-action="bulk-player-remove-entry" aria-label="ลบนักเตะคนนี้">ลบรายชื่อนี้</button>
      </div>
    </div>
  </fieldset>`;
}

function updateBulkPlayerAddEntryNumbers(form) {
  const entries = [...(form?.querySelectorAll("[data-bulk-player-entry]") || [])];
  entries.forEach((entry, index) => {
    const number = entry.querySelector("[data-bulk-player-entry-number]");
    const removeButton = entry.querySelector('[data-action="bulk-player-remove-entry"]');
    if (number) number.textContent = String(index + 1).padStart(2, "0");
    if (removeButton) removeButton.hidden = entries.length === 1;
  });
  const count = form?.querySelector("[data-bulk-player-entry-count]");
  if (count) count.textContent = String(entries.length);
  refreshBulkPlayerIntakeStatus(form);
}

function getBulkPlayerEntryReview(entry) {
  const name = String(entry.querySelector('[name="name"]')?.value || "").trim();
  const surname = String(entry.querySelector('[name="surname"]')?.value || "").trim();
  const age = String(entry.querySelector('[name="age"]')?.value || "").trim();
  const status = entry.querySelector("[data-player-id-card-status]");
  const missing = [];
  if (!name) missing.push("ชื่อ");
  if (!age) missing.push("อายุ");
  return {
    name: [name, surname].filter(Boolean).join(" ") || "ยังไม่มีชื่อ",
    age,
    missing,
    scanState: status?.dataset?.state || "idle"
  };
}

function refreshBulkPlayerIntakeStatus(form) {
  if (!form) return;
  const entries = [...form.querySelectorAll("[data-bulk-player-entry]")];
  let ready = 0;
  let needsFix = 0;
  entries.forEach((entry) => {
    const review = getBulkPlayerEntryReview(entry);
    const hint = entry.querySelector("[data-bulk-player-entry-hint]");
    const scanStatus = entry.querySelector("[data-player-id-card-status]");
    entry.classList?.toggle("has-errors", review.missing.length > 0);
    if (review.missing.length) needsFix++;
    else ready++;
    if (hint) {
      if (review.missing.length) {
        hint.textContent = `ต้องแก้ · ${review.missing.join(", ")}`;
        if (hint.dataset) hint.dataset.state = "error";
      } else {
        hint.textContent = scanStatus?.dataset?.state === "warning" ? "พร้อมบันทึก · ตรวจข้อมูลบัตร" : "พร้อมบันทึก";
        if (hint.dataset) hint.dataset.state = "ready";
      }
    }
  });
  const summary = form.querySelector("[data-bulk-player-review-summary]");
  if (summary && typeof summary.querySelector === "function") {
    summary.querySelector('[data-bulk-player-ready-count]')?.replaceChildren(String(ready));
    summary.querySelector('[data-bulk-player-needs-fix-count]')?.replaceChildren(String(needsFix));
  }
  if (form.dataset) {
    form.dataset.bulkPlayerReadyCount = String(ready);
    form.dataset.bulkPlayerNeedsFixCount = String(needsFix);
  }
}

function openBulkPlayerReview() {
  const form = $("#bulk-player-form");
  if (!form) return;
  refreshBulkPlayerIntakeStatus(form);
  const entries = [...form.querySelectorAll("[data-bulk-player-entry]")];
  const review = entries.map(getBulkPlayerEntryReview);
  const panel = form.querySelector("[data-bulk-player-review-panel]");
  if (!panel) return;
  panel.hidden = false;
  panel.scrollIntoView({ behavior: "smooth", block: "start" });
  const rows = panel.querySelector("[data-bulk-player-review-rows]");
  if (rows) {
    rows.innerHTML = review.map((item, index) => `
      <button type="button" class="bulk-player-review-row ${item.missing.length ? "has-error" : "is-ready"}" data-action="jump-bulk-player-entry" data-bulk-player-entry-index="${index}">
        <span class="bulk-player-review-index">${String(index + 1).padStart(2, "0")}</span>
        <span class="bulk-player-review-name"><strong>${escapeHTML(item.name)}</strong><small>${item.age ? `อายุ ${escapeHTML(item.age)} ปี` : "ยังไม่ได้ระบุอายุ"}</small></span>
        <span class="bulk-player-review-state">${item.missing.length ? `แก้ ${escapeHTML(item.missing.join(", "))}` : "พร้อมบันทึก"}</span>
      </button>
    `).join("");
  }
  const confirm = panel.querySelector("[data-bulk-player-confirm-save]");
  if (confirm) confirm.disabled = review.some((item) => item.missing.length);
  const notice = panel.querySelector("[data-bulk-player-review-notice]");
  if (notice) notice.textContent = review.some((item) => item.missing.length)
    ? "ยังมีรายการที่ต้องแก้ก่อนบันทึก กรุณาแก้รายการที่ระบุ"
    : `พร้อมบันทึก ${review.length} รายชื่อทั้งหมด`;
}

function closeBulkPlayerReview() {
  const panel = $("#bulk-player-form")?.querySelector("[data-bulk-player-review-panel]");
  if (panel) panel.hidden = true;
}

function addBulkPlayerAddEntry() {
  const form = $("#bulk-player-form");
  const list = form?.querySelector("#bulk-player-entry-list");
  if (!form || !list) return;
  const entryId = Number(form.dataset.nextPlayerEntryId || 1);
  form.dataset.nextPlayerEntryId = String(entryId + 1);
  list.insertAdjacentHTML("beforeend", bulkPlayerAddEntryMarkup(entryId, list.children.length + 1));
  updateBulkPlayerAddEntryNumbers(form);
}

function removeBulkPlayerAddEntry(target) {
  const form = target?.closest("#bulk-player-form");
  const entry = target?.closest("[data-bulk-player-entry]");
  if (!form || !entry) return;
  if (entry.querySelector('[data-player-id-card-status][data-state="processing"]')
    || entry.dataset.bulkPlayerCardScanQueued === "true") {
    showToast("รออ่านบัตรของนักเตะคนนี้ให้เสร็จก่อน");
    return;
  }
  if (form.querySelectorAll("[data-bulk-player-entry]").length <= 1) return;
  entry.remove();
  updateBulkPlayerAddEntryNumbers(form);
}

function openBulkPlayerAddPage(){
  if(!canEditAcademy()){showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");return;}
  bulkPlayerAddPageOpen=true;
  renderPage();
  window.scrollTo({top:0,behavior:"smooth"});
}

function openRosterImportDialog(){
  const form=getRecordDialogForm();
  const dialog=$("#record-dialog");
  dialog.classList.remove("parent-report-dialog","parent-share-dialog");
  dialog.classList.add("roster-import-dialog");
  form.id="roster-import-help-form";
  $("#dialog-eyebrow").textContent="รายชื่อนักเตะ";
  $("#dialog-title").textContent="นำเข้าจาก Excel / Google Form";
  $("#dialog-description").textContent="เพิ่มรายชื่อนักเตะและข้อมูลผู้ปกครองจากไฟล์";
  form.innerHTML=`<div class="roster-import-content">
    <p>เพิ่มนักเตะหลายคน หรือเติมข้อมูลผู้ปกครองจากไฟล์ Excel</p>
    <h3>ใช้กับ Google Form ได้</h3>
    <p>ส่งฟอร์มให้ผู้ปกครองกรอก แล้วเปิดคำตอบใน Google Sheets เลือก <strong>ไฟล์ → ดาวน์โหลด</strong> เป็น .xlsx หรือ .csv จากนั้นอัปโหลดไฟล์นี้</p>
    <details class="roster-import-columns" open>
      <summary>📋 คอลัมน์ที่แนะนำให้ใช้ใน Google Form</summary>
      <ol>
        <li>ชื่อ-นามสกุลของนักเรียน (ไม่ต้องใส่ ด.ช./ด.ญ.)</li>
        <li>ชื่อเล่น</li>
        <li>รุ่น</li>
        <li>วันเกิด (ใช้คำถามแบบ “วันที่”)</li>
        <li>โรงเรียน</li>
        <li>ชื่อผู้ปกครอง</li>
        <li>ความสัมพันธ์ (พ่อ/แม่/อื่นๆ)</li>
        <li>เบอร์โทรผู้ปกครอง</li>
        <li>LINE ID หรือลิงก์เพิ่มเพื่อน</li>
        <li>ลิงก์ Facebook ผู้ปกครอง</li>
        <li>โรคประจำตัว / แพ้ยา</li>
      </ol>
      <p>ตั้งชื่อคอลัมน์ตามนี้ ระบบจะจับคู่อัตโนมัติ · ไม่ต้องกรอกครบทุกข้อ</p>
    </details>
    <h3>ข้อมูลเดิมปลอดภัย</h3>
    <p>ชื่อ-นามสกุลที่ตรงกับนักเตะเดิมจะเติมเฉพาะช่องที่ยังว่าง ช่องว่างในไฟล์จะไม่ลบข้อมูลเดิม และจะแสดงตัวอย่างก่อนยืนยันนำเข้าทุกครั้ง</p>
    <div class="roster-import-actions">
      <button type="button" class="button button-secondary" data-action="download-roster-template">⬇️ ดาวน์โหลดไฟล์ตัวอย่าง (หัวตาราง)</button>
      <button type="button" class="button button-primary" data-action="select-roster-import-file">📁 เลือกไฟล์ (.xlsx หรือ .csv)</button>
    </div>
  </div>
  <div class="form-actions"><button type="button" class="button button-secondary" data-close-dialog>ปิด</button></div>`;
  if(!dialog.open)dialog.showModal();
}

function openRosterImportPreview(summary){
  const form=getRecordDialogForm();
  const dialog=$("#record-dialog");
  dialog.classList.remove("parent-report-dialog","parent-share-dialog");
  dialog.classList.add("roster-import-dialog");
  form.id="roster-import-preview-form";
  $("#dialog-eyebrow").textContent="ตรวจสอบข้อมูล";
  $("#dialog-title").textContent="ตัวอย่างก่อนนำเข้า";
  $("#dialog-description").textContent="ตรวจสอบรายการและการจับคู่ชื่อก่อนยืนยัน";
  const preview=summary.candidates.slice(0,8).map((candidate)=>`
    <li>
      <span><strong>${escapeHTML(candidate.values.name)}</strong><small>${escapeHTML(candidate.values.group||"ไม่ระบุรุ่น")}</small></span>
      <em class="${candidate.previewType}">${escapeHTML(candidate.previewLabel)}</em>
    </li>`).join("");
  form.innerHTML=`<div class="roster-import-preview" aria-live="polite">
    <p class="roster-import-file-name">ไฟล์: <strong>${escapeHTML(summary.fileName)}</strong></p>
    <div class="roster-import-stats">
      <div><strong>${summary.newCount}</strong><small>เพิ่มใหม่</small></div>
      <div><strong>${summary.updateCount}</strong><small>เติมข้อมูล</small></div>
      <div><strong>${summary.unchangedCount}</strong><small>มีข้อมูลครบแล้ว</small></div>
    </div>
    ${summary.skippedCount?`<p class="roster-import-warning">ข้าม ${summary.skippedCount} แถวที่ไม่มีชื่อหรือจับคู่ชื่อเดิมได้ไม่ชัดเจน</p>`:""}
    ${summary.invalidDateCount?`<p class="roster-import-warning">อ่านรูปแบบวันเกิดไม่ได้ ${summary.invalidDateCount} แถว · วันเกิดเหล่านั้นจะเว้นว่าง</p>`:""}
    <ul class="roster-import-preview-list">${preview||`<li class="roster-import-preview-empty">ไม่มีรายการที่นำเข้าได้</li>`}</ul>
    ${summary.candidates.length>8?`<p class="roster-import-more">แสดง 8 จาก ${summary.candidates.length} รายการ</p>`:""}
  </div>
  <div class="form-actions roster-import-preview-actions">
    <button type="button" class="button button-secondary" data-action="back-to-roster-import">กลับ</button>
    <button type="button" class="button button-primary" data-action="confirm-roster-import" ${summary.importCount?"":"disabled"}>ยืนยันนำเข้า ${summary.importCount} คน</button>
  </div>`;
  if(!dialog.open)dialog.showModal();
}

function refreshBulkPlayerMoveSelection(form) {
  if (!form) return;
  const boxes=[...form.querySelectorAll("[data-bulk-player-move-checkbox]")];
  const count=boxes.filter((box)=>box.checked).length;
  const countLabel=form.querySelector("[data-bulk-player-move-count]");
  if(countLabel)countLabel.textContent=`${count} คน`;
  boxes.forEach((box)=>{
    box.closest("[data-bulk-player-move-player]")?.classList.toggle("is-selected",box.checked);
  });
  const selectAll=form.querySelector("[data-action=\"bulk-player-move-select-all\"]");
  if(selectAll){
    const visible=[...form.querySelectorAll("[data-bulk-player-move-player]")].filter((row)=>row.hidden!==true);
    const visibleBoxes=visible.map((row)=>row.querySelector("[data-bulk-player-move-checkbox]")).filter(Boolean);
    const allSelected=visibleBoxes.length>0&&visibleBoxes.every((box)=>box.checked);
    selectAll.textContent=allSelected?"ยกเลิกทั้งหมด":"เลือกทั้งหมด";
  }
}

function openBulkPlayerMoveDialog(sourceBranchId = "") {
  const form=getRecordDialogForm();
  form.id="bulk-player-move-form";
  const sourceBranch=sourceBranchId
    ? data.branches.find((branch)=>String(branch.id)===String(sourceBranchId))
    : null;
  const sourcePlayers=sourceBranchId
    ? data.players.filter((player)=>String(player.branch||"")===String(sourceBranchId))
    : data.players;
  const relatedCounts=sourceBranchId?{
    coaches:data.coaches.filter((item)=>String(item.branch||"")===String(sourceBranchId)).length,
    schedule:data.schedule.filter((item)=>String(item.branch||"")===String(sourceBranchId)).length,
    equipment:data.equipment.filter((item)=>String(item.branch||"")===String(sourceBranchId)).length,
    groups:data.groups.filter((item)=>String(item.branch||"")===String(sourceBranchId)).length,
    matches:data.matches.filter((item)=>String(item.branch||"")===String(sourceBranchId)).length
  }:{coaches:0,schedule:0,equipment:0,groups:0,matches:0};
  form.dataset.sourceBranchId=String(sourceBranchId||"");
  $("#dialog-eyebrow").textContent=sourceBranch?"ย้ายจากสนาม":"ย้ายนักเตะ";
  $("#dialog-title").textContent=sourceBranch?`ย้ายจาก ${sourceBranch.name}`:"ย้ายรุ่นหรือสนาม";
  $("#dialog-description").textContent=sourceBranch?"เลือกนักเตะและสนามปลายทางสำหรับย้ายข้ามสนาม":"เลือกนักเตะและข้อมูลปลายทาง";
  form.innerHTML=`<div class="bulk-player-move-picker field-span">
      <div class="bulk-player-move-picker-heading">
        <div><span>PLAYER SELECTION</span><strong>เลือกนักเตะ <small data-bulk-player-move-count>0 คน</small></strong></div>
        <button type="button" class="bulk-player-move-select-all" data-action="bulk-player-move-select-all" data-select-all="true">เลือกทั้งหมด</button>
      </div>
      <label class="bulk-player-move-search">
        <span aria-hidden="true">⌕</span>
        <input type="search" data-bulk-player-move-search placeholder="ค้นหา ชื่อ, ชื่อเล่น หรือรุ่น" autocomplete="off">
      </label>
      <div class="bulk-player-move-list" role="group" aria-label="รายชื่อนักเตะ">${sourcePlayers.length?sourcePlayers.map((p)=>`
        <label class="bulk-player-move-player" data-bulk-player-move-player data-player-search="${escapeHTML(`${p.nickname||""} ${p.name||""} ${p.group||""}`.toLocaleLowerCase())}">
          <input type="checkbox" name="playerIds" value="${escapeHTML(p.id)}" data-bulk-player-move-checkbox>
          ${renderPlayerAvatar(p,"bulk-player-move-avatar")}
          <span class="bulk-player-move-player-copy"><strong>${escapeHTML(p.nickname||p.name||"นักเตะ")}</strong><small>${escapeHTML(p.name&&p.name!==p.nickname?p.name:"")}${p.group?`${p.name&&p.name!==p.nickname?" · ":""}${escapeHTML(p.group)}`:""}</small></span>
          <span class="bulk-player-move-check" aria-hidden="true">✓</span>
        </label>`).join(""):`<div class="bulk-player-move-empty">สนามนี้ยังไม่มีนักเตะ</div>`}</div>
    </div>
    ${sourceBranch?`<div class="field field-span bulk-player-move-source"><span>สนามต้นทาง</span><strong>${escapeHTML(sourceBranch.name)}</strong></div>`:""}
    ${sourceBranch?`<fieldset class="bulk-player-move-related field-span">
      <legend>ย้ายข้อมูลของสนามพร้อมกัน</legend>
      <label><input type="checkbox" name="moveCoaches" checked><span>โค้ช</span><b>${relatedCounts.coaches}</b></label>
      <label><input type="checkbox" name="moveSchedule" checked><span>ตารางฝึก / แมตช์</span><b>${relatedCounts.schedule + relatedCounts.matches}</b></label>
      <label><input type="checkbox" name="moveEquipment" checked><span>อุปกรณ์</span><b>${relatedCounts.equipment}</b></label>
      <label><input type="checkbox" name="moveGroups" checked><span>รุ่น / กลุ่ม</span><b>${relatedCounts.groups}</b></label>
    </fieldset>`:""}
    <label class="field">ย้ายไปรุ่น<select name="group" class="filter-select"><option value="">ไม่เปลี่ยนรุ่น</option>${availablePlayerGroups().map((g)=>`<option>${escapeHTML(g)}</option>`).join("")}</select></label>
    <label class="field">ย้ายไปสนาม<select name="branch" class="filter-select" required><option value="">เลือกสนามปลายทาง</option>${data.branches.filter((b)=>String(b.id)!==String(sourceBranchId)).map((b)=>`<option value="${escapeHTML(b.id)}">${escapeHTML(b.name)}</option>`).join("")}</select></label>
    <div class="form-actions"><button type="button" class="button button-secondary" data-close-dialog>ยกเลิก</button><button type="submit" class="button button-primary">ย้ายข้อมูล</button></div>`;
  const dialog=$("#record-dialog");
  dialog.classList.add("bulk-player-move-dialog");
  dialog.showModal();
  if(typeof refreshPlayerPhotos==="function")refreshPlayerPhotos(dialog);
}

function openRecordDialog(route, recordId = "", defaults = {}) {
  $("#record-dialog").classList.remove("parent-share-dialog", "fitness-batch-dialog");
  $("#record-dialog").classList.remove("bulk-player-move-dialog");
  $("#record-dialog").classList.remove("player-form-dialog");
  if (route === "players") $("#record-dialog").classList.add("player-form-dialog");
  const config=listConfig[route];
  if(!config){showToast("เมนูนี้ยังไม่มีฟอร์มบันทึก");return;}
  if(route==="tactics"&&!recordId){
    const formation=data.preferences.tacticsSetup?.formation;
    if(formation)defaults={...defaults,formation};
  }
  const missingDependency=config.fields.find(([, , , required, options = {}]) => required && options.optionsFrom && !collectionForOption(options).length);
  if(missingDependency){
    const options=missingDependency[4];
    const dependency=options.optionsFrom;
    const prerequisite=dependency==="players"?"players":dependency==="coaches"?"coaches":dependency==="schedule"?"schedule":"groups";
    const dependencyLabel={players:"นักเตะ",coaches:"ทีมงาน / โค้ช",schedule:"ตารางฝึกซ้อม",groups:"รุ่น / กลุ่ม"}[dependency]||"ข้อมูลที่เกี่ยวข้อง";
    showToast(`เพิ่ม${dependencyLabel}ก่อนจึงจะบันทึกได้`);
    if(route!==prerequisite)setPage(prerequisite);
    return;
  }
  const collection=config.collection;
  const record=recordId?data[collection].find((item)=>String(item.id)===String(recordId)):null;
  const existingDailyScore=!record&&route==="scores"&&defaults.playerId
    ?data.scores.find((item)=>item.date===(defaults.date||todayISO())&&String(item.playerId)===String(defaults.playerId))
    :null;
  const legacyScore=String(record?.score||"").match(/^(\d+)\s*[-–]\s*(\d+)$/);
  const form=getRecordDialogForm();
  const recordLabel=route==="wellness"?"การประเมิน Wellness":routeInfo[route][0];
  $("#dialog-title").textContent=record?`แก้ไข${recordLabel}`:`เพิ่ม${recordLabel}`;
  $("#dialog-description").textContent=route==="players"
    ?"สแกนบัตรหรือกรอกข้อมูลเป็นหมวด ช่องที่ระบุว่าจำเป็นต้องกรอก แล้วตรวจทานก่อนบันทึก"
    :route==="scores"
    ?"เลือกวันที่และนักเตะ แล้วให้คะแนนครบทั้ง 6 ด้านตั้งแต่ 1–10 คะแนน"
    :route==="fitness"&&!record?"เลือกนักเตะและกรอกผลได้หลายรายการทดสอบในครั้งเดียว"
    :record?"ปรับปรุงข้อมูลแล้วกดบันทึก":"กรอกข้อมูลที่ต้องการบันทึก";
  form.dataset.route=route;
  form.dataset.recordId=recordId;
  form.dataset.pendingRecordId="";
  form.dataset.originalPhotoPath=record?.photoPath||"";
  form.dataset.pendingPhotoPath="";
  form.dataset.originalSlipPath=record?.slipPath||"";
  form.dataset.pendingSlipPath="";
  delete form.dataset.fitnessBatch;
  delete form.dataset.appliedFitnessTestSetId;
  const playerSectionHeaders=route==="players"?{
    name:`<div class="field-span player-form-section-heading" role="heading" aria-level="3"><span>01</span><div><strong>ข้อมูลประจำตัว</strong><small>ชื่อ วันเกิด และข้อมูลจากบัตรประชาชน</small></div></div>`,
    heightCm:`<div class="field-span player-form-section-heading" role="heading" aria-level="3"><span>02</span><div><strong>ข้อมูลนักเตะ</strong><small>รุ่น ตำแหน่ง และข้อมูลด้านกีฬา</small></div></div>`,
    guardian:`<div class="field-span player-form-section-heading" role="heading" aria-level="3"><span>03</span><div><strong>ผู้ปกครองและการติดต่อ</strong><small>ข้อมูลติดต่อสำหรับการประสานงาน</small></div></div>`,
    branch:`<div class="field-span player-form-section-heading" role="heading" aria-level="3"><span>04</span><div><strong>ข้อมูลสมาชิกอคาเดมี</strong><small>สาขา วันที่สมัคร และสถานะการฝึก</small></div></div>`,
    medical:`<div class="field-span player-form-section-heading" role="heading" aria-level="3"><span>05</span><div><strong>สุขภาพและข้อควรระวัง</strong><small>ระบุเฉพาะข้อมูลที่ทีมฝึกสอนจำเป็นต้องทราบ</small></div></div>`
  }:{};
  if(route==="fitness"&&!record){
    form.dataset.fitnessBatch="true";
    $("#record-dialog").classList.add("fitness-batch-dialog");
    const date=defaults.date||todayISO();
    const playerId=defaults.playerId||"";
    const catalog=Array.isArray(data.preferences?.fitnessTestCatalog)?data.preferences.fitnessTestCatalog:[];
    const testSets=Array.isArray(data.preferences?.fitnessTestSets)?data.preferences.fitnessTestSets:[];
    const selectedTestSet=testSets.find((item)=>String(item.id)===String(defaults.fitnessTestSetId||""));
    const initialTests=selectedTestSet?.tests?.length?selectedTestSet.tests:[""];
    const datalist=catalog.length
      ?`<datalist id="record-fitness-test-options">${catalog.map((item)=>`<option value="${escapeHTML(item.name)}"></option>`).join("")}</datalist>`
      :"";
    const testSetPicker=testSets.length
      ?`<div class="fitness-test-set-picker field-span"><label class="field">ชุดทดสอบประจำ<select name="testSetId"><option value="">เลือกเอง / ไม่ใช้ชุดประจำ</option>${testSets.map((item)=>`<option value="${escapeHTML(item.id)}" ${item.id===selectedTestSet?.id?"selected":""}>${escapeHTML(item.name)} · ทุก ${item.intervalDays} วัน</option>`).join("")}</select></label><button type="button" class="fitness-test-set-load" data-action="fitness-test-apply-set">โหลดรายการในชุด</button></div>`
      :"";
    form.dataset.appliedFitnessTestSetId=String(selectedTestSet?.id||"");
    form.innerHTML=`<label class="field">วันที่ทดสอบ<input name="date" type="date" value="${escapeHTML(date)}" required></label>
      <label class="field">นักเตะ<select name="playerId" required><option value="">เลือกนักเตะ</option>${renderCategorySelect({optionsFrom:"players"},playerId)}</select></label>
      <section class="fitness-test-entry-section field-span"><div class="fitness-test-entry-heading"><strong>รายการทดสอบ</strong><small>กรอกหลายรายการได้ในครั้งเดียว</small></div>
        ${testSetPicker}<div class="fitness-test-entry-list" id="fitness-test-entry-list">${initialTests.map((test,index)=>{const catalogItem=catalog.find((item)=>item.name.toLocaleLowerCase()===test.toLocaleLowerCase());return fitnessTestEntryMarkup(test,catalogItem?.unit||"",initialTests.length===1);}).join("")}</div>
        <button type="button" class="fitness-test-entry-add" data-action="fitness-test-add-entry">＋ เพิ่มรายการทดสอบ</button>${datalist}
      </section>
      <label class="field field-span">หมายเหตุ (ใช้กับทุกรายการ)<textarea name="note" maxlength="1000"></textarea></label>
      <div class="form-actions"><button type="button" class="button button-secondary" data-close-dialog>ยกเลิก</button><button type="submit" class="button button-primary">บันทึก</button></div>`;
    $("#record-dialog").showModal();
    refreshPlayerPhotos();
    return;
  }
  form.innerHTML=`${route==="players"?`<section class="field field-span player-id-card-field" aria-labelledby="player-id-card-title">
      <header class="player-id-card-heading">
        <span class="player-id-card-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="3"></rect><circle cx="8.5" cy="11" r="2"></circle><path d="M5.5 16c.7-1.6 1.7-2.4 3-2.4s2.3.8 3 2.4M14 10h4M14 14h4"></path></svg></span>
        <div class="player-id-card-title">
          <span class="player-id-card-eyebrow">SMART PLAYER INTAKE</span>
          <strong id="player-id-card-title">กรอกข้อมูลจากบัตรประชาชน</strong>
          <small>อ่านภาพด้วย Gemini API เท่านั้นเมื่อยินยอม · โปรดเทียบข้อมูลกับบัตรจริงก่อนบันทึก</small>
        </div>
        <span class="player-id-card-privacy"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2"></rect><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v2"></path></svg>เลือกใช้ AI ได้</span>
      </header>
      <div class="player-id-card-main">
        <div class="player-id-card-guidance">
          <strong>ระบบตรวจซ้ำข้อมูลสำคัญก่อนกรอก</strong>
          <div class="player-id-card-chips"><span>คำนำหน้า/ชื่อ</span><span>นามสกุล</span><span>วันเกิดและอายุ</span><span>เลขบัตร</span><span>ที่อยู่</span></div>
          <small>วางบัตรให้ตรง ถ่ายให้เห็นครบทุกขอบ และมีแสงสว่างเพียงพอ</small>
          <label class="player-id-card-cloud-consent">
            <input type="checkbox" data-player-id-card-cloud-consent>
            <span><strong>ส่งภาพนี้ไป Gemini API (Google)</strong><small>ต้องติ๊กก่อนเลือกรูปจึงจะเริ่มอ่าน · อาจมีค่าใช้บริการหรือข้อจำกัดโควตา · ไม่ติ๊กภาพจะไม่ถูกส่งและไม่มีการอ่านอัตโนมัติ</small></span>
          </label>
        </div>
        <button type="button" class="button player-id-card-button" data-action="open-id-card-picker" aria-controls="player-id-card-file">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 8.5h3l1.5-2h7L17 8.5h3a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1Z"></path><circle cx="12" cy="13" r="3.2"></circle></svg>
          <span>ถ่ายภาพ / เลือกรูปบัตร</span>
          <small>เริ่มอ่านข้อมูลอัตโนมัติ</small>
        </button>
        <input id="player-id-card-file" class="photo-picker-input" type="file" accept="image/*" capture="environment">
      </div>
      <div class="player-id-card-privacy-note">
        <span><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3 19 6v5c0 4.7-2.8 8-7 10-4.2-2-7-5.3-7-10V6l7-3Z"></path><path d="m9 12 2 2 4-4"></path></svg>ส่งรูปเฉพาะเมื่อยินยอม</span>
        <small>เมื่อยินยอม รูปจะถูกส่งไป Gemini API ของ Google ซึ่งเป็นวิธีอ่านภาพเพียงวิธีเดียว · แอปไม่บันทึกรูปจากขั้นตอนนี้ · ข้อมูลนักเตะบันทึกเมื่อกดบันทึก</small>
      </div>
      <span class="player-id-card-status" data-player-id-card-status data-state="idle" role="status" aria-live="polite">ติ๊กยินยอมก่อนเลือกรูปเพื่ออ่านด้วย Gemini API</span>
      <details class="player-id-card-debug" data-player-id-card-debug hidden>
        <summary>ดูข้อความที่ Gemini อ่านได้ (อาจมีข้อมูลส่วนบุคคล)</summary>
        <small>แสดงชั่วคราวในอุปกรณ์นี้เท่านั้น ไม่บันทึก และล้างเมื่อปิดฟอร์ม</small>
        <pre data-player-id-card-ocr-text></pre>
      </details>
    </section>`:""}${config.fields.map((field)=>{
    const [key,label,type,required=false,options={}] = field;
    const sectionHeading=playerSectionHeaders[key]||"";
    const fieldLabel=route==="players"
      ?`<span class="player-form-label-text">${escapeHTML(label)}${required?`<span class="player-form-required" aria-hidden="true">จำเป็น</span>`:""}</span>`
      :escapeHTML(label);
    const restFieldClass=route==="players"&&["restReason","restSince"].includes(key)?"player-rest-field":"";
    let value=record?.[key] ?? existingDailyScore?.[key] ?? defaults[key] ?? (type==="date" && ["date","joined","dueDate"].includes(key) && !(route==="payroll"&&key==="date") ? todayISO() : options.default ?? "");
    if(route==="payroll"&&record){
      const legacyPeriod=String(record.period||record.month||"");
      const legacyMonth=/^(\d{4})-(\d{2})$/.exec(legacyPeriod);
      if(legacyMonth&&key==="payCycle"&&!value)value="รายเดือน";
      if(legacyMonth&&key==="periodStart"&&!value)value=`${legacyPeriod}-01`;
      if(legacyMonth&&key==="periodEnd"&&!value){
        const lastDay=new Date(Number(legacyMonth[1]),Number(legacyMonth[2]),0).getDate();
        value=`${legacyPeriod}-${String(lastDay).padStart(2,"0")}`;
      }
    }
    if(route==="players"&&key==="name"&&record?.surname){
      const suffix=` ${String(record.surname).trim()}`;
      if(String(value).endsWith(suffix))value=String(value).slice(0,-suffix.length);
    }
    if(route==="matches"&&key==="homeScore"&&record?.homeScore==null)value=legacyScore?.[1]||"";
    if(route==="matches"&&key==="awayScore"&&record?.awayScore==null)value=legacyScore?.[2]||"";
    if(route==="matches"&&key==="players"&&record?.players==null)value=[];
    if(type==="multiselect"){
      const entries=Array.isArray(value)?value:String(value||"").split(/[,،\n]/).map((item)=>item.trim()).filter(Boolean);
      value=entries.map((entry)=>data.players.find((player)=>player.id===entry||player.name===entry||player.nickname===entry)?.id).filter(Boolean);
    }
    const span=type==="textarea"?"field-span":"";
    if(type==="select"&&options.optionsFrom==="groups"&&!collectionForOption(options).length){
      const fieldId=`record-${route}-${key}`;
      return `${sectionHeading}<div class="field ${span}"><label for="${fieldId}">${fieldLabel}</label>
        <select id="${fieldId}" name="${key}" ${required?"required":""}><option value="">ยังไม่มีรุ่น / กลุ่ม</option></select>
        <small class="field-hint">สร้างรุ่น / กลุ่มของอคาเดมีก่อนเลือกในฟอร์มนี้</small>
        <button type="button" class="button button-secondary button-small field-option-action" data-action="manage-groups">สร้างรุ่น / กลุ่ม</button>
      </div>`;
    }
    if(type==="select"){
      return `${sectionHeading}<label class="field ${span} ${restFieldClass}">${fieldLabel}<select name="${key}" ${required?"required":""}><option value="">เลือก${escapeHTML(label)}</option>${renderCategorySelect(options,value)}</select></label>`;
    }
    if(type==="multiselect"){
      return `${sectionHeading}<label class="field field-span">${fieldLabel}<select name="${key}" multiple ${required?"required":""}>${renderCategorySelect(options,value)}</select><small class="field-hint">กด Ctrl หรือ Command ค้างไว้เพื่อเลือกหลายคน</small></label>`;
    }
    if(type==="textarea"){
      return `${sectionHeading}<label class="field ${span}">${fieldLabel}<textarea name="${key}" ${required?"required":""} maxlength="1000" placeholder="${escapeHTML(options.placeholder||"")}">${escapeHTML(value)}</textarea></label>`;
    }
    const step=options.step?`step="${options.step}"`:"";
    const min=options.min!==undefined?`min="${options.min}"`:"";
    const max=options.max!==undefined?`max="${options.max}"`:"";
    const maxlength=["text","email","tel"].includes(type)?`maxlength="${options.maxlength??(type==="text"?150:254)}"`:"";
    const inputmode=options.inputmode?`inputmode="${escapeHTML(options.inputmode)}"`:"";
    const pattern=options.pattern?`pattern="${escapeHTML(options.pattern)}"`:"";
    const datalistId=`record-${route}-${key}-options`;
    const datalistItems=options.datalistFrom==="fitnessTestCatalog"&&Array.isArray(data.preferences?.fitnessTestCatalog)
      ?data.preferences.fitnessTestCatalog
      :[];
    const listAttribute=datalistItems.length?`list="${datalistId}"`:"";
    const datalist=datalistItems.length
      ?`<datalist id="${datalistId}">${datalistItems.map((item)=>`<option value="${escapeHTML(item.name)}"></option>`).join("")}</datalist>`
      :"";
    const hint=options.hint?`<small class="field-hint">${escapeHTML(options.hint)}</small>`:"";
    return `${sectionHeading}<label class="field ${restFieldClass}">${fieldLabel}<input name="${key}" type="${type}" value="${escapeHTML(value)}" ${required?"required":""} ${step} ${min} ${max} ${maxlength} ${inputmode} ${pattern} ${listAttribute} placeholder="${escapeHTML(options.placeholder||"")}"></label>${datalist}${hint}`;
  }).join("")}
    ${route==="players"?`<div class="field-span player-form-section-heading" role="heading" aria-level="3"><span>06</span><div><strong>รูปนักเตะ</strong><small>เพิ่มรูปโปรไฟล์เพื่อช่วยให้ทีมงานค้นหาได้ง่าย</small></div></div><div class="field field-span player-photo-field"><span>รูปนักเตะ</span><div class="player-photo-editor">${record?renderPlayerAvatar(record,"person-avatar player-photo-preview"):`<span class="person-avatar player-photo-preview" aria-hidden="true">?</span>`}<button type="button" class="button button-secondary button-small photo-picker-button" data-action="open-photo-picker" aria-controls="player-photo-file">เลือกรูป</button><input id="player-photo-file" class="photo-picker-input" name="photoFile" type="file" accept="image/jpeg,image/png,image/webp">${record?.photoPath?`<label class="player-photo-remove"><input name="removePhoto" type="checkbox"> ลบรูปปัจจุบัน</label>`:""}</div><small class="field-hint">รูปเป็นส่วนตัวสำหรับทีมงานที่เข้าสู่ระบบเท่านั้น · JPG, PNG หรือ WebP · ไม่เกิน 5 MB</small><span class="player-photo-filename" data-player-photo-filename>ยังไม่ได้เลือกไฟล์</span></div>`:""}
    ${route==="payroll"?`<div class="field field-span payroll-slip-field"><span>สลิปการโอน (รูปภาพ)</span><input id="payroll-slip-file" name="slipFile" type="file" accept="image/jpeg,image/png,image/webp"><small class="field-hint">เก็บในพื้นที่ส่วนตัวของอคาเดมี · JPG, PNG หรือ WebP · ไม่เกิน 5 MB</small><span data-payroll-slip-filename>${record?.slipPath?"มีสลิปบันทึกไว้แล้ว":"ยังไม่ได้เลือกไฟล์"}</span>${record?.slipPath?`<button type="button" class="button button-secondary button-small" data-action="payroll-slip-open" data-slip-path="${escapeHTML(record.slipPath)}">ดูสลิปเดิม</button><label class="player-photo-remove"><input name="removeSlip" type="checkbox"> ลบสลิปเดิม</label>`:""}</div>`:""}
    <div class="form-actions"><button type="button" class="button button-secondary" data-close-dialog>ยกเลิก</button><button type="submit" class="button button-primary">บันทึก</button></div>`;
  if(route==="players")syncPlayerRestFields(form);
  $("#record-dialog").showModal();
  refreshPlayerPhotos();
}

async function submitFitnessTestBatch(form) {
  if (!canEditAcademy()) {
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  if (form.dataset.saving === "true") return;
  const values = new FormData(form);
  const date = String(values.get("date") || "").trim();
  const playerId = String(values.get("playerId") || "").trim();
  const tests = values.getAll("test").map((value) => String(value || "").trim());
  const results = values.getAll("result").map((value) => String(value || "").trim());
  const units = values.getAll("unit").map((value) => String(value || "").trim());
  const note = String(values.get("note") || "").trim();
  const selectedTestSetId = String(values.get("testSetId") || "").trim();
  const testSetId = selectedTestSetId
    && selectedTestSetId === String(form.dataset.appliedFitnessTestSetId || "")
    ? selectedTestSetId
    : "";
  const previousSets = data.preferences.fitnessTestSets;
  const testSets = Array.isArray(previousSets) ? previousSets : [];
  const selectedSet = testSetId ? testSets.find((item) => String(item.id) === testSetId) : null;
  if (testSetId && !selectedSet) {
    showToast("ไม่พบชุดทดสอบที่เลือก กรุณาโหลดรายการใหม่");
    return;
  }
  if (testSetId && fitnessTestSetSavePending) {
    showToast("กำลังบันทึกชุดทดสอบ กรุณารอสักครู่");
    return;
  }
  if (!date || !data.players.some((player) => String(player.id) === playerId)) {
    showToast("เลือกวันที่และนักเตะก่อนบันทึก");
    return;
  }
  if (!tests.length || tests.length !== results.length || tests.some((test, index) => (
    !test || results[index] === "" || !Number.isFinite(Number(results[index]))
  ))) {
    showToast("กรอกรายการทดสอบและผลให้ครบทุกแถว");
    return;
  }
  const uniqueNames = new Set(tests.map((test) => test.toLocaleLowerCase()));
  if (uniqueNames.size !== tests.length) {
    showToast("มีรายการทดสอบซ้ำในแบบฟอร์ม");
    return;
  }
  const catalog = Array.isArray(data.preferences?.fitnessTestCatalog) ? data.preferences.fitnessTestCatalog : [];
  const records = tests.map((test, index) => {
    const catalogItem = catalog.find((item) => String(item.name).toLocaleLowerCase() === test.toLocaleLowerCase());
    return {
      id: createId(),
      date,
      playerId,
      test,
      result: Number(results[index]),
      unit: units[index] || catalogItem?.unit || "",
      note
    };
  });
  const previousTests = data.fitnessTests;
  data.fitnessTests = [...records, ...previousTests];
  if (selectedSet) {
    data.preferences.fitnessTestSets = testSets.map((item) => (
      String(item.id) === testSetId ? { ...item, lastUsedDate: date } : item
    ));
  }
  const submitButton = form.querySelector('[type="submit"]');
  form.dataset.saving = "true";
  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "กำลังบันทึก...";
  }
  let saved = false;
  try {
    saved = await saveData(`บันทึกผลทดสอบ ${records.length} รายการแล้ว`);
  } catch (error) {
    data.fitnessTests = previousTests;
    if (selectedSet) data.preferences.fitnessTestSets = previousSets;
    console.error("Could not save multiple fitness test results.", error);
    showToast(error.message || "บันทึกผลทดสอบไม่สำเร็จ");
    return;
  } finally {
    form.dataset.saving = "";
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "บันทึก";
    }
  }
  if (!saved) {
    data.fitnessTests = previousTests;
    if (selectedSet) data.preferences.fitnessTestSets = previousSets;
    return;
  }
  $("#record-dialog").close();
  renderPage();
}

async function saveFitnessTestSet(form) {
  if (!canEditAcademy()) {
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  if (form.dataset.saving === "true" || fitnessTestSetSavePending || fitnessTestCatalogSavePending) {
    showToast("กำลังบันทึกชุดทดสอบ กรุณารอสักครู่");
    return;
  }
  const values = new FormData(form);
  const id = String(values.get("id") || "").trim();
  const name = String(values.get("name") || "").trim();
  const tests = [...new Set(values.getAll("tests").map((value) => String(value || "").trim()).filter(Boolean))];
  const intervalDays = Number(values.get("intervalDays"));
  const sets = Array.isArray(data.preferences.fitnessTestSets) ? data.preferences.fitnessTestSets : [];
  const existing = id ? sets.find((item) => String(item.id) === id) : null;
  if (id && !existing) {
    showToast("ไม่พบชุดทดสอบที่ต้องการแก้ไข");
    return;
  }
  if (!name) {
    showToast("กรุณากรอกชื่อชุดทดสอบ");
    return;
  }
  if (name.length > 60) {
    showToast("ชื่อชุดทดสอบต้องไม่เกิน 60 ตัวอักษร");
    return;
  }
  if (!tests.length) {
    showToast("เลือกรายการทดสอบในชุดอย่างน้อย 1 รายการ");
    return;
  }
  if (!Number.isInteger(intervalDays) || intervalDays < 1 || intervalDays > 3650) {
    showToast("กำหนดรอบทดสอบเป็นจำนวนวันตั้งแต่ 1 ถึง 3650 วัน");
    return;
  }
  if (sets.some((item) => String(item.id) !== id && String(item.name).toLocaleLowerCase() === name.toLocaleLowerCase())) {
    showToast("มีชื่อชุดทดสอบนี้อยู่แล้ว");
    return;
  }
  const catalogNames = new Set((Array.isArray(data.preferences.fitnessTestCatalog) ? data.preferences.fitnessTestCatalog : [])
    .map((item) => String(item.name).toLocaleLowerCase()));
  const allowedExistingNames = new Set(existing?.tests.map((test) => test.toLocaleLowerCase()) || []);
  if (tests.some((test) => !catalogNames.has(test.toLocaleLowerCase()) && !allowedExistingNames.has(test.toLocaleLowerCase()))) {
    showToast("มีรายการทดสอบที่ไม่อยู่ในรายการประจำ");
    return;
  }
  const previousSets = data.preferences.fitnessTestSets;
  const nextSet = {
    id: existing?.id || createId(),
    name,
    tests,
    intervalDays,
    createdDate: existing?.createdDate || todayISO(),
    lastUsedDate: existing?.lastUsedDate || ""
  };
  data.preferences.fitnessTestSets = existing
    ? sets.map((item) => String(item.id) === id ? nextSet : item)
    : [...sets, nextSet];
  const submitButton = form.querySelector('[type="submit"]');
  fitnessTestSetSavePending = true;
  form.dataset.saving = "true";
  if (submitButton) submitButton.disabled = true;
  let saved = false;
  try {
    saved = await saveData("บันทึกชุดทดสอบประจำแล้ว");
  } catch (error) {
    data.preferences.fitnessTestSets = previousSets;
    console.error("Could not save the fitness test set.", error);
    showToast(error.message || "บันทึกชุดทดสอบไม่สำเร็จ");
    return;
  } finally {
    fitnessTestSetSavePending = false;
    form.dataset.saving = "";
    if (submitButton) submitButton.disabled = false;
  }
  if (!saved) {
    data.preferences.fitnessTestSets = previousSets;
    return;
  }
  fitnessTestSetEditing = "";
  fitnessTestSetManagerOpen = true;
  renderPage();
}

async function removeFitnessTestSet(testSetId) {
  if (!canEditAcademy()) {
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  if (fitnessTestSetSavePending || fitnessTestCatalogSavePending) {
    showToast("กำลังบันทึกชุดทดสอบ กรุณารอสักครู่");
    return;
  }
  const sets = Array.isArray(data.preferences.fitnessTestSets) ? data.preferences.fitnessTestSets : [];
  const target = sets.find((item) => String(item.id) === String(testSetId));
  if (!target) {
    showToast("ไม่พบชุดทดสอบที่ต้องการลบ");
    return;
  }
  if (!confirm(`ลบชุดทดสอบ “${target.name}” ใช่หรือไม่?`)) return;
  const previousSets = data.preferences.fitnessTestSets;
  data.preferences.fitnessTestSets = sets.filter((item) => String(item.id) !== String(testSetId));
  fitnessTestSetSavePending = true;
  let saved = false;
  try {
    saved = await saveData("ลบชุดทดสอบประจำแล้ว");
  } catch (error) {
    data.preferences.fitnessTestSets = previousSets;
    console.error("Could not delete the fitness test set.", error);
    showToast(error.message || "ลบชุดทดสอบไม่สำเร็จ");
    return;
  } finally {
    fitnessTestSetSavePending = false;
  }
  if (!saved) {
    data.preferences.fitnessTestSets = previousSets;
    return;
  }
  if (String(fitnessTestSetEditing) === String(testSetId)) fitnessTestSetEditing = "";
  renderPage();
}

async function saveFitnessTestCatalog(form) {
  if (!canEditAcademy()) {
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  if (form.dataset.saving === "true" || fitnessTestCatalogSavePending) {
    showToast("กำลังบันทึกรายการทดสอบ กรุณารอสักครู่");
    return;
  }
  const values = new FormData(form);
  const name = String(values.get("name") || "").trim();
  const unit = String(values.get("unit") || "").trim();
  const category = String(values.get("category") || "");
  if (!name || name.length > 80 || unit.length > 40 || !getFitnessTestCategories().includes(category)) {
    showToast("กรุณาตรวจสอบชื่อรายการ หน่วย และหมวดหมู่");
    return;
  }
  const previousCatalog = Array.isArray(data.preferences.fitnessTestCatalog)
    ? data.preferences.fitnessTestCatalog
    : [];
  if (previousCatalog.some((item) => String(item.name).trim().toLocaleLowerCase() === name.toLocaleLowerCase())) {
    showToast("มีรายการทดสอบชื่อนี้อยู่แล้ว");
    return;
  }
  const submitButton = form.querySelector('[type="submit"]');
  fitnessTestCatalogSavePending = true;
  form.dataset.saving = "true";
  if (submitButton) submitButton.disabled = true;
  data.preferences.fitnessTestCatalog = [...previousCatalog, { id: createId(), name, unit, category }];
  const saved = await saveData("บันทึกรายการทดสอบใน Supabase แล้ว");
  if (!saved) {
    data.preferences.fitnessTestCatalog = previousCatalog;
    fitnessTestCatalogSavePending = false;
    form.dataset.saving = "";
    if (submitButton) submitButton.disabled = false;
    return;
  }
  fitnessTestCatalogSavePending = false;
  renderPage();
}

async function saveDevelopmentDimension(form) {
  if(!canEditAcademy()){
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  if(developmentDimensionSavePending||form.dataset.saving==="true"){
    showToast("กำลังบันทึกมิติประเมิน กรุณารอสักครู่");
    return;
  }
  const label=String(form.querySelector('[name="dimensionName"]')?.value||"").trim();
  const key=String(form.dataset.dimensionKey||"");
  const skillsEditor=form.querySelector("[data-development-skill-list]");
  const skillsInputs=form.querySelectorAll('[name="dimensionSkill"]');
  if(!label||label.length>40){
    showToast("กรุณาระบุชื่อมิติไม่เกิน 40 ตัวอักษร");
    return;
  }
  const dimensions=getDevelopmentDimensions();
  const editing=key!=="__new__";
  const current=editing?dimensions.find((dimension)=>dimension.key===key):null;
  if(editing&&!current){
    showToast("ไม่พบมิติที่ต้องการแก้ไข");
    return;
  }
  if(dimensions.some((dimension)=>dimension.key!==key&&dimension.label.toLocaleLowerCase()===label.toLocaleLowerCase())){
    showToast("มีมิตินี้อยู่แล้ว");
    return;
  }
  const skillNames=skillsEditor
    ?[...skillsInputs].map((input)=>String(input.value||"").trim()).filter(Boolean)
    :(current?.skills||[]).map((skill)=>skill.name);
  if(!skillNames.length){
    if(editing){
      showToast("กรุณาระบุหัวข้อประเมินอย่างน้อย 1 รายการ");
      return;
    }
    skillNames.push(label);
  }
  if(skillNames.length>20||skillNames.some((name)=>name.length>80)){
    showToast("หัวข้อประเมินต้องไม่เกิน 20 รายการ และแต่ละรายการไม่เกิน 80 ตัวอักษร");
    return;
  }
  if(new Set(skillNames.map((name)=>name.toLocaleLowerCase())).size!==skillNames.length){
    showToast("มีหัวข้อประเมินซ้ำกัน");
    return;
  }
  const previous=data.preferences.developmentDimensions;
  const previousMetricFilter=developmentMetricFilter;
  const previousMetricLabel=developmentMetricLabel;
  const previousAssessmentNote=developmentAssessmentNote;
  const next=dimensions.map((dimension)=>({...dimension,skills:dimension.skills.map((skill)=>({...skill}))}));
  if(current){
    const updated=next.find((dimension)=>dimension.key===key);
    const previousLabel=updated.label;
    const unchangedSingleDefault=updated.skills.length===1
      &&updated.skills[0].name===previousLabel
      &&skillNames.length===1
      &&skillNames[0]===previousLabel;
    const finalSkillNames=unchangedSingleDefault&&label!==previousLabel?[label]:skillNames;
    const previousSkills=new Map(updated.skills.map((skill)=>[skill.name.toLocaleLowerCase(),skill.description]));
    updated.label=label;
    updated.skills=finalSkillNames.map((name)=>({
      name,
      description:previousSkills.get(name.toLocaleLowerCase())||"ยังไม่มีข้อมูลรอบก่อน"
    }));
    if(developmentMetricFilter===key&&!updated.skills.some((skill)=>skill.name===developmentMetricLabel)){
      developmentMetricLabel=updated.skills[0]?.name||"";
      const selectedRecord=data.developments.find((item)=>String(item.playerId)===String(developmentPlayerFilter)&&item.category===developmentMetricLabel);
      developmentAssessmentNote=String(selectedRecord?.note||selectedRecord?.goal||"");
    }
  }else{
    const dimensionKey=`custom-${createId()}`;
    next.push({key:dimensionKey,label,icon:"✦",skills:skillNames.map((name)=>({name,description:"ยังไม่มีข้อมูลรอบก่อน"}))});
    developmentMetricFilter=dimensionKey;
    developmentMetricLabel=skillNames[0];
  }
  developmentDimensionSavePending=true;
  form.dataset.saving="true";
  let saved=false;
  try{
    data.preferences.developmentDimensions=next;
    saved=await saveData(editing?"แก้ไขมิติประเมินแล้ว":"เพิ่มมิติประเมินแล้ว");
  }catch(error){
    console.error("Could not save the development dimension.",error);
    showToast(error.message||"บันทึกมิติประเมินไม่สำเร็จ");
  }finally{
    developmentDimensionSavePending=false;
    form.dataset.saving="";
  }
  if(!saved){
    data.preferences.developmentDimensions=previous;
    developmentMetricFilter=previousMetricFilter;
    developmentMetricLabel=previousMetricLabel;
    developmentAssessmentNote=previousAssessmentNote;
    return;
  }
  developmentDimensionEditingKey="";
  developmentDimensionManagerOpen=true;
  renderPage();
}

async function deleteDevelopmentDimension(key) {
  if(!canEditAcademy()){
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  if(developmentDimensionSavePending){
    showToast("กำลังบันทึกมิติประเมิน กรุณารอสักครู่");
    return;
  }
  const dimensions=getDevelopmentDimensions();
  const dimension=dimensions.find((item)=>item.key===key);
  if(!dimension){
    showToast("ไม่พบมิติที่ต้องการลบ");
    return;
  }
  if(!confirm(`ลบมิติ “${dimension.label}” ออกจากรายการประเมินหรือไม่? ประวัติคะแนนเดิมจะยังถูกเก็บไว้`))return;
  const previous=data.preferences.developmentDimensions;
  const previousMetricFilter=developmentMetricFilter;
  const previousMetricLabel=developmentMetricLabel;
  const previousAssessmentNote=developmentAssessmentNote;
  const next=dimensions.filter((item)=>item.key!==key);
  data.preferences.developmentDimensions=next;
  if(developmentMetricFilter===key){
    developmentMetricFilter=next[0]?.key||"";
    developmentMetricLabel=next[0]?.skills[0]?.name||"";
    developmentAssessmentNote="";
  }
  developmentDimensionSavePending=true;
  let saved=false;
  try{
    saved=await saveData("ลบมิติประเมินแล้ว · ประวัติคะแนนเดิมยังอยู่");
  }catch(error){
    data.preferences.developmentDimensions=previous;
    console.error("Could not delete the development dimension.",error);
    showToast(error.message||"ลบมิติประเมินไม่สำเร็จ");
  }finally{
    developmentDimensionSavePending=false;
  }
  if(!saved){
    data.preferences.developmentDimensions=previous;
    developmentMetricFilter=previousMetricFilter;
    developmentMetricLabel=previousMetricLabel;
    developmentAssessmentNote=previousAssessmentNote;
    renderPage();
    return;
  }
  renderPage();
}

async function saveDevelopmentPlan(form) {
  if(!canEditAcademy()){
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  if(developmentPlanSavePending||form.dataset.saving==="true"){
    showToast("กำลังบันทึกแผนพัฒนา กรุณารอสักครู่");
    return;
  }
  const playerId=String(form.dataset.playerId||"");
  const dimensionKey=String(form.dataset.dimensionKey||"");
  const category=String(form.dataset.category||"").trim();
  const durationMonths=Number(form.dataset.durationMonths);
  const dimension=getDevelopmentDimensions().find((item)=>item.key===dimensionKey);
  if(!data.players.some((player)=>String(player.id)===playerId)||!dimension?.skills.some((skill)=>skill.name===category)){
    showToast("กรุณาเลือกหัวข้อที่ต้องการพัฒนาจากผลประเมิน");
    return;
  }
  if(![2,6,12].includes(durationMonths)){
    showToast("กรุณาเลือกระยะเวลาของแผนพัฒนา");
    return;
  }
  const milestones=[...form.querySelectorAll("[data-development-plan-milestone]")]
    .map((input)=>String(input.value||"").trim())
    .filter(Boolean);
  if(milestones.length>10||milestones.some((milestone)=>milestone.length>120)){
    showToast("เป้าหมายย่อยต้องไม่เกิน 10 รายการ และแต่ละรายการไม่เกิน 120 ตัวอักษร");
    return;
  }
  const drills=String(form.querySelector("[data-development-plan-drills]")?.value||"").trim();
  if(drills.length>2000){
    showToast("รายละเอียดแบบฝึกต้องไม่เกิน 2,000 ตัวอักษร");
    return;
  }
  const previous=data.preferences.developmentPlans;
  const plans=Array.isArray(previous)?previous:[];
  const existing=plans.find((plan)=>String(plan.playerId)===playerId);
  const plan={
    id:String(existing?.id||createId()),
    playerId,
    dimensionKey,
    category,
    durationMonths,
    milestones,
    drills,
    updatedAt:todayISO()
  };
  developmentPlanSavePending=true;
  form.dataset.saving="true";
  let saved=false;
  try{
    data.preferences.developmentPlans=[...plans.filter((item)=>String(item.playerId)!==playerId),plan];
    saved=await saveData("บันทึกแผนพัฒนา IDP แล้ว");
  }catch(error){
    data.preferences.developmentPlans=previous;
    console.error("Could not save the development plan.",error);
    showToast(error.message||"บันทึกแผนพัฒนาไม่สำเร็จ");
  }finally{
    developmentPlanSavePending=false;
    form.dataset.saving="";
  }
  if(!saved){
    data.preferences.developmentPlans=previous;
    return;
  }
  developmentPlanDraft={...plan,milestones:[...milestones]};
  renderPage();
}

async function deleteLatestDevelopmentAssessment(playerId) {
  if(!canEditAcademy()){
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  const playerRecords=data.developments.filter((item)=>String(item.playerId)===String(playerId)&&item.date);
  const latestAssessment=playerRecords.reduce((latest,item)=>{
    return !latest||String(item.date)>=String(latest.date)?item:latest;
  },null);
  if(!latestAssessment){
    showToast("ยังไม่มีผลประเมินให้ลบ");
    return;
  }
  const player=data.players.find((item)=>String(item.id)===String(playerId));
  if(!confirm(`ลบผลประเมินล่าสุด “${latestAssessment.category||"ไม่ระบุหัวข้อ"}” ของ ${player?.nickname||player?.name||"นักเตะ"} วันที่ ${formatDate(latestAssessment.date)} หรือไม่? การดำเนินการนี้จะไม่ลบแผนพัฒนา`))return;
  const previous=data.developments;
  data.developments=data.developments.filter((item)=>!(String(item.playerId)===String(playerId)&&String(item.id)===String(latestAssessment.id)));
  let saved=false;
  try{
    saved=await saveData("ลบผลประเมินรอบล่าสุดแล้ว");
  }catch(error){
    data.developments=previous;
    console.error("Could not delete the latest development assessment round.",error);
    showToast(error.message||"ลบผลประเมินไม่สำเร็จ");
  }
  if(!saved){
    data.developments=previous;
    renderPage();
    return;
  }
  renderPage();
}

function getDevelopmentRoundRecordsByKey(playerId,roundKey) {
  const key=String(roundKey||"");
  if(key.startsWith("id:")){
    const roundId=key.slice(3);
    return data.developments.filter((item)=>String(item.playerId)===String(playerId)&&String(item.roundId||"")===roundId);
  }
  if(key.startsWith("date:")){
    const date=key.slice(5);
    return data.developments.filter((item)=>String(item.playerId)===String(playerId)&&!item.roundId&&String(item.date)===date);
  }
  return [];
}

function openDevelopmentRoundEditor(playerId,roundKey) {
  if(!canEditAcademy()){
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  const roundRecords=getDevelopmentRoundRecordsByKey(playerId,roundKey)
    .slice()
    .sort((a,b)=>String(a.category||"").localeCompare(String(b.category||""),"th"));
  if(!roundRecords.length){
    showToast("ไม่พบผลประเมินในรอบที่เลือก");
    return;
  }
  const roundDate=String(roundRecords[0].date||"");
  const roundRatings=roundRecords.map((record)=>Number(record.rating)).filter((rating)=>Number.isFinite(rating)&&rating>=1&&rating<=5);
  const roundAverage=roundRatings.length?roundRatings.reduce((sum,rating)=>sum+rating,0)/roundRatings.length:0;
  let dialog=$("#development-round-edit-dialog");
  if(!dialog){
    dialog=document.createElement("dialog");
    dialog.id="development-round-edit-dialog";
    dialog.className="development-round-edit-dialog";
    dialog.setAttribute("aria-label","แก้คะแนนผลประเมินรายรอบ");
    dialog.addEventListener("click",(event)=>{
      if(event.target===dialog)dialog.close();
    });
    document.body.append(dialog);
  }
  const player=data.players.find((item)=>String(item.id)===String(playerId));
  dialog.innerHTML=`<form id="development-round-edit-form" data-player-id="${escapeHTML(playerId)}" data-round-key="${escapeHTML(roundKey)}">
    <header class="development-round-edit-header">
      <div class="development-round-edit-heading">
        <span class="development-round-edit-mark" aria-hidden="true">✦</span>
        <span><small>PLAYER DEVELOPMENT · แก้ไขผลประเมิน</small><h2>รอบประเมิน · ${escapeHTML(formatDate(roundDate))}</h2><p>${escapeHTML(player?.nickname||player?.name||"นักเตะ")}</p></span>
      </div>
      <button type="button" class="development-round-dialog-close" data-action="development-round-edit-close" aria-label="ปิด">×</button>
    </header>
    <section class="development-round-edit-summary" aria-label="สรุปรอบประเมิน">
      <span><small>รายการประเมิน</small><strong>${roundRecords.length} <i>หัวข้อ</i></strong></span>
      <span><small>คะแนนเฉลี่ยเดิม</small><strong>${roundAverage?roundAverage.toFixed(1):"—"} <i>/ 5</i></strong></span>
      <span><small>ระดับคะแนน</small><strong>1–5 <i>คะแนน</i></strong></span>
    </section>
    <p class="development-round-edit-hint">ปรับคะแนนแต่ละหัวข้อ แล้วตรวจสอบก่อนบันทึกการเปลี่ยนแปลง</p>
    <div class="development-round-edit-list" role="group" aria-label="คะแนนแต่ละหัวข้อ">${roundRecords.map((record,index)=>{
      const currentRating=Math.max(1,Math.min(5,Number(record.rating)||1));
      const category=String(record.category||"ไม่ระบุหัวข้อ");
      return `<div class="development-round-edit-row" role="group" aria-label="${escapeHTML(category)}">
      <span class="development-round-edit-index">${String(index+1).padStart(2,"0")}</span>
      <span class="development-round-edit-copy"><strong>${escapeHTML(record.category||"ไม่ระบุหัวข้อ")}</strong><small>${escapeHTML(record.note||record.goal||"คะแนนประเมินรายทักษะ")}</small></span>
      <span class="development-round-score-control">
        <span class="development-round-score-stars" role="group" aria-label="คะแนนดาวสำหรับ ${escapeHTML(category)}">${[1,2,3,4,5].map((rating)=>`<button type="button" class="development-round-score-star ${rating<=currentRating?"is-active":""}" aria-label="${rating} ดาว" aria-pressed="${currentRating===rating}" data-action="development-round-score-set" data-development-round-record-id="${escapeHTML(record.id)}" data-development-round-score="${rating}">★</button>`).join("")}</span>
        <span class="development-round-score-stepper">
          <button type="button" aria-label="ลดคะแนน ${escapeHTML(category)}" data-action="development-round-score-step" data-development-round-record-id="${escapeHTML(record.id)}" data-development-round-score-step="-1" ${currentRating<=1?"disabled":""}>−</button>
          <strong data-development-round-score-value="${escapeHTML(record.id)}">${currentRating} / 5</strong>
          <button type="button" aria-label="เพิ่มคะแนน ${escapeHTML(category)}" data-action="development-round-score-step" data-development-round-record-id="${escapeHTML(record.id)}" data-development-round-score-step="1" ${currentRating>=5?"disabled":""}>+</button>
        </span>
      </span>
      <input type="hidden" data-development-round-rating="${escapeHTML(record.id)}" value="${currentRating}">
    </div>`;
    }).join("")}</div>
    <footer class="development-round-edit-footer"><button type="button" class="button button-secondary" data-action="development-round-edit-close">ยกเลิก</button><button type="button" class="button button-primary" data-action="development-round-edit-save"><span aria-hidden="true">✓</span> บันทึกคะแนน</button></footer>
  </form>`;
  if(!dialog.open)dialog.showModal();
}

async function saveDevelopmentRoundScores(form) {
  if(!canEditAcademy()){
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  if(form.dataset.saving==="true")return;
  const playerId=String(form.dataset.playerId||"");
  const roundKey=String(form.dataset.roundKey||"");
  const roundRecords=getDevelopmentRoundRecordsByKey(playerId,roundKey);
  const inputs=[...form.querySelectorAll("[data-development-round-rating]")];
  if(!roundRecords.length||inputs.length!==roundRecords.length){
    showToast("ข้อมูลรอบประเมินเปลี่ยนแปลงแล้ว · ปิดหน้าต่างและเปิดรอบนี้อีกครั้ง");
    return;
  }
  const scores=new Map();
  for(const input of inputs){
    const recordId=String(input.dataset.developmentRoundRating||"");
    const rating=Number(input.value);
    if(!roundRecords.some((item)=>String(item.id)===recordId)||!Number.isInteger(rating)||rating<1||rating>5){
      showToast("กรุณาตรวจสอบคะแนนของทุกรายการ (1–5)");
      return;
    }
    scores.set(recordId,rating);
  }
  if(scores.size!==roundRecords.length){
    showToast("ข้อมูลคะแนนไม่ครบถ้วน · กรุณาปิดแล้วเปิดรอบนี้อีกครั้ง");
    return;
  }
  const previous=data.developments.map((item)=>({...item}));
  form.dataset.saving="true";
  const submitButton=form.querySelector('[data-action="development-round-edit-save"]');
  if(submitButton){submitButton.disabled=true;submitButton.textContent="กำลังบันทึก...";}
  let saved=false;
  try{
    const roundRecordIds=new Set(roundRecords.map((item)=>String(item.id)));
    data.developments.forEach((item)=>{
      const rating=scores.get(String(item.id));
      if(String(item.playerId)===playerId&&roundRecordIds.has(String(item.id))&&rating!==undefined)item.rating=rating;
    });
    saved=await saveData("บันทึกคะแนนรอบประเมินแล้ว");
  }catch(error){
    data.developments=previous;
    console.error("Could not save development round scores.",error);
    showToast(error.message||"บันทึกคะแนนไม่สำเร็จ");
  }
  if(!saved){
    data.developments=previous;
    form.dataset.saving="";
    if(submitButton){submitButton.disabled=false;submitButton.textContent="ลองบันทึกอีกครั้ง";}
    renderPage();
    return;
  }
  $("#development-round-edit-dialog")?.close();
  renderPage();
}

async function deleteDevelopmentRound(playerId,roundKey) {
  if(!canEditAcademy()){
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  const roundRecords=getDevelopmentRoundRecordsByKey(playerId,roundKey);
  if(!roundRecords.length){
    showToast("ไม่พบผลประเมินในรอบที่เลือก");
    return;
  }
  const roundDate=String(roundRecords[0].date||"");
  const player=data.players.find((item)=>String(item.id)===String(playerId));
  if(!confirm(`ลบผลประเมินรอบวันที่ ${formatDate(roundDate)} ของ ${player?.nickname||player?.name||"นักเตะ"} จำนวน ${roundRecords.length} หัวข้อหรือไม่? แผน IDP จะไม่ถูกลบ`))return;
  const previous=data.developments;
  const roundRecordIds=new Set(roundRecords.map((item)=>String(item.id)));
  data.developments=data.developments.filter((item)=>!(String(item.playerId)===String(playerId)&&roundRecordIds.has(String(item.id))));
  let saved=false;
  try{
    saved=await saveData("ลบผลประเมินรอบแล้ว");
  }catch(error){
    data.developments=previous;
    console.error("Could not delete the development assessment round.",error);
    showToast(error.message||"ลบรอบประเมินไม่สำเร็จ");
  }
  if(!saved){
    data.developments=previous;
    renderPage();
    return;
  }
  renderPage();
}

async function saveFitnessTestCategory(form) {
  if (!canEditAcademy()) {
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  if (form.dataset.saving === "true" || fitnessTestCatalogSavePending) {
    showToast("กำลังบันทึกรายการทดสอบ กรุณารอสักครู่");
    return;
  }
  const category = String(form.querySelector('[name="category"]')?.value || "").trim();
  if (!category || category.length > 40) {
    showToast("กรุณาระบุชื่อหมวดหมู่ไม่เกิน 40 ตัวอักษร");
    return;
  }
  const categories = getFitnessTestCategories();
  if (categories.some((existing) => existing.toLocaleLowerCase() === category.toLocaleLowerCase())) {
    showToast("มีหมวดหมู่นี้อยู่แล้ว");
    return;
  }
  const previousCategories = data.preferences.fitnessTestCategories;
  const submitButton = form.querySelector(".fitness-category-submit");
  fitnessTestCatalogSavePending = true;
  form.dataset.saving = "true";
  if (submitButton) submitButton.disabled = true;
  data.preferences.fitnessTestCategories = [...categories, category];
  let saved = false;
  try {
    saved = await saveData("บันทึกหมวดหมู่รายการทดสอบใน Supabase แล้ว");
  } catch (error) {
    console.error("Could not save the fitness test category.", error);
    showToast(error.message || "บันทึกหมวดหมู่ไม่สำเร็จ");
  } finally {
    fitnessTestCatalogSavePending = false;
    form.dataset.saving = "";
    if (submitButton) submitButton.disabled = false;
  }
  if (!saved) {
    data.preferences.fitnessTestCategories = previousCategories;
    return;
  }
  renderPage();
}

async function saveFitnessTestCategoryEdit(form) {
  if (!canEditAcademy()) {
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  if (form.dataset.saving === "true" || fitnessTestCatalogSavePending) {
    showToast("กำลังบันทึกรายการทดสอบ กรุณารอสักครู่");
    return;
  }
  const originalCategory = String(form.dataset.originalCategory || "");
  const category = String(form.querySelector('[name="category"]')?.value || "").trim();
  if (!originalCategory || !getFitnessTestCategories().includes(originalCategory)) {
    showToast("ไม่พบหมวดหมู่ที่ต้องการแก้ไข");
    return;
  }
  if (originalCategory === FITNESS_TEST_FALLBACK_CATEGORY) {
    showToast("หมวดหมู่ “อื่นๆ” เป็นหมวดหมู่สำรองและไม่สามารถเปลี่ยนชื่อได้");
    return;
  }
  if (!category || category.length > 40) {
    showToast("กรุณาระบุชื่อหมวดหมู่ไม่เกิน 40 ตัวอักษร");
    return;
  }
  if (category === originalCategory) {
    fitnessCategoryEditing = "";
    renderPage();
    return;
  }
  const categories = getFitnessTestCategories();
  if (categories.some((existing) => existing !== originalCategory
    && existing.toLocaleLowerCase() === category.toLocaleLowerCase())) {
    showToast("มีหมวดหมู่นี้อยู่แล้ว");
    return;
  }
  const previousCategories = data.preferences.fitnessTestCategories;
  const previousCatalog = data.preferences.fitnessTestCatalog;
  const submitButton = form.querySelector(".fitness-category-submit");
  fitnessTestCatalogSavePending = true;
  form.dataset.saving = "true";
  if (submitButton) submitButton.disabled = true;
  data.preferences.fitnessTestCategories = categories.map((existing) => (
    existing === originalCategory ? category : existing
  ));
  data.preferences.fitnessTestCatalog = previousCatalog.map((item) => (
    item.category === originalCategory ? { ...item, category } : item
  ));
  let saved = false;
  try {
    saved = await saveData("แก้ไขหมวดหมู่รายการทดสอบแล้ว");
  } catch (error) {
    console.error("Could not update the fitness test category.", error);
    showToast(error.message || "แก้ไขหมวดหมู่ไม่สำเร็จ");
  } finally {
    fitnessTestCatalogSavePending = false;
    form.dataset.saving = "";
    if (submitButton) submitButton.disabled = false;
  }
  if (!saved) {
    data.preferences.fitnessTestCategories = previousCategories;
    data.preferences.fitnessTestCatalog = previousCatalog;
    return;
  }
  fitnessCategoryEditing = "";
  renderPage();
}

async function saveBulkFitnessTestCatalog(form, button) {
  if (!canEditAcademy()) {
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  if (fitnessTestCatalogSavePending || fitnessBulkSavePending || form.dataset.savingCatalog === "true") {
    showToast("กำลังบันทึกรายการทดสอบ กรุณารอสักครู่");
    return;
  }
  const values = new FormData(form);
  const name = String(values.get("newTestName") || "").trim();
  const unit = String(values.get("newTestUnit") || "").trim();
  const category = String(values.get("newTestCategory") || "");
  if (!name || name.length > 80 || unit.length > 40 || !getFitnessTestCategories().includes(category)) {
    showToast("กรุณาตรวจสอบชื่อรายการ หน่วย และหมวดหมู่");
    return;
  }
  const previousCatalog = Array.isArray(data.preferences.fitnessTestCatalog)
    ? data.preferences.fitnessTestCatalog
    : [];
  if (previousCatalog.some((item) => String(item.name).trim().toLocaleLowerCase() === name.toLocaleLowerCase())) {
    showToast("มีรายการทดสอบชื่อนี้อยู่แล้ว");
    return;
  }
  fitnessTestCatalogSavePending = true;
  form.dataset.savingCatalog = "true";
  const previousButtonText = button?.textContent || "";
  if (button) {
    button.disabled = true;
    button.textContent = "กำลังบันทึก...";
  }
  data.preferences.fitnessTestCatalog = [...previousCatalog, { id: createId(), name, unit, category }];
  let saved = false;
  try {
    saved = await saveData("บันทึกรายการทดสอบใน Supabase แล้ว");
  } catch (error) {
    data.preferences.fitnessTestCatalog = previousCatalog;
    console.error("Could not save the bulk fitness test catalog.", error);
    showToast(error.message || "บันทึกรายการทดสอบไม่สำเร็จ");
    return;
  } finally {
    fitnessTestCatalogSavePending = false;
    form.dataset.savingCatalog = "";
    if (button) {
      button.disabled = false;
      button.textContent = previousButtonText;
    }
  }
  if (!saved) {
    data.preferences.fitnessTestCatalog = previousCatalog;
    return;
  }
  fitnessBulkTestValue = name;
  fitnessBulkResults = {};
  renderPage();
}

async function handleRecordSubmit(form) {
  const route=form.dataset.route;
  const config=listConfig[route];
  if(!config) return;
  const values=new FormData(form);
  const record={};
  config.fields.forEach(([key,,type])=>{
    if(type==="multiselect"){
      record[key]=values.getAll(key).map((value)=>String(value));
      return;
    }
    const value=String(values.get(key)||"").trim();
    record[key]=type==="number"?(value===""?"":Number(value)):value;
  });
  if(route==="players"&&record.surname){
    const surname=String(record.surname).trim();
    const name=String(record.name||"").trim();
    if(!name.endsWith(` ${surname}`))record.name=[name,surname].filter(Boolean).join(" ");
    record.surname=surname;
  }
  if(route==="preclass"&&record.scheduleId){
    const session=data.schedule.find((item)=>String(item.id)===String(record.scheduleId));
    if(!session){showToast("ไม่พบรอบซ้อมที่เลือก · กรุณาเลือกตารางใหม่");return;}
    record.date=session.date||record.date;
  }
  if(route==="scores"){
    const scoreKeys=TRAINING_SCORE_CATEGORIES.map(([key])=>key);
    const completedScores=scoreKeys.filter((key)=>record[key]!==""&&record[key]!==null&&record[key]!==undefined);
    const existingScore=form.dataset.recordId
      ?data.scores.find((item)=>String(item.id)===String(form.dataset.recordId))
      :null;
    const legacyOnly=Boolean(existingScore
      &&completedScores.length===0
      &&["skill","effort","teamwork"].some((key)=>Number(existingScore[key])>0));
    if(!legacyOnly&&completedScores.length!==scoreKeys.length){
      showToast("ให้คะแนนครบทั้ง 6 ด้านก่อนบันทึก");
      return;
    }
    if(completedScores.some((key)=>!Number.isInteger(record[key])||record[key]<1||record[key]>10)){
      showToast("คะแนนแต่ละด้านต้องเป็นจำนวนเต็มตั้งแต่ 1 ถึง 10");
      return;
    }
    const duplicate=data.scores.find((item)=>item.date===record.date&&String(item.playerId)===String(record.playerId));
    if(duplicate&&(!form.dataset.recordId||String(duplicate.id)!==String(form.dataset.recordId))){
      if(form.dataset.recordId){
        showToast("นักเตะคนนี้มีคะแนนในวันที่เลือกแล้ว · เปิดรายการเดิมเพื่อแก้ไข");
        return;
      }
      form.dataset.recordId=String(duplicate.id);
    }
  }
  if(route==="lineups"){
    const teamSize=Number.parseInt(record.teamSize||"7",10);
    if(record.starters.length>teamSize){showToast(`ตัวจริงต้องไม่เกิน ${teamSize} คน`);return;}
    if(record.starters.some((id)=>record.substitutes.includes(id))){showToast("นักเตะคนเดียวกันอยู่ทั้งตัวจริงและตัวสำรองไม่ได้");return;}
  }
  if(route==="matches"){
    if(!record.name){
      record.name=record.tournament||`${record.matchType||"แมตช์"} พบ ${record.opponent||"คู่แข่ง"}`;
    }
    const home=record.homeScore===""?null:Number(record.homeScore);
    const away=record.awayScore===""?null:Number(record.awayScore);
    if((home===null)!==(away===null)){showToast("กรอกทั้งประตูที่ยิงได้และประตูที่เสีย หรือเว้นว่างทั้งคู่");return;}
    if(home!==null&&away!==null){
      record.score=`${home}-${away}`;
      record.result=home>away?"ชนะ":home<away?"แพ้":"เสมอ";
    }else{
      record.score="";
      record.result=record.result||"กำลังจะมาถึง";
    }
  }
  if(route==="payments"&&record.status==="ชำระแล้ว"){
    record.paidDate=record.paidDate||todayISO();
    record.receiptNumber=record.receiptNumber||`RC-${todayISO().replace(/-/g,"")}-${createId().slice(0,8).toUpperCase()}`;
  }
  const collection=config.collection;
  const isEditing=Boolean(form.dataset.recordId);
  const isNewRecord=!form.dataset.recordId&&!form.dataset.pendingRecordId;
  let existingId=form.dataset.recordId||form.dataset.pendingRecordId;
  if(route==="tactics"&&isNewRecord){
    record.boardState={
      positions:JSON.parse(JSON.stringify(data.preferences.tacticsBoard||{})),
      drawings:JSON.parse(JSON.stringify(data.preferences.tacticsDrawings||[])),
      setup:JSON.parse(JSON.stringify(data.preferences.tacticsSetup||{})),
      groupFilter:tacticsGroupFilter||""
    };
  }
  const existingRecord=existingId?data[collection].find((item)=>String(item.id)===String(existingId)):null;
  const saveButton=form.querySelector('[type="submit"]');
  const photoFile=route==="players"?form.querySelector('input[name="photoFile"]')?.files?.[0]:null;
  const removePhoto=route==="players"&&Boolean(form.querySelector('input[name="removePhoto"]')?.checked);
  const slipFile=route==="payroll"?form.querySelector('input[name="slipFile"]')?.files?.[0]:null;
  const removeSlip=route==="payroll"&&Boolean(form.querySelector('input[name="removeSlip"]')?.checked);
  if(photoFile&&removePhoto){showToast("เลือกรูปใหม่หรือเลือกลบรูปเดิมอย่างใดอย่างหนึ่ง");return;}
  if(slipFile&&removeSlip){showToast("เลือกรูปสลิปใหม่หรือเลือกลบสลิปเดิมอย่างใดอย่างหนึ่ง");return;}
  if(route==="payroll"){
    const start=String(record.periodStart||"");
    const end=String(record.periodEnd||"");
    if(!/^\d{4}-\d{2}-\d{2}$/.test(start)||!/^\d{4}-\d{2}-\d{2}$/.test(end)||start>end){
      showToast("วันที่เริ่มรอบต้องไม่อยู่หลังวันที่สิ้นสุดรอบ");
      return;
    }
    if(record.status==="จ่ายแล้ว"&&!record.date){
      showToast("ระบุวันที่จ่ายจริงก่อนบันทึกสถานะจ่ายแล้ว");
      return;
    }
    if(record.date&&record.status!=="จ่ายแล้ว"){
      showToast("วันที่จ่ายจริงใช้ได้เมื่อสถานะเป็นจ่ายแล้ว");
      return;
    }
  }
  if(saveButton){saveButton.disabled=true;saveButton.textContent=photoFile||slipFile?"กำลังอัปโหลดไฟล์...":"กำลังบันทึก...";}
  if(photoFile){
    const photoPath=form.dataset.pendingPhotoPath||`${currentAcademyId()}/${createId()}`;
    try{
      await uploadPlayerPhoto(photoFile,photoPath);
      if(!existingId)existingId=createId();
      form.dataset.pendingRecordId=existingId;
      form.dataset.pendingPhotoPath=photoPath;
      record.photoPath=photoPath;
    }catch(error){
      console.error("Could not upload player photo.",error);
      showToast(error.message||"อัปโหลดรูปนักเตะไม่สำเร็จ");
      if(saveButton){saveButton.disabled=false;saveButton.textContent="ลองอีกครั้ง";}
      return;
    }
  }else if(removePhoto){
    record.photoPath="";
  }
  if(slipFile){
    const slipPath=form.dataset.pendingSlipPath||`${currentAcademyId()}/${createId()}`;
    try{
      await uploadPayrollSlip(slipFile,slipPath);
      if(!existingId)existingId=createId();
      form.dataset.pendingRecordId=existingId;
      form.dataset.pendingSlipPath=slipPath;
      record.slipPath=slipPath;
    }catch(error){
      console.error("Could not upload payroll slip.",error);
      showToast(error.message||"อัปโหลดสลิปไม่สำเร็จ");
      if(saveButton){saveButton.disabled=false;saveButton.textContent="ลองอีกครั้ง";}
      return;
    }
  }else if(removeSlip){
    record.slipPath="";
  }
  if(existingId){
    const index=data[collection].findIndex((item)=>String(item.id)===String(existingId));
    if(index>=0)data[collection][index]={...data[collection][index],...record};
    else if(isNewRecord){
      record.id=existingId;
      data[collection].unshift(record);
    }else{
      showToast("ไม่พบรายการที่กำลังแก้ไข กรุณาปิดแล้วเปิดฟอร์มใหม่");
      if(saveButton){saveButton.disabled=false;saveButton.textContent="บันทึก";}
      return;
    }
  }else{
    record.id=createId();
    data[collection].unshift(record);
    form.dataset.pendingRecordId=record.id;
  }
  if(route==="players"&&isNewRecord&&record.status==="กำลังฝึก"){
    data.attendance.push({id:createId(),date:todayISO(),playerId:record.id,status:"ยังไม่เช็ค"});
  }
  const previousTacticsDrawings=route==="tactics"?[...(data.preferences.tacticsDrawings||[])]:null;
  const previousSelectedDrawingId=tacticsSelectedDrawingId;
  if(route==="tactics"){
    data.preferences.tacticsDrawings=[];
    tacticsSelectedDrawingId="";
  }
  if(saveButton)saveButton.textContent="กำลังบันทึก...";
  const saved=await saveData(isEditing?"แก้ไขข้อมูลแล้ว":"เพิ่มข้อมูลแล้ว");
  if(saveButton){saveButton.disabled=false;saveButton.textContent=saved?"บันทึก":"ลองบันทึกอีกครั้ง";}
  if(!saved&&route==="tactics"){
    data.preferences.tacticsDrawings=previousTacticsDrawings;
    tacticsSelectedDrawingId=previousSelectedDrawingId;
  }
  if(saved){
    const activePhotoPath=route!=="players"?"":photoFile?form.dataset.pendingPhotoPath:removePhoto?"":existingRecord?.photoPath||form.dataset.originalPhotoPath||"";
    const obsoletePhotoPaths=route==="players"
      ?[existingRecord?.photoPath,form.dataset.originalPhotoPath,form.dataset.pendingPhotoPath].filter((path)=>path&&path!==activePhotoPath)
      :[];
    if(obsoletePhotoPaths.length){
      try{
        await removePlayerPhotoPaths(obsoletePhotoPaths);
      }catch(error){
        console.error("Academy data was saved, but old player photos could not be removed.",error);
        showToast("บันทึกข้อมูลแล้ว แต่ลบรูปเก่าไม่สำเร็จ");
      }
    }
    const activeSlipPath=slipFile?form.dataset.pendingSlipPath:removeSlip?"":existingRecord?.slipPath||form.dataset.originalSlipPath||"";
    const obsoleteSlipPaths=route==="payroll"?[existingRecord?.slipPath,form.dataset.originalSlipPath,form.dataset.pendingSlipPath].filter((path)=>path&&path!==activeSlipPath):[];
    if(obsoleteSlipPaths.length){
      try{
        await removePayrollSlipPaths(obsoleteSlipPaths);
      }catch(error){
        console.error("Payroll data was saved, but an old slip could not be removed.",error);
        showToast("บันทึกข้อมูลแล้ว แต่ลบสลิปเก่าไม่สำเร็จ");
      }
    }
    if(route==="matches"&&form.id==="match-inline-form")matchDraft=null;
    else $("#record-dialog").close();
    renderPage();
  }
}

async function removeRecord(route,id) {
  const collection=getCollection(route);
  if(!collection)return;
  const record=data[collection].find((item)=>item.id===id);
  if(!record)return;
  if(route==="players"){
    const hasFinancialHistory=data.payments.some((item)=>item.playerId===id)
      || data.transactions.some((item)=>item.playerId===id);
    if(hasFinancialHistory){
      showToast("ลบนักเตะไม่ได้เพราะมีประวัติการเงิน · เปลี่ยนสถานะเป็นจบหลักสูตรหรือย้ายอคาเดมีแทน");
      return;
    }
  }
  if(route==="branches"){
    const inUse=data.players.some((item)=>item.branch===id)
      || data.coaches.some((item)=>item.branch===id)
      || data.schedule.some((item)=>item.branch===id)
      || data.equipment.some((item)=>item.branch===id)
      || data.groups.some((item)=>item.branch===id);
    if(inUse){showToast("ลบสนามไม่ได้ขณะที่ยังมีข้อมูลเชื่อมโยงอยู่");return;}
  }
  if(route==="groups"){
    const inUse=data.players.some((item)=>item.group===record.name)
      || data.schedule.some((item)=>item.group===record.name)
      || data.matches.some((item)=>item.group===record.name)
      || data.lineups.some((item)=>item.group===record.name);
    if(inUse){showToast("ลบรุ่นไม่ได้ขณะที่ยังมีนักเตะหรือตารางที่เชื่อมโยงอยู่");return;}
  }
  if(route==="coaches"&&(data.payroll.some((item)=>item.coachId===id)||data.coachHours.some((item)=>item.coachId===id)||data.groups.some((item)=>item.coachId===id))){
    showToast("ลบทีมงานไม่ได้เพราะมีค่าตอบแทนหรือรุ่นที่เชื่อมโยงอยู่");
    return;
  }
  if(!confirm(`ลบ${routeInfo[route]?.[0] || "รายการ"}นี้ใช่หรือไม่?`))return;
  const photoPath=route==="players"?record.photoPath:"";
  const slipPath=route==="payroll"?record.slipPath:"";
  data[collection]=data[collection].filter((item)=>item.id!==id);
  if(route==="players"){
    ["attendance","wellness","preclass","scores","developments","fitnessTests","gymLogs"].forEach((key)=>{
      data[key]=data[key].filter((item)=>item.playerId!==id);
    });
    data.lineups.forEach((item)=>{
      if(Array.isArray(item.starters))item.starters=item.starters.filter((playerId)=>playerId!==id);
      if(Array.isArray(item.substitutes))item.substitutes=item.substitutes.filter((playerId)=>playerId!==id);
    });
    if(data.preferences.tacticsBoard)delete data.preferences.tacticsBoard[id];
    data.preferences.parentLinks=data.preferences.parentLinks.filter((link)=>link.playerId!==id);
  }
  if(route==="groups")data.preferences.parentLinks=data.preferences.parentLinks.filter((link)=>link.group!==record.name);
  const saved=await saveData("ลบรายการแล้ว");
  if(saved&&photoPath){
    try{
      await removePlayerPhotoPaths([photoPath]);
    }catch(error){
      console.error("Player data was deleted, but its photo could not be removed.",error);
      showToast("ลบนักเตะแล้ว แต่ลบรูปไม่สำเร็จ");
    }
  }
  if(saved&&slipPath){
    try{
      await removePayrollSlipPaths([slipPath]);
    }catch(error){
      console.error("Payroll data was deleted, but its slip could not be removed.",error);
      showToast("ลบรายการแล้ว แต่ลบสลิปไม่สำเร็จ");
    }
  }
  renderPage();
}

async function clearAcademyData() {
  const photoPaths=data.players.map((player)=>player.photoPath).filter(Boolean);
  const slipPaths=data.payroll.map((item)=>item.slipPath).filter(Boolean);
  data=blankData();
  const saved=await saveData("ลบข้อมูลอคาเดมีแล้ว");
  if(saved&&photoPaths.length){
    try{
      await removePlayerPhotoPaths(photoPaths);
    }catch(error){
      console.error("Academy data was cleared, but player photos could not be removed.",error);
      showToast("ลบข้อมูลแล้ว แต่ลบรูปนักเตะบางส่วนไม่สำเร็จ");
    }
  }
  if(saved&&slipPaths.length){
    try{
      await removePayrollSlipPaths(slipPaths);
    }catch(error){
      console.error("Academy data was cleared, but payroll slips could not be removed.",error);
      showToast("ลบข้อมูลแล้ว แต่ลบสลิปบางส่วนไม่สำเร็จ");
    }
  }
  renderPage();
}

