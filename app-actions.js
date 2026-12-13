function loadExternalScript(url) {
  return new Promise((resolve,reject)=>{
    const existing=[...document.scripts].find((script)=>script.src===url);
    if(existing){
      if(existing.dataset.loaded==="true")resolve(existing);
      else {existing.addEventListener("load",()=>resolve(existing),{once:true});existing.addEventListener("error",()=>reject(new Error("ไม่สามารถโหลดตัวสร้าง PDF")),{once:true});}
      return;
    }
    const script=document.createElement("script");
    script.src=url;
    script.dataset.loaded="false";
    script.addEventListener("load",()=>{script.dataset.loaded="true";resolve(script);},{once:true});
    script.addEventListener("error",()=>reject(new Error("ไม่สามารถโหลดตัวสร้าง PDF")),{once:true});
    document.head.appendChild(script);
  });
}

async function downloadPlayerProfilePdf(element,title) {
  if(!element){showToast("ไม่พบรายงานนักเตะสำหรับสร้างไฟล์");return false;}
  try{
    await loadExternalScript("https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js");
    await loadExternalScript("https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js");
    if(typeof html2canvas!=="function"||!window.jspdf?.jsPDF){throw new Error("ไม่พบตัวสร้าง PDF ในเบราว์เซอร์");}
    showToast("กำลังสร้างไฟล์ PDF...");
    const clone=element.cloneNode(true);
    clone.classList.add("pdf-export-layout");
    clone.style.position="fixed";
    clone.style.left="-10000px";
    clone.style.top="0";
    clone.style.width="1120px";
    clone.style.maxWidth="1120px";
    clone.style.margin="0";
    clone.style.zIndex="-1";
    clone.style.display="flex";
    clone.style.flexDirection="row";
    clone.style.alignItems="flex-start";
    clone.style.columnGap="20px";
    const sidebar=clone.querySelector(".compact-profile-sidebar");
    const main=clone.querySelector(".compact-profile-main");
    if(sidebar){sidebar.style.display="grid";sidebar.style.visibility="visible";sidebar.style.opacity="1";sidebar.style.width="210px";sidebar.style.flex="0 0 210px";}
    if(main){main.style.display="grid";main.style.visibility="visible";main.style.opacity="1";main.style.minWidth="0";main.style.flex="1 1 auto";main.style.width="842px";}
    clone.querySelectorAll("svg").forEach((svg)=>{
      svg.style.display="block";
      svg.style.visibility="visible";
      svg.style.opacity="1";
      svg.querySelectorAll("polygon").forEach((polygon)=>{
        if(polygon.classList.contains("player-report-radar-value")){
          polygon.setAttribute("fill","rgba(216,76,88,.12)");
          polygon.setAttribute("stroke","#e04b58");
          polygon.setAttribute("stroke-width","2");
          polygon.style.fill="rgba(216,76,88,.12)";
          polygon.style.stroke="#e04b58";
          polygon.style.strokeWidth="2";
        }else{
          polygon.setAttribute("fill","none");
          polygon.setAttribute("stroke","#dce4ef");
          polygon.setAttribute("stroke-width","1");
          polygon.style.fill="none";
          polygon.style.stroke="#dce4ef";
          polygon.style.strokeWidth="1";
        }
      });
      svg.querySelectorAll("line").forEach((line)=>{
        line.setAttribute("stroke","#e6eaf0");
        line.setAttribute("stroke-width","1");
        line.style.stroke="#e6eaf0";
        line.style.strokeWidth="1";
      });
    });
    document.body.appendChild(clone);
    await Promise.all([...clone.querySelectorAll("img")].map((image)=>image.complete?Promise.resolve():new Promise((resolve)=>{
      image.addEventListener("load",resolve,{once:true});image.addEventListener("error",resolve,{once:true});
    })));
    const canvas=await html2canvas(clone,{scale:2,useCORS:true,backgroundColor:"#ffffff",logging:false,windowWidth:1120});
    clone.remove();
    const {jsPDF}=window.jspdf;
    const pdf=new jsPDF({orientation:"landscape",unit:"mm",format:"a4",compress:true});
    const pageWidth=297;
    const pageHeight=210;
    const margin=8;
    const width=pageWidth-margin*2;
    const availableHeight=pageHeight-margin*2;
    const naturalHeight=canvas.height*width/canvas.width;
    const scale=Math.min(1,availableHeight/naturalHeight);
    const fittedWidth=width*scale;
    const fittedHeight=naturalHeight*scale;
    const x=(pageWidth-fittedWidth)/2;
    const y=(pageHeight-fittedHeight)/2;
    pdf.addImage(canvas.toDataURL("image/jpeg",0.96),"JPEG",x,y,fittedWidth,fittedHeight,undefined,"FAST");
    const safeTitle=title.replace(/[<>:"/\\|?*\u0000-\u001F]/g," ").replace(/\s+/g," ").trim()||"รายงานนักเตะ";
    pdf.save(`${safeTitle}.pdf`);
    showToast("สร้างไฟล์ PDF เรียบร้อย");
    return true;
  }catch(error){
    showToast(error?.message||"ไม่สามารถสร้างไฟล์ PDF ได้");
    return false;
  }
}

function printReportElement(element,title) {
  if(!element||typeof document.createElement!=="function"){window.print();return;}
  const frame=document.createElement("iframe");
  frame.setAttribute("title",title);
  frame.style.position="fixed";
  frame.style.width="1px";
  frame.style.height="1px";
  frame.style.right="0";
  frame.style.bottom="0";
  frame.style.border="0";
  frame.style.opacity="0";
  frame.style.pointerEvents="none";
  document.body.appendChild(frame);
  const frameDocument=frame.contentDocument||frame.contentWindow?.document;
  if(!frameDocument){frame.remove();window.print();return;}
  const loadFullReportStyles=Boolean(
    element.classList?.contains("player-progress-report")
    || element.classList?.contains("score-profile-print-sheet")
    || element.classList?.contains("idp-report-print-sheet")
    || element.classList?.contains("match-profile-print-sheet")
    || element.classList?.contains("team-analysis-print-sheet")
    || element.classList?.contains("team-report-print-sheet")
    || element.classList?.contains("wellness-print-sheet")
    || element.classList?.contains("attendance-summary-print-sheet")
  );
  const teamReportPageSetup=element.classList?.contains("team-report-print-sheet")
    ? "@page{size:A4 portrait;margin:0}"
    : "";
  const stylesheetUrl=typeof location==="undefined"?"styles.css":new URL("styles.css",location.href).href;
  const baseHref=typeof location==="undefined"?"":`<base href="${escapeHTML(new URL(".",location.href).href)}">`;
  frameDocument.open();
  frameDocument.write(`<!doctype html><html lang="th"><head><meta charset="utf-8"><title>${escapeHTML(title)}</title>${loadFullReportStyles?`<link rel="stylesheet" href="${escapeHTML(stylesheetUrl)}">${baseHref}`:""}<style>${teamReportPageSetup}
    *{box-sizing:border-box}body{margin:0;padding:12mm;background:#fff;color:#17202d;font-family:"Noto Sans Thai","Segoe UI",Tahoma,sans-serif}.report-center-print-sheet{display:grid;gap:12px}.report-center-report-header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:10px;border-bottom:2px solid #192432}.report-center-report-brand{display:flex;align-items:center;gap:10px}.report-center-academy-crest{display:grid;width:40px;height:40px;place-items:center;overflow:hidden;border:1px solid #dfe5ec;border-radius:8px}.report-center-academy-crest img{width:100%;height:100%;object-fit:contain}.report-center-report-brand h2{margin:2px 0;font-size:16px}.report-center-report-brand small,.report-center-report-issued small{color:#718198;font-size:7px}.report-center-report-issued{text-align:right}.report-center-report-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.report-center-report-section{break-inside:avoid;border:1px solid #e2e7ed;border-radius:8px;padding:8px}.report-center-report-section h3{margin:0 0 7px;border-bottom:1px solid #edf1f5;font-size:9px}.report-center-report-footer{display:flex;justify-content:space-between;gap:12px;margin-top:8px;padding-top:8px;border-top:1px solid #dfe5ec}.report-center-report-sign{display:grid;text-align:right}.table-wrap{overflow:visible}.table-wrap table{width:100%;border-collapse:collapse}.table-wrap th,.table-wrap td{padding:7px;border-bottom:1px solid #edf1f5;font-size:8px;text-align:left}.weekly-load-page{display:grid;gap:8px}.weekly-load-heading,.weekly-load-period-tabs,.weekly-load-filter-card,.weekly-load-print-issued+button{display:none}.weekly-load-print-header{display:flex!important;align-items:center;justify-content:space-between;border-bottom:2px solid #192432;padding-bottom:8px}.weekly-load-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}.weekly-load-kpis article,.weekly-load-chart-card,.weekly-load-player-card,.weekly-load-readiness{border:1px solid #dfe5ec;border-radius:8px;padding:8px}.weekly-load-chart{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));height:120px}.weekly-load-table-wrap table{width:100%;border-collapse:collapse}.weekly-load-table th,.weekly-load-table td{padding:6px;border-bottom:1px solid #edf1f5;font-size:8px}.weekly-load-print-footer{display:flex!important;justify-content:space-between;border-top:1px solid #dfe5ec;padding-top:8px}
    .player-progress-report{max-width:none!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important}.player-report-toolbar{display:none!important}.player-report-header{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;padding-bottom:12px;border-bottom:2px solid #192c45}.player-report-academy{display:flex;align-items:center;gap:8px;color:#33475f;font-size:10px}.player-report-academy-mark{display:grid;width:34px;height:34px;place-items:center;overflow:hidden;border:1px solid #dfe5ec;border-radius:8px;background:#f7f9fb}.player-report-academy-mark img{width:100%;height:100%;object-fit:contain}.player-report-title{text-align:right}.player-report-title small{color:#cf4c54;font-size:7px;font-weight:800}.player-report-title h2{margin:3px 0;font-size:17px}.player-report-title p{margin:0;color:#7d8998;font-size:8px}.player-report-executive{display:grid;grid-template-columns:1.5fr .75fr;gap:8px;margin-top:10px}.player-report-executive>div{display:grid;gap:4px;padding:8px;border:1px solid #dfe6ed;border-radius:8px;background:#f7f9fc}.player-report-executive small{color:#7b8999;font-size:7px}.player-report-executive strong{font-size:8px}.player-report-layout{display:grid;grid-template-columns:155px minmax(0,1fr);gap:14px;padding-top:12px}.player-report-sidebar{align-self:start;padding:11px;border-radius:9px;background:#111d31;color:#fff}.player-report-avatar{display:grid;width:100%;aspect-ratio:1;place-items:center;overflow:hidden;border-radius:8px}.player-report-avatar img{width:100%;height:100%;object-fit:contain}.player-report-sidebar h3{margin:8px 0 3px;font-size:11px}.player-report-sidebar dl{display:grid;gap:5px;margin:0}.player-report-sidebar dl>div{display:flex;justify-content:space-between;padding-top:4px;border-top:1px solid rgba(255,255,255,.13)}.player-report-sidebar dt,.player-report-sidebar dd{font-size:7px}.player-report-sidebar dd{margin:0;font-weight:700}.player-report-main{display:grid;gap:8px}.player-report-section{padding-bottom:8px;border-bottom:1px solid #dce2e9;break-inside:avoid}.player-report-section h3{margin:0 0 6px;font-size:9px}.player-report-attendance-score{display:flex;align-items:baseline;gap:8px;padding:8px;border:1px solid #dce3ea;border-radius:8px}.player-report-attendance-score strong{color:#16834f;font-size:20px}.player-report-kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.player-report-kpis article{display:grid;gap:4px;padding:7px;border-radius:7px;background:#f2f6fb}.player-report-kpis small{font-size:7px}.player-report-kpis strong{font-size:11px}.player-report-score-trends{display:grid;gap:5px}.player-report-score-trends>div{display:grid;grid-template-columns:1fr 80px 70px 30px;align-items:center;gap:5px}.player-report-score-trends i{height:5px;border-radius:8px;background:#edf0f4}.player-report-score-trends i b{display:block;width:var(--score-width);height:100%;border-radius:8px;background:#18a467}.player-report-score-history{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:7px}.player-report-score-entry{display:grid;gap:4px;padding:6px;border:1px solid #e4e9ef;border-radius:7px;break-inside:avoid}.player-report-score-entry>div:first-child{display:flex;justify-content:space-between;font-size:7px}.player-report-score-chips{display:flex;flex-wrap:wrap;gap:3px}.player-report-score-chips span{padding:2px 4px;border:1px solid #e0e7f0;border-radius:8px;font-size:6px}.player-report-development{display:grid;grid-template-columns:130px 1fr;align-items:center;gap:10px}.player-report-radar svg{display:block;width:100%;max-height:170px}.player-report-radar polygon{fill:none;stroke:#dce4ef}.player-report-radar polygon.player-report-radar-value{fill:rgba(57,119,216,.18);stroke:#3977d8}.player-report-radar line{stroke:#e4e9f0}.player-report-development-list{display:grid;gap:5px}.player-report-development-list>div{display:grid;grid-template-columns:90px 1fr 30px;align-items:center;gap:5px}.player-report-development-list i{height:5px;border-radius:8px;background:#edf0f4}.player-report-development-list i b{display:block;width:var(--score-width);height:100%;background:#3982dc}.player-report-months{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}.player-report-month{display:grid;justify-items:center}.player-report-month-track{width:100%;height:48px;display:flex;align-items:flex-end;background:#f1f4f8}.player-report-month-track span{width:46%;height:var(--month-rate);background:#3d9d75}.player-report-footer{display:grid;justify-items:end;padding-top:7px;color:#66758a;font-size:7px}.player-report-footer strong{font-size:9px}@media print{body{padding:8mm}.report-center-report-section,.weekly-load-kpis article,.weekly-load-chart-card,.weekly-load-player-card,.player-report-section,.player-report-score-entry{break-inside:avoid}}
  </style></head><body>${element.outerHTML}</body></html>`);
  frameDocument.close();
  const printFrame=()=>{
    const images=[...frameDocument.querySelectorAll("img")];
    const waits=images.map((image)=>image.complete?Promise.resolve():new Promise((resolve)=>{
      image.addEventListener("load",resolve,{once:true});
      image.addEventListener("error",resolve,{once:true});
    }));
    Promise.all(waits).then(()=>setTimeout(()=>{
      try{frame.contentWindow?.focus();frame.contentWindow?.print();}catch{window.print();}
    },150));
  };
  if(frameDocument.readyState==="complete")setTimeout(printFrame,100);
  else frame.onload=()=>setTimeout(printFrame,100);
  setTimeout(()=>{try{frame.remove();}catch{}},30000);
}

async function printReportCenterDocument() {
  const dialog=$("#report-center-dialog");
  if(!dialog?.open){showToast("เปิดตัวอย่างรายงานก่อนพิมพ์");return;}
  await refreshPlayerPhotos(dialog);
  const photoLoads=[...dialog.querySelectorAll(".player-photo-image")].map((image)=>image.complete
    ?Promise.resolve()
    :new Promise((resolve)=>{image.addEventListener("load",resolve,{once:true});image.addEventListener("error",resolve,{once:true});}));
  await Promise.all(photoLoads);
  const sheet=typeof dialog.querySelector==="function"
    ?dialog.querySelector(".report-center-print-sheet")
    :null;
  const playerProfile=sheet?.querySelector?.(".player-progress-report");
  if(playerProfile){
    const name=playerProfile.querySelector(".compact-profile-sidebar h2")?.textContent?.trim()||"รายงานนักเตะ";
    await downloadPlayerProfilePdf(playerProfile,`รายงาน-${name}`);
    return;
  }
  if(sheet)printReportElement(sheet,"รายงานอคาเดมี");
  else window.print();
}

async function printWeeklyLoadReport() {
  const page=document.querySelector(".weekly-load-page");
  if(!page){showToast("เปิดหน้าสรุปโหลดก่อนสร้างรายงาน");return;}
  if(typeof refreshPlayerPhotos==="function")await refreshPlayerPhotos(page);
  printReportElement(page,"สรุปโหลดรายสัปดาห์");
}

function openAttendanceSummaryReportBuilder() {
  const groups=[...new Set(data.players.map((player)=>String(player.group||"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"th"));
  reportCenterAttendanceFrom=$("#summary-from")?.value||shiftDate(-6);
  reportCenterAttendanceTo=$("#summary-to")?.value||todayISO();
  reportCenterAttendanceGroups=groups;
  reportCenterAttendanceMode="combined";
  reportCenterAttendanceShowPlayers=true;
  reportCenterPendingRoute="";
  openReportCenterDialog();
  reportCenterBuilderRoute="attendanceSummary";
  const dialog=$("#report-center-dialog");
  dialog?.classList?.add("is-attendance-builder");
  const heading=dialog?.querySelector?.(".report-center-header > strong");
  if(heading)heading.textContent="สร้างรายงานสรุปการมาซ้อม";
  const content=$("#report-center-content");
  if(content)content.innerHTML=renderReportCenterContent();
}

function openTeamReportBuilderDialog() {
  if(document.body.classList.contains("menu-open")&&typeof setMoreMenu==="function")setMoreMenu(false);
  openReportCenterDialog();
  startTeamReportBuilder();
  const dialog=$("#report-center-dialog");
  dialog?.classList?.add("is-team-report-builder");
  const header=dialog?.querySelector?.(".report-center-header");
  if(header)header.innerHTML=`<span class="report-center-document" aria-hidden="true">▣</span><span class="team-report-dialog-heading"><strong>Team Report — รายงานภาพรวมทีม</strong><small>เลือกข้อมูลและช่วงเวลาที่ต้องการแสดง</small></span><button type="button" data-action="report-center-close" aria-label="ปิดรายงาน">×</button>`;
  const content=$("#report-center-content");
  if(content)content.innerHTML=renderReportCenterContent();
}

function syncAttendanceSummaryBuilderControls() {
  reportCenterAttendanceFrom=$("#attendance-report-from")?.value||reportCenterAttendanceFrom||shiftDate(-6);
  reportCenterAttendanceTo=$("#attendance-report-to")?.value||reportCenterAttendanceTo||todayISO();
}

function buildAttendanceSummaryReportPreview(groupOverride="") {
  syncAttendanceSummaryBuilderControls();
  const from=reportCenterAttendanceFrom;
  const to=reportCenterAttendanceTo;
  if(!from||!to||from>to){
    showToast("กรุณาเลือกช่วงวันที่ให้ถูกต้อง");
    return false;
  }
  const availableGroups=[...new Set(data.players.map((player)=>String(player.group||"").trim()).filter(Boolean))];
  const groups=groupOverride
    ?[groupOverride].filter((group)=>reportCenterAttendanceGroups.includes(group))
    :availableGroups.filter((group)=>reportCenterAttendanceGroups.includes(group));
  if(!groups.length){
    showToast("เลือกรุ่นอย่างน้อยหนึ่งรุ่นก่อนสร้างรายงาน");
    return false;
  }
  const stats=groups.map((group)=>{
    const players=data.players.filter((player)=>String(player.group||"").trim()===group);
    const playerIds=new Set(players.map((player)=>String(player.id)));
    const records=data.attendance.filter((item)=>item.date>=from&&item.date<=to&&playerIds.has(String(item.playerId))&&item.status&&item.status!=="ยังไม่เช็ค");
    const count=(statusList)=>records.filter((item)=>statusList.includes(item.status)).length;
    const present=count(["มา","สาย"]);
    return {group,players,records,present,checked:records.length,rate:records.length?Math.round(present/records.length*100):0,absent:count(["ขาด"]),leave:count(["ลา"]),injured:count(["เจ็บ"])};
  });
  const totals=stats.reduce((result,item)=>({
    checked:result.checked+item.checked,
    present:result.present+item.present,
    absent:result.absent+item.absent,
    leave:result.leave+item.leave,
    injured:result.injured+item.injured
  }),{checked:0,present:0,absent:0,leave:0,injured:0});
  const totalRate=totals.checked?Math.round(totals.present/totals.checked*100):0;
  const formatDateLabel=(value)=>formatDate(value,{day:"numeric",month:"short",year:"numeric"});
  const academyName=data.academy?.name||"อคาเดมีของฉัน";
  const academyInitial=String(academyName).trim().charAt(0).toLocaleUpperCase()||"A";
  const academyLogoPath=String(data.academy?.profilePhotoPath||"");
  const groupSections=stats.map((item,index)=>`<section class="attendance-summary-preview-group${reportCenterAttendanceMode==="separate"&&index>0?" is-separate":""}">
    <h3>${escapeHTML(item.group)} <span>${item.players.length} คน · ${item.rate}% มา/สาย</span></h3>
    <div class="attendance-summary-preview-row"><strong>อัตราการมาซ้อม</strong><div><i style="width:${item.rate}%"></i></div><b>${item.rate}%</b><small>${item.present}/${item.checked} มา/สาย</small></div>
    <p class="attendance-summary-preview-counts">มา/สาย ${item.present} รายการ · ขาด ${item.absent} · ลา ${item.leave} · เจ็บ ${item.injured}</p>
    ${reportCenterAttendanceShowPlayers?`<div class="attendance-summary-preview-players">${item.players.map((player)=>{
      const records=item.records.filter((record)=>String(record.playerId)===String(player.id));
      const checked=records.length;
      const present=records.filter((record)=>["มา","สาย"].includes(record.status)).length;
      const rate=checked?Math.round(present/checked*100):0;
      return `<div><span>${escapeHTML(player.nickname||player.name||"นักเตะ")}</span><i><b style="width:${rate}%"></b></i><strong>${rate}%</strong><small>${present}/${checked}</small></div>`;
    }).join("")||`<p>ไม่มีรายชื่อนักเตะในรุ่นนี้</p>`}</div>`:""}
  </section>`).join("");
  reportCenterPreviewHtml=`<div class="attendance-summary-report-preview">
    <button type="button" class="report-center-back" data-action="report-center-preview-back">‹ กลับไปแก้ไขรายงาน</button>
    <article class="report-center-print-sheet attendance-summary-print-sheet">
      <header class="attendance-summary-preview-header"><div><span class="attendance-summary-academy-logo player-photo"${academyLogoPath?` data-player-photo-path="${escapeHTML(academyLogoPath)}"`:""} data-player-photo-initial="${escapeHTML(academyInitial)}">${academyLogoPath?"":escapeHTML(academyInitial)}</span><div><small>ATTENDANCE REPORT · สรุปการมาซ้อม</small><h2>${escapeHTML(academyName)}</h2><p>${escapeHTML(formatDateLabel(from)+" – "+formatDateLabel(to))} · ${escapeHTML(groups.join(", "))}</p></div></div><div><small>ISSUED</small><strong>${escapeHTML(formatDateLabel(todayISO()))}</strong></div></header>
      <section class="attendance-summary-preview-kpis"><div><small>อัตราการมาซ้อม</small><strong>${totalRate}%</strong></div><div><small>มา / สาย</small><strong>${totals.present}</strong></div><div><small>ขาด</small><strong>${totals.absent}</strong></div><div><small>ลา / เจ็บ</small><strong>${totals.leave+totals.injured}</strong></div></section>
      <section class="attendance-summary-preview-table"><h3>${reportCenterAttendanceMode==="separate"?"สรุปแยกรุ่น":"ภาพรวมรายรุ่น"}</h3>${groupSections}</section>
      <section class="attendance-summary-preview-status"><h3>หมายเหตุ</h3><p>${totals.checked?`รายงานรวม ${groups.length} รุ่น · ${totals.checked} รายการเช็คชื่อ`:"ยังไม่มีข้อมูลเช็คชื่อในช่วงที่เลือก"}</p></section>
    </article>
    <footer class="report-center-report-actions"><span>รายงานสร้างจากข้อมูลเช็คชื่อที่บันทึกไว้</span><button type="button" class="button button-primary" data-action="report-center-print">พิมพ์ / บันทึก PDF</button></footer>
  </div>`;
  const content=$("#report-center-content");
  if(content){
    content.innerHTML=renderReportCenterContent();
    if(typeof refreshPlayerPhotos==="function")refreshPlayerPhotos(content);
  }
  const dialog=$("#report-center-dialog");
  dialog?.classList?.remove("is-attendance-builder");
  dialog?.classList?.add("is-attendance-preview");
  const heading=dialog?.querySelector?.(".report-center-header > strong");
  if(heading)heading.textContent="ตัวอย่างรายงานสรุปการมาซ้อม";
  return true;
}

function updateDevelopmentSkillEditor(editor) {
  const rows=[...editor.querySelectorAll("[data-development-skill-row]")];
  rows.forEach((row,index)=>{
    const number=row.querySelector("[data-skill-index]");
    if(number)number.textContent=String(index+1).padStart(2,"0");
    const remove=row.querySelector("button");
    if(remove)remove.setAttribute("aria-label",`ลบหัวข้อ ${index+1}`);
  });
  const count=editor.querySelector("[data-development-skill-count]");
  if(count)count.textContent=`${rows.length}/20 รายการ`;
}

function handleAction(action,target) {
  if(action==="close-dialog"){target.closest("dialog")?.close();return;}
  if(action==="menu-visibility-group"||action==="menu-visibility-global"){
    if(!canEditAcademy()){showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");return;}
    const mode=target.dataset.menuMode==="all";
    const form=$("#menu-visibility-form");
    if(!form)return;
    const boxes=action==="menu-visibility-group"
      ?[...target.closest("[data-menu-setting-group]").querySelectorAll('input[name="enabledMenus"]')]
      :[...form.querySelectorAll('input[name="enabledMenus"]')];
    boxes.forEach((box)=>{box.checked=mode;});
    updateMenuVisibilitySummary(form);
    return;
  }
  if(action==="coach-hours-view"){
    coachHoursView=target.dataset.coachHoursView||"attendance";
    renderPage();
    return;
  }
  if(action==="coach-hours-month"){
    const month=String(target.dataset.coachHoursMonth||"");
    if(/^\d{4}-\d{2}$/.test(month))coachHoursSelectedDate=`${month}-01`;
    renderPage();
    return;
  }
  if(action==="coach-hours-finance-view"){
    coachHoursFinanceSubview=target.dataset.coachFinanceView||"month";
    renderPage();
    return;
  }
  if(action==="coach-hours-branch"){
    coachHoursBranchFilter=String(target.dataset.coachHoursBranch||"");
    renderPage();
    return;
  }
  if(action==="coach-hours-date-step"){
    const date=new Date(`${coachHoursSelectedDate||todayISO()}T12:00:00`);
    date.setDate(date.getDate()+Number(target.dataset.coachHoursStep||0));
    coachHoursSelectedDate=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
    renderPage();
    return;
  }
  if(action==="coach-hours-settings"){
    setPage("settings");
    renderPage();
    return;
  }
  if(action==="coach-hours-status"){
    const date=coachHoursSelectedDate||todayISO();
    const coachId=String(target.dataset.coachId||"");
    const status=String(target.dataset.coachStatus||"");
    if(!coachId||!["มา","ขาด","ลา","ไม่พร้อม"].includes(status))return;
    data.preferences.coachAttendance={...(data.preferences.coachAttendance||{}),[date]:{...(data.preferences.coachAttendance?.[date]||{}),[coachId]:status}};
    saveData(`บันทึกสถานะทีมงาน ${status} แล้ว`);
    renderPage();
    return;
  }
  if(action==="coach-hours-all-present"){
    const date=coachHoursSelectedDate||todayISO();
    const pool=data.coaches.filter((coach)=>!coachHoursBranchFilter||String(coach.branch||"")===String(coachHoursBranchFilter));
    const current=data.preferences.coachAttendance?.[date]||{};
    const allPresent=pool.length>0&&pool.every((coach)=>current[String(coach.id)]==="มา");
    const next={...current};
    pool.forEach((coach)=>{
      if(allPresent)delete next[String(coach.id)];
      else next[String(coach.id)]="มา";
    });
    data.preferences.coachAttendance={...(data.preferences.coachAttendance||{}),[date]:next};
    saveData(allPresent?"ยกเลิกเช็คชื่อทีมงานทั้งหมดแล้ว":"เช็คชื่อทีมงานว่ามาทั้งหมดแล้ว");
    renderPage();
    return;
  }
  if(action==="coach-hours-edit"){
    openRecordDialog("coachHours","",{date:coachHoursSelectedDate||todayISO(),coachId:target.dataset.coachId||""});
    return;
  }
  if(action==="coach-hours-finance-edit"){
    const coachId=String(target.dataset.coachId||"");
    const month=String(coachHoursSelectedDate||todayISO()).slice(0,7);
    const payrollId=String(target.dataset.payrollId||"");
    if(payrollId){
      openRecordDialog("payroll",payrollId);
      return;
    }
    const year=Number(month.slice(0,4));
    const monthNumber=Number(month.slice(5,7));
    const lastDay=new Date(year,monthNumber,0).getDate();
    openRecordDialog("payroll","",{coachId,payCycle:"รายเดือน",periodStart:`${month}-01`,periodEnd:`${month}-${String(lastDay).padStart(2,"0")}`,status:"รอจ่าย"});
    return;
  }
  if(action==="coach-hours-finance-export"){
    const month=String(coachHoursSelectedDate||todayISO()).slice(0,7);
    const rows=data.payroll.filter((item)=>payrollRecordMatchesMonth(item,month));
    const csv=["ชื่อทีมงาน,ประเภทการจ่าย,เริ่มรอบ,สิ้นสุดรอบ,วันจ่ายจริง,จำนวน,สถานะ,เลขอ้างอิงสลิป",...rows.map((item)=>[
      displayNameFor("coaches",item.coachId),
      item.payCycle||"รอบเดิม",
      item.periodStart||item.period||item.month||month,
      item.periodEnd||item.periodStart||item.period||item.month||"",
      item.date||"",
      Number(item.amount||0),
      item.status||"รอจ่าย",
      item.slipNumber||""
    ].map((value)=>`"${String(value).replaceAll('"','""')}"`).join(","))].join("\n");
    const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"});
    const url=URL.createObjectURL(blob);
    const link=document.createElement("a");
    link.href=url;link.download=`coach-payroll-${month}.csv`;document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    showToast("ส่งออกรายการการเงินแล้ว");
    return;
  }
  if(action==="payroll-slip-open"){
    openPayrollSlip(target.dataset.slipPath||"");
    return;
  }
  if(action==="development-round-score-set"||action==="development-round-score-step"){
    const form=$("#development-round-edit-form");
    const recordId=String(target.dataset.developmentRoundRecordId||"");
    const scoreInput=form&&[...form.querySelectorAll("[data-development-round-rating]")]
      .find((input)=>String(input.dataset.developmentRoundRating)===recordId);
    if(!scoreInput){
      showToast("ไม่พบช่องคะแนนของหัวข้อนี้ · ปิดแล้วเปิดรอบนี้อีกครั้ง");
      return;
    }
    const currentRating=Number(scoreInput.value);
    const requestedRating=action==="development-round-score-set"
      ?Number(target.dataset.developmentRoundScore)
      :currentRating+Number(target.dataset.developmentRoundScoreStep);
    if(!Number.isInteger(requestedRating)||requestedRating<1||requestedRating>5){
      showToast("คะแนนต้องอยู่ระหว่าง 1 ถึง 5");
      return;
    }
    scoreInput.value=String(requestedRating);
    [...form.querySelectorAll(".development-round-score-star")]
      .filter((button)=>String(button.dataset.developmentRoundRecordId)===recordId)
      .forEach((button)=>{
        const score=Number(button.dataset.developmentRoundScore);
        button.classList.toggle("is-active",score<=requestedRating);
        button.setAttribute("aria-pressed",String(score===requestedRating));
      });
    [...form.querySelectorAll("[data-development-round-score-value]")]
      .filter((element)=>String(element.dataset.developmentRoundScoreValue)===recordId)
      .forEach((element)=>{element.textContent=`${requestedRating} / 5`;});
    [...form.querySelectorAll("[data-development-round-score-step]")]
      .filter((button)=>String(button.dataset.developmentRoundRecordId)===recordId)
      .forEach((button)=>{
        const step=Number(button.dataset.developmentRoundScoreStep);
        button.disabled=step<0?requestedRating<=1:requestedRating>=5;
      });
    return;
  }
  if(action==="player-progress-print"){
    const report=document.querySelector(".player-progress-report");
    if(!report){showToast("เปิดรายงานนักเตะก่อนพิมพ์");return;}
    Promise.resolve(typeof refreshPlayerPhotos==="function"?refreshPlayerPhotos(report):undefined).then(()=>{
      const clone=report.cloneNode(true);
      clone.querySelectorAll(".player-report-toolbar").forEach((item)=>item.remove());
      printReportElement(clone,"รายงานพัฒนาการนักเตะ");
    });
    return;
  }
  if(action==="weekly-load-print"){
    printWeeklyLoadReport();
    return;
  }
  if(action==="open-attendance-summary-builder"){
    openAttendanceSummaryReportBuilder();
    return;
  }
  if(action==="open-team-report-builder"){
    openTeamReportBuilderDialog();
    return;
  }
  if(action==="attendance-summary-builder-back"){
    reportCenterBuilderRoute="";
    reportCenterPreviewHtml="";
    $("#report-center-dialog")?.classList?.remove("is-attendance-builder","is-attendance-preview");
    const heading=$("#report-center-dialog")?.querySelector?.(".report-center-header > strong");
    if(heading)heading.textContent="ศูนย์รวมรายงาน";
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(action==="attendance-summary-group-toggle"){
    syncAttendanceSummaryBuilderControls();
    const group=String(target.dataset.group||"");
    const selected=new Set(reportCenterAttendanceGroups);
    if(selected.has(group))selected.delete(group);else selected.add(group);
    reportCenterAttendanceGroups=[...selected];
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(action==="attendance-summary-mode"){
    syncAttendanceSummaryBuilderControls();
    reportCenterAttendanceMode=target.dataset.mode==="separate"?"separate":"combined";
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(action==="attendance-summary-toggle-players"){
    reportCenterAttendanceShowPlayers=!reportCenterAttendanceShowPlayers;
    target.setAttribute("aria-checked",String(reportCenterAttendanceShowPlayers));
    return;
  }
  if(action==="attendance-summary-generate"){
    buildAttendanceSummaryReportPreview(String(target.dataset.group||""));
    return;
  }
  if(action==="report-center-open"){
    reportCenterPendingRoute="";
    openReportCenterDialog();
    return;
  }
  if(action==="report-center-close"){
    reportCenterPendingRoute="";
    reportCenterBuilderRoute="";
    reportCenterPreviewHtml="";
    $("#report-center-dialog")?.classList?.remove("is-wellness-preview");
    $("#report-center-dialog")?.classList?.remove("is-wellness-preview");
    $("#report-center-dialog")?.classList?.remove("is-player-preview");
    $("#report-center-dialog")?.classList?.remove("is-attendance-builder","is-attendance-preview");
    $("#report-center-dialog")?.classList?.remove("is-team-report-builder");
    $("#report-center-dialog")?.close();
    return;
  }
  if(action==="report-center-back"){
    reportCenterPendingRoute="";
    reportCenterBuilderRoute="";
    reportCenterPreviewHtml="";
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(action==="report-center-preview-back"){
    if(reportCenterPreviewHtml.includes("player-progress-report-preview")){
      reportCenterPendingRoute="playerProgressReport";
    }
    if(reportCenterPreviewHtml.includes("idp-report-preview")){
      reportCenterPendingRoute="idpReport";
    }
    if(reportCenterPreviewHtml.includes("match-profile-preview")){
      reportCenterPendingRoute="matchProfileReport";
    }
    reportCenterPreviewHtml="";
    $("#report-center-dialog")?.classList?.remove("is-wellness-preview");
    $("#report-center-dialog")?.classList?.remove("is-player-preview");
    $("#report-center-dialog")?.classList?.remove("is-attendance-preview");
    $("#report-center-dialog")?.classList?.remove("is-team-report-preview");
    if(reportCenterBuilderRoute==="attendanceSummary"){
      $("#report-center-dialog")?.classList?.add("is-attendance-builder");
      const heading=$("#report-center-dialog")?.querySelector?.(".report-center-header > strong");
      if(heading)heading.textContent="สร้างรายงานสรุปการมาซ้อม";
    }
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(action==="report-center-age-group-preview-back"){
    reportCenterPreviewHtml="";
    reportCenterPendingRoute="ageGroupSummary";
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(action==="report-center-period"){
    if(!["month","all"].includes(target.dataset.period))return;
    reportCenterPeriod=target.dataset.period;
    if(reportCenterPeriod==="all"){
      reportCenterSections.monthCompare=false;
      reportCenterSections.trend6=false;
    }
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(action==="report-center-month-step"){
    const date=new Date(`${reportCenterMonth}-01T00:00:00`);
    date.setMonth(date.getMonth()+Number(target.dataset.step||0));
    reportCenterMonth=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(action==="report-center-branch"){
    reportCenterBranch=String(target.dataset.branch||"");
    reportCenterGroup="";
    if(reportCenterBuilderRoute==="fitness")reportCenterFitnessSelectedPlayerIds=[];
    const content=$("#report-center-content");
    if(content){
      content.innerHTML=renderReportCenterContent();
      if(reportCenterBuilderRoute==="fitness")refreshPlayerPhotos(content);
    }
    return;
  }
  if(action==="report-center-group"){
    reportCenterGroup=String(target.dataset.group||"");
    if(reportCenterBuilderRoute==="teamReport"){
      reportCenterTeamGroups=reportCenterGroup?[reportCenterGroup]:null;
    }
    if(reportCenterBuilderRoute==="fitness")reportCenterFitnessSelectedPlayerIds=[];
    const content=$("#report-center-content");
    if(content){
      content.innerHTML=renderReportCenterContent();
      if(reportCenterBuilderRoute==="fitness")refreshPlayerPhotos(content);
    }
    return;
  }
  if(action==="report-center-team-groups-all"){
    reportCenterTeamGroups=null;
    reportCenterGroup="";
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(action==="report-center-team-group"){
    const group=String(target.dataset.group||"");
    const activeGroups=[...new Set(data.players
      .filter((player)=>!["พักซ้อม","ย้ายอคาเดมี","จบหลักสูตร"].includes(player.status))
      .map((player)=>String(player.group||"").trim()).filter(Boolean))];
    const selected=new Set(Array.isArray(reportCenterTeamGroups)?reportCenterTeamGroups:activeGroups);
    if(selected.has(group))selected.delete(group);else selected.add(group);
    reportCenterTeamGroups=[...selected];
    reportCenterGroup=reportCenterTeamGroups.length===1?reportCenterTeamGroups[0]:"";
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(action==="report-center-fitness-select-player"){
    const playerId=String(target.dataset.playerId||"");
    const player=data.players.find((item)=>String(item.id)===playerId);
    const inScope=player
      &&!["พักซ้อม","ย้ายอคาเดมี","จบหลักสูตร"].includes(player.status)
      &&(!reportCenterBranch||reportCenterBranchKey(player)===reportCenterBranch)
      &&(!reportCenterGroup||String(player.group||"").trim()===reportCenterGroup);
    if(!inScope||!reportCenterFitnessHistories(player).length){
      showToast("เลือกได้เฉพาะนักเตะที่มีผลทดสอบอย่างน้อย 2 ครั้ง");
      return;
    }
    const selected=new Set(reportCenterFitnessSelectedPlayerIds.map(String));
    if(selected.has(playerId))selected.delete(playerId);else selected.add(playerId);
    reportCenterFitnessSelectedPlayerIds=[...selected];
    const content=$("#report-center-content");
    if(content){
      content.innerHTML=renderReportCenterContent();
      refreshPlayerPhotos(content);
    }
    return;
  }
  if(action==="report-center-fitness-generate"){
    const selectedIds=new Set(reportCenterFitnessSelectedPlayerIds.map(String));
    const eligibleIds=new Set(data.players.filter((player)=>
      !["พักซ้อม","ย้ายอคาเดมี","จบหลักสูตร"].includes(player.status)
      &&
      (!reportCenterBranch||reportCenterBranchKey(player)===reportCenterBranch)
      &&(!reportCenterGroup||String(player.group||"").trim()===reportCenterGroup)
      &&reportCenterFitnessHistories(player).length
    ).map((player)=>String(player.id)));
    reportCenterFitnessSelectedPlayerIds=[...selectedIds].filter((id)=>eligibleIds.has(id));
    if(!reportCenterFitnessSelectedPlayerIds.length){
      showToast("เลือกนักเตะที่มีผลทดสอบย้อนหลังอย่างน้อย 2 ครั้งก่อนสร้างรายงาน");
      return;
    }
    reportCenterPreviewHtml=buildFitnessDevelopmentReportPreview();
    const content=$("#report-center-content");
    if(content){
      content.innerHTML=renderReportCenterContent();
      refreshPlayerPhotos(content);
    }
    return;
  }
  if(action==="report-center-section"){
    const section=String(target.dataset.section||"");
    if(!Object.prototype.hasOwnProperty.call(reportCenterSections,section)||target.disabled)return;
    reportCenterSections[section]=!reportCenterSections[section];
    target.setAttribute("aria-checked",String(reportCenterSections[section]));
    target.closest(".report-center-builder-option")?.classList.toggle("is-selected",reportCenterSections[section]);
    const count=$("#report-center-content")?.querySelector(".report-center-builder-block-heading p b");
    if(count)count.textContent=`· เปิด ${Object.values(reportCenterSections).filter(Boolean).length} จาก 19`;
    return;
  }
  if(action==="wellness-report-branch"){
    reportCenterBranch=String(target.dataset.branch||"");
    reportCenterGroup="";
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(action==="wellness-report-group"){
    reportCenterGroup=String(target.dataset.group||"");
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(action==="wellness-report-month-step"){
    const date=new Date(`${reportCenterWellnessMonth}-01T00:00:00`);
    date.setMonth(date.getMonth()+Number(target.dataset.step||0));
    reportCenterWellnessMonth=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(action==="wellness-report-mode"){
    reportCenterWellnessMode=target.dataset.mode==="selection"?"selection":"monthly";
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(action==="wellness-report-generate"){
    reportCenterPreviewHtml=buildWellnessReportPreview();
    const content=$("#report-center-content");
    if(content){
      content.innerHTML=renderReportCenterContent();
      refreshPlayerPhotos(content);
    }
    $("#report-center-dialog")?.classList?.add("is-wellness-preview");
    return;
  }
  if(action==="report-center-schedule-mode"){
    reportCenterScheduleMode=target.dataset.mode==="week"?"week":"month";
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(action==="report-center-schedule-step"){
    const date=new Date(`${reportCenterScheduleAnchor}T00:00:00`);
    if(reportCenterScheduleMode==="month")date.setMonth(date.getMonth()+Number(target.dataset.step||0));
    else date.setDate(date.getDate()+Number(target.dataset.step||0)*7);
    reportCenterScheduleAnchor=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(action==="report-center-schedule-branch"){
    reportCenterBranch=String(target.dataset.branch||"");
    reportCenterGroup="";
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(action==="report-center-schedule-group"){
    reportCenterGroup=String(target.dataset.group||"");
    const content=$("#report-center-content");
    if(content)content.innerHTML=renderReportCenterContent();
    return;
  }
  if(action==="report-center-schedule-toggle-coaches"){
    reportCenterScheduleShowCoaches=!reportCenterScheduleShowCoaches;
    target.setAttribute("aria-checked",String(reportCenterScheduleShowCoaches));
    return;
  }
  if(action==="report-center-schedule-toggle-details"){
    reportCenterScheduleShowDetails=!reportCenterScheduleShowDetails;
    target.setAttribute("aria-checked",String(reportCenterScheduleShowDetails));
    return;
  }
  if(action==="report-center-schedule-generate"){
    reportCenterPreviewHtml=buildScheduleReportPreview();
    const content=$("#report-center-content");
    if(content){
      content.innerHTML=renderReportCenterContent();
      refreshPlayerPhotos(content);
    }
    return;
  }
  if(action==="report-center-generate"){
    if(reportCenterBuilderRoute==="teamReport"&&Array.isArray(reportCenterTeamGroups)&&reportCenterTeamGroups.length===0){
      showToast("เลือกรุ่นอย่างน้อยหนึ่งรุ่นก่อนสร้างรายงาน");
      return;
    }
    if(!Object.values(reportCenterSections).some(Boolean)){
      showToast("เลือกหัวข้ออย่างน้อยหนึ่งรายการก่อนสร้างรายงาน");
      return;
    }
    reportCenterPreviewHtml=buildTeamOverviewReportPreview();
    if(reportCenterBuilderRoute==="teamReport")$("#report-center-dialog")?.classList?.add("is-team-report-preview");
    const content=$("#report-center-content");
    if(content){
      content.innerHTML=renderReportCenterContent();
      if(typeof refreshPlayerPhotos==="function")refreshPlayerPhotos(content);
    }
    return;
  }
  if(action==="report-center-analysis-generate"){
    reportCenterPreviewHtml=buildTeamAnalysisPreview();
    const content=$("#report-center-content");
    if(content){
      content.innerHTML=renderReportCenterContent();
      refreshPlayerPhotos(content);
    }
    return;
  }
  if(action==="report-center-print"){
    printReportCenterDocument();
    return;
  }
  if(action==="report-center-route"){
    const route=String(target.dataset.route||"");
    if(!routeInfo[route])return;
    if(route==="ageGroupSummary"){
      reportCenterPendingRoute="ageGroupSummary";
      reportCenterPreviewHtml="";
      const content=$("#report-center-content");
      if(content)content.innerHTML=renderReportCenterContent();
      return;
    }
    if(route==="wellness"){
      wellnessMode="load";
      syncWellnessModeUrl();
    }
    if(route==="teamReport"){
      openTeamReportBuilderDialog();
      return;
    }
    if(route==="teamAnalysisReport"){
      startTeamAnalysisBuilder();
      const content=$("#report-center-content");
      if(content)content.innerHTML=renderReportCenterContent();
      return;
    }
    if(route==="schedule"){
      startScheduleReportBuilder();
      const content=$("#report-center-content");
      if(content)content.innerHTML=renderReportCenterContent();
      return;
    }
    if(route==="wellnessReport"){
      reportCenterBuilderRoute="wellness";
      reportCenterBranch="";
      reportCenterGroup="";
      reportCenterWellnessMode="monthly";
      reportCenterWellnessMonth=todayISO().slice(0,7);
      reportCenterPreviewHtml="";
      const content=$("#report-center-content");
      if(content)content.innerHTML=renderReportCenterContent();
      return;
    }
    if(route==="fitness"){
      startFitnessDevelopmentBuilder();
      const content=$("#report-center-content");
      if(content){
        content.innerHTML=renderReportCenterContent();
        refreshPlayerPhotos(content);
      }
      return;
    }
    if(target.dataset.requiresPlayer==="true"){
      reportCenterBranch="";
      reportCenterGroup="";
      reportCenterPendingRoute=route;
      const content=$("#report-center-content");
      if(content)content.innerHTML=renderReportCenterContent();
      return;
    }
    reportCenterPendingRoute="";
    $("#report-center-dialog")?.close();
    setPage(route);
    return;
  }
  if(action==="report-center-select-age-group"){
    reportCenterPendingGroup=String(target.dataset.group||"");
    reportCenterGroup=reportCenterPendingGroup;
    attendanceTrendGroup=reportCenterPendingGroup;
    try{sessionStorage.setItem("attendance-trend-group",attendanceTrendGroup);}catch{}
    reportCenterPendingRoute="";
    reportCenterPreviewHtml=buildAgeGroupSummaryPreview();
    const content=$("#report-center-content");
    if(content){
      content.innerHTML=renderReportCenterContent();
      refreshPlayerPhotos(content);
    }
    return;
  }
  if(action==="report-center-select-player"){
    const route=reportCenterPendingRoute;
    const playerId=String(target.dataset.playerId||"");
    if(!route||!data.players.some((player)=>String(player.id)===playerId)){
      showToast("ไม่พบข้อมูลนักเตะที่เลือก");
      return;
    }
    selectedPlayerProfileId=playerId;
    try{sessionStorage.setItem("selected-player-profile-id",selectedPlayerProfileId);}catch{}
    reportCenterPendingRoute="";
    if(route==="playerProgressReport"){
      reportCenterPreviewHtml=buildPlayerProgressReportPreview();
      const content=$("#report-center-content");
      if(content){
        content.innerHTML=renderReportCenterContent();
        refreshPlayerPhotos(content);
      }
      $("#report-center-dialog")?.classList?.add("is-player-preview");
      return;
    }
    if(route==="scoreProfileReport"){
      reportCenterPreviewHtml=buildScoreProfileReportPreview();
      const content=$("#report-center-content");
      if(content){
        content.innerHTML=renderReportCenterContent();
        refreshPlayerPhotos(content);
      }
      $("#report-center-dialog")?.classList?.add("is-player-preview");
      return;
    }
    if(route==="idpReport"){
      reportCenterPreviewHtml=buildIdpReportPreview();
      const content=$("#report-center-content");
      if(content){
        content.innerHTML=renderReportCenterContent();
        refreshPlayerPhotos(content);
      }
      $("#report-center-dialog")?.classList?.add("is-player-preview");
      return;
    }
    if(route==="matchProfileReport"){
      reportCenterPreviewHtml=buildMatchProfileReportPreview();
      const content=$("#report-center-content");
      if(content){
        content.innerHTML=renderReportCenterContent();
        refreshPlayerPhotos(content);
      }
      $("#report-center-dialog")?.classList?.add("is-player-preview");
      return;
    }
    $("#report-center-dialog")?.close();
    setPage(route);
    return;
  }
  if(action==="gym-tab"){
    gymActiveTab=target.dataset.tab==="ranking"?"ranking":"entry";
    renderPage();return;
  }
  if(action==="gym-group-filter"){
    gymBulkGroupFilter=target.dataset.group||"";
    renderPage();return;
  }
  if(action==="gym-status-filter"){
    gymBulkStatusFilter=["unrecorded","recorded"].includes(target.dataset.status)?target.dataset.status:"all";
    renderPage();return;
  }
  if(action==="gym-exercise-manager-toggle"){
    gymExerciseManagerOpen=!gymExerciseManagerOpen;
    renderPage();return;
  }
  if(action==="gym-exercise-add"){
    addGymExerciseCatalogItem();
    return;
  }
  if(action==="gym-exercise-delete"){
    removeGymExerciseCatalogItem(target.dataset.exercise||"");
    return;
  }
  if(action==="fitness-open-ranking"){
    fitnessRankingOpen=true;
    renderPage();return;
  }
  if(action==="fitness-ranking-back"){
    fitnessRankingOpen=false;
    renderPage();return;
  }
  if(action==="fitness-category-manager-toggle"){
    fitnessCategoryManagerOpen=!fitnessCategoryManagerOpen;
    renderPage();return;
  }
  if(action==="fitness-category-add-save"){
    const form=target.closest("#fitness-test-category-form");
    if(form)saveFitnessTestCategory(form);
    return;
  }
  if(action==="fitness-category-edit-save"){
    const form=target.closest("#fitness-test-category-edit-form");
    if(form)saveFitnessTestCategoryEdit(form);
    return;
  }
  if(action==="fitness-edit-category"){
    if(!canEditAcademy()){showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");return;}
    const category=String(target.dataset.category||"");
    if(!getFitnessTestCategories().includes(category)||category===FITNESS_TEST_FALLBACK_CATEGORY){
      showToast(category===FITNESS_TEST_FALLBACK_CATEGORY
        ?"หมวดหมู่ “อื่นๆ” เป็นหมวดหมู่สำรองและไม่สามารถเปลี่ยนชื่อได้"
        :"ไม่พบหมวดหมู่ที่เลือก");
      return;
    }
    fitnessCategoryEditing=category;
    renderPage();return;
  }
  if(action==="fitness-category-edit-cancel"){
    fitnessCategoryEditing="";
    renderPage();return;
  }
  if(action==="fitness-test-add-entry"){
    const form=target.closest("#record-form");
    if(form)addFitnessTestEntry(form);
    return;
  }
  if(action==="fitness-test-remove-entry"){
    removeFitnessTestEntry(target);
    return;
  }
  if(action==="fitness-test-apply-set"){
    const form=target.closest("#record-form");
    const testSetId=form?.querySelector('[name="testSetId"]')?.value;
    if(form&&testSetId)applyFitnessTestSetToForm(form,testSetId);
    else showToast("เลือกชุดทดสอบก่อนโหลดรายการ");
    return;
  }
  if(action==="fitness-test-set-save"){
    const form=target.closest("#fitness-test-set-form");
    if(form)saveFitnessTestSet(form);
    return;
  }
  if(action==="fitness-test-set-edit"){
    const testSetId=String(target.dataset.testSetId||"");
    if(!data.preferences.fitnessTestSets.some((item)=>String(item.id)===testSetId)){
      showToast("ไม่พบชุดทดสอบที่ต้องการแก้ไข");
      return;
    }
    fitnessTestSetEditing=testSetId;
    renderPage();return;
  }
  if(action==="fitness-test-set-cancel"){
    fitnessTestSetEditing="";
    renderPage();return;
  }
  if(action==="fitness-test-set-delete"){
    removeFitnessTestSet(target.dataset.testSetId);
    return;
  }
  if(action==="fitness-test-set-use"){
    const testSetId=String(target.dataset.testSetId||"");
    if(!data.preferences.fitnessTestSets.some((item)=>String(item.id)===testSetId)){
      showToast("ไม่พบชุดทดสอบที่เลือก");
      return;
    }
    openRecordDialog("fitness","",{
      playerId:fitnessPlayerDetailId||"",
      fitnessTestSetId:testSetId
    });
    return;
  }
  if(action==="fitness-player-report-open"){
    const dialog=$("#fitness-player-report-dialog");
    if(!dialog){showToast("ไม่พบหน้าต่างรายงานรายคน");return;}
    const content=$("#fitness-player-report-content");
    if(content)dialog.fitnessPlayerReportOverviewHtml=content.innerHTML;
    $("#fitness-player-report-title").textContent="รายงานรายคน";
    $("#fitness-player-report-subtitle").textContent=dialog.dataset.overviewSubtitle||"";
    if(!dialog.open)dialog.showModal();
    return;
  }
  if(action==="fitness-player-report-detail"){
    const dialog=target.closest("#fitness-player-report-dialog");
    if(!dialog){showToast("ไม่พบหน้าต่างรายงานรายคน");return;}
    const playerId=String(target.dataset.playerId||"");
    const players=fitnessTeamReportPlayers();
    const player=players.find((item)=>String(item.id)===playerId);
    if(!player){showToast("ไม่พบนักเตะที่เลือก");return;}
    fitnessPlayerDetailId=playerId;
    fitnessPlayerDetailReturnToReport=true;
    dialog.close();
    renderPage();
    return;
  }
  if(action==="fitness-player-detail-back"){
    const returnToReport=fitnessPlayerDetailReturnToReport;
    fitnessPlayerDetailId="";
    fitnessPlayerDetailReturnToReport=false;
    renderPage();
    if(returnToReport){
      const dialog=$("#fitness-player-report-dialog");
      if(dialog&&!dialog.open)dialog.showModal();
    }
    return;
  }
  if(action==="fitness-team-report-open"){
    const dialog=$("#fitness-team-report-dialog");
    if(!dialog){showToast("ไม่พบหน้าต่างรายงานทีม");return;}
    if(!dialog.open)dialog.showModal();
    return;
  }
  if(action==="fitness-team-report-detail"){
    const dialog=target.closest("#fitness-team-report-dialog")||$("#fitness-team-report-dialog");
    const content=dialog?.querySelector("#fitness-team-report-content");
    if(!dialog||!content){showToast("ไม่พบรายละเอียดรายงานทีม");return;}
    const testName=String(target.dataset.testName||"");
    if(!testName){showToast("ไม่พบรายการทดสอบที่เลือก");return;}
    if(typeof dialog.fitnessTeamReportOverviewHtml!=="string"){
      dialog.fitnessTeamReportOverviewHtml=content.innerHTML;
    }
    const players=fitnessTeamReportPlayers();
    const results=fitnessTestLatestResults(testName,players);
    const average=fitnessTestAverage(results);
    const unit=results[0]?.unit||data.preferences.fitnessTestCatalog.find((item)=>item.name===testName)?.unit||"";
    const title=$("#fitness-team-report-title");
    const subtitle=$("#fitness-team-report-subtitle");
    if(title)title.textContent=testName;
    if(subtitle)subtitle.textContent=average===null
      ? "ยังไม่มีผลทดสอบของรายการนี้"
      : `${results.length} คน · ค่าเฉลี่ย ${average} ${unit}`.trim();
    content.innerHTML=renderFitnessTeamTestDetail(testName);
    refreshPlayerPhotos(content);
    if(!dialog.open)dialog.showModal();
    return;
  }
  if(action==="fitness-team-report-overview"){
    const dialog=target.closest("#fitness-team-report-dialog");
    const content=dialog?.querySelector("#fitness-team-report-content");
    if(!dialog||!content||typeof dialog.fitnessTeamReportOverviewHtml!=="string")return;
    content.innerHTML=dialog.fitnessTeamReportOverviewHtml;
    $("#fitness-team-report-title").textContent="รายงานทีม";
    $("#fitness-team-report-subtitle").textContent=dialog.dataset.overviewSubtitle||"";
    return;
  }
  if(action==="fitness-bulk-entry-back"){
    if(fitnessBulkSavePending)return;
    stopFitnessBulkTimers();
    fitnessBulkEntryOpen=false;
    renderPage();return;
  }
  if(action==="fitness-bulk-group-filter"){
    if(fitnessBulkSavePending)return;
    stopFitnessBulkTimers();
    fitnessGroupFilter=target.dataset.group||"";
    refreshFitnessBulkEntryRoster();return;
  }
  if(action==="fitness-bulk-timer"){
    toggleFitnessBulkTimer(target);return;
  }
  if(action==="fitness-bulk-add-test-toggle"){
    const panel=$("#fitness-bulk-add-test-panel");
    const expanded=target.getAttribute("aria-expanded")!=="true";
    if(panel)panel.classList.toggle("is-hidden",!expanded);
    target.setAttribute("aria-expanded",String(expanded));
    if(expanded)$("#fitness-bulk-new-test-name")?.focus();
    return;
  }
  if(action==="fitness-bulk-add-test-save"){
    const form=target.closest("#bulk-fitness-form");
    if(form)saveBulkFitnessTestCatalog(form,target);
    return;
  }
  if(action==="fitness-delete-test-type"){
    removeFitnessTestType(target.dataset.testTypeId);
    return;
  }
  if(action==="fitness-group-filter"){
    fitnessPlayerFilter="";
    fitnessGroupFilter=target.dataset.group||"";
    renderPage();return;
  }
  if(action==="fitness-sort-player"){
    if(["nickname","name","age"].includes(target.dataset.sort))fitnessSort=target.dataset.sort;
    renderPage();return;
  }
  if(action==="compare-mode"){
    const mode=target.dataset.mode;
    if(["players","groups"].includes(mode))compareMode=mode;
    comparePickerSlot=-1;
    comparePickerSearch="";
    renderPage();return;
  }
  if(action==="compare-export-csv"){exportCompareCsv();return;}
  if(action==="compare-share"){shareCompareReport();return;}
  if(action==="compare-print"){window.print();return;}
  if(action==="player-attendance-open"){
    const playerId=String(target.dataset.playerId||"");
    if(!data.players.some((player)=>String(player.id)===playerId)){
      showToast("ไม่พบนักเตะที่เลือก · กรุณาเลือกจากรายชื่ออีกครั้ง");
      return;
    }
    playerAttendanceSelectedPlayerId=playerId;
    renderPage();return;
  }
  if(action==="player-attendance-back"){
    playerAttendanceSelectedPlayerId="";
    renderPage();return;
  }
  if(action==="player-attendance-period"){
    if(["month","range"].includes(target.dataset.mode))playerAttendancePeriodMode=target.dataset.mode;
    renderPage();return;
  }
  if(action==="player-attendance-apply-range"){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(playerAttendanceDraftRangeStart)
      ||!/^\d{4}-\d{2}-\d{2}$/.test(playerAttendanceDraftRangeEnd)
      ||playerAttendanceDraftRangeStart>playerAttendanceDraftRangeEnd){
      showToast("กรุณาเลือกวันที่เริ่มต้นให้ไม่เกินวันที่สิ้นสุด");
      return;
    }
    playerAttendanceRangeStart=playerAttendanceDraftRangeStart;
    playerAttendanceRangeEnd=playerAttendanceDraftRangeEnd;
    renderPage();return;
  }
  if(action==="player-attendance-group"){
    playerAttendanceGroupFilter=target.dataset.group||"";
    playerAttendanceSelectedPlayerId="";
    renderPage();return;
  }
  if(action==="player-attendance-sort"){
    if(["nickname","name","group"].includes(target.dataset.sort))playerAttendanceSort=target.dataset.sort;
    renderPage();return;
  }
  if(action==="player-attendance-export"){exportPlayerAttendanceCsv();return;}
  if(action==="compare-open-picker"){
    const slot=Number(target.dataset.slotIndex);
    const selections=compareMode==="groups"?compareGroupNames:comparePlayerIds;
    if(!Number.isInteger(slot)||slot<0||slot>=4||selections[slot]){
      showToast("เลือกช่องว่างที่ต้องการเพิ่ม");
      return;
    }
    comparePickerSlot=slot;
    comparePickerSearch="";
    renderPage();return;
  }
  if(action==="compare-picker-close"){
    comparePickerSlot=-1;
    comparePickerSearch="";
    renderPage();return;
  }
  if(action==="compare-remove-selection"){
    const slot=Number(target.dataset.slotIndex);
    const selections=compareMode==="groups"?[...compareGroupNames]:[...comparePlayerIds];
    if(Number.isInteger(slot)&&slot>=0&&slot<4)selections[slot]="";
    if(compareMode==="groups")compareGroupNames=selections;else comparePlayerIds=selections;
    renderPage();return;
  }
  if(action==="compare-select-item"){
    const slot=Number(target.dataset.slotIndex);
    const value=String(target.dataset.value||"");
    const isGroupMode=compareMode==="groups";
    const selections=isGroupMode?[...compareGroupNames]:[...comparePlayerIds];
    const branch=Array.isArray(data.branches)
      ?data.branches.find((item)=>String(item.id)===String(compareBranchFilter))
      :null;
    const inBranch=(player)=>!compareBranchFilter
      ||String(player.branch||player.branch_id||player.branchId||"")===String(compareBranchFilter)
      ||Boolean(branch?.name)&&String(player.branch||player.branch_id||player.branchId||"")===String(branch.name);
    const valid=isGroupMode
      ?data.players.some((player)=>String(player.group||"").trim()===value&&inBranch(player))
      :data.players.some((player)=>String(player.id)===value&&inBranch(player)
        &&!["ย้ายอคาเดมี","จบหลักสูตร"].includes(player.status));
    if(!Number.isInteger(slot)||slot<0||slot>=4||comparePickerSlot!==slot||!value||!valid||selections.includes(value)){
      showToast("รายการนี้เลือกไม่ได้แล้ว · ลองเปิดรายการเลือกใหม่");
      comparePickerSlot=-1;
      renderPage();return;
    }
    selections[slot]=value;
    if(isGroupMode)compareGroupNames=selections;else comparePlayerIds=selections;
    comparePickerSlot=-1;
    comparePickerSearch="";
    renderPage();return;
  }
  if(action==="open-global-search"){openGlobalSearchDialog();return;}
  if(action==="open-parent-attendance-report"){openParentAttendanceReportDialog();return;}
  if(action==="attendance-trend-mode"){
    if(["compare","trend"].includes(target.dataset.mode))attendanceTrendMode=target.dataset.mode;
    renderPage();return;
  }
  if(action==="attendance-trend-preset"){
    if(["day","week","month","custom"].includes(target.dataset.preset))attendanceTrendPreset=target.dataset.preset;
    renderPage();return;
  }
  if(action==="attendance-trend-group"){attendanceTrendGroup=target.dataset.group||"";renderPage();return;}
  if(action==="attendance-trend-chart"){
    if(["bar","horizontal"].includes(target.dataset.chart))attendanceTrendChartType=target.dataset.chart;
    renderPage();return;
  }
  if(action==="attendance-trend-roster"){
    const rosterPreset=target.dataset.roster;
    if(["day","week","month","custom"].includes(rosterPreset)){
      attendanceTrendPreset=rosterPreset;
      renderPage();
      openAttendanceTrendRosterDialog(rosterPreset);
    }
    return;
  }
  if(action==="attendance-trend-group-roster"){
    const group=String(target.dataset.group||"");
    const periodIndex=Number(target.dataset.periodIndex);
    if(!Number.isInteger(periodIndex)||periodIndex<0||periodIndex>1){
      showToast("ไม่พบช่วงเวลาที่เลือก");
      return;
    }
    openAttendanceTrendGroupPeriodDialog(group,periodIndex);return;
  }
  if(action==="share-attendance-trend-image"){shareAttendanceTrendImage();return;}
  if(action==="open-player-photo-viewer"){openPlayerPhotoViewer(target.dataset.playerId);return;}
  if(action==="approve-player-age-group"){approvePlayerAgeGroup(target.dataset.playerId);return;}
  if(action==="open-player-roster-details"){openPlayerRosterDetailsDialog(target.dataset.playerId);return;}
  if(action==="open-roster-import"){openRosterImportDialog();return;}
  if(action==="download-roster-template"){downloadRosterTemplate();return;}
  if(action==="select-roster-import-file"){
    const input=$("#roster-import-file");
    if(!(input instanceof HTMLInputElement)||input.type!=="file")throw new Error("ไม่พบช่องเลือกไฟล์นำเข้านักเตะ");
    input.click();return;
  }
  if(action==="back-to-roster-import"){
    pendingRosterImport=null;
    openRosterImportDialog();return;
  }
  if(action==="confirm-roster-import"){confirmRosterImport();return;}
  if(action==="open-photo-picker"||action==="open-id-card-picker"){
    const inputId=target.getAttribute("aria-controls");
    const input=inputId?document.getElementById(inputId):null;
    if(!(input instanceof HTMLInputElement)||input.type!=="file"){
      throw new Error(`File picker input is missing: ${inputId||"no aria-controls target"}`);
    }
    if(action==="open-id-card-picker"){
      const entry=target.closest("[data-bulk-player-entry]");
      if(entry){
        const consent=entry.querySelector("[data-player-id-card-cloud-consent]");
        if(!consent?.checked){
          const status=entry.querySelector("[data-player-id-card-status]");
          if(status){status.dataset.state="warning";status.textContent="ต้องติ๊กยินยอมส่งภาพไป Gemini API ก่อนเริ่มอ่านบัตร";}
          showToast("กรุณายินยอมส่งภาพไป Gemini API ก่อนอ่านบัตร");
          return;
        }
      }
    }
    if(input.disabled)return;
    if(typeof input.showPicker==="function"){
      try{
        input.showPicker();
        return;
      }catch(error){
        console.warn("Native showPicker unavailable; using file input click fallback.",error);
      }
    }
    input.click();
    return;
  }
  if(action==="toggle-player-filters"){
    playerFiltersOpen=target.getAttribute("aria-expanded")!=="true";
    renderPage();return;
  }
  if(action==="open-rpe-mode"){attendanceMode="rpe";setPage("attendance");return;}
  if(action==="open-development-overview"){developmentOverviewOpen=true;renderPage();return;}
  if(action==="close-development-overview"){developmentOverviewOpen=false;renderPage();return;}
  if(action==="development-priority-sort"){developmentPrioritySort=!developmentPrioritySort;renderPage();return;}
  if(action==="close-development-detail"){developmentDetailOpen=false;renderPage();return;}
  if(action==="open-development-detail"){developmentDetailOpen=true;developmentDetailTab="assess";renderPage();return;}
  if(action==="development-plan-mode"){
    const mode=target.dataset.developmentPlanMode;
    if(mode==="legacy"||mode==="new")developmentPlanMode=mode;
    renderPage();return;
  }
  if(action==="development-plan-focus"){
    const dimensionKey=String(target.dataset.developmentPlanDimension||"");
    const category=String(target.dataset.developmentPlanCategory||"");
    const dimension=getDevelopmentDimensions().find((item)=>item.key===dimensionKey);
    if(!dimension?.skills.some((skill)=>skill.name===category)){
      showToast("ไม่พบหัวข้อประเมินที่เลือก");
      return;
    }
    developmentPlanDraft={
      ...(developmentPlanDraft||{}),
      playerId:String(developmentPlayerFilter),
      dimensionKey,
      category,
      durationMonths:[2,6,12].includes(Number(developmentPlanDraft?.durationMonths))?Number(developmentPlanDraft.durationMonths):2,
      milestones:Array.isArray(developmentPlanDraft?.milestones)?developmentPlanDraft.milestones:[""],
      drills:String(developmentPlanDraft?.drills||"")
    };
    renderPage();return;
  }
  if(action==="development-plan-duration"){
    const months=Number(target.dataset.developmentPlanMonths);
    if(![2,6,12].includes(months)){
      showToast("ระยะเวลาแผนไม่ถูกต้อง");
      return;
    }
    developmentPlanDraft={...(developmentPlanDraft||{}),playerId:String(developmentPlayerFilter),durationMonths:months};
    renderPage();return;
  }
  if(action==="development-plan-milestone-add"){
    const milestones=Array.isArray(developmentPlanDraft?.milestones)?[...developmentPlanDraft.milestones]:[""];
    if(milestones.length>=10){
      showToast("เพิ่มเป้าหมายย่อยได้สูงสุด 10 รายการ");
      return;
    }
    milestones.push("");
    developmentPlanDraft={...(developmentPlanDraft||{}),playerId:String(developmentPlayerFilter),milestones};
    renderPage();return;
  }
  if(action==="development-plan-milestone-remove"){
    const milestones=Array.isArray(developmentPlanDraft?.milestones)?[...developmentPlanDraft.milestones]:[""];
    const index=Number(target.dataset.developmentPlanMilestoneIndex);
    if(Number.isInteger(index)&&index>=0&&index<milestones.length)milestones.splice(index,1);
    developmentPlanDraft={...(developmentPlanDraft||{}),playerId:String(developmentPlayerFilter),milestones:milestones.length?milestones:[""]};
    renderPage();return;
  }
  if(action==="development-plan-save"){
    const form=target.closest(".development-legacy-plan-form")||$("#development-legacy-plan-form");
    if(form)return saveDevelopmentPlan(form);
    return;
  }
  if(action==="development-plan-history-toggle"){
    developmentPlanChartOpen=!developmentPlanChartOpen;
    renderPage();return;
  }
  if(action==="development-plan-delete-latest"){
    deleteLatestDevelopmentAssessment(String(target.dataset.developmentPlayerId||developmentPlayerFilter));
    return;
  }
  if(action==="development-assessment-round-start"){
    if(!canEditAcademy()){
      showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
      return;
    }
    developmentAssessmentRoundId=createId();
    developmentAssessmentRoundDate=todayISO();
    developmentAssessmentRoundPlayerId=String(developmentPlayerFilter);
    const latestRoundOrder=data.developments.reduce((latest,item)=>Math.max(latest,Number(item.roundOrder)||0),0);
    developmentAssessmentRoundOrder=Math.max(Date.now(),latestRoundOrder+1,developmentAssessmentRoundOrder+1);
    renderPage();return;
  }
  if(action==="development-assessment-round-cancel"){
    developmentAssessmentRoundId="";
    developmentAssessmentRoundDate="";
    developmentAssessmentRoundPlayerId="";
    renderPage();return;
  }
  if(action==="development-history-edit-round"){
    openDevelopmentRoundEditor(String(target.dataset.developmentPlayerId||""),String(target.dataset.developmentRoundKey||""));
    return;
  }
  if(action==="development-history-delete-round"){
    deleteDevelopmentRound(String(target.dataset.developmentPlayerId||""),String(target.dataset.developmentRoundKey||""));
    return;
  }
  if(action==="development-round-edit-close"){
    $("#development-round-edit-dialog")?.close();
    return;
  }
  if(action==="development-round-edit-save"){
    const form=$("#development-round-edit-form");
    if(form)return saveDevelopmentRoundScores(form);
    return;
  }
  if(action==="development-plan-create"){
    const dimensions=getDevelopmentDimensions();
    const candidates=dimensions.flatMap((dimension)=>dimension.skills.map((skill)=>({
      dimension,
      skill,
      rating:Number(data.developments.filter((item)=>String(item.playerId)===String(developmentPlayerFilter)&&item.category===skill.name)
        .sort(compareDevelopmentAssessmentRecency)[0]?.rating||0)
    })));
    const focus=candidates.filter((item)=>item.rating>0).sort((a,b)=>a.rating-b.rating)[0]||candidates[0];
    if(focus){
      developmentMetricFilter=focus.dimension.key;
      developmentMetricLabel=focus.skill.name;
      const record=data.developments.filter((item)=>String(item.playerId)===String(developmentPlayerFilter)&&item.category===focus.skill.name)
        .sort(compareDevelopmentAssessmentRecency)[0];
      developmentAssessmentNote=String(record?.note||record?.goal||"");
    }
    developmentDetailTab="assess";
    renderPage();return;
  }
  if(action==="development-dimension-manager-toggle"){
    developmentDimensionManagerOpen=!developmentDimensionManagerOpen;
    developmentDimensionEditingKey="";
    renderPage();return;
  }
  if(action==="development-dimension-add"){
    developmentDimensionManagerOpen=true;
    developmentDimensionEditingKey="__new__";
    renderPage();return;
  }
  if(action==="development-dimension-edit"){
    developmentDimensionEditingKey=String(target.dataset.developmentDimensionKey||"");
    renderPage();return;
  }
  if(action==="development-dimension-skill-add"){
    const form=target.closest("#development-dimension-form");
    const editor=form?.querySelector(".development-skill-editor");
    const list=editor?.querySelector("[data-development-skill-list]");
    if(!editor||!list)return;
    if(list.querySelectorAll("[data-development-skill-row]").length>=20){
      showToast("เพิ่มหัวข้อได้สูงสุด 20 รายการต่อมิติ");
      return;
    }
    const row=document.createElement("div");
    row.className="development-skill-editor-row";
    row.setAttribute("data-development-skill-row","");
    const number=document.createElement("span");
    number.setAttribute("data-skill-index","");
    const input=document.createElement("input");
    input.name="dimensionSkill";
    input.type="text";
    input.maxLength=80;
    input.required=true;
    input.placeholder="เช่น การตัดสินใจ";
    const remove=document.createElement("button");
    remove.type="button";
    remove.className="development-skill-remove";
    remove.dataset.action="development-dimension-skill-remove";
    remove.title="ลบหัวข้อนี้";
    remove.textContent="×";
    row.append(number,input,remove);
    list.append(row);
    updateDevelopmentSkillEditor(editor);
    input.focus();
    return;
  }
  if(action==="development-dimension-skill-remove"){
    const editor=target.closest(".development-skill-editor");
    target.closest("[data-development-skill-row]")?.remove();
    if(editor)updateDevelopmentSkillEditor(editor);
    return;
  }
  if(action==="development-dimension-cancel"){
    developmentDimensionEditingKey="";
    renderPage();return;
  }
  if(action==="development-dimension-save"){
    const form=target.closest("#development-dimension-form");
    if(form)saveDevelopmentDimension(form);
    return;
  }
  if(action==="development-dimension-delete"){
    deleteDevelopmentDimension(String(target.dataset.developmentDimensionKey||""));
    return;
  }
  if(target.dataset.developmentDetailTab==="report"){
    reportCenterPendingRoute="";
    openReportCenterDialog();
    return;
  }
  if(target.dataset.developmentDetailTab!==undefined){developmentDetailTab=target.dataset.developmentDetailTab;renderPage();return;}
  if(target.dataset.assessmentMetric!==undefined){
    developmentMetricFilter=target.dataset.assessmentMetric;
    const dimension=getDevelopmentDimensions().find((item)=>item.key===developmentMetricFilter);
    developmentMetricLabel=dimension?.skills[0]?.name||dimension?.label||"";
    const existing=data.developments.filter((item)=>String(item.playerId)===String(developmentPlayerFilter)&&item.category===developmentMetricLabel)
      .sort(compareDevelopmentAssessmentRecency)[0];
    developmentAssessmentNote=String(existing?.note||existing?.goal||"");
    renderPage();return;
  }
  if(target.dataset.assessmentRating!==undefined){
    const category=String(target.dataset.assessmentCategory||"");
    const rating=Math.max(0,Math.min(5,Number(target.dataset.assessmentRating)));
    const player=data.players.find((item)=>String(item.id)===String(developmentPlayerFilter));
    if(player&&category){
      const activeRoundId=String(developmentAssessmentRoundPlayerId)===String(player.id)?String(developmentAssessmentRoundId||""):"";
      const matchingRecords=data.developments.filter((item)=>String(item.playerId)===String(player.id)&&item.category===category);
      const existing=activeRoundId
        ?matchingRecords.find((item)=>String(item.roundId||"")===activeRoundId)
        :matchingRecords.sort(compareDevelopmentAssessmentRecency)[0];
      if(existing){
        existing.rating=rating;
        if(category===developmentMetricLabel&&developmentAssessmentNote)existing.note=developmentAssessmentNote;
        saveData("บันทึกผลประเมินแล้ว");
      }else if(rating>0){
        data.developments.push({
          id:createId(),
          date:activeRoundId?developmentAssessmentRoundDate:todayISO(),
          playerId:player.id,
          category,
          rating,
          goal:"",
          note:category===developmentMetricLabel?developmentAssessmentNote:"",
          ...(activeRoundId?{roundId:activeRoundId,roundOrder:developmentAssessmentRoundOrder}: {})
        });
        saveData("บันทึกผลประเมินแล้ว");
      }
    }
    renderPage();return;
  }
  if(action==="toggle-players-resting"){playerShowRestingOnly=!playerShowRestingOnly;renderPage();return;}
  if(action==="clear-player-filters"){playerSearchText="";playerGroupFilter="";playerBranchFilter="";playerStatusFilter="";playerShowRestingOnly=false;renderPage();return;}
  if(action==="toggle-player-rest"){
    const player=data.players.find((item)=>item.id===target.dataset.playerId);
    if(!player)return;
    if(player.status==="พักซ้อม"){
      player.status="กำลังฝึก";
      delete player.restSince;
      delete player.restReason;
      saveData("กลับมาฝึกซ้อมแล้ว");
    }else{
      player.status="พักซ้อม";
      player.restSince=todayISO();
      saveData("ตั้งสถานะพักซ้อมชั่วคราวแล้ว");
    }
    renderPage();return;
  }
  if(action==="wellness-toggle-unassessed"){wellnessShowUnassessedOnly=!wellnessShowUnassessedOnly;renderPage();return;}
  if(action==="share-wellness-report"){shareWellnessReport();return;}
  if(action==="wellness-set-normal"){
    const date=$("#wellness-date")?.value||wellnessSelectedDate||todayISO();
    const players=data.players.filter((p)=>!["พักซ้อม","ย้ายอคาเดมี","จบหลักสูตร"].includes(p.status)&&(!wellnessBranchFilter||p.branch===wellnessBranchFilter)&&(!wellnessGroupFilter||p.group===wellnessGroupFilter));
    let updated=0;
    players.forEach((p)=>{
      let rec=data.wellness.find((w)=>w.date===date&&w.playerId===p.id);
      const hasDims=rec&&[rec.sleep,rec.energy,rec.soreness,rec.stress,rec.readiness].some((v)=>Number(v)>0);
      if(!hasDims){
        if(!rec){rec={id:createId(),date,playerId:p.id};data.wellness.push(rec);}
        Object.assign(rec,{sleep:3,energy:3,soreness:3,stress:3,readiness:3});
        updated++;
      }
    });
    saveData(updated?`ตั้งค่าปกติ 3/5 ให้ ${updated} คนแล้ว`:"ทุกคนประเมินแล้ว");
    renderPage();return;
  }
  if(action==="attendance-toggle-unchecked"){attendanceShowUncheckedOnly=!attendanceShowUncheckedOnly;setAttendanceStatusFilter("");renderPage();return;}
  if(action==="clear-attendance-status-filter"){setAttendanceStatusFilter("");renderPage();return;}
  if(action==="attendance-toggle-resting"){attendanceShowResting=!attendanceShowResting;renderPage();return;}
  if(action==="dismiss-attendance-share"){attendanceShareBannerDismissed=true;renderPage();return;}
  if(action==="share-attendance-today"){shareAttendanceToday();return;}
  if(action==="set-parent-report-group"){
    parentAttendanceReportGroup=target.dataset.group||"";
    if(!getParentAttendanceReportPlayers().some((player)=>String(player.id)===String(parentAttendanceReportPlayerId)))parentAttendanceReportPlayerId="";
    refreshParentAttendanceReportDialog();return;
  }
  if(action==="set-parent-report-mode"){
    if(["attendance","rpe","both"].includes(target.dataset.mode))parentAttendanceReportMode=target.dataset.mode;
    refreshParentAttendanceReportDialog();return;
  }
  if(action==="set-parent-report-sort"){
    if(["nickname","name","group"].includes(target.dataset.sort))parentAttendanceReportSort=target.dataset.sort;
    refreshParentAttendanceReportDialog();return;
  }
  if(action==="select-parent-report-player"){
    parentAttendanceReportPlayerId=target.dataset.playerId||"";
    parentAttendanceReportPlayerSearch="";
    refreshParentAttendanceReportDialog();return;
  }
  if(action==="clear-parent-report-player"){
    parentAttendanceReportPlayerId="";
    parentAttendanceReportPlayerSearch="";
    refreshParentAttendanceReportDialog();return;
  }
  if(action==="create-parent-attendance-report"){shareParentAttendanceDailyReport();return;}
  if(action==="create-parent-attendance-weekly-report"){shareParentAttendancePeriodReport("week");return;}
  if(action==="create-parent-attendance-monthly-report"){shareParentAttendancePeriodReport("month");return;}
  if(action==="open-move-attendance"){openMoveAttendanceDialog();return;}
  if(action==="attendance-extra"){openAttendanceExtraDialog(target.dataset.playerId,target.dataset.recordDate);return;}
  if(action==="rpe-set-all"){
    const date=$("#attendance-date")?.value||attendanceSelectedDate||todayISO();
    if(!getAttendanceRpeEligiblePlayers(date).length){showToast("กรุณาเช็คชื่อเป็น มา หรือ สาย ก่อนกรอก RPE");return;}
    openSetAllRpeDialog(date);return;
  }
  if(action==="edit-player-rpe-duration"){
    if(!isAttendanceRpeEligible(target.dataset.playerId,target.dataset.recordDate)){showToast("กรุณาเช็คชื่อเป็น มา หรือ สาย ก่อนกรอก RPE");return;}
    openPlayerRpeDurationDialog(target.dataset.playerId,target.dataset.recordDate);return;
  }
  if(action==="save-bulk-rpe"){
    const date=$("#attendance-date")?.value||attendanceSelectedDate||todayISO();
    const mins=Number($("#rpe-team-minutes")?.value||rpeTeamMinutes||0);
    if(mins>0)rpeTeamMinutes=String(mins);
    const eligibleIds=new Set(getAttendanceRpeEligiblePlayers(date).map((player)=>player.id));
    if(!eligibleIds.size){showToast("กรุณาเช็คชื่อเป็น มา หรือ สาย ก่อนบันทึก RPE");return;}
    let count=0;
    data.wellness.forEach((w)=>{
      if(w.date===date&&eligibleIds.has(w.playerId)&&Number(w.rpe)>0){
        if(mins>0)w.duration=mins;
        count++;
      }
    });
    saveData(count?`บันทึก RPE ${count} คนแล้ว`:"ยังไม่มีค่า RPE ที่กรอกในวันนี้");
    renderPage();return;
  }
  if(action==="match-select-all-group"||action==="match-clear-players"){
    captureMatchDraft();
    const group=matchDraft?.group||matchGroupFilter;
    if(matchDraft){
      matchDraft.players=action==="match-select-all-group"?data.players.filter((p)=>!group||p.group===group).map((p)=>p.id):[];
    }
    renderPage();return;
  }
  if(action==="copy-academy-invite"){copyAcademyInvite();return;}
  if(action==="refresh-academy-staff"){
    academyStaffLoaded=false;academyStaffError="";loadAcademyStaff();return;
  }
  if(action==="revoke-academy-invite"){revokeAcademyInvite(target.dataset.inviteId);return;}
  if(action==="revoke-academy-member"){revokeAcademyMember(target.dataset.userId);return;}
  if(action==="refresh-parent-requests"){
    parentRequestsLoaded=false;parentRequestsError="";loadParentAttendanceRequests();return;
  }
  if(action==="approve-parent-attendance"){reviewParentAttendanceRequest(target.dataset.requestId,"approved");return;}
  if(action==="reject-parent-attendance"){reviewParentAttendanceRequest(target.dataset.requestId,"rejected");return;}
  if(action==="share-parent-request"){shareToLine(target.dataset.requestMessage||"");return;}
  if(action==="share-parent-confirmation"&&parentRequestSubmitted){
    const name=loadedParentShare?.player?.name||"นักเตะ";
    shareToLine(`${loadedParentShare?.academyName||"อคาเดมี"} · แจ้ง${parentRequestSubmitted.status}แล้ว\nนักเตะ: ${name}\nวันที่: ${formatDate(parentRequestSubmitted.date)}`);
    return;
  }
  if(action==="edit-lineup-stats"){openLineupStatsDialog(target.dataset.lineupId);return;}
  if(action==="share-lineup"){shareLineup(target.dataset.lineupId);return;}
  if(typeof action==="string"&&action.startsWith("lineup-builder-")&&lineupBuilderSaving)return;
  if(action==="lineup-builder-auto-plan"){autoSelectBestLineupPlan();return;}
  if(action==="lineup-builder-auto-arrange"){autoArrangeLineupBuilder();return;}
  if(action==="lineup-builder-formation-load"){loadCustomLineupFormation(target.dataset.formationId);return;}
  if(action==="lineup-builder-formation-save"){saveCustomLineupFormation();return;}
  if(action==="lineup-builder-substitute-picker"){openLineupSubstitutePicker();return;}
  if(action==="lineup-builder-picker-done"){
    target.closest("dialog")?.close();
    lineupPickerSearch="";
    renderPage();return;
  }
  if(action==="lineup-builder-picker-position-filter"){
    const filter=target.dataset.positionFilter;
    if(lineupBuilderPickMode!=="sub"&&["matching","all"].includes(filter)){
      lineupPickerPositionFilter=filter;
      renderLineupPlayerPicker(false);
    }
    return;
  }
  if(action==="lineup-builder-line-change"){
    if(changeLineupBuilderFormationLine(target.dataset.lineIndex,target.dataset.lineDelta))renderPage();
    return;
  }
  if(action==="lineup-builder-line-add"){
    if(addLineupBuilderFormationLine())renderPage();
    return;
  }
  if(action==="lineup-builder-line-remove"){
    if(removeLineupBuilderFormationLine(target.dataset.lineIndex))renderPage();
    return;
  }
  if(action==="lineup-builder-option"){
    if(target.dataset.lineupSource&&["group","today","manual"].includes(target.dataset.lineupSource)){
      lineupBuilderMode=target.dataset.lineupSource;
    }else if(target.dataset.lineupGroup!==undefined){
      lineupBuilderGroup=target.dataset.lineupGroup;
    }else if(target.dataset.lineupSize){
      const size=Number(target.dataset.lineupSize);
      if(LINEUP_FORMATIONS_BY_SIZE[size]){
        const previous=lineupBuilderStarters.filter(Boolean);
        const formations=LINEUP_FORMATIONS_BY_SIZE[size];
        const isCustomFormation=lineupBuilderFormation===LINEUP_CUSTOM_FORMATION;
        const previousSize=lineupBuilderTeamSize;
        lineupBuilderTeamSize=size;
        if(isCustomFormation){
          if(size!==previousSize){
            lineupBuilderCustomLines=lineupBuilderDefaultCustomLines(size,formations[0]);
            resetLineupBuilderCustomPositions();
            lineupBuilderCustomFormationId="";
            lineupBuilderCustomFormationName="";
          }
        }else if(!formations.includes(lineupBuilderFormation))lineupBuilderFormation=formations[0];
        const slotCount=lineupBuilderPositions(size,lineupBuilderFormation).length;
        lineupBuilderStarters=Array(slotCount).fill("");
        previous.slice(0,slotCount).forEach((playerId,index)=>{lineupBuilderStarters[index]=playerId;});
        lineupBuilderSubstitutes=[...new Set([...lineupBuilderSubstitutes,...previous.slice(slotCount)])]
          .filter((playerId)=>!lineupBuilderStarters.includes(playerId));
        lineupBuilderTargetSlot=-1;
        lineupBuilderPlacementMode=false;
        lineupBuilderMovingPositionIndex=-1;
      }
    }else if(target.dataset.lineupFormation){
      const formations=LINEUP_FORMATIONS_BY_SIZE[lineupBuilderTeamSize]||[];
      if(target.dataset.lineupFormation===LINEUP_CUSTOM_FORMATION){
        if(lineupBuilderFormation!==LINEUP_CUSTOM_FORMATION){
          lineupBuilderCustomLines=lineupBuilderDefaultCustomLines(lineupBuilderTeamSize,lineupBuilderFormation);
          resetLineupBuilderCustomPositions();
          lineupBuilderCustomFormationId="";
          lineupBuilderCustomFormationName="";
        }
        lineupBuilderFormation=LINEUP_CUSTOM_FORMATION;
        lineupBuilderTargetSlot=-1;
        lineupBuilderPlacementMode=false;
        lineupBuilderMovingPositionIndex=-1;
      }else if(formations.includes(target.dataset.lineupFormation)){
        lineupBuilderFormation=target.dataset.lineupFormation;
        lineupBuilderCustomFormationId="";
        lineupBuilderCustomFormationName="";
        lineupBuilderTargetSlot=-1;
        lineupBuilderPlacementMode=false;
        lineupBuilderMovingPositionIndex=-1;
      }
    }else if(target.dataset.lineupPickMode&&["starter","sub"].includes(target.dataset.lineupPickMode)){
      lineupBuilderPickMode=target.dataset.lineupPickMode;
    }else if(target.dataset.lineupSlot!==undefined){
      const slot=Number(target.dataset.lineupSlot);
      if(lineupBuilderPickMode==="sub"){
        openLineupSubstitutePicker();
        return;
      }
      openLineupPlayerPicker(slot);
      return;
    }
    renderPage();return;
  }
  if(action==="lineup-builder-player"){toggleLineupBuilderPlayer(target.dataset.playerId);return;}
  if(action==="lineup-builder-remove"){removeLineupBuilderPlayer(target.dataset.playerId);return;}
  if(action==="lineup-builder-picker-select"){selectLineupBuilderPlayerAtSlot(target.dataset.playerId);return;}
  if(action==="lineup-builder-position-mode"){
    lineupBuilderPlacementMode=!lineupBuilderPlacementMode;
    lineupBuilderMovingPositionIndex=-1;
    renderPage();return;
  }
  if(action==="lineup-builder-save"){saveLineupBuilder();return;}
  if(action==="lineup-builder-share"){shareLineupBuilder();return;}
  if(action==="lineup-builder-load"){loadLineupBuilder(target.dataset.lineupId);return;}
  if(action==="share-parent-report-line"){shareToLine(buildParentProgressText());return;}
  if(action==="retry-save"){
    if(academyContext?.conflict){reloadAcademyState();return;}
    if(saveStatus==="error"||saveStatus==="partial")saveData("บันทึกข้อมูลแล้ว");
    return;
  }
  if(action==="bulk-gym-open"){openBulkGymDialog();return;}
  if(action==="bulk-fitness-open"){openBulkFitnessDialog();return;}
  if(action==="generate-monthly-payments"){generateMonthlyPayments();return;}
  if(target.dataset.teamMode){
    if(["group","today","manual"].includes(target.dataset.teamMode))teamRosterMode=target.dataset.teamMode;
    renderPage();return;
  }
  if(target.hasAttribute("data-team-group")){
    const group=target.dataset.teamGroup;
    const selected=new Set(teamSelectedGroups);
    if(selected.has(group))selected.delete(group);else selected.add(group);
    teamSelectedGroups=[...selected];
    renderPage();return;
  }
  if(target.hasAttribute("data-team-joker")){
    const playerId=String(target.dataset.teamJoker);
    const selected=new Set(teamJokerPlayerIds.map(String));
    if(selected.has(playerId))selected.delete(playerId);else selected.add(playerId);
    teamJokerPlayerIds=[...selected];
    renderPage();return;
  }
  if(target.dataset.teamMethod){
    if(["สุ่ม","ถ่วงดุลทักษะ","ถ่วงดุลตำแหน่ง","ถ่วงดุล IDP"].includes(target.dataset.teamMethod)){
      teamBalanceMethod=target.dataset.teamMethod;
    }
    renderPage();return;
  }
  if(target.dataset.teamCountStep){
    teamCount=Math.max(2,Math.min(8,teamCount+Number(target.dataset.teamCountStep)));
    renderPage();return;
  }
  if(action==="generate-teams"){generateTeams();return;}
  if(action==="open-player-application"){openPlayerApplicationManager();return;}
  if(action==="create-player-application-link"){createPlayerApplicationLink();return;}
  if(action==="copy-player-application-link"){copyPlayerApplicationLink(target.dataset.inviteId);return;}
  if(action==="revoke-player-application-link"){revokePlayerApplicationLink(target.dataset.inviteId);return;}
  if(action==="approve-player-application"){approvePlayerApplication(target.dataset.applicationId);return;}
  if(action==="reject-player-application"){rejectPlayerApplication(target.dataset.applicationId);return;}
  if(action==="open-bulk-player-add"){openBulkPlayerAddPage();return;}
  if(action==="bulk-player-add-back"){
    const form=$("#bulk-player-form");
    const hasDraft=form ? [...form.querySelectorAll("[data-bulk-player-entry]")].some((entry)=>[...entry.querySelectorAll("input,textarea,select")].some((field)=>String(field.value||"").trim())) : false;
    if(hasDraft&&!window.confirm("ยังมีข้อมูลนักเตะที่ยังบันทึกไม่ครบ ต้องการออกและยกเลิกข้อมูลร่างนี้หรือไม่?"))return;
    bulkPlayerAddPageOpen=false;
    renderPage();
    window.scrollTo({top:0,behavior:"smooth"});
    return;
  }
  if(action==="review-bulk-player-add"){openBulkPlayerReview();return;}
  if(action==="close-bulk-player-review"){closeBulkPlayerReview();return;}
  if(action==="jump-bulk-player-entry"){
    const index=Number(target.dataset.bulkPlayerEntryIndex||0);
    const entry=$("#bulk-player-entry-list")?.querySelectorAll("[data-bulk-player-entry]")?.[index];
    entry?.scrollIntoView({behavior:"smooth",block:"center"});
    entry?.querySelector("input,textarea,select")?.focus();
    closeBulkPlayerReview();
    return;
  }
  if(action==="confirm-bulk-player-save"){
    const form=$("#bulk-player-form");
    if(!form)return;
    if(Number(form.dataset.bulkPlayerNeedsFixCount||0)>0){showToast("กรุณาแก้รายการที่ยังไม่พร้อมก่อนบันทึก");return;}
    form.dataset.bulkPlayerReviewConfirmed="true";
    form.requestSubmit();
    return;
  }
  if(action==="bulk-player-add-entry"){addBulkPlayerAddEntry();return;}
  if(action==="bulk-player-remove-entry"){removeBulkPlayerAddEntry(target);return;}
  if(action==="open-bulk-player-move"){openBulkPlayerMoveDialog(target.dataset.sourceBranchId||"");return;}
  if(action==="bulk-player-move-select-all"){
    const form=target.closest("#bulk-player-move-form");
    if(!form)return;
    const visible=[...form.querySelectorAll("[data-bulk-player-move-player]")].filter((row)=>row.hidden!==true);
    const boxes=visible.map((row)=>row.querySelector("[data-bulk-player-move-checkbox]")).filter(Boolean);
    const shouldSelect=boxes.some((box)=>!box.checked);
    boxes.forEach((box)=>{box.checked=shouldSelect;});
    target.textContent=shouldSelect?"ยกเลิกทั้งหมด":"เลือกทั้งหมด";
    refreshBulkPlayerMoveSelection(form);
    return;
  }
  if(action==="export-player-evaluations"){exportPlayerEvaluations();return;}
  if(action==="repeat-schedule"){
    const source=data.schedule.find((item)=>item.id===target.dataset.scheduleId);
    if(!source){showToast("ไม่พบรายการตารางนี้");return;}
    const {id,...defaults}=source;
    defaults.date=shiftISODate(source.date,7);
    openRecordDialog("schedule","",defaults);
    return;
  }
  if(action==="bulk-gym-select-all"){
    const checkboxes=[...document.querySelectorAll('#bulk-gym-player-list input[name="playerIds"]:not(:disabled)')];
    const shouldSelect=checkboxes.some((input)=>!input.checked);
    checkboxes.forEach((input)=>{input.checked=shouldSelect;});
    target.textContent=shouldSelect?"ล้างการเลือก":"เลือกทั้งหมด";
    return;
  }
  if(action==="manage-groups"){
    $("#record-dialog")?.close();
    setPage("groups");
    return;
  }
  if(action==="toggle-password"){
    const input=$("#auth-password");
    input.type=input.type==="password"?"text":"password";
    updateAuthControls();
    return;
  }
  if(action==="forgot-password")return sendPasswordReset();
  if(action==="sign-out"){
    closeProfileMenu();
    supabaseClient.auth.signOut().then(({error})=>{
      if(error)throw error;
    }).catch((error)=>{
      console.error("Could not sign out.",error);
      showToast(`ออกจากระบบไม่สำเร็จ: ${error.message || "โปรดลองอีกครั้ง"}`);
    });
    return;
  }
  if(action==="create-parent-link")return createParentLink(target.dataset.parentScope,target.dataset.parentValue);
  if(action==="open-parent-share-dialog"){
    openParentShareDialog(target.dataset.parentScope,target.dataset.parentValue);
    return;
  }
  if(action==="select-all-parent-players"){
    const boxes=document.querySelectorAll('input[name="parentPlayerIds"]');
    const shouldSelect=[...boxes].some((box)=>!box.checked);
    boxes.forEach((box)=>box.checked=shouldSelect);
    target.textContent=shouldSelect?"ล้างการเลือก":"เลือกทั้งหมด";
    return;
  }
  if(action==="create-multiple-parent-links"){
    const ids=[...document.querySelectorAll('input[name="parentPlayerIds"]:checked')].map((box)=>box.value);
    if(!ids.length){showToast("กรุณาเลือกนักเตะอย่างน้อย 1 คน");return;}
    Promise.all(ids.map((id)=>createParentLink("player",id))).then(()=>renderPage());
    return;
  }
  if(action==="parent-copy-link")return copyParentLink(target.dataset.parentLinkId);
  if(action==="parent-open-link"){
    const linkId=target.dataset.parentLinkId;
    const link=data.preferences.parentLinks.find((item)=>(item.id||item.tokenHash||item.token)===linkId);
    const url=newParentShare?.id===linkId?newParentShare.url:link?.token?parentLinkUrl(link.token):"";
    if(!url){showToast("ลิงก์เดิมไม่สามารถเรียกคืนได้ · เพิกถอนแล้วสร้างลิงก์ใหม่");return;}
    window.open(url,"_blank","noopener");return;
  }
  if(action==="parent-delete-link"){
    const linkId=target.dataset.parentLinkId;
    if(!confirm("เพิกถอนลิงก์นี้ใช่หรือไม่? ผู้ที่มีลิงก์จะเปิดข้อมูลไม่ได้อีก"))return;
    data.preferences.parentLinks=data.preferences.parentLinks.filter((item)=>(item.id||item.tokenHash||item.token)!==linkId);
    if(newParentShare?.id===linkId)newParentShare=null;
    saveData("เพิกถอนลิงก์แล้ว");renderPage();return;
  }
  if(action==="attendance-all-present"||action==="attendance-clear"){
    const date=$("#attendance-date")?.value||attendanceSelectedDate||todayISO();
    const playerIds=getAttendanceFilteredPool().map((player)=>player.id);
    if(action==="attendance-all-present"){
      playerIds.forEach((playerId)=>{
        const record=data.attendance.find((item)=>item.date===date&&item.playerId===playerId);
        if(!record)data.attendance.push({id:createId(),date,playerId,status:"มา"});
        else if(!record.status||record.status==="ยังไม่เช็ค")record.status="มา";
      });
      saveData("ตั้งสถานะมาให้คนที่เหลือแล้ว");
    }else{
      data.attendance=data.attendance.filter((item)=>item.date!==date||!playerIds.includes(item.playerId));
      saveData("ล้างสถานะเช็คชื่อแล้ว");
    }
    renderPage();return;
  }
  if(action==="generate-teams")return generateTeams();
  if(action==="add-tactics-player")return addPlayerToBoard();
  if(action==="tactics-view-saved-plan")return openSavedTacticsPlanPreview(target.dataset.tacticsPlanId);
  if(action==="tactics-preview-play")return startTacticsPreviewAnimation();
  if(action==="tactics-preview-download"||action==="tactics-preview-share")return exportSavedTacticsPlanPreview(action);
  if(action==="tactics-preview-print")return printSavedTacticsPlanPreview();
  if(action==="tactics-preview-edit-player"){
    const playerId=target.dataset.playerId;
    if(!data.players.some((player)=>String(player.id)===String(playerId))){showToast("ไม่พบนักเตะคนนี้");return;}
    $("#tactics-preview-dialog")?.close();
    openRecordDialog("players",playerId);
    return;
  }
  if(action==="tactics-load-saved-lineup")return loadSavedLineupToTacticsBoard($("#tactics-lineup-select")?.value);
  if(action==="tactics-load-saved-plan")return loadSavedTacticsPlan(target.dataset.tacticsPlanId);
  if(action==="clear-tactics-board"){
    data.preferences.tacticsBoard={};
    data.preferences.tacticsDrawings=[];
    tacticsSelectedDrawingId="";
    saveData("ล้างกระดานแล้ว");return renderPage();
  }
  if(action==="clear-tactics-drawings")return clearTacticsDrawings();
  if(action==="tactics-delete-selected-drawing"){
    if(!canEditAcademy()){showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");return;}
    const drawings=[...(data.preferences.tacticsDrawings||[])];
    const index=drawings.findIndex((drawing)=>String(drawing.id)===String(tacticsSelectedDrawingId));
    if(index<0){tacticsSelectedDrawingId="";renderPage();return;}
    drawings.splice(index,1);
    data.preferences.tacticsDrawings=drawings;
    tacticsSelectedDrawingId="";
    saveData("ลบเส้นที่เลือกแล้ว");
    renderPage();return;
  }
  if(action==="tactics-play-animation"){
    if(tacticsAnimationState)stopTacticsAnimation();
    else startTacticsAnimation();
    return;
  }
  if(action==="toggle-tactics-opponents"){
    tacticsShowOpponents=!tacticsShowOpponents;renderPage();return;
  }
  if(action==="tactics-zoom-in"||action==="tactics-zoom-out"){
    const delta=action==="tactics-zoom-in"?0.1:-0.1;
    tacticsZoom=Math.max(0.8,Math.min(1.2,Math.round((tacticsZoom+delta)*10)/10));
    renderPage();return;
  }
  if(action==="tactics-fullscreen"){
    const workspace=$("#tactics-workspace");
    if(!workspace){showToast("ไม่พบกระดานแทคติก");return;}
    if(document.fullscreenElement){
      document.exitFullscreen().catch((error)=>{
        console.error("Could not exit tactics fullscreen.",error);
        showToast("ออกจากโหมดเต็มจอไม่สำเร็จ");
      });
    }else if(typeof workspace.requestFullscreen==="function"){
      workspace.requestFullscreen().catch((error)=>{
        console.error("Could not enter tactics fullscreen.",error);
        showToast("เปิดโหมดเต็มจอไม่สำเร็จ");
      });
    }else showToast("เบราว์เซอร์นี้ไม่รองรับโหมดเต็มจอ");
    return;
  }
  if(action==="tactics-undo-drawing"){
    const drawings=[...(data.preferences.tacticsDrawings||[])];
    if(!drawings.length)return;
    const removed=drawings.pop();
    if(String(removed?.id)===String(tacticsSelectedDrawingId))tacticsSelectedDrawingId="";
    data.preferences.tacticsDrawings=drawings;
    saveData("ย้อนกลับรายการบนกระดานแล้ว");
    renderPage();return;
  }
  if(action==="timer-start")return timerStart();
  if(action==="timer-stop"){
    if(timerInterval)clearInterval(timerInterval);timerInterval=null;timerCycle=null;timerRemaining=0;
    if($("#timer-clock"))$("#timer-clock").textContent="00:00";
    if($("#timer-state"))$("#timer-state").textContent="หยุดแล้ว";
    return;
  }
  if(action==="export-csv")return exportCsv();
  if(action==="export-attendance")return exportAttendance();
  if(action==="export-json")return exportJson();
  if(action==="print")return window.print();
  if(action==="copy-parent-report")return copyParentProgressReport();
  if(action==="share-parent-report")return shareParentProgressReport();
  if(action==="share-schedule")return shareSchedule();
  if(action==="install-app"){
    if(installPrompt){installPrompt.prompt();installPrompt=null;renderPage();}
    else showToast("เปิดเมนูเบราว์เซอร์แล้วเลือกติดตั้งแอป");
    return;
  }
  if(action==="clear-data"){
    if(!isAcademyOwner()){showToast("เฉพาะเจ้าของอคาเดมีเท่านั้นที่ลบข้อมูลทั้งหมดได้");return;}
    if(confirm("ลบข้อมูลทั้งหมดของอคาเดมีนี้จาก Supabase ใช่หรือไม่? การกระทำนี้ย้อนคืนไม่ได้")) {
      clearAcademyData();
    }
    return;
  }
  if(action==="remove-pin"){
    data.preferences.pinHash="";sessionStorage.removeItem("academy-unlocked");saveData("ลบ PIN แล้ว");renderPage();return;
  }
}

async function openPayrollSlip(path){
  if(!isAcademyOwner()){showToast("บัญชีนี้ไม่มีสิทธิ์ดูสลิปค่าตอบแทน");return;}
  const prefix=`${currentAcademyId()}/`;
  if(!path||!path.startsWith(prefix)){showToast("เส้นทางสลิปไม่ตรงกับอคาเดมีที่เข้าสู่ระบบ");return;}
  const popup=window.open("about:blank","_blank");
  if(!popup){showToast("อนุญาตป๊อปอัปเพื่อเปิดสลิป");return;}
  popup.opener=null;
  try{
    const storage=supabaseClient?.storage?.from(PAYROLL_SLIP_BUCKET);
    if(!storage?.createSignedUrl)throw new Error("Supabase Storage ใช้งานไม่ได้");
    const {data:signedData,error}=await storage.createSignedUrl(path,300);
    if(error)throw error;
    if(!signedData?.signedUrl)throw new Error("ไม่สามารถสร้างลิงก์ส่วนตัวสำหรับสลิปได้");
    popup.location.href=signedData.signedUrl;
  }catch(error){
    popup.close();
    console.error("Could not open private payroll slip.",error);
    showToast(error.message||"เปิดสลิปไม่สำเร็จ");
  }
}

async function removeFitnessTestType(testTypeId) {
  if(!canEditAcademy()){
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  if(fitnessTestCatalogSavePending){
    showToast("กำลังบันทึกรายการทดสอบ กรุณารอสักครู่");
    return;
  }
  const previousCatalog=data.preferences.fitnessTestCatalog;
  const item=previousCatalog.find((entry)=>String(entry.id)===String(testTypeId));
  if(!item)return;
  if(!confirm(`ลบรายการ “${item.name}” ออกจากรายการที่บันทึกไว้หรือไม่?\nประวัติผลทดสอบเดิมจะไม่ถูกลบ`))return;
  data.preferences.fitnessTestCatalog=previousCatalog.filter((entry)=>String(entry.id)!==String(testTypeId));
  fitnessTestCatalogSavePending=true;
  const saved=await saveData("ลบรายการทดสอบแล้ว");
  fitnessTestCatalogSavePending=false;
  if(!saved){
    data.preferences.fitnessTestCatalog=previousCatalog;
    return;
  }
  renderPage();
}

function finishFitnessBulkTimer(playerId) {
  const timer=fitnessBulkTimers.get(String(playerId));
  if(!timer)return;
  clearInterval(timer.intervalId);
  const result=((performance.now()-timer.startedAt)/1000).toFixed(2);
  if(timer.input.isConnected){
    timer.input.value=result;
    fitnessBulkResults[String(playerId)]=result;
  }
  if(timer.button.isConnected){
    timer.button.textContent=`↻ ${result} วิ`;
    timer.button.setAttribute("aria-pressed","false");
    timer.button.classList.remove("is-running");
  }
  fitnessBulkTimers.delete(String(playerId));
  updateFitnessBulkEntryProgress();
}

function stopFitnessBulkTimers() {
  [...fitnessBulkTimers.keys()].forEach(finishFitnessBulkTimer);
}

function toggleFitnessBulkTimer(button) {
  if(!canEditAcademy()||fitnessBulkSavePending)return;
  const playerId=String(button.dataset.playerId||"");
  if(fitnessBulkTimers.has(playerId)){
    finishFitnessBulkTimer(playerId);
    return;
  }
  if(fitnessBulkTimers.size){
    showToast("หยุดตัวจับเวลาที่กำลังทำงานก่อนเริ่มรายการถัดไป");
    return;
  }
  const card=button.closest(".fitness-bulk-player-card");
  const input=card?.querySelector("[data-fitness-bulk-result]");
  if(!input)return;
  const startedAt=performance.now();
  const timer={
    startedAt,
    input,
    button,
    intervalId:window.setInterval(()=>{
      if(!button.isConnected){
        clearInterval(timer.intervalId);
        fitnessBulkTimers.delete(playerId);
        return;
      }
      button.textContent=`■ หยุด · ${((performance.now()-startedAt)/1000).toFixed(1)} วิ`;
    },100)
  };
  fitnessBulkTimers.set(playerId,timer);
  button.classList.add("is-running");
  button.setAttribute("aria-pressed","true");
  button.textContent="■ หยุด · 0.0 วิ";
}

async function clearTacticsDrawings(){
  if(!canEditAcademy()){showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");return;}
  const drawings=Array.isArray(data.preferences.tacticsDrawings)?[...data.preferences.tacticsDrawings]:[];
  if(!drawings.length)return;
  const selectedDrawingId=tacticsSelectedDrawingId;
  if(tacticsAnimationState)stopTacticsAnimation();
  data.preferences.tacticsDrawings=[];
  tacticsSelectedDrawingId="";
  const saved=await saveData("ล้างเส้นบนกระดานแล้ว");
  if(!saved){
    data.preferences.tacticsDrawings=drawings;
    tacticsSelectedDrawingId=selectedDrawingId;
  }
  renderPage();
}

async function approvePlayerAgeGroup(playerId) {
  if (!isAcademyOwner()) {
    showToast("เฉพาะเจ้าของอคาเดมีเท่านั้นที่อนุมัติการเลื่อนรุ่นได้");
    return;
  }
  const player = data.players.find((item) => String(item.id) === String(playerId));
  if (!player) {
    showToast("ไม่พบนักเตะที่ต้องการเลื่อนรุ่น");
    return;
  }
  const promotion = getPlayerAgeGroupPromotion(player);
  if (!promotion) {
    showToast("นักเตะคนนี้รุ่นตรงกับอายุแล้ว");
    renderPage();
    return;
  }
  const previousGroup = player.group;
  player.group = promotion.nextGroup;
  const actionText = promotion.direction === "down" ? "ลด" : "เลื่อน";
  if (await saveData(`อนุมัติ${actionText}รุ่น ${player.nickname || player.name || "นักเตะ"} เป็น ${promotion.nextGroup} แล้ว`)) {
    renderPage();
    return;
  }
  player.group = previousGroup;
  renderPage();
}

function setMatchGroupFilter(group) {
  matchGroupFilter=group;
  if(!matchDraft)return;
  matchDraft.group=group;
  const selected=new Set(data.players.filter((player)=>!group||player.group===group).map((player)=>player.id));
  matchDraft.players=(matchDraft.players||[]).filter((playerId)=>selected.has(playerId));
}

function saveFinalizedMatch(match,result,homeScore,awayScore) {
  const previousResult={
    homeScore:match.homeScore,
    awayScore:match.awayScore,
    score:match.score,
    result:match.result,
    finishedAt:match.finishedAt
  };
  match.homeScore=homeScore;
  match.awayScore=awayScore;
  match.score=`${homeScore}-${awayScore}`;
  match.result=result;
  match.finishedAt=new Date().toISOString();
  return saveData("บันทึกผลการแข่งขันและสถิติแล้ว").then((saved)=>{
    if(!saved){
      Object.assign(match,previousResult);
      return false;
    }
    liveMatchId="";liveMatchPlayerId="";liveMatchFinalize=false;matchesMode="history";renderPage();
    return true;
  }).catch((error)=>{
    Object.assign(match,previousResult);
    console.error("Could not finalize match.",error);
    showToast(error.message||"บันทึกผลการแข่งขันไม่สำเร็จ");
    return false;
  });
}

async function swapTeamPlanPlayer(planId,teamIndex,playerId) {
  if(teamPlanSwapSaving){showToast("กำลังบันทึกการสลับทีม");return false;}
  const plan=data.teamPlans.find((item)=>String(item.id)===String(planId));
  if(!plan){showToast("ไม่พบแผนทีมนี้");return false;}
  let teams;
  try{
    teams=Array.isArray(plan.teams)?plan.teams.map((team)=>[...team]):JSON.parse(plan.teams||"[]");
  }catch(error){
    console.error("Could not read the saved team plan.",error);
    showToast("อ่านแผนทีมไม่สำเร็จ");
    return false;
  }
  const selectedTeamIndex=Number(teamIndex);
  if(!Array.isArray(teams)||!Number.isInteger(selectedTeamIndex)||!Array.isArray(teams[selectedTeamIndex])){
    showToast("ไม่พบทีมที่เลือก");
    return false;
  }
  const selectedPlayer=teams[selectedTeamIndex].find((item)=>String(item.id)===String(playerId));
  if(!selectedPlayer){showToast("ไม่พบนักเตะในทีมที่เลือก");return false;}
  const currentSelection={
    planId:String(plan.id),
    teamIndex:selectedTeamIndex,
    playerId:String(selectedPlayer.id),
    playerName:selectedPlayer.nickname||selectedPlayer.name||"นักเตะ"
  };
  if(!teamPlanSwapSelection||teamPlanSwapSelection.planId!==currentSelection.planId){
    teamPlanSwapSelection=currentSelection;
    renderPage();
    return true;
  }
  if(teamPlanSwapSelection.teamIndex===currentSelection.teamIndex){
    if(teamPlanSwapSelection.playerId===currentSelection.playerId){
      teamPlanSwapSelection=null;
      renderPage();
    }else showToast("เลือกนักเตะจากทีมอื่นเพื่อสลับ");
    return false;
  }
  const firstTeam=teams[teamPlanSwapSelection.teamIndex];
  if(!Array.isArray(firstTeam)){
    teamPlanSwapSelection=currentSelection;
    renderPage();
    return false;
  }
  const firstIndex=firstTeam.findIndex((item)=>String(item.id)===teamPlanSwapSelection.playerId);
  const secondIndex=teams[selectedTeamIndex].findIndex((item)=>String(item.id)===currentSelection.playerId);
  if(firstIndex<0||secondIndex<0){
    teamPlanSwapSelection=currentSelection;
    renderPage();
    return false;
  }
  [firstTeam[firstIndex],teams[selectedTeamIndex][secondIndex]]=[teams[selectedTeamIndex][secondIndex],firstTeam[firstIndex]];
  const previousTeams=plan.teams;
  plan.teams=JSON.stringify(teams);
  teamPlanSwapSaving=true;
  try{
    renderPage();
    const saved=await saveData("สลับนักเตะระหว่างทีมแล้ว");
    if(!saved){
      plan.teams=previousTeams;
      return false;
    }
    teamPlanSwapSelection=null;
    return true;
  }catch(error){
    plan.teams=previousTeams;
    console.error("Could not save the team plan swap.",error);
    showToast(error.message||"บันทึกการสลับทีมไม่สำเร็จ");
    return false;
  }finally{
    teamPlanSwapSaving=false;
    renderPage();
  }
}

function handleClick(event) {
  if(typeof lineupBuilderIgnorePitchClick==="boolean"&&lineupBuilderIgnorePitchClick&&event.target.closest("#lineup-builder-pitch")){
    event.preventDefault();
    lineupBuilderIgnorePitchClick=false;
    return;
  }
  if(typeof lineupBuilderPlacementMode==="boolean"&&lineupBuilderPlacementMode
    &&typeof LINEUP_CUSTOM_FORMATION!=="undefined"&&lineupBuilderFormation===LINEUP_CUSTOM_FORMATION){
    const pitch=event.target.closest("#lineup-builder-pitch");
    if(pitch){
      event.preventDefault();
      const marker=event.target.closest(".lineup-pitch-slot[data-lineup-position-index]");
      if(marker){
        const index=Number(marker.dataset.lineupPositionIndex);
        if(lineupBuilderMovingPositionIndex<0||index!==lineupBuilderMovingPositionIndex){
          lineupBuilderMovingPositionIndex=index;
        }else{
          lineupBuilderMovingPositionIndex=-1;
        }
        renderPage();return;
      }
      if(lineupBuilderMovingPositionIndex<0){
        showToast("แตะตำแหน่งผู้เล่นที่ต้องการย้ายก่อน");
        return;
      }
      const rect=pitch.getBoundingClientRect();
      if(rect.width<=0||rect.height<=0)return;
      const x=Math.max(5,Math.min(95,((event.clientX-rect.left)/rect.width)*100));
      const y=Math.max(5,Math.min(95,((event.clientY-rect.top)/rect.height)*100));
      if(moveLineupBuilderPosition(lineupBuilderMovingPositionIndex,x,y)){
        lineupBuilderMovingPositionIndex=-1;
        renderPage();
      }
      return;
    }
  }
  if(event.target.closest("#mobile-scrim")){
    setMoreMenu(false, true);
    return;
  }
  const playerPhoto=event.target.closest(".player-roster-avatar[data-player-photo-path]");
  if(playerPhoto){
    const profileButton=playerPhoto.closest(".player-roster-card-main");
    if(profileButton?.dataset.playerProfile){
      event.preventDefault();
      openPlayerPhotoViewer(profileButton.dataset.playerProfile);
      return;
    }
  }
  const target=event.target.closest("button,[data-add-record],[data-calendar-date],a[data-page],[role='button'][data-page]");
  if(!target){if(!event.target.closest(".profile-menu-wrap"))closeProfileMenu();return;}
  const editorActions=new Set([
    "bulk-gym-open","bulk-fitness-open","fitness-bulk-timer","fitness-bulk-add-test-toggle","fitness-bulk-add-test-save","fitness-test-add-entry","fitness-test-remove-entry","fitness-test-apply-set","fitness-test-set-save","fitness-test-set-edit","fitness-test-set-cancel","fitness-test-set-delete","fitness-test-set-use","generate-monthly-payments","generate-teams","open-player-application","create-player-application-link",
    "revoke-player-application-link","approve-player-application","reject-player-application","open-bulk-player-add",
    "open-bulk-player-move","open-roster-import","select-roster-import-file","confirm-roster-import",
    "export-player-evaluations","create-parent-link","create-multiple-parent-links",
    "parent-delete-link","clear-tactics-board","clear-tactics-drawings","tactics-delete-selected-drawing","add-tactics-player","tactics-load-saved-lineup","tactics-load-saved-plan","tactics-preview-edit-player","remove-pin","clear-data","attendance-all-present","attendance-clear",
    "tactics-undo-drawing",
    "edit-lineup-stats","approve-parent-attendance","reject-parent-attendance","open-photo-picker",
    "team-plan-swap-toggle","team-plan-swap-pick",
    "lineup-builder-option","lineup-builder-player","lineup-builder-remove","lineup-builder-picker-select","lineup-builder-position-mode","lineup-builder-auto-arrange","lineup-builder-auto-plan",
    "lineup-builder-line-change","lineup-builder-line-add","lineup-builder-line-remove",
    "lineup-builder-formation-load","lineup-builder-formation-save","lineup-builder-substitute-picker",
    "lineup-builder-picker-done","lineup-builder-picker-position-filter","lineup-builder-save",
    "toggle-player-rest","wellness-set-normal","open-move-attendance","attendance-extra","rpe-set-all","edit-player-rpe-duration","save-bulk-rpe"
  ]);
  if(!canEditAcademy()&&(
    target.dataset.addRecord||target.dataset.editId||target.dataset.deleteId||target.dataset.matchStat||
    target.dataset.matchEventAdd||target.dataset.matchEventRemove||target.dataset.liveMatchPlayerSelect||target.dataset.matchLiveResult||
    target.dataset.attendanceStatus||target.dataset.wellnessRate||target.dataset.rpeTap||target.dataset.scoreStep||
    target.dataset.deleteTeamPlan||target.dataset.removeTacticsPlayer||target.hasAttribute("data-preclass-player")||
    target.hasAttribute("data-attendance-player")||target.hasAttribute("data-attendance-rpe")||
    editorActions.has(target.dataset.action)
  )){
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  if(!isAcademyOwner()&&["clear-data","generate-monthly-payments"].includes(target.dataset.action)){
    showToast("รายการนี้สำหรับเจ้าของอคาเดมีเท่านั้น");
    return;
  }
  if(!isAcademyOwner()&&target.dataset.action==="approve-player-age-group"){
    showToast("เฉพาะเจ้าของอคาเดมีเท่านั้นที่อนุมัติการเลื่อนรุ่นได้");
    return;
  }
  if(currentPage==="matches")captureMatchDraft();
  if(target.dataset.authLanguage){setAuthLanguage(target.dataset.authLanguage);return;}
  if(target.dataset.authMode){setAuthMode(target.dataset.authMode);return;}
  if(target.dataset.calendarDate){calendarSelectedDate=target.dataset.calendarDate;renderPage();return;}
  if(target.dataset.playerStatus!==undefined){playerStatusFilter=target.dataset.playerStatus;renderPage();return;}
  if(target.dataset.developmentGroup!==undefined){developmentGroupFilter=target.dataset.developmentGroup;renderPage();return;}
  if(target.dataset.developmentStatus!==undefined){developmentStatusFilter=target.dataset.developmentStatus;renderPage();return;}
  if(target.dataset.action==="team-plan-swap-toggle"){
    const planId=String(target.dataset.teamPlanId||"");
    if(!data.teamPlans.some((item)=>String(item.id)===planId)){showToast("ไม่พบแผนทีมนี้");return;}
    if(teamPlanSwapPlanId===planId){
      teamPlanSwapPlanId="";
      teamPlanSwapSelection=null;
    }else{
      teamPlanSwapPlanId=planId;
      teamPlanSwapSelection=null;
    }
    renderPage();return;
  }
  if(target.dataset.action==="team-plan-swap-pick"){
    return swapTeamPlanPlayer(target.dataset.teamPlanId,target.dataset.teamIndex,target.dataset.playerId);
  }
  if(target.dataset.copyTeamPlan){
    const plan=data.teamPlans.find((item)=>item.id===target.dataset.copyTeamPlan);
    if(!plan)return;
    let teams=[];
    try{teams=JSON.parse(plan.teams||"[]");}catch{}
    const text=[`${plan.group||"ทุกกลุ่ม"} · ${formatDate(plan.date)}`,...teams.map((team,index)=>`ทีม ${index+1}: ${team.map((item)=>item.nickname||item.name).join(", ")}`)].join("\n");
    if(navigator.clipboard)navigator.clipboard.writeText(text).then(()=>showToast("คัดลอกแผนทีมแล้ว")).catch(()=>downloadFile("team-plan.txt",text,"text/plain;charset=utf-8"));
    else downloadFile("team-plan.txt",text,"text/plain;charset=utf-8");
    return;
  }

  if(target.dataset.deleteTeamPlan){
    data.teamPlans=data.teamPlans.filter((item)=>item.id!==target.dataset.deleteTeamPlan);
    saveData("ลบแผนทีมแล้ว");renderPage();return;
  }
  if(target.dataset.playerProfile){
    $("#search-dialog")?.close();
    selectedPlayerProfileId=target.dataset.playerProfile;
    try{sessionStorage.setItem("selected-player-profile-id",selectedPlayerProfileId);}catch{}
    playerProfileReturnPage=currentPage==="playerProfile"?playerProfileReturnPage:currentPage;
    playerProfileTab="info";
    playerProfileMonth=todayISO().slice(0,7);
    setPage("playerProfile");return;
  }
  if(target.dataset.playerProfileTab){
    playerProfileTab=target.dataset.playerProfileTab;
    renderPage();return;
  }
  if(target.dataset.playerProgressReport){
    selectedPlayerProfileId=target.dataset.playerProgressReport;
    openParentReportDialog();return;
  }
  if(target.dataset.playerProfileMonth){
    const monthDate=new Date(`${playerProfileMonth}-01T00:00:00`);
    monthDate.setMonth(monthDate.getMonth()+Number(target.dataset.playerProfileMonth));
    playerProfileMonth=`${monthDate.getFullYear()}-${String(monthDate.getMonth()+1).padStart(2,"0")}`;
    renderPage();return;
  }
  if(target.dataset.playerProfilePage){
    const playerId=target.dataset.playerId;
    if(target.dataset.playerProfilePage==="development"){
      developmentPlayerFilter=playerId;
      developmentDetailOpen=true;
      developmentDetailTab="assess";
      developmentMetricFilter=getDevelopmentDimensions()[0]?.key||"";
      developmentMetricLabel=getDevelopmentDimensions()[0]?.skills[0]?.name||"";
      developmentAssessmentNote=String(data.developments.filter((item)=>String(item.playerId)===String(playerId)&&item.category===developmentMetricLabel)
        .sort(compareDevelopmentAssessmentRecency)[0]?.note||"");
    }
    if(target.dataset.playerProfilePage==="fitness"){
      fitnessPlayerDetailId=playerId;
      fitnessPlayerDetailReturnToReport=false;
    }
    setPage(target.dataset.playerProfilePage);return;
  }
  if(target.hasAttribute("data-player-profile-section")){
    if(currentPage==="playerProfile"&&playerProfileTab!=="info"){
      playerProfileTab="info";
      renderPage();
    }
    const details=$("#player-profile-details");
    if(details)details.open=true;
    details?.scrollIntoView({behavior:"smooth",block:"start"});return;
  }
  if(target.hasAttribute("data-player-report-back")){setPage("playerProfile");return;}
  if(target.hasAttribute("data-player-profile-back")){
    setPage(playerProfileReturnPage==="playerProfile"?"players":playerProfileReturnPage);return;
  }
  if(target.hasAttribute("data-dashboard-details-toggle")){dashboardDetailsOpen=!dashboardDetailsOpen;renderPage();return;}
  if(target.hasAttribute("data-dashboard-load-toggle")){dashboardLoadDetailsOpen=!dashboardLoadDetailsOpen;renderPage();return;}
  if(target.dataset.dashboardLoadDate){
    wellnessSelectedDate=target.dataset.dashboardLoadDate;
    wellnessMode="assess";
    setPage("wellness");return;
  }
  if(target.dataset.dashboardDetailBranch!==undefined){
    dashboardBranchFilter=dashboardBranchFilter===target.dataset.dashboardDetailBranch?"":target.dataset.dashboardDetailBranch;
    renderPage();return;
  }
  if(target.dataset.dashboardRanking){attendanceRankingMode=target.dataset.dashboardRanking;renderPage();return;}
  if(target.dataset.dashboardRankingGroup!==undefined){dashboardRankingGroupFilter=target.dataset.dashboardRankingGroup;renderPage();return;}
  if(target.dataset.playerGroup!==undefined){playerGroupFilter=target.dataset.playerGroup;renderPage();return;}
  if(target.dataset.wellnessBranch!==undefined){
    wellnessBranchFilter=target.dataset.wellnessBranch;
    wellnessGroupFilter="";
    renderPage();return;
  }
  if(target.dataset.wellnessGroup!==undefined){wellnessGroupFilter=target.dataset.wellnessGroup;renderPage();return;}
  if(target.dataset.wellnessRange){wellnessOverviewRange=target.dataset.wellnessRange;renderPage();return;}
  if(target.dataset.wellnessSort){wellnessSortBy=target.dataset.wellnessSort;renderPage();return;}
  if(target.dataset.wellnessRate){
    const {wellnessRate:key,wellnessVal:valStr,playerId,recordDate:date}=target.dataset;
    const val=Number(valStr);
    let rec=data.wellness.find((item)=>item.date===date&&item.playerId===playerId);
    if(!rec){rec={id:createId(),date,playerId};data.wellness.push(rec);}
    rec[key]=Number(rec[key])===val?0:val;
    saveData();renderPage();return;
  }
  if(target.dataset.attendanceGroup!==undefined){attendanceGroupFilter=target.dataset.attendanceGroup;renderPage();return;}
  if(target.dataset.attendanceQuickFilter!==undefined){
    setAttendanceStatusFilter(target.dataset.attendanceQuickFilter);
    attendanceShowUncheckedOnly=false;
    attendanceMode="attendance";
    setPage("attendance");return;
  }
  if(target.dataset.attendanceSort){attendanceSortBy=target.dataset.attendanceSort;renderPage();return;}
  if(target.dataset.rpeSort){rpeSortBy=target.dataset.rpeSort;renderPage();return;}
  if(target.dataset.rpeTap){
    const val=Number(target.dataset.rpeTap);
    const {playerId,recordDate:date}=target.dataset;
    if(!isAttendanceRpeEligible(playerId,date)){showToast("กรุณาเช็คชื่อเป็น มา หรือ สาย ก่อนกรอก RPE");return;}
    let rec=data.wellness.find((item)=>item.date===date&&item.playerId===playerId);
    if(!rec){rec={id:createId(),date,playerId,rpe:val};data.wellness.push(rec);}
    else rec.rpe=Number(rec.rpe)===val?"":val;
    if(Number(rec.rpe)>0&&!rec.duration&&Number(rpeTeamMinutes)>0)rec.duration=Number(rpeTeamMinutes);
    saveData();renderPage();return;
  }
  if(target.dataset.scoreStep){
    const [side,deltaStr]=target.dataset.scoreStep.split("|");
    const key=side==="home"?"homeScore":"awayScore";
    if(matchDraft){
      const next=Math.max(0,Math.min(99,Number(matchDraft[key]||0)+Number(deltaStr||0)));
      matchDraft[key]=String(next);
    }
    renderPage();return;
  }
  if(target.dataset.matchGroup!==undefined){
    setMatchGroupFilter(target.dataset.matchGroup);
    matchesHistoryCompareIds=[];
    renderPage();return;
  }
  if(target.dataset.matchTypeChoice){
    if(matchDraft)matchDraft.matchType=target.dataset.matchTypeChoice;
    renderPage();return;
  }
  if(target.hasAttribute("data-match-use-lineup")){
    const group=matchDraft?.group||matchGroupFilter;
    const latest=[...data.lineups].filter((item)=>!group||item.group===group)
      .sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")))[0];
    if(!latest){showToast(group?"ยังไม่มีไลน์อัพที่บันทึกไว้ในรุ่นนี้":"ยังไม่มีไลน์อัพที่บันทึกไว้");return;}
    const playerIds=[...(Array.isArray(latest.starters)?latest.starters:[]),...(Array.isArray(latest.substitutes)?latest.substitutes:[])]
      .map((value)=>data.players.find((player)=>player.id===value||player.name===value||player.nickname===value)?.id)
      .filter((id,index,all)=>id&&all.indexOf(id)===index);
    if(!playerIds.length){showToast("ไลน์อัพล่าสุดไม่มีรายชื่อนักเตะ");return;}
    if(matchDraft)matchDraft.players=playerIds;
    renderPage();return;
  }
  if(target.dataset.attendanceMode){attendanceMode=target.dataset.attendanceMode;renderPage();return;}
  if(target.dataset.wellnessMode){
    wellnessMode=target.dataset.wellnessMode;
    syncWellnessModeUrl();
    renderPage();return;
  }
  if(target.dataset.weeklyLoadRange){
    if(["last7","previous"].includes(target.dataset.weeklyLoadRange)){
      weeklyLoadRange=target.dataset.weeklyLoadRange;
      renderPage();
    }
    return;
  }
  if(target.dataset.wellnessLayout){wellnessLayout=target.dataset.wellnessLayout;renderPage();return;}
  if(target.dataset.matchHistoryTab){matchesHistorySubTab=target.dataset.matchHistoryTab;renderPage();return;}
  if(target.hasAttribute("data-match-history-reset")){
    matchesHistorySearch="";
    matchesHistoryResultFilter="";
    matchesHistoryCompareIds=[];
    setMatchGroupFilter("");
    renderPage();return;
  }
  if(target.hasAttribute("data-match-history-clear-compare")){matchesHistoryCompareIds=[];renderPage();return;}
  if(target.dataset.matchesMode){matchesMode=target.dataset.matchesMode;renderPage();return;}
  if(target.dataset.liveMatchOpen){
    const matchId=target.dataset.liveMatchOpen==="selected"?$("#live-match-select")?.value:target.dataset.liveMatchOpen;
    if(!matchId||!data.matches.some((match)=>String(match.id)===String(matchId))){showToast("เลือกแมตช์ที่ต้องการเก็บสถิติก่อน");return;}
    liveMatchId=matchId;liveMatchPlayerId="";liveMatchFinalize=false;matchesMode="live";renderPage();return;
  }
  if(target.dataset.liveMatchPlayerSelect){
    const match=data.matches.find((item)=>String(item.id)===String(liveMatchId));
    const player=match&&matchEventPlayers(match).find((item)=>String(item.id)===String(target.dataset.liveMatchPlayerSelect));
    if(!player){showToast("ไม่พบรายชื่อนักเตะในแมตช์นี้");return;}
    liveMatchPlayerId=String(player.id);renderPage();return;
  }
  if(target.dataset.matchEventAdd){
    const match=data.matches.find((item)=>String(item.id)===String(target.dataset.matchId));
    if(!match){showToast("ไม่พบรายการแข่งขันนี้");return;}
    const type=target.dataset.matchEventAdd;
    if(!["shots","goals","assists","corners","fouls"].includes(type)){showToast("ประเภทสถิติไม่ถูกต้อง");return;}
    const player=matchEventPlayers(match).find((item)=>String(item.id)===String(liveMatchPlayerId));
    if(!player){showToast("เลือกนักเตะที่ทำเหตุการณ์ก่อนบันทึก");return;}
    const liveStats={shots:0,goals:0,assists:0,corners:0,fouls:0,...match.liveStats};
    if(type==="shots"||type==="goals")liveStats.shots=Math.max(Number(liveStats.shots||0),Number(liveStats.goals||0))+1;
    liveStats[type]=Number(liveStats[type]||0)+1;
    match.liveStats=liveStats;
    match.liveEvents=[...(Array.isArray(match.liveEvents)?match.liveEvents:[]),{
      id:createId(),type,playerId:String(player.id),playerName:player.nickname||player.name||"นักเตะ",
      createdAt:new Date().toISOString(),includesShot:type==="goals"
    }];
    saveData("บันทึกสถิติและผู้เล่นแล้ว");renderPage();return;
  }
  if(target.dataset.matchEventRemove){
    const match=data.matches.find((item)=>String(item.id)===String(target.dataset.matchId));
    if(!match){showToast("ไม่พบรายการแข่งขันนี้");return;}
    const events=Array.isArray(match.liveEvents)?match.liveEvents:[];
    const removed=events.find((item)=>String(item.id)===String(target.dataset.matchEventRemove));
    if(!removed||!["shots","goals","assists","corners","fouls"].includes(removed.type)){showToast("ไม่พบเหตุการณ์ที่ต้องการลบ");return;}
    const liveStats={shots:0,goals:0,assists:0,corners:0,fouls:0,...match.liveStats};
    liveStats[removed.type]=Math.max(0,Number(liveStats[removed.type]||0)-1);
    if(removed.type==="goals"&&removed.includesShot)liveStats.shots=Math.max(0,Number(liveStats.shots||0)-1);
    match.liveStats=liveStats;
    match.liveEvents=events.filter((item)=>String(item.id)!==String(removed.id));
    saveData("ลบเหตุการณ์สถิติแล้ว");renderPage();return;
  }
  if(target.dataset.matchStat){
    const match=data.matches.find((item)=>String(item.id)===String(target.dataset.matchId));
    if(!match){showToast("ไม่พบรายการแข่งขันนี้");return;}
    if(!["shots","goals","assists","corners","fouls"].includes(target.dataset.matchStat)){showToast("ประเภทสถิติไม่ถูกต้อง");return;}
    const liveStats={shots:0,goals:0,assists:0,corners:0,fouls:0,...match.liveStats};
    liveStats[target.dataset.matchStat]=Math.max(0,Number(liveStats[target.dataset.matchStat]||0)+Number(target.dataset.statDelta||1));
    match.liveStats=liveStats;
    saveData("บันทึกสถิติสดแล้ว");renderPage();return;
  }
  if(target.dataset.paymentPrint){printPaymentReceipt(target.dataset.paymentPrint);return;}
  if(target.dataset.removeTacticsPlayer){
    delete data.preferences.tacticsBoard[target.dataset.removeTacticsPlayer];
    saveData("นำผู้เล่นออกจากกระดานแล้ว");renderPage();return;
  }
  if(target.dataset.tacticsView){
    tacticsView=target.dataset.tacticsView;renderPage();return;
  }
  if(target.dataset.tacticsTool){
    if(!["move","select","run","pass","shot","dribble","area","pen","equipment"].includes(target.dataset.tacticsTool)){
      showToast("เครื่องมือบนกระดานไม่ถูกต้อง");return;
    }
    tacticsTool=target.dataset.tacticsTool;
    tacticsSelectedDrawingId="";
    renderPage();return;
  }
  if(target.dataset.matchLiveResult){
    const match=data.matches.find((item)=>String(item.id)===String(liveMatchId));
    if(!match){showToast("ไม่พบแมตช์ที่กำลังบันทึก");return;}
    const result=target.dataset.matchLiveResult;
    if(!["ชนะ","เสมอ","แพ้"].includes(result)){showToast("ผลการแข่งขันไม่ถูกต้อง");return;}
    const homeScoreText=$("#match-final-home-score")?.value;
    const awayScoreText=$("#match-final-away-score")?.value;
    if(homeScoreText===""||awayScoreText===""){showToast("กรอกสกอร์สุดท้ายของทั้งสองทีมก่อนจบการแข่งขัน");return;}
    const homeScore=Number(homeScoreText);
    const awayScore=Number(awayScoreText);
    if(!Number.isInteger(homeScore)||!Number.isInteger(awayScore)||homeScore<0||awayScore<0||homeScore>99||awayScore>99){
      showToast("สกอร์ต้องเป็นจำนวนเต็มตั้งแต่ 0 ถึง 99");return;
    }
    const scoreResult=homeScore>awayScore?"ชนะ":homeScore<awayScore?"แพ้":"เสมอ";
    if(result!==scoreResult){showToast(`ผลที่เลือกไม่ตรงกับสกอร์ ${homeScore}-${awayScore} · กรุณาเลือก ${scoreResult}`);return;}
    return saveFinalizedMatch(match,result,homeScore,awayScore);
  }
  if(target.hasAttribute("data-match-live-cancel")){liveMatchFinalize=false;renderPage();return;}
  if(target.hasAttribute("data-match-live-end")){
    if(!data.matches.some((item)=>String(item.id)===String(liveMatchId))){showToast("ไม่พบแมตช์ที่กำลังบันทึก");return;}
    liveMatchFinalize=true;renderPage();return;
  }
  if(target.dataset.attendanceStep){
    const date=new Date(`${$("#attendance-date")?.value||attendanceSelectedDate}T00:00:00`);
    date.setDate(date.getDate()+Number(target.dataset.attendanceStep));
    attendanceSelectedDate=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
    renderPage();return;
  }
  if(target.dataset.wellnessStep){
    const date=new Date(`${$("#wellness-date")?.value||wellnessSelectedDate}T00:00:00`);
    date.setDate(date.getDate()+Number(target.dataset.wellnessStep));
    wellnessSelectedDate=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
    renderPage();return;
  }
  if(target.dataset.attendanceStatus){
    const {attendanceStatus:status,attendancePlayer:playerId,attendanceDate:date}=target.dataset;
    let record=data.attendance.find((item)=>item.date===date&&item.playerId===playerId);
    if(!record){record={id:createId(),date,playerId,status};data.attendance.push(record);}
    else record.status=status;
    saveData();renderPage();return;
  }
  if(target.matches("[data-preclass-player]")){
    const {preclassPlayer:playerId,preclassDate:date,preclassSchedule:scheduleId}=target.dataset;
    let record=data.preclass.find((item)=>String(item.scheduleId)===String(scheduleId)&&String(item.playerId)===String(playerId));
    if(!record)record=data.preclass.find((item)=>!item.scheduleId&&item.date===date&&String(item.playerId)===String(playerId));
    if(!record){record={id:createId(),date,playerId,scheduleId,status:target.value};data.preclass.push(record);}
    else Object.assign(record,{date,scheduleId,status:target.value});
    saveData("บันทึกการแจ้งล่วงหน้าแล้ว");renderPage();return;
  }
  if(target.dataset.action==="clear-attendance-filters"){
    attendanceGroupFilter="";attendanceBranchFilter="";attendanceShowUncheckedOnly=false;setAttendanceStatusFilter("");
    const s=$("#attendance-search");if(s)s.value="";
    renderPage();return;
  }
  if(target.dataset.page==="reports"){
    event.preventDefault();
    closeProfileMenu();
    if(!canAccessRoute("reports")){showToast("เมนูนี้สำหรับเจ้าของอคาเดมีเท่านั้น");return;}
    if(!isMenuEnabled("reports")){showToast("เมนูนี้ปิดอยู่ เปิดได้จากตั้งค่าโปรไฟล์");return;}
    if(document.body.classList.contains("menu-open"))setMoreMenu(false);
    reportCenterPendingRoute="";
    openReportCenterDialog();
    return;
  }
  if(target.dataset.page){event.preventDefault();closeProfileMenu();setPage(target.dataset.page);return;}
  if(target.hasAttribute("data-more-open")||target.id==="mobile-menu"){
    const open=!document.body.classList.contains("menu-open");
    setMoreMenu(open,!open);
    return;
  }
  if(target.id==="profile-button"){
    const menu=$("#profile-menu");
    menu.hidden=!menu.hidden;
    target.setAttribute("aria-expanded",String(!menu.hidden));
    return;
  }
  if(target.dataset.addRecord){
    if(target.dataset.addRecord==="matches"){
      matchDraft=null;
      matchesMode="record";
      if(currentPage!=="matches")setPage("matches");
      else renderPage();
      $("#match-inline-form")?.scrollIntoView({behavior:"smooth",block:"start"});
      return;
    }
    const defaults={};
    if(target.dataset.playerId)defaults.playerId=target.dataset.playerId;
    if(target.dataset.recordDate)defaults.date=target.dataset.recordDate;
    if(target.dataset.scheduleId)defaults.scheduleId=target.dataset.scheduleId;
    openRecordDialog(target.dataset.addRecord,"",defaults);return;
  }
  if(target.dataset.editId){openRecordDialog(target.dataset.editRoute,target.dataset.editId);return;}
  if(target.dataset.deleteId){removeRecord(target.dataset.deleteRoute,target.dataset.deleteId);return;}
  if(target.dataset.scheduleView){calendarMode=target.dataset.scheduleView;renderPage();return;}
  if(target.dataset.calendarStep){
    if(calendarMode==="month"){
      const date=new Date(`${calendarMonth}-01T00:00:00`);date.setMonth(date.getMonth()+Number(target.dataset.calendarStep));
      calendarMonth=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;
    }else{
      const date=new Date(`${calendarWeek}T00:00:00`);date.setDate(date.getDate()+Number(target.dataset.calendarStep)*7);
      calendarWeek=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
    }
    renderPage();return;
  }
  if(target.dataset.developmentDetailTab!==undefined||target.dataset.assessmentMetric!==undefined||target.dataset.assessmentRating!==undefined){
    handleAction("development-assessment-control",target);return;
  }
  if(target.dataset.action){handleAction(target.dataset.action,target);return;}
  if(target.hasAttribute("data-close-dialog"))target.closest("dialog")?.close();
}

