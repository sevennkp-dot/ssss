function normalizeData(value) {
  const base = blankData();
  value = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const normalized = { ...base, ...value };
  normalized.academy = { ...base.academy, ...(value.academy || {}) };
  normalized.preferences = { ...base.preferences, ...(value.preferences || {}) };
  normalized.preferences.coachAttendance =
    normalized.preferences.coachAttendance &&
    typeof normalized.preferences.coachAttendance === "object" &&
    !Array.isArray(normalized.preferences.coachAttendance)
      ? normalized.preferences.coachAttendance
      : {};
  normalized.preferences.developmentPlans = Array.isArray(normalized.preferences.developmentPlans)
    ? normalized.preferences.developmentPlans.filter((plan) => plan && typeof plan === "object" && !Array.isArray(plan))
    : [];
  normalized.preferences.parentShareDefaults = normalized.preferences.parentShareDefaults
    && typeof normalized.preferences.parentShareDefaults === "object"
    && !Array.isArray(normalized.preferences.parentShareDefaults)
    ? normalized.preferences.parentShareDefaults
    : {};
  const fitnessTestCategories = Array.isArray(normalized.preferences.fitnessTestCategories)
    ? normalized.preferences.fitnessTestCategories
    : [];
  const hasSavedFitnessTestCategories = Object.prototype.hasOwnProperty.call(
    value.preferences || {},
    "fitnessTestCategories"
  );
  const normalizedFitnessTestCategories = hasSavedFitnessTestCategories ? [] : [...FITNESS_TEST_CATEGORIES];
  const fitnessTestCategoryKeys = new Set(normalizedFitnessTestCategories.map((category) => category.toLocaleLowerCase()));
  fitnessTestCategories.forEach((value) => {
    if (typeof value !== "string") return;
    const category = String(value || "").trim().slice(0, 40);
    const categoryKey = category.toLocaleLowerCase();
    if (!category || fitnessTestCategoryKeys.has(categoryKey)) return;
    fitnessTestCategoryKeys.add(categoryKey);
    normalizedFitnessTestCategories.push(category);
  });
  if (!normalizedFitnessTestCategories.length) normalizedFitnessTestCategories.push(...FITNESS_TEST_CATEGORIES);
  if (!normalizedFitnessTestCategories.includes(FITNESS_TEST_FALLBACK_CATEGORY)) {
    normalizedFitnessTestCategories.push(FITNESS_TEST_FALLBACK_CATEGORY);
  }
  normalized.preferences.fitnessTestCategories = normalizedFitnessTestCategories;
  const fitnessTestCatalog = normalized.preferences.fitnessTestCatalog;
  const fitnessTestNames = new Set();
  const fitnessTestIds = new Set();
  normalized.preferences.fitnessTestCatalog = Array.isArray(fitnessTestCatalog)
    ? fitnessTestCatalog.reduce((catalog, item, index) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return catalog;
      const name = String(item.name || "").trim().slice(0, 80);
      const unit = String(item.unit || "").trim().slice(0, 40);
      const category = normalizedFitnessTestCategories.includes(item.category) ? item.category : "อื่นๆ";
      const nameKey = name.toLocaleLowerCase();
      const id = String(item.id || `legacy-fitness-test-${index + 1}`).trim().slice(0, 120);
      if (!name || !id || fitnessTestNames.has(nameKey) || fitnessTestIds.has(id)) return catalog;
      fitnessTestNames.add(nameKey);
      fitnessTestIds.add(id);
      catalog.push({ id, name, unit, category });
      return catalog;
    }, [])
    : [];
  const fitnessTestSets = Array.isArray(normalized.preferences.fitnessTestSets)
    ? normalized.preferences.fitnessTestSets
    : [];
  const fitnessTestSetIds = new Set();
  const fitnessTestSetNames = new Set();
  const isValidFitnessDate = (value) => {
    const date = String(value || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
    const parsed = new Date(`${date}T00:00:00`);
    return !Number.isNaN(parsed.getTime())
      && parsed.getFullYear() === Number(date.slice(0, 4))
      && parsed.getMonth() + 1 === Number(date.slice(5, 7))
      && parsed.getDate() === Number(date.slice(8, 10));
  };
  normalized.preferences.fitnessTestSets = fitnessTestSets.reduce((sets, item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return sets;
    const id = String(item.id || `legacy-fitness-set-${index + 1}`).trim().slice(0, 120);
    const name = String(item.name || "").trim().slice(0, 60);
    const nameKey = name.toLocaleLowerCase();
    const intervalDays = Number(item.intervalDays);
    const tests = Array.isArray(item.tests)
      ? [...new Set(item.tests.map((test) => String(test || "").trim().slice(0, 80)).filter(Boolean))]
      : [];
    if (!id || !name || !tests.length || !Number.isInteger(intervalDays) || intervalDays < 1 || intervalDays > 3650
      || fitnessTestSetIds.has(id) || fitnessTestSetNames.has(nameKey)) return sets;
    fitnessTestSetIds.add(id);
    fitnessTestSetNames.add(nameKey);
    sets.push({
      id,
      name,
      tests,
      intervalDays,
      createdDate: isValidFitnessDate(item.createdDate) ? item.createdDate : "",
      lastUsedDate: isValidFitnessDate(item.lastUsedDate) ? item.lastUsedDate : ""
    });
    return sets;
  }, []);
  normalized.preferences.disabledMenus = Array.isArray(normalized.preferences.disabledMenus)
    ? [...new Set(normalized.preferences.disabledMenus.filter((route) => menuRoutes.includes(route) && route !== "settings"))]
    : [];
  normalized.preferences.parentLinks = Array.isArray(normalized.preferences.parentLinks)
    ? normalized.preferences.parentLinks
      .filter((link) => link && ["all", "group", "player"].includes(link.scope)
        && (typeof link.tokenHash === "string" || typeof link.token === "string"))
      .map((link) => ({ ...link, id: link.id || link.tokenHash || link.token }))
    : [];
  arrayKeys.forEach((key) => { normalized[key] = Array.isArray(value[key]) ? value[key] : []; });
  return normalized;
}

