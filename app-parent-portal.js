function parentLinkUrl(token) {
  const url = new URL(location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("parent-preview", token);
  return url.toString();
}

function parentLinkLabel(link) {
  if (link.scope === "all") return "ทุกคนในอคาเดมี";
  if (link.scope === "group") return `ทั้งรุ่น ${link.group}`;
  const player = data.players.find((item) => item.id === link.playerId);
  return player ? `${player.nickname || player.name} · ${player.group || "ไม่ระบุรุ่น"}` : "นักเตะที่ไม่มีในข้อมูลแล้ว";
}

async function loadParentAttendanceRequests() {
  if (!supabaseClient || !canEditAcademy() || parentRequestsLoading || parentRequestsLoaded) return;
  const userId=currentUser?.id;
  const academyId=currentAcademyId();
  parentRequestsLoading = true;
  parentRequestsError = "";
  try {
    const { data: requests, error } = await supabaseClient.from("parent_attendance_requests")
      .select("*").eq("academy_id", academyId).order("submitted_at", { ascending: false }).limit(100);
    if (error) throw error;
    if(currentUser?.id!==userId||currentAcademyId()!==academyId)return;
    parentAttendanceRequests = requests || [];
    parentRequestsLoaded = true;
  } catch (error) {
    if(currentUser?.id!==userId||currentAcademyId()!==academyId)return;
    parentRequestsError = error.message || "โหลดคำขอผู้ปกครองไม่สำเร็จ";
    parentRequestsLoaded = true;
    console.error("Could not load parent attendance requests.", error);
  } finally {
    if(currentUser?.id===userId&&currentAcademyId()===academyId){
      parentRequestsLoading = false;
      if (currentPage === "parentLinks") renderPage();
    }
  }
}

async function reviewParentAttendanceRequest(requestId, decision) {
  const action = decision === "approved" ? "อนุมัติ" : "ปฏิเสธ";
  if (!canEditAcademy() || !confirm(`${action}คำขอแจ้งมา/ลานี้ใช่หรือไม่?`)) return;
  try {
    const { error } = await supabaseClient.rpc("review_parent_attendance_request", {
      p_request_id: requestId,
      p_decision: decision,
      p_review_note: null
    });
    if (error) throw error;
    const { data: state, error: stateError } = await supabaseClient.rpc("get_academy_state", {
      p_academy_id: currentAcademyId()
    });
    if (stateError) throw stateError;
    data = normalizeData(state?.data || blankData());
    academyContext.updatedAt = state?.updatedAt || academyContext.updatedAt;
    const saved = await saveData(decision === "approved" ? "อนุมัติคำขอและบันทึกการเข้าเรียนแล้ว" : "ปฏิเสธคำขอแล้ว");
    if (!saved) return;
    parentRequestsLoaded = false;
    await loadParentAttendanceRequests();
  } catch (error) {
    console.error("Could not review parent attendance request.", error);
    showToast(error.message || "จัดการคำขอไม่สำเร็จ");
  }
}

let loadedParentShare = null;
let parentRequestSubmitted = null;
let parentLinkSyncChannel = null;
let parentLinkSaveQueue = Promise.resolve();

function broadcastParentLinkChange(link) {
  const payload={type:"parent-link-updated",linkId:link?.id||"",updatedAt:new Date().toISOString()};
  try{
    parentLinkSyncChannel?.postMessage(payload);
  }catch{}
  try{
    localStorage.setItem("academy-parent-link-sync",JSON.stringify(payload));
  }catch{}
}

async function reloadParentLinkStateFromSupabase() {
  if(!supabaseClient||!currentUser||!academyContext)return;
  try{
    const {data:state,error}=await supabaseClient.rpc("get_academy_state",{p_academy_id:currentAcademyId()});
    if(error)throw error;
    const remoteUpdatedAt=state?.updatedAt||null;
    const localUpdatedAt=academyContext.updatedAt||null;
    if(remoteUpdatedAt&&localUpdatedAt&&Date.parse(remoteUpdatedAt)<=Date.parse(localUpdatedAt))return;
    data=normalizeData(state?.data||blankData());
    academyContext.updatedAt=remoteUpdatedAt||localUpdatedAt;
    academyContext.conflict=false;
    const dialog=$("#record-dialog");
    const form=dialog?.querySelector("#parent-share-link-form");
    if(dialog?.open&&form){
      if(form.dataset.pendingSave!=="1"){
        const scope=form.dataset.scope;
        const value=form.dataset.value;
        openParentShareDialog(scope,value);
      }
    }else if(currentPage==="parentLinks"){
      renderPage();
    }

  }catch(error){
    console.error("Could not synchronize parent link settings.",error);
  }
}

async function syncParentLinkStateBeforeSave() {
  if(!supabaseClient||!academyContext)throw new Error("ยังเชื่อมต่อฐานข้อมูลไม่สำเร็จ จึงบันทึกการแชร์ไม่ได้");
  try{
    const {data:state,error}=await supabaseClient.rpc("get_academy_state",{p_academy_id:currentAcademyId()});
    if(error)throw error;
    const remoteUpdatedAt=state?.updatedAt||null;
    const localUpdatedAt=academyContext.updatedAt||null;
    if(remoteUpdatedAt&&localUpdatedAt&&Date.parse(remoteUpdatedAt)<Date.parse(localUpdatedAt))return;
    data=normalizeData(state?.data||blankData());
    academyContext.updatedAt=remoteUpdatedAt||localUpdatedAt;
    academyContext.conflict=false;
  }catch(error){
    console.error("Could not sync parent link state before saving.",error);
    throw error;
  }
}

function setupParentLinkSync() {
  if(parentLinkSyncChannel)return;
  try{
    parentLinkSyncChannel=new BroadcastChannel("academy-parent-link-sync");
    parentLinkSyncChannel.onmessage=(event)=>{
      if(event?.data?.type==="parent-link-updated")reloadParentLinkStateFromSupabase();
    };
  }catch{}
  window.addEventListener("storage",(event)=>{
    if(event.key==="academy-parent-link-sync"){
      reloadParentLinkStateFromSupabase();
    }
  });
  window.addEventListener("focus",()=>reloadParentLinkStateFromSupabase());
  document.addEventListener("visibilitychange",()=>{
    if(document.visibilityState==="visible")reloadParentLinkStateFromSupabase();
  });
  setInterval(()=>{
    if(document.visibilityState==="visible")reloadParentLinkStateFromSupabase();
  },5000);
}

async function updateExistingParentLinkSettings(form) {
  const linkId=form?.dataset?.linkId;
  if(!linkId)return;
  for(let attempt=0;attempt<2;attempt+=1){
    await syncParentLinkStateBeforeSave();
    const link=data.preferences.parentLinks.find((item)=>(item.id||item.tokenHash||item.token)===linkId);
    if(!link)throw new Error("ลิงก์นี้ไม่อยู่ในข้อมูลล่าสุด กรุณาปิดแล้วเปิดการตั้งค่าใหม่");
    const mode=form.dataset.shareMode||"all";
    const sections=[...form.querySelectorAll('input[name="shareSections"]:checked')].map((input)=>input.value);
    const previousSharedSections=data.preferences.parentShareDefaults;
    const previousLinkSettings=data.preferences.parentLinks.map((item)=>({
      link:item,mode:item.mode,sections:item.sections,allSections:item.allSections,customSections:item.customSections
    }));
    link.mode=mode;
    link.sections=sections;
    if(mode==="all"){
      link.allSections=[...sections];
      setGlobalParentShareSections(sections);
    }else{
      link.customSections=[...sections];
    }
    const saved=await saveData("บันทึกการตั้งค่าลิงก์ผู้ปกครองแล้ว");
    if(saved!==false){
      broadcastParentLinkChange(link);
      return saved;
    }
    if(academyContext?.conflict&&attempt===0)continue;
    data.preferences.parentShareDefaults=previousSharedSections;
    previousLinkSettings.forEach(({link:item,mode:previousMode,sections:previousSections,allSections,customSections})=>{
      item.mode=previousMode;
      item.sections=previousSections;
      item.allSections=allSections;
      item.customSections=customSections;
    });
    return saved;
  }
  return false;
}

async function ensureAndAutoSaveParentLink(form) {
  if(!form)return;
  form.dataset.pendingSaveCount=String(Number(form.dataset.pendingSaveCount||0)+1);
  form.dataset.pendingSave="1";
  const operation=parentLinkSaveQueue.catch((error)=>{
    console.error("Previous parent-link save failed.",error);
  }).then(async()=>{
    try{
      if(form.dataset.linkId)return await updateExistingParentLinkSettings(form);
      await syncParentLinkStateBeforeSave();
      const scope=form.dataset.scope;
      const value=form.dataset.value;
      if(!scope||!value)return;
      const mode=form.dataset.shareMode||"all";
      const sections=[...form.querySelectorAll('input[name="shareSections"]:checked')].map((input)=>input.value);
      const allSections=mode==="all"?sections:(form.dataset.allSelection||sections.join(",")).split(",").filter(Boolean);
      const customSections=mode==="custom"?sections:(form.dataset.customSelection||sections.join(",")).split(",").filter(Boolean);
      form.dataset.creating="1";
      return await createParentLink(scope,value,sections,{mode,allSections,customSections},(link)=>{
        form.dataset.linkId=link.id||"";
        broadcastParentLinkChange(link);
        showParentShareLinkResult(form);
      });
    }catch(error){
      console.error("Could not save parent share settings.",error);
      showToast(error.message||"บันทึกการตั้งค่าการแชร์ไม่สำเร็จ");
      return false;
    }finally{
      delete form.dataset.creating;
      const remaining=Number(form.dataset.pendingSaveCount||1)-1;
      if(remaining>0){
        form.dataset.pendingSaveCount=String(remaining);
      }else{
        delete form.dataset.pendingSaveCount;
        delete form.dataset.pendingSave;
      }
    }
  });
  parentLinkSaveQueue=operation.then(()=>undefined,(error)=>{
    console.error("Parent-link save queue failed.",error);
  });
  return operation;
}

function showParentShareLinkResult(form) {
  const result=form?.querySelector(".parent-share-result");
  const urlInput=result?.querySelector("[data-parent-share-url]");
  if(!result||!urlInput)return false;
  const link=data.preferences.parentLinks.find((item)=>(item.id||item.tokenHash||item.token)===form.dataset.linkId);
  const url=newParentShare?.id===form.dataset.linkId
    ?newParentShare.url
    :link?.token?parentLinkUrl(link.token):"";
  if(!url){
    form.dataset.linkUrlAvailable="0";
    return false;
  }
  form.dataset.linkUrlAvailable="1";
  urlInput.value=url;
  result.hidden=false;
  return true;
}

async function copyParentShareResult(form) {
  const input=form?.querySelector("[data-parent-share-url]");
  if(!input?.value)return;
  try{
    await navigator.clipboard.writeText(input.value);
    showToast("คัดลอกลิงก์แล้ว");
  }catch(error){
    console.error("Could not copy parent share link.",error);
    input.focus();
    input.select();
    showToast("คัดลอกอัตโนมัติไม่ได้ · ลิงก์ถูกเลือกแล้ว ให้กดคัดลอก");
  }
}

function openParentShareDialog(scope, value) {
  if(!canEditAcademy()){showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");return;}
  if(currentPage==="playerProfile"&&selectedPlayerProfileId){
    scope="player";
    value=selectedPlayerProfileId;
  }
  let label="";
  if(scope==="group")label=`รุ่น ${value}`;
  if(scope==="player"){
    const player=data.players.find((item)=>item.id===value);
    label=player?`นักเตะ ${player.nickname||player.name||""}`:"นักเตะ";
  }
  const form=getRecordDialogForm();
  form.id="parent-share-link-form";
  form.dataset.scope=scope;
  form.dataset.value=value||"";
  const existingLink = scope==="player"
    ? data.preferences.parentLinks.find((link)=>link.scope==="player"&&link.playerId===value)
    : scope==="group"
      ? data.preferences.parentLinks.find((link)=>link.scope==="group"&&link.group===value)
      : data.preferences.parentLinks.find((link)=>link.scope==="all");
  form.dataset.linkId=existingLink?.id||existingLink?.tokenHash||existingLink?.token||"";
  const existingLinkHasUrl=Boolean(existingLink&&(newParentShare?.id===form.dataset.linkId||existingLink.token));
  form.dataset.linkUrlAvailable=existingLinkHasUrl?"1":"0";
  const allDefaultSections=[
    "schedule","attendance","skills","scores","fitness","gym","development","coachNotes",
    "latestMatch","annualMatchSummary","courseRemaining","tuition","personal",
    "heightWeight","readiness","injury","health","pdpa"
  ];
  form.dataset.shareMode=scope==="group"?"custom":existingLink?.mode||"all";
  const hasSharedAllSelection=Array.isArray(data.preferences.parentShareDefaults?.sections);
  const legacyAllSelection=Array.isArray(existingLink?.allSections)
    ?existingLink.allSections
    :(existingLink?.mode==="all"&&Array.isArray(existingLink.sections)?existingLink.sections:null);
  form.dataset.allSelection=(hasSharedAllSelection
    ?data.preferences.parentShareDefaults.sections
    :(legacyAllSelection||allDefaultSections)).join(",");
  form.dataset.customSelection=scope==="group"
    ?(existingLink?.sections?.includes("schedule")===false?"":"schedule")
    :(Array.isArray(existingLink?.customSections)
    ?existingLink.customSections
    :(existingLink?.mode==="custom"&&Array.isArray(existingLink.sections)
      ?existingLink.sections
      :(!existingLink&&scope==="player"?allDefaultSections:[]))).join(",");
  form.dataset.allSelectionInitialized=hasSharedAllSelection||legacyAllSelection?"1":"0";
  form.dataset.customModeInitialized=(scope==="group"||existingLink?.mode==="custom"||(!existingLink&&scope==="player"))?"1":"0";
  const shareSectionOptions=[
    ["schedule","ตารางฝึกซ้อม","แผนซ้อมและกิจกรรมที่กำลังจะมาถึง","▦"],
    ["attendance","การเข้าซ้อม","สรุปวันมา สาย ขาด ลา และเจ็บ","✓"],
    ["skills","ทักษะนักเตะ","ระดับทักษะและพัฒนาการเทียบ","★"],
    ["scores","คะแนนฝึกซ้อม","คะแนนประจำวัน 6 ด้าน พร้อมประวัติพัฒนาการ","◎"],
    ["fitness","ผลทดสอบสมรรถภาพ","ข้อมูลทดสอบสมรรถภาพที่บันทึกไว้","◎"],
    ["gym","เวทเทรนนิ่ง","ท่า เซ็ต ครั้ง น้ำหนัก และบันทึกเวท","🏋"],
    ["development","IDP / แผนพัฒนารายบุคคล","เป้าหมาย พัฒนาการ และข้อสังเกตรายคน","↗"],
    ["coachNotes","บันทึกโค้ชล่าสุด","บันทึกจากโค้ชที่เกี่ยวข้องกับนักเตะ","✎"],
    ["latestMatch","ผลการแข่งขันล่าสุด","คะแนน คู่แข่ง และสถิตินักเตะในแมตช์","⚽"],
    ["annualMatchSummary","สรุปผลงานการแข่งขันทั้งปี","สรุปแมตช์ ประตู แอสซิสต์ และผลปีนี้","🏆"],
    ["courseRemaining","คอร์สคงเหลือ","จำนวนคอร์สหรือระยะเวลาคงเหลือ","⌛"],
    ["tuition","ค่าเรียน / ยอดค้าง","ค่าเรียนต่อเดือนและสถานะการชำระ","฿"],
    ["personal","ข้อมูลส่วนตัว","ชื่อ วันเกิด เพศ กลุ่ม สนาม และผู้ปกครอง","◉"],
    ["profilePhoto","รูปโปรไฟล์นักเตะ","แสดงรูปที่บันทึกไว้ด้วย URL ชั่วคราวที่จำกัดสิทธิ์","▣"],
    ["heightWeight","ส่วนสูง / น้ำหนัก","ข้อมูลร่างกายล่าสุดที่บันทึก","↕"],
    ["readiness","ความพร้อมร่างกาย / ภาระซ้อม","RPE ความพร้อมและภาระการซ้อม","♡"],
    ["injury","การบาดเจ็บ","สถานะพักซ้อม เหตุผล และข้อมูลบาดเจ็บ","＋"],
    ["health","ข้อมูลสุขภาพ","ข้อมูลสุขภาพและข้อควรระวัง","⚕"],
    ["pdpa","สถานะ PDPA","สถานะยินยอมรับข้อมูลให้ผู้ปกครองเห็น","!"]
  ].filter(([key])=>scope==="player"||key==="schedule");
  $("#dialog-eyebrow").textContent="ลิงก์ผู้ปกครอง";
  $("#dialog-title").textContent="สร้างลิงก์ผู้ปกครอง";
  $("#dialog-description").textContent=scope==="player"
    ?`ลิงก์นี้แสดงข้อมูลของ ${label||"นักเตะคนนี้"} เท่านั้น`
    :"ลิงก์รุ่นนี้แชร์เฉพาะตารางฝึกซ้อมของรุ่นที่เลือก";
  $("#record-dialog").classList.add("parent-share-dialog");
  form.innerHTML=`
    <button type="submit" class="button button-primary parent-share-create field-span">${existingLink&&!existingLinkHasUrl?"สร้างลิงก์ใหม่":existingLink?"บันทึกการตั้งค่า":"สร้างลิงก์"}</button>
    <section class="parent-share-result field-span" hidden aria-live="polite">
      <div class="parent-share-result-heading"><strong>ลิงก์พร้อมแล้ว</strong><small>คัดลอกลิงก์นี้แล้วส่งให้ผู้ปกครองได้เลย</small></div>
      <div class="parent-share-result-row">
        <input type="url" readonly data-parent-share-url aria-label="ลิงก์สำหรับผู้ปกครอง">
        <button type="button" class="button button-secondary" data-copy-parent-share>คัดลอกลิงก์</button>
      </div>
    </section>
    ${scope==="player"?`<section class="parent-share-range field-span">
      <button type="button" id="parent-share-mode-all" class="parent-share-range-option active" data-share-mode="all" aria-pressed="true">ค่ารวม (ทุกคน)</button>
      <button type="button" id="parent-share-mode-custom" class="parent-share-range-option" data-share-mode="custom" aria-pressed="false">ตั้งเฉพาะ</button>
    </section>`:""}
    <div class="parent-share-notice field-span">${scope==="player"
      ?"ค่ารวม (ทุกคน): ใช้ชุดเปิด–ปิดหมวดเดียวกันกับทุกคน · ตั้งเฉพาะ: ชุดเปิด–ปิดนี้เป็นของนักเตะคนนี้เท่านั้น · รูปจะแสดงด้วย URL ชั่วคราวเมื่อเปิดหมวดรูปโปรไฟล์"
      :"ลิงก์รุ่นแสดงเฉพาะตารางฝึกซ้อม ส่วนข้อมูลรายบุคคลต้องสร้างลิงก์จากหน้าโปรไฟล์นักเตะ"}</div>
    <section class="parent-share-options field-span">
      <div class="parent-share-options-head"><div><strong>ผลลัพธ์ของการแชร์</strong><small>ผู้ปกครองเห็นเฉพาะรายการที่เปิดไว้</small></div></div>
      ${shareSectionOptions.map(([key,title,desc,icon])=>`
        <label class="parent-share-toggle">
          <span class="parent-share-toggle-icon">${icon}</span>
          <span class="parent-share-toggle-copy"><strong>${title}</strong><small>${desc}</small></span>
          <input type="checkbox" name="shareSections" value="${key}" checked>
          <span class="parent-share-switch" aria-hidden="true"></span>
        </label>`).join("")}
    </section>
    <div class="form-actions field-span">
      <button type="button" class="button button-secondary" data-close-dialog>ปิด</button>
    </div>`;
  $("#record-dialog").showModal();
  form.querySelector("[data-copy-parent-share]")?.addEventListener("click",()=>copyParentShareResult(form));
  showParentShareLinkResult(form);
  const syncShareMode=()=>{
    const mode=form.dataset.shareMode||"all";
    form.querySelectorAll('[data-share-mode]').forEach((button)=>{
      const active=button.dataset.shareMode===mode;
      button.classList.toggle("active",active);
      button.setAttribute("aria-pressed",String(active));
    });
    if(mode==="all"){
      form.querySelectorAll('input[name="shareSections"]').forEach((input)=>{
        const allSelection=new Set((form.dataset.allSelection||"").split(",").filter(Boolean));
        input.checked=form.dataset.allSelectionInitialized==="1"?allSelection.has(input.value):allDefaultSections.includes(input.value);
        input.disabled=false;
      });
      form.dataset.allSelectionInitialized="1";
      form.dataset.allSelection=[...form.querySelectorAll('input[name="shareSections"]:checked')].map((input)=>input.value).join(",");
      return;
    }
    if(mode==="custom"){
      const saved=new Set((form.dataset.customSelection||"").split(",").filter(Boolean));
      const allSelection=(form.dataset.allSelection||"").split(",").filter(Boolean);
      const hasSavedSelection=form.dataset.customModeInitialized==="1";
      form.querySelectorAll('input[name="shareSections"]').forEach((input)=>{
        input.disabled=false;
        input.checked=hasSavedSelection
          ?saved.has(input.value)
          :(form.dataset.linkId? (allSelection.length?allSelection.includes(input.value):false) : false);
      });
      form.dataset.customModeInitialized="1";
    }
  };
  form.querySelectorAll('[data-share-mode]').forEach((button)=>{
    button.addEventListener("click",()=>{
      form.dataset.shareMode=button.dataset.shareMode||"all";
      syncShareMode();
      ensureAndAutoSaveParentLink(form);
    });
  });
  form.querySelectorAll('input[name="shareSections"]').forEach((input)=>{
    input.addEventListener("change",()=>{
      const mode=form.dataset.shareMode||"all";
      if(mode==="all"){
        form.dataset.allSelection=[...form.querySelectorAll('input[name="shareSections"]:checked')].map((item)=>item.value).join(",");
      }else{
        form.dataset.customSelection=[...form.querySelectorAll('input[name="shareSections"]:checked')].map((item)=>item.value).join(",");
        form.dataset.customModeInitialized="1";
      }
      ensureAndAutoSaveParentLink(form);
    });
  });
  form.querySelectorAll('.parent-share-toggle').forEach((row)=>{
    row.addEventListener("click",(event)=>{
      if(event.target.matches('input[name="shareSections"]'))return;
      const input=row.querySelector('input[name="shareSections"]');
      if(!input||input.disabled)return;
      event.preventDefault();
      input.checked=!input.checked;
      input.dispatchEvent(new Event("change",{bubbles:true}));
    });
  });
  syncShareMode();
}

async function submitParentAttendance(form) {
  if (!loadedParentShare?.canSubmitAttendance || !parentPreviewToken) {
    showToast("ลิงก์นี้ไม่สามารถส่งคำแจ้งได้");
    return;
  }
  const values = new FormData(form);
  const request = {
    date: String(values.get("sessionDate") || ""),
    status: String(values.get("status") || ""),
    note: String(values.get("note") || "").trim()
  };
  try {
    const { error } = await supabaseClient.rpc("submit_parent_attendance_request", {
      p_token: parentPreviewToken,
      p_session_date: request.date,
      p_status: request.status,
      p_note: request.note || null
    });
    if (error) throw error;
    parentRequestSubmitted = request;
    renderParentPortal(loadedParentShare);
  } catch (error) {
    console.error("Could not submit parent attendance request.", error);
    showToast(error.message || "ส่งคำแจ้งไม่สำเร็จ");
  }
}

function renderParentLinks() {
  const canManageLinks=canEditAcademy();
  const groups = [...new Set(data.players.map((player) => player.group).filter(Boolean))].sort();
  const groupCards = groups.map((group) => {
    const count = data.players.filter((player) => player.group === group).length;
    return `<article class="feature-card"><h3>รุ่น ${escapeHTML(group)}</h3><p>${count} คน · แชร์ตารางฝึกซ้อมของรุ่น</p>
      ${canManageLinks?`<button class="button button-secondary button-small" data-action="open-parent-share-dialog" data-parent-scope="group" data-parent-value="${escapeHTML(group)}">สร้างลิงก์ทั้งรุ่น</button>`:""}</article>`;
  }).join("");
  const playerRows = data.players.map((player) => `<tr>
    <td>${canManageLinks?`<label class="parent-player-select"><input type="checkbox" name="parentPlayerIds" value="${escapeHTML(player.id)}"><span>${renderPlayerNameLink(player)}</span></label>`:renderPlayerNameLink(player)}</td><td>${escapeHTML(player.group || "—")}</td>
    <td>${canManageLinks?`<button class="button button-secondary button-small" data-action="open-parent-share-dialog" data-parent-scope="player" data-parent-value="${escapeHTML(player.id)}">สร้างลิงก์รายคน</button>`:"—"}</td>
  </tr>`).join("");
  const linkRows = data.preferences.parentLinks.map((link) => {
    const linkId = link.id || link.tokenHash || link.token;
    const url = newParentShare?.id === linkId ? newParentShare.url : link.token ? parentLinkUrl(link.token) : "";
    const linkedPlayer = link.scope === "player" ? data.players.find((player) => player.id === link.playerId) : null;
    const label = linkedPlayer ? renderPlayerNameLink(linkedPlayer, parentLinkLabel(link)) : escapeHTML(parentLinkLabel(link));
    return `<article class="parent-link-card">
      <div><strong>${label}</strong><small>สร้างเมื่อ ${escapeHTML(formatDate(link.createdAt || todayISO()))}</small>
        ${url ? `<code>${escapeHTML(url)}</code>` : `<small>ลิงก์จะแสดงเฉพาะหลังสร้าง · หากสูญหายให้ลบแล้วสร้างใหม่</small>`}
      </div>
      <div class="toolbar">
        ${url ? `<button class="button button-secondary button-small" data-action="parent-copy-link" data-parent-link-id="${escapeHTML(linkId)}">คัดลอกลิงก์</button><button class="button button-secondary button-small" data-action="parent-open-link" data-parent-link-id="${escapeHTML(linkId)}">เปิดหน้า</button>` : ""}
        ${canManageLinks?`<button class="button button-danger button-small" data-action="parent-delete-link" data-parent-link-id="${escapeHTML(linkId)}" aria-label="เพิกถอนลิงก์">เพิกถอน</button>`:""}
      </div>
    </article>`;
  }).join("");
  const pendingRequests = parentAttendanceRequests.filter((request) => request.status === "pending");
  const requestRows = pendingRequests.map((request) => {
    const player = data.players.find((item) => String(item.id) === String(request.player_id));
    const message = `${data.academy.name || "อคาเดมี"} · คำแจ้งจากผู้ปกครอง\nนักเตะ: ${player?.nickname || player?.name || "นักเตะ"} · รุ่น ${player?.group || "—"}\nวันที่: ${formatDate(request.session_date)} · สถานะ: ${request.requested_status}${request.note ? `\nหมายเหตุ: ${request.note}` : ""}`;
    return `<article class="parent-link-card"><div><strong>${renderPlayerNameLink(player, player?.nickname || player?.name || "นักเตะ")}</strong>
      <small>${escapeHTML(formatDateTime(request.submitted_at))} · ${escapeHTML(formatDate(request.session_date))} · ${escapeHTML(request.requested_status)}</small>
      ${request.note ? `<p>${escapeHTML(request.note)}</p>` : ""}</div>
      <div class="toolbar"><button type="button" class="button button-secondary button-small" data-action="share-parent-request" data-request-message="${escapeHTML(message)}">LINE</button>
        <button type="button" class="button button-primary button-small" data-action="approve-parent-attendance" data-request-id="${escapeHTML(request.id)}">อนุมัติ</button>
        <button type="button" class="button button-danger button-small" data-action="reject-parent-attendance" data-request-id="${escapeHTML(request.id)}">ปฏิเสธ</button></div></article>`;
  }).join("");
  return `<div class="welcome-row"><div><h2>ลิงก์ผู้ปกครอง</h2><p>สร้างลิงก์สำหรับดูตารางของรุ่นหรือสรุปของนักเตะรายคน</p></div></div>
    <p class="notice">ลิงก์กลุ่มแสดงตารางซ้อม ส่วนลิงก์รายคนแสดงชื่อ กลุ่ม สรุปการเข้าซ้อม และรายการแมตช์ล่าสุด ผู้ปกครองสามารถส่งคำแจ้งล่วงหน้าเพื่อให้โค้ชพิจารณาได้ · ผู้ที่ได้รับลิงก์เปิดได้โดยไม่ต้องเข้าสู่ระบบ</p>
    <section class="panel"><div class="panel-heading"><div><h3>แชร์ตารางฝึกซ้อมทั้งรุ่น</h3><p>หน้าแชร์จะแสดงเฉพาะตารางที่ตรงกับรุ่น ไม่แสดงรายชื่อนักเตะ</p></div></div>
      ${groupCards ? `<div class="feature-grid">${groupCards}</div>` : `<div class="empty-state">เพิ่มข้อมูลรุ่นของนักเตะก่อน จึงจะสร้างลิงก์กลุ่มได้</div>`}
    </section>
    <section class="panel"><div class="panel-heading"><div><h3>แชร์สรุปรายคน</h3><p>ลิงก์รายคนจะแสดงเฉพาะสรุปการเข้าซ้อมและตารางของนักเตะคนนั้น</p></div></div>
      ${playerRows ? `${canManageLinks?`<div class="toolbar"><button type="button" class="button button-secondary button-small" data-action="select-all-parent-players">เลือกทั้งหมด</button><button type="button" class="button button-primary button-small" data-action="create-multiple-parent-links">สร้างลิงก์ที่เลือก</button></div>`:""}<div class="table-wrap"><table><thead><tr><th>${canManageLinks?"เลือกนักเตะ":"นักเตะ"}</th><th>รุ่น</th><th>${canManageLinks?"จัดการ":"ลิงก์"}</th></tr></thead><tbody>${playerRows}</tbody></table></div>` : `<div class="empty-state">ยังไม่มีนักเตะ</div>`}
    </section>
    <section class="panel"><div class="panel-heading"><div><h3>ลิงก์ที่สร้างไว้</h3><p>${canManageLinks?"เปิดหน้า คัดลอก หรือเพิกถอนลิงก์ได้":"เปิดหรือคัดลอกลิงก์ที่มีอยู่"}</p></div></div>
      ${linkRows ? `<div class="parent-link-list">${linkRows}</div>` : `<div class="empty-state">ยังไม่มีลิงก์ผู้ปกครอง</div>`}
    </section>
    ${canEditAcademy()?`<section class="panel"><div class="panel-heading"><div><h3>คำแจ้งมา/ลาจากผู้ปกครอง</h3><p>${pendingRequests.length} คำขอรอพิจารณา</p></div><button type="button" class="button button-secondary button-small" data-action="refresh-parent-requests">รีเฟรช</button></div>
      ${parentRequestsError?`<p class="form-message" role="alert">${escapeHTML(parentRequestsError)}</p>`:""}
      ${pendingRequests.length?`<div class="parent-link-list">${requestRows}</div>`:`<div class="empty-state">${parentRequestsLoading?"กำลังโหลดคำขอ...":"ไม่มีคำขอที่รอพิจารณา"}</div>`}
    </section>`:""}`;
}

function renderParentPortal(share) {
  if (loadedParentShare?.player?.id !== share?.player?.id) parentRequestSubmitted = null;
  loadedParentShare = share;
  const portal = $("#parent-portal");
  document.body.classList.remove("logged-out");
  document.body.classList.add("parent-view");
  if (!share || !["group", "player"].includes(share.scope) || !Array.isArray(share.sections)) {
    portal.innerHTML = `<div class="parent-portal-shell"><header class="parent-portal-header"><span class="brand-mark">⚽</span><strong>ห้องเรียนฟุตบอล</strong></header>
      <section class="parent-portal-card"><h1>เปิดลิงก์ไม่ได้</h1><p>ลิงก์อาจถูกเพิกถอน หมดอายุ หรือฐานข้อมูลยังไม่ได้อัปเดตฟังก์ชันแชร์ข้อมูล</p>
        <p class="notice">ให้ติดตั้ง supabase/parent-share-sections.sql เวอร์ชันล่าสุดใน Supabase SQL Editor แล้วสร้างลิงก์ใหม่</p>
        <a class="button button-primary" href="${escapeHTML(location.pathname)}">กลับหน้าแอป</a></section></div>`;
    return;
  }
  const parentShareIncludes=(key)=>share.sections.includes(key);
  const sessions = parentShareIncludes("schedule") && Array.isArray(share.schedule) ? share.schedule : [];
  const sessionContent = sessions.length ? sessions.map((item) => `<article class="parent-session">
    <div><strong>${escapeHTML(item.title || item.type || "กิจกรรมฝึกซ้อม")}</strong><small>${formatDate(item.date)} · ${escapeHTML(item.time || "เวลาไม่ระบุ")}</small></div>
    <span>${escapeHTML(item.location || item.branch || item.type || "กิจกรรม")}</span>
  </article>`).join("") : `<div class="empty-state">ยังไม่มีตารางฝึกซ้อมที่กำลังจะมาถึง</div>`;
  const group = share.scope === "group" ? share.group : share.player?.group;
  const pageTitle = share.scope === "player"
    ? share.player?.name || "สรุปนักเตะ"
    : `ตารางฝึกซ้อม · รุ่น ${group || "ทุกกลุ่ม"}`;
  const personalDetails=parentShareIncludes("personal")
    ?[
      ["ชื่อ-นามสกุล",share.player?.fullName],
      ["วันเกิด",share.player?.birthDate?formatDate(share.player.birthDate):""],
      ["อายุ",share.player?.age?`${share.player.age} ปี`:""],
      ["เพศ",share.player?.gender],
      ["ตำแหน่ง",share.player?.position],
      ["สนาม / สาขา",share.player?.branch],
      ["สถานะ",share.player?.status],
      ["ผู้ปกครอง",share.player?.guardian],
      ["ความสัมพันธ์",share.player?.guardianRelationship],
      ["เบอร์ติดต่อ",share.player?.phone],
      ["เบอร์ติดต่อสำรอง",share.player?.guardianPhone2],
      ["LINE",share.player?.lineContact],
      ["Facebook",share.player?.facebook],
      ["วันที่สมัคร",share.player?.joined?formatDate(share.player.joined):""]
    ].filter(([,value])=>value!==null&&value!==undefined&&String(value).trim()!=="")
      .map(([label,value])=>`<div class="parent-session"><strong>${label}</strong><span>${escapeHTML(value)}</span></div>`).join("")
    :"";
  const personalSummary = share.scope === "player" && (parentShareIncludes("personal")||parentShareIncludes("attendance")||parentShareIncludes("heightWeight"))
    ? `<section class="parent-portal-card parent-portal-profile-card"><p class="parent-portal-eyebrow">${parentShareIncludes("attendance")?`สรุปการเข้าซ้อม · `:""}${escapeHTML(group || "ไม่ระบุรุ่น")}</p>
      <h2>${parentShareIncludes("personal")?"ข้อมูลส่วนตัว":parentShareIncludes("attendance")?"สรุปการเข้าซ้อม":"ข้อมูลร่างกาย"}</h2>
      ${personalDetails}
      ${parentShareIncludes("heightWeight")&&(share.player?.heightCm||share.player?.weightKg)?`<p>${share.player?.heightCm?`ส่วนสูง ${escapeHTML(share.player.heightCm)} ซม.`:""}${share.player?.heightCm&&share.player?.weightKg?" · ":""}${share.player?.weightKg?`น้ำหนัก ${escapeHTML(share.player.weightKg)} กก.`:""}</p>`:""}
      ${parentShareIncludes("attendance")?`<div class="parent-attendance-grid">${["มา","สาย","ขาด","ลา","เจ็บ"].map((status) => `<div><small>${status}</small><strong>${Number(share.attendance?.[status] || 0)}</strong></div>`).join("")}</div>`:""}</section>`
    : "";
  const latestMatch=share.latestMatch;
  const playerStats=latestMatch?.playerStats||{};
  const latestMatchContent=latestMatch
    ? `<div class="parent-session"><div><strong>${escapeHTML(latestMatch.opponent||"แมตช์ล่าสุด")}</strong><small>${formatDate(latestMatch.date)}${latestMatch.competition?` · ${escapeHTML(latestMatch.competition)}`:""}</small>
      <small>${Number(playerStats.minutes||0)} นาที · ${Number(playerStats.goals||0)} ประตู · ${Number(playerStats.assists||0)} แอสซิสต์${playerStats.rating?` · เรตติ้ง ${escapeHTML(playerStats.rating)}/10`:""}</small></div><span>${escapeHTML(latestMatch.score||"ยังไม่มีผล")}</span></div>`
    : `<div class="empty-state">ยังไม่มีแมตช์ที่บันทึกสำหรับนักเตะคนนี้</div>`;
  const playerExtraCards=[];
  if(parentShareIncludes("skills")){
    const skill=Number(share.player?.skill||0);
    playerExtraCards.push(`<section class="parent-portal-card"><h2>ทักษะนักเตะ</h2><div class="parent-attendance-grid"><div><small>ระดับทักษะ</small><strong>${skill?escapeHTML(skill.toFixed?skill.toFixed(1):skill):"—"}</strong></div></div></section>`);
  }
  if(parentShareIncludes("scores")){
    const rows=Array.isArray(share.scores)?share.scores:[];
    playerExtraCards.push(`<section class="parent-portal-card"><h2>คะแนนฝึกซ้อม</h2>${rows.length?rows.map((item)=>{
      const categories=TRAINING_SCORE_CATEGORIES
        .filter(([key])=>Number(item[key])>0)
        .map(([key,label])=>`${label} ${escapeHTML(item[key])}/10`);
      const legacy=[["ทักษะ",item.skill],["ความพยายาม",item.effort],["ทีมเวิร์ก",item.teamwork]]
        .filter(([,value])=>Number(value)>0)
        .map(([label,value])=>`${label} ${escapeHTML(value)}/5`);
      const summary=categories.length?categories.join(" · "):legacy.join(" · ")||"ไม่มีคะแนนรายด้าน";
      const average=trainingScoreAverage(item);
      return `<div class="parent-session"><div><strong>${escapeHTML(formatDate(item.date))} · ${average===null?"—":`${average.toFixed(1)}/10`}</strong><small>${summary}</small>${item.note?`<small>${escapeHTML(item.note)}</small>`:""}</div></div>`;
    }).join(""):`<div class="empty-state">ยังไม่มีคะแนนฝึกซ้อม</div>`}</section>`);
  }
  if(parentShareIncludes("fitness")){
    const rows=Array.isArray(share.fitnessTests)?share.fitnessTests:[];
    playerExtraCards.push(`<section class="parent-portal-card"><h2>ผลทดสอบสมรรถภาพ</h2>${rows.length?rows.map((item)=>`<div class="parent-session"><div><strong>${escapeHTML(item.test||"ผลทดสอบ")}</strong><small>${escapeHTML(formatDate(item.date))}</small>${item.note?`<small>${escapeHTML(item.note)}</small>`:""}</div><span>${escapeHTML(item.result??"—")} ${escapeHTML(item.unit||"")}</span></div>`).join(""):`<div class="empty-state">ยังไม่มีผลทดสอบสมรรถภาพ</div>`}</section>`);
  }
  if(parentShareIncludes("gym")){
    const rows=Array.isArray(share.gymLogs)?share.gymLogs:[];
    playerExtraCards.push(`<section class="parent-portal-card"><h2>เวทเทรนนิ่ง</h2>${rows.length?rows.map((item)=>`<div class="parent-session"><div><strong>${escapeHTML(item.exercise||"เวทเทรนนิ่ง")}</strong><small>${escapeHTML(formatDate(item.date))} · ${escapeHTML(item.sets||"—")} เซ็ต · ${escapeHTML(item.reps||"—")} ครั้ง${item.weight?` · ${escapeHTML(item.weight)} กก.`:""}</small>${item.note?`<small>${escapeHTML(item.note)}</small>`:""}</div></div>`).join(""):`<div class="empty-state">ยังไม่มีบันทึกเวทเทรนนิ่ง</div>`}</section>`);
  }
  if(parentShareIncludes("development")){
    const rows=Array.isArray(share.developments)?share.developments:[];
    playerExtraCards.push(`<section class="parent-portal-card"><h2>IDP / แผนพัฒนารายบุคคล</h2>${rows.length?rows.map((item)=>`<div class="parent-session"><div><strong>${escapeHTML(item.category||"พัฒนาการ")}</strong><small>${escapeHTML(formatDate(item.date))} · ${escapeHTML(item.rating||"—")}/5</small>${item.goal?`<small>เป้าหมาย: ${escapeHTML(item.goal)}</small>`:""}${item.note?`<small>${escapeHTML(item.note)}</small>`:""}</div></div>`).join(""):`<div class="empty-state">ยังไม่มีแผนพัฒนารายบุคคล</div>`}</section>`);
  }
  if(parentShareIncludes("coachNotes")){
    const rows=Array.isArray(share.coachNotes)?share.coachNotes:[];
    playerExtraCards.push(`<section class="parent-portal-card"><h2>บันทึกโค้ชล่าสุด</h2>${rows.length?rows.map((item)=>`<div class="parent-session"><div><strong>${escapeHTML(item.category||"บันทึกโค้ช")}</strong><small>${escapeHTML(formatDate(item.date))}</small></div><span>${escapeHTML(item.note||"—")}</span></div>`).join(""):`<div class="empty-state">ยังไม่มีบันทึกโค้ช</div>`}</section>`);
  }
  if(parentShareIncludes("annualMatchSummary")){
    const summary=share.annualMatchSummary||{};
    playerExtraCards.push(`<section class="parent-portal-card"><h2>สรุปผลงานการแข่งขันทั้งปี</h2><div class="parent-attendance-grid"><div><small>แมตช์</small><strong>${escapeHTML(summary.matches??0)}</strong></div><div><small>ชนะ</small><strong>${escapeHTML(summary.wins??0)}</strong></div><div><small>ประตู</small><strong>${escapeHTML(summary.goals??0)}</strong></div><div><small>แอสซิสต์</small><strong>${escapeHTML(summary.assists??0)}</strong></div></div></section>`);
  }
  if(parentShareIncludes("courseRemaining")){
    playerExtraCards.push(`<section class="parent-portal-card"><h2>คอร์สคงเหลือ</h2><div class="parent-attendance-grid"><div><small>คงเหลือ</small><strong>${escapeHTML(share.player?.courseRemaining??"—")}</strong></div></div></section>`);
  }
  if(parentShareIncludes("tuition")){
    const tuition=share.tuition||{};
    playerExtraCards.push(`<section class="parent-portal-card"><h2>ค่าเรียน / ยอดค้าง</h2><div class="parent-attendance-grid"><div><small>ค่าเรียนต่อเดือน</small><strong>${tuition.monthlyFee!==undefined&&tuition.monthlyFee!==""?escapeHTML(formatMoney(tuition.monthlyFee)):"—"}</strong></div><div><small>ยอดค้าง</small><strong>${tuition.outstanding!==undefined?escapeHTML(formatMoney(tuition.outstanding)):"—"}</strong></div></div></section>`);
  }
  if(parentShareIncludes("readiness")){
    const wellness=share.readiness||{};
    playerExtraCards.push(`<section class="parent-portal-card"><h2>ความพร้อมร่างกาย / ภาระซ้อม</h2><div class="parent-attendance-grid"><div><small>ความพร้อม</small><strong>${escapeHTML(wellness.readiness??"—")}</strong></div><div><small>RPE</small><strong>${escapeHTML(wellness.rpe??"—")}</strong></div><div><small>การนอน</small><strong>${escapeHTML(wellness.sleep??"—")}</strong></div><div><small>พลังงาน</small><strong>${escapeHTML(wellness.energy??"—")}</strong></div><div><small>อาการล้า</small><strong>${escapeHTML(wellness.soreness??"—")}</strong></div></div>${wellness.note?`<p>${escapeHTML(wellness.note)}</p>`:""}</section>`);
  }
  if(parentShareIncludes("injury")){
    const injury=share.injury||{};
    const injuryDetails=[injury.status,injury.restReason,injury.restSince?formatDate(injury.restSince):"",injury.note].filter(Boolean);
    playerExtraCards.push(`<section class="parent-portal-card"><h2>การบาดเจ็บ</h2><p>${escapeHTML(injuryDetails.join(" · ")||"ไม่มีข้อมูลการบาดเจ็บ")}</p></section>`);
  }
  if(parentShareIncludes("health")){
    playerExtraCards.push(`<section class="parent-portal-card"><h2>ข้อมูลสุขภาพ</h2><p>${escapeHTML(share.health?.notes||"ไม่มีข้อมูลสุขภาพที่บันทึก")}</p></section>`);
  }
  if(parentShareIncludes("pdpa")){
    playerExtraCards.push(`<section class="parent-portal-card"><h2>สถานะ PDPA</h2><p>${escapeHTML(share.player?.guardianConsent||"รอยืนยัน")}</p></section>`);
  }
  const updateContent=`<p class="parent-portal-updated"><span class="parent-portal-live-dot"></span>อัปเดตข้อมูลล่าสุด ${escapeHTML(formatDateTime(share.updatedAt))}</p>`;
  const playerName=String(share.player?.name||"นักเตะ");
  const playerInitial=playerName.trim().charAt(0)||"น";
  const playerPhotoMarkup=share.scope==="player"&&parentShareIncludes("profilePhoto")&&share.player?.profilePhotoUrl
    ?`<img src="${escapeHTML(share.player.profilePhotoUrl)}" alt="รูปของ ${escapeHTML(playerName)}">`
    :`<span aria-hidden="true">${escapeHTML(playerInitial)}</span>`;
  const playerPhotoNotice=share.scope==="player"&&parentShareIncludes("profilePhoto")&&!share.player?.profilePhotoUrl
    ?`<p class="parent-photo-notice">${share.player?.profilePhotoPath
      ?"รูปยังโหลดไม่ได้ · โปรดตรวจสอบ Edge Function parent-photo-url"
      :Object.prototype.hasOwnProperty.call(share.player||{},"profilePhotoPath")
        ?"ยังไม่มีรูปโปรไฟล์ที่บันทึกไว้"
        :"ฐานข้อมูลยังไม่ส่งข้อมูลรูป · โปรดอัปเดต parent-share-sections.sql"}</p>`:"";
  const heroMetadata=share.scope==="player"
    ?[group,share.player?.position].filter(Boolean).map((value)=>`<span>${escapeHTML(value)}</span>`).join("")
    :`<span>ตารางฝึกซ้อม</span><span>${escapeHTML(group||"ทุกกลุ่ม")}</span>`;
  const parentRequestContent=share.scope==="player"&&share.canSubmitAttendance
    ? parentRequestSubmitted
      ? `<section class="parent-portal-card parent-portal-request"><h2>ส่งคำแจ้งแล้ว</h2><p>อคาเดมีได้รับคำแจ้ง ${escapeHTML(parentRequestSubmitted.status)} วันที่ ${escapeHTML(formatDate(parentRequestSubmitted.date))} แล้ว และจะตรวจสอบคำขอ</p>
        <button type="button" class="button button-secondary" data-action="share-parent-confirmation">ส่งข้อความยืนยันทาง LINE</button></section>`
      : `<section class="parent-portal-card parent-portal-request"><h2>แจ้งการมา/ลา</h2><p>ส่งคำขอให้อคาเดมีพิจารณา สถานะจะถูกบันทึกเมื่อทีมงานอนุมัติ</p>
        <form id="parent-attendance-request-form" class="form-grid">
          <label class="field">วันที่ซ้อม<input name="sessionDate" type="date" min="${todayISO()}" max="${shiftDate(60)}" value="${todayISO()}" required></label>
          <label class="field">สถานะ<select name="status" required><option value="ลา">ลา</option><option value="เจ็บ">บาดเจ็บ</option><option value="มาสาย">มาสาย</option></select></label>
          <label class="field field-span">หมายเหตุ (ไม่บังคับ)<textarea name="note" maxlength="500" rows="3"></textarea></label>
          <div class="form-actions"><button type="submit" class="button button-primary">ส่งคำแจ้งให้อคาเดมี</button></div>
        </form></section>`
    : "";
  portal.innerHTML = `<div class="parent-portal-shell">
    <header class="parent-portal-header">
      <div class="parent-portal-brand"><span class="brand-mark">⚽</span><div><strong>${escapeHTML(share.academyName || "ห้องเรียนฟุตบอล")}</strong><small>ACADEMY MANAGER · PARENT PORTAL</small></div></div>
      <span class="parent-portal-access"><span></span> ลิงก์ส่วนตัว</span>
    </header>
    <section class="parent-portal-hero">
      <div class="parent-portal-hero-copy">
        <p class="parent-portal-eyebrow">${share.scope==="player"?"PLAYER REPORT":"TEAM SCHEDULE"}</p>
        <h1>${escapeHTML(pageTitle)}</h1>
        <p>${share.scope === "group" ? "ตารางกิจกรรมที่กำลังจะมาถึงของรุ่นนี้" : "สรุปข้อมูลที่อคาเดมีเลือกแชร์สำหรับผู้ปกครอง"}</p>
        <div class="parent-portal-hero-meta">${heroMetadata}</div>
        ${updateContent}
      </div>
      ${share.scope==="player"?`<div class="parent-portal-avatar">${playerPhotoMarkup}</div>`:`<div class="parent-portal-avatar parent-portal-team-mark" aria-hidden="true">⚽</div>`}
    </section>
    ${playerPhotoNotice}
    <div class="parent-portal-grid">
      ${personalSummary}
      ${share.scope==="player"&&parentShareIncludes("latestMatch")?`<section class="parent-portal-card parent-portal-highlight-card"><h2>แมตช์ล่าสุด</h2>${latestMatchContent}</section>`:""}
      ${playerExtraCards.join("")}
      ${parentShareIncludes("schedule")?`<section class="parent-portal-card parent-portal-schedule"><div class="parent-portal-section-heading"><div><p class="parent-portal-eyebrow">UPCOMING</p><h2>ตารางฝึกซ้อมที่กำลังจะมาถึง</h2></div><span class="parent-portal-section-icon">▦</span></div><div class="parent-session-list">${sessionContent}</div></section>`:""}
      ${parentRequestContent}
    </div>
    <footer class="parent-portal-footer"><p>ข้อมูลนี้จำกัดตามสิทธิ์ของลิงก์ที่อคาเดมีสร้าง · มุมมองสำหรับผู้ปกครอง</p>
      <a class="button button-secondary" href="${escapeHTML(location.pathname)}">กลับหน้าแอป</a></footer>
  </div>`;
  portal.querySelector(".parent-portal-avatar img")?.addEventListener("error",()=>{
    const avatar=portal.querySelector(".parent-portal-avatar");
    if(avatar)avatar.innerHTML=`<span aria-hidden="true">${escapeHTML(playerInitial)}</span>`;
  },{once:true});
}

function playerApplicationUrl(token) {
  const url=new URL(location.href);
  url.search="";
  url.hash="";
  url.searchParams.set("apply",token);
  return url.toString();
}

function renderPlayerApplicationManager() {
  const form=$("#record-dialog form");
  if(!form)return;
  const inviteRows=playerApplicationInvites.map((invite)=>{
    const url=newPlayerApplicationShare?.id===invite.id?newPlayerApplicationShare.url:"";
    return `<article class="parent-link-card"><div><strong>${invite.revoked_at?"เพิกถอนแล้ว":"ลิงก์สมัครผู้ปกครอง"}</strong><small>สร้างเมื่อ ${escapeHTML(formatDate(invite.created_at))}</small>
      ${url?`<code>${escapeHTML(url)}</code>`:`<small>${invite.revoked_at?"ลิงก์นี้ใช้สมัครไม่ได้แล้ว":"ลิงก์เดิมแสดงได้หลังสร้างเท่านั้น"}</small>`}</div>
      <div class="toolbar">${url?`<button type="button" class="button button-secondary button-small" data-action="copy-player-application-link" data-invite-id="${escapeHTML(invite.id)}">คัดลอกลิงก์</button>`:""}
      ${!invite.revoked_at?`<button type="button" class="button button-danger button-small" data-action="revoke-player-application-link" data-invite-id="${escapeHTML(invite.id)}">เพิกถอน</button>`:""}</div></article>`;
  }).join("");
  const pending=playerApplications.filter((application)=>application.status==="pending");
  const applicationRows=pending.map((application)=>`<article class="parent-link-card">
    <div><strong>${escapeHTML(application.player_name)}</strong><small>${escapeHTML(application.group_name)} · ${escapeHTML(application.branch_id||"ไม่ระบุสนาม")} · ส่งเมื่อ ${escapeHTML(formatDateTime(application.submitted_at))}</small>
      <small>ผู้ปกครอง: ${escapeHTML(application.guardian_name)} · ${escapeHTML(application.guardian_phone)}</small></div>
    <div class="toolbar"><button type="button" class="button button-primary button-small" data-action="approve-player-application" data-application-id="${escapeHTML(application.id)}">เพิ่มเป็นนักเตะ</button>
      <button type="button" class="button button-danger button-small" data-action="reject-player-application" data-application-id="${escapeHTML(application.id)}">ปฏิเสธ</button></div>
  </article>`).join("");
  form.id="player-application-manager-form";
  form.innerHTML=`<section class="field-span"><div class="panel-heading"><div><h3>ลิงก์สมัคร</h3><p>ผู้ปกครองเปิดลิงก์เพื่อกรอกข้อมูลได้ โดยไม่ต้องมีบัญชีผู้ใช้</p></div>
      <button type="button" class="button button-primary button-small" data-action="create-player-application-link">สร้างลิงก์ใหม่</button></div>
      ${inviteRows?`<div class="parent-link-list">${inviteRows}</div>`:`<div class="empty-state">ยังไม่มีลิงก์สมัคร</div>`}
      <p class="notice">ลิงก์เป็นข้อมูลลับสำหรับส่งให้ผู้ปกครองเท่านั้น สร้างลิงก์ใหม่หรือเพิกถอนลิงก์เดิมได้ทุกเมื่อ</p></section>
    <section class="field-span"><div class="panel-heading"><div><h3>ใบสมัครที่รอตรวจ</h3><p>${pending.length} รายการ</p></div></div>
      ${applicationRows?`<div class="parent-link-list">${applicationRows}</div>`:`<div class="empty-state">ไม่มีใบสมัครที่รอตรวจ</div>`}</section>
    <div class="form-actions"><button type="button" class="button button-secondary" data-close-dialog>ปิด</button></div>`;
}

async function loadPlayerApplicationAdminData() {
  const [applicationsResult,invitesResult]=await Promise.all([
    supabaseClient.from("player_applications").select("*").eq("academy_id",currentAcademyId()).eq("status","pending").order("submitted_at",{ascending:false}).limit(100),
    supabaseClient.from("player_application_invites").select("id,created_at,revoked_at").eq("academy_id",currentAcademyId()).order("created_at",{ascending:false}).limit(20)
  ]);
  if(applicationsResult.error)throw applicationsResult.error;
  if(invitesResult.error)throw invitesResult.error;
  playerApplications=applicationsResult.data||[];
  playerApplicationInvites=invitesResult.data||[];
}

async function openPlayerApplicationManager() {
  const form=getRecordDialogForm();
  form.id="player-application-manager-form";
  $("#dialog-eyebrow").textContent="รับสมัคร";
  $("#dialog-title").textContent="ใบสมัครผู้ปกครอง";
  $("#dialog-description").textContent="สร้างลิงก์รับสมัครและตรวจใบสมัครที่ส่งเข้ามา";
  form.innerHTML=`<div class="empty-state">กำลังโหลดใบสมัคร...</div>`;
  $("#record-dialog").showModal();
  try{
    await loadPlayerApplicationAdminData();
    renderPlayerApplicationManager();
  }catch(error){
    console.error("Could not load player applications.",error);
    form.innerHTML=`<p class="notice">โหลดใบสมัครไม่ได้: ${escapeHTML(error.message||"โปรดติดตั้ง supabase/player-applications.sql แล้วลองใหม่")}</p>
      <div class="form-actions"><button type="button" class="button button-secondary" data-close-dialog>ปิด</button></div>`;
  }
}

async function createPlayerApplicationLink() {
  if(!currentUser){showToast("กรุณาเข้าสู่ระบบก่อนสร้างลิงก์");return;}
  try{
    const bytes=new Uint8Array(32);
    crypto.getRandomValues(bytes);
    const token=Array.from(bytes).map((byte)=>byte.toString(16).padStart(2,"0")).join("");
    const tokenHash=await hashShareToken(token);
    const {data:invite,error}=await supabaseClient.from("player_application_invites")
      .insert({academy_id:currentAcademyId(),token_hash:tokenHash})
      .select("id,created_at,revoked_at").single();
    if(error)throw error;
    playerApplicationInvites.unshift(invite);
    newPlayerApplicationShare={id:invite.id,url:playerApplicationUrl(token)};
    renderPlayerApplicationManager();
  }catch(error){
    console.error("Could not create player application link.",error);
    showToast(`สร้างลิงก์สมัครไม่สำเร็จ: ${error.message||"โปรดตรวจการตั้งค่าฐานข้อมูล"}`);
  }
}

async function copyPlayerApplicationLink(inviteId) {
  const share=newPlayerApplicationShare?.id===inviteId?newPlayerApplicationShare:null;
  if(!share){showToast("ลิงก์นี้เรียกคืนไม่ได้ · สร้างลิงก์ใหม่หรือใช้ลิงก์ที่คัดลอกไว้");return;}
  try{
    await navigator.clipboard.writeText(share.url);
    showToast("คัดลอกลิงก์สมัครแล้ว");
  }catch(error){
    console.error("Could not copy player application link.",error);
    showToast("คัดลอกไม่ได้ · เลือกและคัดลอก URL ที่แสดงแทน");
  }
}

async function revokePlayerApplicationLink(inviteId) {
  if(!confirm("เพิกถอนลิงก์สมัครนี้ใช่หรือไม่? ผู้ปกครองจะส่งใบสมัครผ่านลิงก์นี้ไม่ได้อีก"))return;
  try{
    const {data:updated,error}=await supabaseClient.from("player_application_invites")
      .update({revoked_at:new Date().toISOString()}).eq("id",inviteId).eq("academy_id",currentAcademyId()).is("revoked_at",null)
      .select("id,created_at,revoked_at").maybeSingle();
    if(error)throw error;
    if(!updated){showToast("ลิงก์นี้ถูกเพิกถอนหรือไม่พบแล้ว");return;}
    playerApplicationInvites=playerApplicationInvites.map((invite)=>invite.id===inviteId?updated:invite);
    if(newPlayerApplicationShare?.id===inviteId)newPlayerApplicationShare=null;
    renderPlayerApplicationManager();
  }catch(error){
    console.error("Could not revoke player application link.",error);
    showToast(`เพิกถอนลิงก์ไม่สำเร็จ: ${error.message||"โปรดลองอีกครั้ง"}`);
  }
}

async function approvePlayerApplication(applicationId) {
  const application=playerApplications.find((item)=>item.id===applicationId);
  if(!application){showToast("ไม่พบใบสมัครนี้");return;}
  let player=data.players.find((item)=>item.applicationId===applicationId);
  if(!player){
    const birth=new Date(`${application.birth_date}T00:00:00`);
    const today=new Date();
    let age=today.getFullYear()-birth.getFullYear();
    if(today.getMonth()<birth.getMonth()||(today.getMonth()===birth.getMonth()&&today.getDate()<birth.getDate()))age--;
    player={
      id:createId(),applicationId,name:application.player_name,nickname:application.nickname||"",
      birthDate:application.birth_date,age,gender:application.gender||"",group:application.group_name,
      branch:application.branch_id||"",guardian:application.guardian_name,
      guardianRelationship:application.guardian_relationship||"",phone:application.guardian_phone,
      medical:application.health_notes||"",guardianConsent:"ยินยอม",joined:application.submitted_at?.slice(0,10)||todayISO(),
      status:"กำลังฝึก"
    };
    data.players.unshift(player);
    if(!await saveData()){
      data.players=data.players.filter((item)=>item.id!==player.id);
      return;
    }
  }
  try{
    const {error}=await supabaseClient.from("player_applications")
      .update({status:"accepted",reviewed_at:new Date().toISOString()})
      .eq("id",applicationId).eq("academy_id",currentAcademyId()).eq("status","pending");
    if(error)throw error;
    playerApplications=playerApplications.filter((item)=>item.id!==applicationId);
    renderPage();
    renderPlayerApplicationManager();
    showToast("เพิ่มผู้สมัครเป็นนักเตะแล้ว");
  }catch(error){
    console.error("Player was saved but application review status could not be updated.",error);
    showToast(`เพิ่มนักเตะแล้ว แต่ปิดสถานะใบสมัครไม่สำเร็จ: ${error.message||"โปรดลองอีกครั้ง"}`);
  }
}

async function rejectPlayerApplication(applicationId) {
  try{
    const {error}=await supabaseClient.from("player_applications")
      .update({status:"rejected",reviewed_at:new Date().toISOString()})
      .eq("id",applicationId).eq("academy_id",currentAcademyId()).eq("status","pending");
    if(error)throw error;
    playerApplications=playerApplications.filter((item)=>item.id!==applicationId);
    renderPage();
    renderPlayerApplicationManager();
  }catch(error){
    console.error("Could not reject player application.",error);
    showToast(`ปฏิเสธใบสมัครไม่สำเร็จ: ${error.message||"โปรดลองอีกครั้ง"}`);
  }
}

async function loadPublicPlayerApplication(token) {
  const portal=$("#parent-portal");
  document.body.classList.remove("logged-out");
  document.body.classList.add("parent-view");
  portal.innerHTML=`<div class="parent-portal-shell"><section class="parent-portal-card" role="status">กำลังเปิดใบสมัคร...</section></div>`;
  try{
    const {data:formConfig,error}=await supabaseClient.rpc("get_player_application_form",{p_token:token});
    if(error)throw error;
    if(!formConfig)throw new Error("ลิงก์สมัครไม่ถูกต้องหรือถูกเพิกถอนแล้ว");
    const groups=Array.isArray(formConfig.groups)?formConfig.groups:[];
    const branches=Array.isArray(formConfig.branches)?formConfig.branches:[];
    portal.innerHTML=`<div class="parent-portal-shell">
      <header class="parent-portal-header"><span class="brand-mark">⚽</span><div><strong>${escapeHTML(formConfig.academyName||"ห้องเรียนฟุตบอล")}</strong><small>ใบสมัครนักเตะ</small></div></header>
      <section class="parent-portal-card"><p class="parent-portal-eyebrow">สมัครเรียนฟุตบอล</p><h1>ใบสมัครนักเตะ</h1>
        <p>กรอกข้อมูลนักเตะและผู้ปกครองเพื่อส่งให้อคาเดมีตรวจสอบ</p>
        <form id="public-player-application-form" class="form-grid">
          <label class="field"><span>ชื่อ-นามสกุลนักเตะ *</span><input name="fullName" maxlength="120" required autocomplete="name"></label>
          <label class="field"><span>ชื่อเล่น</span><input name="nickname" maxlength="80"></label>
          <label class="field"><span>วันเกิด *</span><input name="birthDate" type="date" max="${todayISO()}" required></label>
          <label class="field"><span>เพศ</span><select name="gender"><option value="">ไม่ระบุ</option><option>ชาย</option><option>หญิง</option></select></label>
          <label class="field"><span>รุ่นที่สมัคร *</span><select name="group" required><option value="">เลือกรุ่น</option>${groups.map((group)=>`<option value="${escapeHTML(group)}">${escapeHTML(group)}</option>`).join("")}</select></label>
          <label class="field"><span>สนามที่สะดวก</span><select name="branchId"><option value="">ยังไม่เลือก</option>${branches.map((branch)=>`<option value="${escapeHTML(branch.id)}">${escapeHTML(branch.name)}</option>`).join("")}</select></label>
          <label class="field"><span>ชื่อผู้ปกครอง *</span><input name="guardianName" maxlength="120" required autocomplete="name"></label>
          <label class="field"><span>ความสัมพันธ์</span><input name="guardianRelationship" maxlength="80" placeholder="เช่น บิดา / มารดา"></label>
          <label class="field field-span"><span>เบอร์โทรผู้ปกครอง *</span><input name="guardianPhone" type="tel" maxlength="40" required autocomplete="tel"></label>
          <label class="field field-span"><span>สุขภาพ / อาการแพ้ / ข้อควรระวัง (ถ้ามี)</span><textarea name="healthNotes" maxlength="1000" rows="3"></textarea></label>
          <label class="field field-span consent-field"><input name="consent" type="checkbox" required><span>ข้าพเจ้ายินยอมให้เก็บและใช้ข้อมูลนี้เพื่อพิจารณาการสมัครและดูแลการฝึกซ้อมของนักเตะ</span></label>
          <p class="notice field-span">ข้อมูลใบสมัครจะส่งให้อคาเดมีที่ออกลิงก์นี้เท่านั้น โปรดกรอกข้อมูลสุขภาพเท่าที่จำเป็น</p>
          <div class="form-actions field-span"><button class="button button-primary" type="submit">ส่งใบสมัคร</button></div>
        </form>
      </section>
      <footer class="parent-portal-footer"><p>หากไม่ประสงค์ส่งข้อมูล สามารถปิดหน้านี้ได้</p></footer>
    </div>`;
    const groupSelect=portal.querySelector('[name="group"]');
    if(!groups.length){
      groupSelect.disabled=true;
      portal.querySelector('button[type="submit"]').disabled=true;
      groupSelect.insertAdjacentHTML("afterend",'<small class="form-message">อคาเดมียังไม่ได้ตั้งค่ารุ่นที่เปิดรับสมัคร</small>');
    }
  }catch(error){
    console.error("Could not load public player application.",error);
    portal.innerHTML=`<div class="parent-portal-shell"><header class="parent-portal-header"><span class="brand-mark">⚽</span><strong>ห้องเรียนฟุตบอล</strong></header>
      <section class="parent-portal-card"><h1>เปิดใบสมัครไม่ได้</h1><p>${escapeHTML(error.message||"ลิงก์อาจหมดอายุหรือถูกเพิกถอน")}</p></section></div>`;
  }
}

async function submitPublicPlayerApplication(form) {
  const values=new FormData(form);
  const payload={
    fullName:String(values.get("fullName")||"").trim(),
    nickname:String(values.get("nickname")||"").trim(),
    birthDate:String(values.get("birthDate")||""),
    gender:String(values.get("gender")||""),
    group:String(values.get("group")||""),
    branchId:String(values.get("branchId")||""),
    guardianName:String(values.get("guardianName")||"").trim(),
    guardianRelationship:String(values.get("guardianRelationship")||"").trim(),
    guardianPhone:String(values.get("guardianPhone")||"").trim(),
    healthNotes:String(values.get("healthNotes")||"").trim(),
    consent:values.get("consent")==="on"
  };
  const submit=form.querySelector('button[type="submit"]');
  submit.disabled=true;
  try{
    const {error}=await supabaseClient.rpc("submit_player_application",{p_token:publicApplicationToken,p_payload:payload});
    if(error)throw error;
    $("#parent-portal").innerHTML=`<div class="parent-portal-shell"><header class="parent-portal-header"><span class="brand-mark">⚽</span><strong>ห้องเรียนฟุตบอล</strong></header>
      <section class="parent-portal-card"><h1>ส่งใบสมัครแล้ว</h1><p>อคาเดมีได้รับข้อมูลเรียบร้อยแล้ว และจะติดต่อกลับตามเบอร์โทรที่แจ้งไว้</p></section></div>`;
  }catch(error){
    console.error("Could not submit public player application.",error);
    const message=form.querySelector(".application-error")||document.createElement("p");
    message.className="form-message application-error";
    message.textContent=error.message||"ส่งใบสมัครไม่สำเร็จ โปรดลองอีกครั้ง";
    if(!message.isConnected)form.prepend(message);
    submit.disabled=false;
  }
}

async function loadParentPortal(token) {
  const portal=$("#parent-portal");
  document.body.classList.remove("logged-out");
  document.body.classList.add("parent-view");
  portal.innerHTML=`<div class="parent-portal-shell"><section class="parent-portal-card" role="status">กำลังตรวจสอบลิงก์ที่แชร์...</section></div>`;
  try{
    const {data:share,error}=await supabaseClient.rpc("get_parent_share",{p_token:token});
    if(error)throw error;
    if(share?.scope==="player"&&share.sections?.includes("profilePhoto")&&share.player?.profilePhotoPath){
      try{
        const {data:photoData,error:photoError}=await supabaseClient.functions.invoke("parent-photo-url",{body:{token}});
        if(photoError)throw photoError;
        if(typeof photoData?.signedUrl!=="string")throw new Error("The photo function did not return a signed URL.");
        share.player.profilePhotoUrl=photoData.signedUrl;
      }catch(error){
        console.error("Could not load the shared player photo.",error);
      }
    }
    renderParentPortal(share);
  }catch(error){
    console.error("Could not load parent share.",error);
    portal.innerHTML=`<div class="parent-portal-shell"><header class="parent-portal-header"><span class="brand-mark">⚽</span><strong>ห้องเรียนฟุตบอล</strong></header>
      <section class="parent-portal-card"><h1>เปิดลิงก์ไม่ได้</h1><p>ไม่สามารถโหลดข้อมูลที่แชร์ได้</p>
        <p class="notice">เจ้าของอคาเดมีควรตรวจว่าได้ติดตั้ง supabase/parent-share-sections.sql แล้ว</p>
        <a class="button button-primary" href="${escapeHTML(location.pathname)}">กลับหน้าแอป</a></section></div>`;
  }
}