function relationalStatus(player) {
  if(player.status==="พักซ้อม")return "injured";
  if(["ย้ายอคาเดมี","จบหลักสูตร"].includes(player.status))return "inactive";
  return "active";
}

async function syncRelationalTable(tableName,keyColumn,rows,academyId) {
  if(rows.length){
    const {error}=await supabaseClient.from(tableName).upsert(rows,{onConflict:`academy_id,${keyColumn}`});
    if(error)throw error;
  }

  const existingRows=[];
  const pageSize=500;
  for(let offset=0;;offset+=pageSize){
    const {data:page,error}=await supabaseClient.from(tableName).select(keyColumn)
      .eq("academy_id",academyId).order(keyColumn,{ascending:true}).range(offset,offset+pageSize-1);
    if(error)throw error;
    existingRows.push(...(page||[]));
    if(!page||page.length<pageSize)break;
  }

  const keepIds=new Set(rows.map((row)=>String(row[keyColumn])));
  const staleIds=existingRows.map((row)=>String(row[keyColumn])).filter((id)=>!keepIds.has(id));
  for(let offset=0;offset<staleIds.length;offset+=100){
    const {error}=await supabaseClient.from(tableName).delete().eq("academy_id",academyId)
      .in(keyColumn,staleIds.slice(offset,offset+100));
    if(error)throw error;
  }
}

async function syncRelationalModules(state=data, academyId=currentAcademyId(), owner=isAcademyOwner()) {
  if(!supabaseClient||!currentUser)return [];
  const tasks=[];
  const labels=[];
  const queue=(label,table,keyColumn,rows)=>{
    labels.push(label);
    tasks.push(()=>syncRelationalTable(table,keyColumn,rows,academyId));
  };

  const attendanceDates=[...new Set(state.attendance.map((item)=>item.date).filter(Boolean))];
  queue("attendance_sessions","attendance_sessions","session_id",attendanceDates.map((date)=>({
    session_id:`attendance-session-${date}`,academy_id:academyId,session_date:date,
    title:`เซสชัน ${formatDate(date,{day:"numeric",month:"long",year:"numeric"})}`
  })));
  queue("attendance_records","attendance_records","record_id",state.attendance.map((item)=>({
    record_id:String(item.id),academy_id:academyId,session_id:`attendance-session-${item.date}`,
    player_id:String(item.playerId),status:String(item.status||"ยังไม่เช็ค"),remark:item.note||null
  })));
  queue("wellness_logs","wellness_logs","wellness_id",state.wellness.map((item)=>({
    wellness_id:String(item.id),player_id:String(item.playerId),academy_id:academyId,log_date:item.date,
    sleep_score:item.sleep===""||item.sleep==null?null:Number(item.sleep),
    energy_score:item.energy===""||item.energy==null?null:Number(item.energy),
    soreness_score:item.soreness===""||item.soreness==null?null:Number(item.soreness),
    rpe_score:item.rpe===""||item.rpe==null?null:Number(item.rpe),
    readiness_score:item.energy===""||item.energy==null?null:Number(item.energy),
    mood:item.mood||null,
    health_alert_flag:String(item.mood||"").includes("บาดเจ็บ"),
    notes:item.note||null
  })));

  const evaluations=[
    ...state.scores.map((item)=>({eval_id:String(item.id),player_id:String(item.playerId),academy_id:academyId,evaluated_at:item.date,eval_type:"skill",metrics:{
      ...Object.fromEntries(TRAINING_SCORE_CATEGORIES.map(([key])=>[key,item[key]])),
      skill:item.skill,effort:item.effort,teamwork:item.teamwork
    },coach_comment:item.note||null})),
    ...state.fitnessTests.map((item)=>({eval_id:String(item.id),player_id:String(item.playerId),academy_id:academyId,evaluated_at:item.date,eval_type:"fitness",metrics:{test:item.test,result:item.result,unit:item.unit},coach_comment:item.note||null})),
    ...state.developments.map((item)=>({eval_id:String(item.id),player_id:String(item.playerId),academy_id:academyId,evaluated_at:item.date,eval_type:"development",metrics:{category:item.category,rating:item.rating,goal:item.goal},coach_comment:item.note||null}))
  ];
  queue("skill_and_fitness_evaluations","skill_and_fitness_evaluations","eval_id",evaluations);

  const matches=state.matches.map((item)=>({
    match_id:String(item.id),academy_id:academyId,opponent_name:item.opponent||null,
    match_date:item.date||null,competition:item.matchType||item.name||null,
    score_for:item.homeScore===""||item.homeScore==null?null:Number(item.homeScore),
    score_against:item.awayScore===""||item.awayScore==null?null:Number(item.awayScore),
    summary_stats:{liveStats:item.liveStats||{},liveEvents:item.liveEvents||[],players:item.players||[],finishedAt:item.finishedAt||null},result:item.result||null
  }));
  queue("matches","matches","match_id",matches);

  const lineupRows=state.lineups.flatMap((lineup)=>{
    const starters=Array.isArray(lineup.starters)?lineup.starters:[];
    const substitutes=Array.isArray(lineup.substitutes)?lineup.substitutes:[];
    const playerStats=Array.isArray(lineup.playerStats)?lineup.playerStats:[];
    const statsFor=(playerId)=>playerStats.find((item)=>String(item.playerId)===String(playerId))||{};
    return [
      ...starters.map((playerId)=>({lineup_id:`${lineup.id}-${playerId}-starter`,match_id:lineup.id,player_id:String(playerId),pitch_position:lineup.formation||null,role:"starter",stats:statsFor(playerId)})),
      ...substitutes.map((playerId)=>({lineup_id:`${lineup.id}-${playerId}-sub`,match_id:lineup.id,player_id:String(playerId),pitch_position:lineup.formation||null,role:"sub",stats:statsFor(playerId)}))
    ];
  });
  const relationalLineups=lineupRows.map((row)=>({
    lineup_id:row.lineup_id,academy_id:academyId,match_id:row.match_id,player_id:row.player_id,
    pitch_position:row.pitch_position,role:row.role,
    minutes_played:row.stats?.minutes===""||row.stats?.minutes==null?null:Number(row.stats.minutes),
    goals:Number(row.stats?.goals||0),assists:Number(row.stats?.assists||0),
    cards:row.stats?.cards||null,
    match_rating:row.stats?.rating===""||row.stats?.rating==null?null:Number(row.stats.rating)
  }));
  queue("lineups","lineups","lineup_id",relationalLineups);

  const payments=state.payments.map((item)=>({
    payment_id:String(item.id),player_id:String(item.playerId),academy_id:academyId,billing_cycle:item.month||null,
    amount:Number(item.amount||0),
    payment_status:item.status==="ชำระแล้ว"?"paid":item.status==="เกินกำหนด"?"overdue":"pending",
    paid_at:item.paidDate||null,payment_method:item.paymentMethod||null,
    receipt_note:item.receiptNumber||item.note||null,due_at:item.dueDate||null
  }));
  if(owner)queue("tuition_payments","tuition_payments","payment_id",payments);

  const results=await Promise.allSettled(tasks.map((task)=>task()));
  return results.flatMap((result,index)=>{
    if(result.status==="rejected"){
      console.warn(`Relational sync failed for ${labels[index]}.`,result.reason);
      return [`${labels[index]}: ${result.reason?.message||"request failed"}`];
    }
    if(result.value?.error){
      console.warn(`Relational sync failed for ${labels[index]}.`,result.value.error);
      return [`${labels[index]}: ${result.value.error.message||"request failed"}`];
    }
    return [];
  });
}

function playerToRelationalRow(player, academyId) {
  const guardian=player.guardian_info && typeof player.guardian_info==="object"?player.guardian_info:{};
  const name=String(player.name||player.full_name||"").trim();
  const surname=String(player.surname||guardian.surname||"").trim();
  return {
    player_id:String(player.id),
    academy_id:academyId,
    full_name:surname&&!name.endsWith(` ${surname}`)?`${name} ${surname}`.trim():name,
    nickname:String(player.nickname||"")||null,
    birth_date:player.birthDate||player.birth_date||null,
    is_minor:Number(player.age||0)>0?Number(player.age)<20:false,
    height_cm:player.heightCm!==undefined&&player.heightCm!==""?Number(player.heightCm):player.height_cm??null,
    weight_kg:player.weightKg!==undefined&&player.weightKg!==""?Number(player.weightKg):player.weight_kg??null,
    position:String(player.position||"")||null,
    jersey_number:player.jerseyNumber!==undefined&&player.jerseyNumber!==""?Number(player.jerseyNumber):null,
    photo_url:player.photoPath||player.photoUrl||player.photo_url||null,
    guardian_info:{
      name:player.guardian||guardian.name||"",
      surname:player.surname||guardian.surname||"",
      relationship:player.guardianRelationship||guardian.relationship||"",
      school:player.school||guardian.school||"",
      phone:player.phone||guardian.phone||"",
      phone2:player.guardianPhone2||guardian.phone2||"",
      consent:player.guardianConsent||guardian.consent||"รอยืนยัน",
      line:player.lineContact||guardian.line||"",
      facebook:player.facebook||guardian.facebook||"",
      nationalId:player.nationalId||guardian.nationalId||"",
      address:player.address||guardian.address||""
    },
    health_notes:player.medical||player.health_notes||null,
    status:relationalStatus(player),
    academy_status:String(player.status||"กำลังฝึก"),
    group_name:player.group||player.group_name||null,
    branch_id:player.branch||player.branch_id||null,
    joined_at:player.joined||player.joined_at||null,
    monthly_fee:null,
    skill:player.skill!==undefined&&player.skill!==""?Number(player.skill):null,
    rest_reason:player.restReason||player.rest_reason||null,
    rest_since:player.restSince||player.rest_since||null,
    line_contact:player.lineContact||guardian.line||null,
    facebook:player.facebook||guardian.facebook||null,
    gender:player.gender||null,
    age:player.age!==undefined&&player.age!==""?Number(player.age):null,
    updated_at:new Date().toISOString()
  };
}

async function syncRelationalPlayers(state=data, academyId=currentAcademyId()) {
  if(!supabaseClient||!currentUser||!Array.isArray(state.players))return [];
  const rows=state.players.map((player)=>playerToRelationalRow(player,academyId));
  try{
    await syncRelationalTable("players","player_id",rows,academyId);
  }catch(error){
    console.warn("Could not sync relational players.",error);
    return [`players: ${error.message||"request failed"}`];
  }
  return [];
}

async function saveData(message) {
  if (!supabaseClient || !currentUser) {
    setStorageStatus("error");
    showToast("ยังไม่ได้เข้าสู่ระบบ จึงบันทึกข้อมูลไม่ได้");
    return Promise.resolve(false);
  }
  if (!canEditAcademy()) {
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return Promise.resolve(false);
  }
  const userId = currentAcademyId();
  const authUserId = currentUser.id;
  const owner = isAcademyOwner();
  const snapshot = JSON.parse(JSON.stringify(data));
  const financeSnapshot = isAcademyOwner()
    ? {
      payments: snapshot.payments,
      payroll: snapshot.payroll,
      transactions: snapshot.transactions,
      monthlyFees: Object.fromEntries(snapshot.players
        .filter((player) => player.monthlyFee !== undefined && player.monthlyFee !== "" && Number.isFinite(Number(player.monthlyFee)))
        .map((player) => [String(player.id), Number(player.monthlyFee)]))
    }
    : null;
  const revision = ++saveRevision;
  setStorageStatus("saving");
  saveQueue = saveQueue.catch(() => false).then(async () => {
    if(currentUser?.id!==authUserId||currentAcademyId()!==userId){
      throw new Error("เซสชันเปลี่ยนก่อนเริ่มบันทึก กรุณาตรวจสอบข้อมูลแล้วลองอีกครั้ง");
    }
    const { data: savedState, error } = await supabaseClient.rpc("save_academy_state", {
      p_academy_id: userId,
      p_data: snapshot,
      p_finance: financeSnapshot,
      p_expected_updated_at: academyContext?.updatedAt || null
    });
    if (error) throw error;
    if(currentUser?.id!==authUserId||currentAcademyId()!==userId)return true;
    academyContext.updatedAt = savedState?.updatedAt || academyContext.updatedAt;
    academyContext.conflict = false;
    const relationalFailures=[
      ...await syncRelationalPlayers(snapshot,userId),
      ...await syncRelationalModules(snapshot,userId,owner)
    ];
    if(currentUser?.id!==authUserId||currentAcademyId()!==userId)return true;
    if (revision === saveRevision) setStorageStatus(relationalFailures.length?"partial":"saved");
    if(relationalFailures.length){
      console.error("Academy data was saved, but relational tables are incomplete.",relationalFailures);
      showToast(`บันทึกข้อมูลหลักแล้ว แต่ซิงก์ตารางสัมพันธ์ไม่ครบ: ${relationalFailures.join(", ")}`);
    }else if (message) showToast(message);
    return true;
  }).catch((error) => {
    console.error("Could not save academy data to Supabase.", error);
    const sameContext = currentUser?.id===authUserId && currentAcademyId()===userId;
    if(sameContext&&(String(error.message||"").includes("ข้อมูลถูกแก้ไขโดยสมาชิกคนอื่น")||String(error.message||"").includes("ข้อมูลอคาเดมีถูกเปลี่ยนแปลงแล้ว"))){
      academyContext.conflict = true;
    }
    if (sameContext && revision === saveRevision) setStorageStatus("error");
    if(sameContext)showToast(academyContext?.conflict
      ? "มีสมาชิกบันทึกข้อมูลก่อนหน้า · โหลดข้อมูลล่าสุดก่อนแก้ไขต่อ"
      : `บันทึกไม่สำเร็จ: ${error.message || "ตรวจสอบการเชื่อมต่อและสิทธิ์ฐานข้อมูล"}`);
    return false;
  });
  return saveQueue;
}

async function reloadAcademyState() {
  if(!currentUser||!academyContext)return;
  if(!confirm("โหลดข้อมูลล่าสุดจากอคาเดมีหรือไม่? การเปลี่ยนแปลงที่ยังไม่ได้บันทึกในหน้านี้จะหายไป")){
    return;
  }
  try{
    const {data:state,error}=await supabaseClient.rpc("get_academy_state",{p_academy_id:currentAcademyId()});
    if(error)throw error;
    data=normalizeData(state?.data||blankData());
    academyContext.updatedAt=state?.updatedAt||null;
    academyContext.conflict=false;
    setStorageStatus("saved");
    renderPage();
    showToast("โหลดข้อมูลล่าสุดแล้ว");
  }catch(error){
    console.error("Could not reload shared academy data.",error);
    showToast(error.message||"โหลดข้อมูลล่าสุดไม่สำเร็จ");
  }
}

function setStorageStatus(status) {
  saveStatus = status;
  const button = $("#storage-status");
  if (!button) return;
  const labels = {
    saved: "เชื่อมต่อฐานข้อมูลแล้ว",
    saving: "กำลังบันทึก...",
    error: academyContext?.conflict ? "มีการแก้ไขใหม่ · แตะเพื่อโหลดข้อมูล" : "บันทึกไม่สำเร็จ · แตะเพื่อลองใหม่",
    partial: "ซิงก์ตารางไม่ครบ · แตะเพื่อลองใหม่"
  };
  button.textContent = labels[status] || labels.error;
  button.classList.toggle("storage-error", status === "error" || status === "partial");
  button.disabled = status === "saving";
  button.setAttribute("aria-label", labels[status] || labels.error);
}

function showToast(message) {
  const container = $("#toast-container");
  if (!container) return;
  container.innerHTML = `<div class="toast" role="status">${escapeHTML(message)}</div>`;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { container.innerHTML = ""; }, 3000);
}

function getPlayerPhotoStoragePath(player) {
  const academyId=typeof currentAcademyId==="function"?currentAcademyId():"";
  if(!academyId)return "";
  const prefix=`${academyId}/`;
  return [player?.photoPath,player?.photoUrl,player?.photo_url]
    .find((path)=>typeof path==="string"&&path.startsWith(prefix)&&path.length>prefix.length)||"";
}

function renderPlayerAvatar(player, className) {
  const initial = ((player?.nickname || player?.name || "?").trim().charAt(0) || "?").toLocaleUpperCase();
  const path = getPlayerPhotoStoragePath(player);
  const photoAttribute = path ? ` data-player-photo-path="${escapeHTML(path)}" data-player-photo-initial="${escapeHTML(initial)}"` : "";
  return `<span class="${escapeHTML(className)} player-photo"${photoAttribute} aria-hidden="true">${escapeHTML(initial)}</span>`;
}

function matchEventPlayers(match) {
  const entries = Array.isArray(match?.players) ? match.players : [];
  const resolved = [];
  const seen = new Set();
  entries.forEach((entry) => {
    const token = entry && typeof entry === "object" ? entry.playerId || entry.id || "" : entry;
    const player = data.players.find((item) => String(item.id) === String(token)
      || (typeof entry === "string" && (item.name === entry || item.nickname === entry)));
    if (player && !seen.has(String(player.id))) {
      seen.add(String(player.id));
      resolved.push(player);
    }
  });
  if (entries.length) return resolved;
  return data.players.filter((player) => !match?.group || player.group === match.group);
}

async function refreshPlayerPhotos(root = document) {
  if (!currentUser || !supabaseClient || document.body.classList.contains("parent-view")) return;
  const requestUserId = currentUser.id;
  const elements = [...root.querySelectorAll(".player-photo[data-player-photo-path]")];
  if (!elements.length) return;
  const paths = [...new Set(elements.map((element) => element.dataset.playerPhotoPath))];
  const userPrefix = `${currentAcademyId()}/`;
  const allowedPaths = paths.filter((path) => path.startsWith(userPrefix));
  const invalidPaths = paths.filter((path) => !path.startsWith(userPrefix));
  if (invalidPaths.length) {
    console.error("Player photo paths must be scoped to the signed-in user.");
    if (!playerPhotoLoadErrorNotified) {
      showToast("ไม่สามารถโหลดรูปได้: เส้นทางรูปไม่ตรงกับบัญชีที่เข้าสู่ระบบ");
      playerPhotoLoadErrorNotified = true;
    }
  }
  const now = Date.now();
  const missingPaths = allowedPaths.filter((path) => {
    const cached = playerPhotoUrlCache.get(path);
    if (cached && cached.expiresAt > now) return false;
    playerPhotoUrlCache.delete(path);
    return true;
  });
  if (missingPaths.length) {
    try {
      const storage = supabaseClient.storage?.from(PLAYER_PHOTO_BUCKET);
      if (!storage?.createSignedUrls) throw new Error("Supabase Storage is unavailable");
      for (let index = 0; index < missingPaths.length; index += 100) {
        const batch = missingPaths.slice(index, index + 100);
        const { data: signedItems, error } = await storage.createSignedUrls(batch, 3600);
        if (error) throw error;
        if (currentUser?.id !== requestUserId) return;
        (signedItems || []).forEach((item) => {
          if (item.path && item.signedUrl) {
            playerPhotoUrlCache.set(item.path, { url: item.signedUrl, expiresAt: Date.now() + 55 * 60 * 1000 });
          }
        });
        const unresolved = batch.filter((path) => !playerPhotoUrlCache.has(path));
        if (unresolved.length) throw new Error(`Could not create signed URLs for ${unresolved.length} player photo(s)`);
      }
      playerPhotoLoadErrorNotified = false;
    } catch (error) {
      console.error("Could not load private player photos.", error);
      if (!playerPhotoLoadErrorNotified) showToast("โหลดรูปไม่สำเร็จ ตรวจสอบการตั้งค่า Storage แล้วลองอีกครั้ง");
      playerPhotoLoadErrorNotified = true;
    }
  }
  elements.forEach((element) => {
    if (!element.isConnected || currentUser?.id !== requestUserId) return;
    const cached = playerPhotoUrlCache.get(element.dataset.playerPhotoPath);
    if (!cached || cached.expiresAt <= Date.now()) return;
    const image = new Image();
    image.className = "player-photo-image";
    image.alt = "";
    image.addEventListener("load", () => { playerPhotoLoadErrorNotified = false; }, { once: true });
    image.addEventListener("error", () => {
      if (!element.isConnected || !element.contains(image)) return;
      element.classList.remove("has-photo");
      element.textContent = element.dataset.playerPhotoInitial || "?";
      console.error("Could not display a signed private photo.", element.dataset.playerPhotoPath);
      if (!playerPhotoLoadErrorNotified) showToast("ไม่สามารถแสดงรูปได้ กรุณาตรวจสอบไฟล์ใน Storage");
      playerPhotoLoadErrorNotified = true;
    }, { once: true });
    element.classList.add("has-photo");
    element.replaceChildren(image);
    image.src = cached.url;
  });
}

async function uploadPrivateAcademyImage(file,path,bucket,fileLabel){
  if (!currentUser || !supabaseClient?.storage) throw new Error("กรุณาเข้าสู่ระบบก่อนอัปโหลดไฟล์");
  const uploadUserId = currentUser.id;
  if (!PLAYER_PHOTO_MIME_TYPES.includes(file.type)) throw new Error(`รองรับเฉพาะไฟล์ ${fileLabel} JPG, PNG หรือ WebP`);
  if (!file.size || file.size > PLAYER_PHOTO_MAX_BYTES) throw new Error(`ไฟล์${fileLabel}ต้องมีขนาดไม่เกิน 5 MB`);
  if (!path.startsWith(`${currentAcademyId()}/`)) throw new Error(`เส้นทางอัปโหลด${fileLabel}ไม่ถูกต้อง`);
  const objectUrl = URL.createObjectURL(file);
  try {
    const dimensions = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
      image.onerror = () => reject(new Error(`ไฟล์ที่เลือกไม่ใช่รูป${fileLabel}ที่อ่านได้`));
      image.src = objectUrl;
    });
    if (dimensions.width * dimensions.height > 24000000) throw new Error(`รูป${fileLabel}มีความละเอียดสูงเกินไป`);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
  const { error } = await supabaseClient.storage.from(bucket).upload(path, file, {
    cacheControl: "3600",
    contentType: file.type,
    upsert: true
  });
  if (error) throw error;
  if (currentUser?.id !== uploadUserId) throw new Error(`บัญชีผู้ใช้เปลี่ยนระหว่างอัปโหลด${fileLabel} กรุณาลองอีกครั้ง`);
}

async function uploadPlayerPhoto(file, path) {
  await uploadPrivateAcademyImage(file,path,PLAYER_PHOTO_BUCKET,"รูป");
  playerPhotoUrlCache.delete(path);
}

async function uploadPayrollSlip(file,path){
  await uploadPrivateAcademyImage(file,path,PAYROLL_SLIP_BUCKET,"สลิป");
}

async function removePlayerPhotoPaths(paths) {
  const uniquePaths = [...new Set(paths.filter(Boolean))];
  if (!uniquePaths.length) return;
  if (!currentUser || !supabaseClient?.storage) throw new Error("Supabase Storage is unavailable");
  const userPrefix = `${currentAcademyId()}/`;
  if (uniquePaths.some((path) => !path.startsWith(userPrefix))) {
    throw new Error("รูปมีเส้นทางที่ไม่ตรงกับบัญชีที่เข้าสู่ระบบ จึงไม่ลบไฟล์");
  }
  const { error } = await supabaseClient.storage.from(PLAYER_PHOTO_BUCKET).remove(uniquePaths);
  if (error) throw error;
  uniquePaths.forEach((path) => playerPhotoUrlCache.delete(path));
}

async function removePayrollSlipPaths(paths){
  const uniquePaths=[...new Set(paths.filter(Boolean))];
  if(!uniquePaths.length)return;
  if(!currentUser||!supabaseClient?.storage)throw new Error("Supabase Storage ใช้งานไม่ได้");
  const prefix=`${currentAcademyId()}/`;
  if(uniquePaths.some((path)=>!path.startsWith(prefix)))throw new Error("เส้นทางสลิปไม่ตรงกับอคาเดมีที่เข้าสู่ระบบ จึงไม่ลบไฟล์");
  const {error}=await supabaseClient.storage.from(PAYROLL_SLIP_BUCKET).remove(uniquePaths);
  if(error)throw error;
}

function displayNameFor(collection, id) {
  if (!id) return "—";
  const lookup = { players: data.players, coaches: data.coaches, branches: data.branches };
  const item = (lookup[collection] || []).find((record) => record.id === id);
  return item ? item.name : "ไม่พบข้อมูล";
}

function renderPlayerNameLink(player, name = player?.nickname || player?.name || "นักเตะ") {
  if (!player?.id) return escapeHTML(name);
  const label = String(name);
  return `<button type="button" class="player-name-link" data-player-profile="${escapeHTML(player.id)}" aria-label="ดูข้อมูลนักเตะ ${escapeHTML(label)}">${escapeHTML(label)}</button>`;
}

function lineupNames(value) {
  const entries = Array.isArray(value) ? value : String(value || "").split(/[,،\n]/).map((item) => item.trim()).filter(Boolean);
  return entries.map((entry) => {
    const player = data.players.find((item) => item.id === entry || item.name === entry || item.nickname === entry);
    return player ? player.nickname || player.name : entry;
  });
}

function renderPlayerListLinks(value) {
  const entries = Array.isArray(value) ? value : String(value || "").split(/[,،\n]/).map((item) => item.trim()).filter(Boolean);
  if (!entries.length) return "—";
  return entries.map((entry) => {
    const player = data.players.find((item) => item.id === entry || item.name === entry || item.nickname === entry);
    return player ? renderPlayerNameLink(player) : escapeHTML(entry);
  }).join(", ");
}

function branchName(value) {
  if (!value) return "—";
  return data.branches.find((item) => item.id === value)?.name || value;
}

function closeProfileMenu() {
  const menu = $("#profile-menu");
  if (menu) menu.hidden = true;
  $("#profile-button")?.setAttribute("aria-expanded", "false");
}

