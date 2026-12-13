function renderSchedule() {
  const cells = [];
  const weekdays=["อา","จ","อ","พ","พฤ","ศ","ส"];
  const filteredSchedule = data.schedule.filter((item) =>
    (!scheduleTypeFilter || item.type === scheduleTypeFilter)
    && (!scheduleBranchFilter || item.branch === scheduleBranchFilter)
  );
  const entriesOn = (date) => filteredSchedule.filter((item) => item.date === date);
  let label;
  if(calendarMode==="month"){
    const [year,month]=calendarMonth.split("-").map(Number);
    const firstDay=new Date(year,month-1,1).getDay();
    const monthDays=new Date(year,month,0).getDate();
    label=new Intl.DateTimeFormat("th-TH",{month:"long",year:"numeric"}).format(new Date(year,month-1,1));
    for(let i=0;i<firstDay;i+=1)cells.push(`<div class="calendar-cell"></div>`);
    for(let day=1;day<=monthDays;day+=1){
      const date=`${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
      const entries=entriesOn(date);
      cells.push(`<button type="button" class="calendar-cell calendar-date-cell ${date===todayISO()?"today":""} ${date===calendarSelectedDate?"selected":""}" data-calendar-date="${date}" aria-label="${formatDate(date)}"><strong>${day}</strong>${entries.slice(0,2).map((item)=>`<span class="calendar-event" title="${escapeHTML(item.title)}">${escapeHTML(item.time?`${item.time} `:"")}${escapeHTML(item.title)}</span>`).join("")}${entries.length>2?`<small>+${entries.length-2}</small>`:""}</button>`);
    }
  }else{
    const anchor=new Date(`${calendarWeek}T00:00:00`);
    anchor.setDate(anchor.getDate()-anchor.getDay());
    const start=`${anchor.getFullYear()}-${String(anchor.getMonth()+1).padStart(2,"0")}-${String(anchor.getDate()).padStart(2,"0")}`;
    const dates=Array.from({length:7},(_,index)=>{
      const date=new Date(anchor);date.setDate(date.getDate()+index);
      return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
    });
    const end=dates[6];
    label=`${formatDate(start,{day:"numeric",month:"short"})} – ${formatDate(end,{day:"numeric",month:"short",year:"numeric"})}`;
    dates.forEach((date,index)=>{
      const entries=entriesOn(date);
      cells.push(`<button type="button" class="calendar-cell calendar-date-cell ${date===todayISO()?"today":""} ${date===calendarSelectedDate?"selected":""}" data-calendar-date="${date}" aria-label="${formatDate(date)}"><strong>${weekdays[index]} ${Number(date.slice(-2))}</strong>${entries.map((item)=>`<span class="calendar-event" title="${escapeHTML(item.title)}">${escapeHTML(item.time?`${item.time} `:"")}${escapeHTML(item.title)}</span>`).join("")}</button>`);
    });
  }
  const upcoming = [...filteredSchedule].sort((a,b)=>`${a.date} ${a.time||""}`.localeCompare(`${b.date} ${b.time||""}`));
  const selectedItems = entriesOn(calendarSelectedDate);
  const branchOptions = data.branches.map((item) => `<option value="${escapeHTML(item.id)}" ${item.id===scheduleBranchFilter?"selected":""}>${escapeHTML(item.name)}</option>`).join("");
  return `<div class="welcome-row"><div><h2>ตารางซ้อมและแข่ง</h2><p>ปฏิทินรายเดือน/สัปดาห์ รอบซ้อม กิจกรรม และแมตช์</p></div><button class="button button-primary" data-add-record="schedule">＋ เพิ่มตาราง</button></div>
    <div class="stats-grid">${statCard("กิจกรรมที่แสดง", upcoming.length, "▦", "ตามตัวกรอง")}
      ${statCard("ซ้อม", upcoming.filter((item)=>item.type==="ซ้อม").length, "⚽", "รอบฝึก")}
      ${statCard("แข่งขัน", upcoming.filter((item)=>item.type==="แข่ง").length, "🏆", "รายการแข่งขัน", "orange")}
      ${statCard("วันนี้", entriesOn(todayISO()).length, "◷", formatDate(todayISO()), "blue")}</div>
    <section class="panel"><div class="toolbar"><button class="button ${calendarMode==="month"?"button-primary":"button-secondary"} button-small" data-schedule-view="month">เดือน</button><button class="button ${calendarMode==="week"?"button-primary":"button-secondary"} button-small" data-schedule-view="week">สัปดาห์</button>
      <select class="filter-select" id="schedule-type-filter" aria-label="กรองตามประเภท"><option value="">ทุกประเภท</option>${["ซ้อม","แข่ง","กิจกรรม","หยุด"].map((item)=>`<option value="${item}" ${item===scheduleTypeFilter?"selected":""}>${item}</option>`).join("")}</select>
      <select class="filter-select" id="schedule-branch-filter" aria-label="กรองตามสนาม"><option value="">ทุกสนาม</option>${branchOptions}</select><span class="spacer"></span>
      <button class="button button-secondary button-small" data-calendar-step="-1">${calendarMode==="month"?"‹ เดือนก่อน":"‹ สัปดาห์ก่อน"}</button><strong>${escapeHTML(label)}</strong><button class="button button-secondary button-small" data-calendar-step="1">${calendarMode==="month"?"เดือนถัดไป ›":"สัปดาห์ถัดไป ›"}</button>
      <button class="button button-secondary button-small" data-action="share-schedule">ส่งผู้ปกครอง</button><button class="button button-secondary button-small" data-action="print">ตารางเต็มหน้า / PDF</button></div>
      <div class="calendar-grid">${calendarMode==="month"?weekdays.map((day)=>`<div class="calendar-cell calendar-weekday"><strong>${day}</strong></div>`).join(""):""}${cells.join("")}</div>
      <div class="calendar-legend"><span>ซ้อม</span><span>แข่งขัน</span><span>กิจกรรม</span><span>วันหยุด</span></div></section>
    <section class="panel"><div class="panel-heading"><div><h3>${calendarSelectedDate===todayISO()?"วันนี้":formatDate(calendarSelectedDate)}</h3><p>${selectedItems.length} กิจกรรม · เลือกวันในปฏิทินเพื่อดูรายละเอียด</p></div><button class="button button-primary button-small" data-add-record="schedule">＋ เพิ่มในวันนี้</button></div>
      ${selectedItems.length ? `<div class="session-list">${selectedItems.map((item)=>`<div class="session-item"><div class="session-date">${escapeHTML(item.time||"—")}</div><div class="session-copy"><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.group||"ทุกกลุ่ม")} · ${escapeHTML(branchName(item.branch)==="—"?item.location||"ไม่ระบุสนาม":branchName(item.branch))}</small></div><span class="pill">${escapeHTML(item.type||"ซ้อม")}</span><button class="table-action" data-edit-id="${escapeHTML(item.id)}" data-edit-route="schedule" aria-label="แก้ไขรายการ">✎</button></div>`).join("")}` : `<div class="empty-state">ยังไม่มีตารางในวันที่เลือก</div>`}</section>
    <details class="panel schedule-details"><summary>ดูรายการทั้งหมด (${upcoming.length}) · ทำซ้ำตารางหรือส่งออก</summary>
    ${upcoming.length ? `<div class="table-wrap"><table><thead><tr><th>วันและเวลา</th><th>กิจกรรม</th><th>ประเภท</th><th>รุ่น</th><th>สนาม</th><th>จัดการ</th></tr></thead><tbody>${upcoming.map((item)=>`<tr><td>${formatDate(item.date)} ${escapeHTML(item.time||"")}</td><td>${escapeHTML(item.title)}</td><td>${escapeHTML(item.type||"ซ้อม")}</td><td>${escapeHTML(item.group||"—")}</td><td>${escapeHTML(branchName(item.branch)==="—"?item.location||"—":branchName(item.branch))}</td><td><button class="table-action" data-action="repeat-schedule" data-schedule-id="${escapeHTML(item.id)}" aria-label="ทำซ้ำรายการ">⧉</button><button class="table-action" data-edit-id="${escapeHTML(item.id)}" data-edit-route="schedule" aria-label="แก้ไข">✎</button><button class="table-action delete" data-delete-id="${escapeHTML(item.id)}" data-delete-route="schedule" aria-label="ลบ">×</button></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty-state">ยังไม่มีกิจกรรมในปฏิทิน</div>`}
    <p class="notice">ทำซ้ำจะเปิดฟอร์มวันที่ถัดไป 7 วัน · ตรวจสอบวันที่ก่อนบันทึก การส่งข้อความภายนอกยังไม่รองรับ</p></details>`;
}

function renderTeamMaker() {
  const players = data.players.filter((item)=>item.status==="กำลังฝึก");
  const groups = [...new Set(players.map((item)=>item.group).filter(Boolean))].sort();
  teamSelectedGroups=teamSelectedGroups.filter((group)=>groups.includes(group));
  const branches=data.branches||[];
  if(teamBranchFilter&&!branches.some((item)=>item.id===teamBranchFilter))teamBranchFilter="";
  teamCount=Math.max(2,Math.min(8,Number(teamCount)||2));
  const rosterOptions=teamMakerRosterOptions();
  const eligible=teamMakerEligiblePlayers();
  const jokerIds=new Set(teamJokerPlayerIds.map(String));
  const goalkeepers=eligible.filter(isGoalkeeper);
  const jokerOptions=rosterOptions.filter((player)=>!(teamExcludeGoalkeepers&&isGoalkeeper(player)));
  const teamPlayers=eligible.filter((player)=>!(teamExcludeGoalkeepers&&isGoalkeeper(player))&&!jokerIds.has(String(player.id)));
  const reserves=teamExactSize?teamPlayers.length%teamCount:0;
  const averagePlayers=teamPlayers.length?`${Math.floor(teamPlayers.length/teamCount)}${teamPlayers.length%teamCount?`–${Math.ceil(teamPlayers.length/teamCount)}`:""}`:"0";
  const plans=[...data.teamPlans].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const modeButtons=[["group","จากรุ่น"],["today","มาซ้อมวันนี้"],["manual","เลือกเอง"]];
  const methodButtons=[
    ["สุ่ม","🔀","สุ่มล้วน"],
    ["ถ่วงดุลทักษะ","⚖️","บาลานซ์ทักษะ"],
    ["ถ่วงดุลตำแหน่ง","🥅","บาลานซ์ตำแหน่ง"],
    ["ถ่วงดุล IDP","🎯","บาลานซ์ IDP (ศูนย์พัฒนา)"]
  ];
  const selectedGroups=teamSelectedGroups.length?teamSelectedGroups.join(", "):"ทุกรุ่น";
  return `<div class="welcome-row"><div><h2>แบ่งทีมซ้อม</h2><p>เลือกนักเตะจากรุ่น ผู้มาซ้อมวันนี้ หรือเลือกเอง พร้อมกำหนด GK, Joker และวิธีแบ่งทีม</p></div><button type="button" class="button button-secondary" data-action="print">พิมพ์ทีม</button></div>
    <section class="panel team-maker-controls">
      <div class="team-maker-filter-row"><label class="field">สนาม<select id="team-branch" class="filter-select"><option value="">ทุกสนาม</option>${branches.map((item)=>`<option value="${escapeHTML(item.id)}" ${item.id===teamBranchFilter?"selected":""}>${escapeHTML(item.name)}</option>`).join("")}</select></label><span>รุ่นที่เลือก: ${escapeHTML(selectedGroups)}</span></div>
      <div class="team-maker-mode-tabs" role="group" aria-label="เลือกแหล่งนักเตะ">${modeButtons.map(([mode,label])=>`<button type="button" class="${teamRosterMode===mode?"active":""}" data-action="team-maker-option" data-team-mode="${mode}" aria-pressed="${teamRosterMode===mode}">${label}</button>`).join("")}</div>
      <div class="team-maker-option-block"><strong>เลือกกลุ่ม <small>(ไม่เลือก = ทุกกลุ่ม · เลือกได้หลายรุ่น)</small></strong><div class="team-maker-chips">${groups.map((group)=>`<button type="button" class="${teamSelectedGroups.includes(group)?"active":""}" data-action="team-maker-option" data-team-group="${escapeHTML(group)}" aria-pressed="${teamSelectedGroups.includes(group)}">${escapeHTML(group)}</button>`).join("")||`<span class="team-maker-hint">ยังไม่มีรุ่นที่มีนักเตะกำลังฝึก</span>`}</div></div>
      ${teamRosterMode==="manual"?`<div class="team-maker-manual-list">${rosterOptions.map((player)=>`<label class="team-maker-manual-player"><input type="checkbox" data-team-player="${escapeHTML(player.id)}" ${teamManualPlayerIds.map(String).includes(String(player.id))?"checked":""}><span>${renderPlayerNameLink(player)}<small>${escapeHTML(player.group||"ไม่ระบุกลุ่ม")} · ${escapeHTML(player.position||"ไม่ระบุตำแหน่ง")}</small></span></label>`).join("")||`<div class="empty-state">ไม่มีนักเตะตามตัวกรองที่เลือก</div>`}</div>`:""}
      <label class="team-maker-check"><input id="team-exclude-gk" type="checkbox" ${teamExcludeGoalkeepers?"checked":""}><span><strong>ไม่รวมผู้รักษาประตู (GK)</strong><small>${teamExcludeGoalkeepers?`จะแยกผู้รักษาประตู ${goalkeepers.length} คนออกจากการแบ่งทีม`:`ปิดอยู่ · ผู้รักษาประตูจะถูกจัดรวมกับทีม`}</small></span></label>
      <div class="team-maker-option-block"><strong>Joker / ฟรีแมน <small>(ไม่บังคับ · เลือกผู้เล่นพิเศษ)</small></strong><div class="team-maker-chips">${jokerOptions.map((player)=>`<button type="button" class="${jokerIds.has(String(player.id))?"active":""}" data-action="team-maker-option" data-team-joker="${escapeHTML(player.id)}" aria-pressed="${jokerIds.has(String(player.id))}">${escapeHTML(player.nickname||player.name)}</button>`).join("")||`<span class="team-maker-hint">เลือกกลุ่มหรือเพิ่มนักเตะก่อน</span>`}</div></div>
      <div class="team-maker-count-row"><strong>จำนวนทีม</strong><button type="button" data-action="team-maker-option" data-team-count-step="-1" aria-label="ลดจำนวนทีม">−</button><input id="team-count" type="number" value="${teamCount}" min="2" max="8" aria-label="จำนวนทีม"><button type="button" data-action="team-maker-option" data-team-count-step="1" aria-label="เพิ่มจำนวนทีม">＋</button><small>${teamPlayers.length} คน → ${averagePlayers} คน/ทีม${teamExactSize&&reserves?` · ${reserves} คนเป็นตัวสำรอง`:""}</small></div>
      <label class="team-maker-check"><input id="team-exact-size" type="checkbox" ${teamExactSize?"checked":""}><span><strong>ทีมเท่ากันเป๊ะ</strong><small>คนที่เกินจากจำนวนหารลงตัวจะเป็นตัวสำรอง${teamExactSize&&reserves?` (ตอนนี้ ${reserves} คน)`:""}</small></span></label>
      <div class="team-maker-option-block"><strong>วิธีแบ่งทีม</strong><div class="team-maker-methods">${methodButtons.map(([method,icon,label])=>`<button type="button" class="${teamBalanceMethod===method?"active":""}" data-action="team-maker-option" data-team-method="${escapeHTML(method)}" aria-pressed="${teamBalanceMethod===method}"><span>${icon}</span>${label}</button>`).join("")}</div></div>
      <div class="team-maker-summary"><article><strong>${teamPlayers.length}</strong><span>นักเตะในทีม</span></article><article><strong>${goalkeepers.length}</strong><span>ผู้รักษาประตู</span></article><article><strong>${teamCount}</strong><span>จำนวนทีม</span></article></div>
      ${teamPlayers.length?`<div class="team-maker-roster">${teamPlayers.map((item)=>`<div class="team-maker-player">${renderPlayerAvatar(item,"team-maker-avatar")}<span><strong>${renderPlayerNameLink(item)}</strong><small>${escapeHTML(item.group||"ไม่ระบุกลุ่ม")} · ${escapeHTML(item.position||"ไม่ระบุตำแหน่ง")}</small></span><b>${teamMakerSkill(item).toFixed(1)}/5</b></div>`).join("")}</div>`:`<div class="empty-state">ไม่มีนักเตะในทีมตามตัวเลือกที่เลือก</div>`}
      <p class="notice">รายชื่อนักเตะที่พักซ้อมหรือจบหลักสูตรจะไม่ถูกนำมาจัดทีม · ค่าทักษะที่ไม่มีข้อมูลใช้ค่าเฉลี่ย 3/5</p>
      <button type="button" class="button button-primary team-maker-generate" data-action="generate-teams">🔀 แบ่งทีม!</button>
      <div id="team-results">${plans.length?plans.slice(0,3).map((plan)=>renderPlan(plan)).join(""):`<div class="empty-state">เลือกนักเตะและวิธีแบ่งทีม แล้วกด “แบ่งทีม!” เพื่อเริ่มต้น</div>`}</div>
    </section>`;
}

function renderPlan(plan) {
  let teams = [];
  try { teams = JSON.parse(plan.teams || "[]"); } catch (error) { console.warn("Invalid saved team plan.", error); }
  const parseList=(value)=>{
    try { return Array.isArray(value)?value:JSON.parse(value||"[]"); }
    catch(error){console.warn("Invalid saved team plan list.",error);return [];}
  };
  const reserves=parseList(plan.reserves);
  const goalkeepers=parseList(plan.goalkeepers);
  const jokers=parseList(plan.jokers);
  const planId=String(plan.id);
  const editing=teamPlanSwapPlanId===planId;
  const selection=teamPlanSwapSelection?.planId===planId?teamPlanSwapSelection:null;
  const skillRatingsByPlayer=new Map();
  teams.flat().forEach((item)=>{
    const playerId=String(item.id);
    if(!skillRatingsByPlayer.has(playerId))skillRatingsByPlayer.set(playerId,teamMakerLatestFootballSkills(playerId));
  });
  const teamSummaries=teams.map((team,index)=>{
    const ratings=(key)=>team.filter((item)=>item[`${key}Rated`]!==false)
      .map((item)=>Number(item[key])).filter((value)=>Number.isFinite(value)&&value>0);
    const skillRatings=ratings("skill");
    const idpRatings=ratings("idp");
    const average=(values)=>values.length?values.reduce((sum,value)=>sum+value,0)/values.length:null;
    const positions=new Map();
    team.forEach((item)=>{
      const position=String(item.position||"ไม่ระบุตำแหน่ง").split(/[,،/|]/)[0].trim()||"ไม่ระบุตำแหน่ง";
      positions.set(position,(positions.get(position)||0)+1);
    });
    const ratingSummary=(values)=>{
      if(!values.length)return {average:"ไม่มีข้อมูล",coverage:"0",range:""};
      const low=Math.min(...values);
      const high=Math.max(...values);
      return {
        average:`${average(values).toFixed(1)}/5`,
        coverage:String(values.length),
        range:low===high?`ช่วง ${low.toFixed(1)}`:`ช่วง ${low.toFixed(1)}–${high.toFixed(1)}`
      };
    };
    return {
      index,
      size:team.length,
      skill:ratingSummary(skillRatings),
      idp:ratingSummary(idpRatings),
      highSkillCount:skillRatings.filter((value)=>value>=4).length,
      footballSkills:FOOTBALL_SKILL_CATEGORIES.map(({group,label})=>{
        const values=team.map((item)=>skillRatingsByPlayer.get(String(item.id))?.get(label))
          .filter((value)=>Number.isFinite(value)&&value>=1&&value<=5);
        return {
          group,
          label,
          count:values.length,
          average:values.length?values.reduce((sum,value)=>sum+value,0)/values.length:null
        };
      }),
      positions:[...positions].sort((a,b)=>a[0].localeCompare(b[0],"th"))
    };
  });
  const playerLine=(item)=>{
    const metric=plan.method==="ถ่วงดุล IDP"?`IDP ${Number(item.idp||3).toFixed(1)}/5`
      :plan.method==="ถ่วงดุลทักษะ"?`${Number(item.skill||3).toFixed(1)}/5`:"";
    return `<div class="team-plan-player">${renderPlayerAvatar(item,"team-plan-avatar")}<span><strong>${renderPlayerNameLink(item)}</strong><small>${escapeHTML(item.position||"ไม่ระบุตำแหน่ง")}</small></span>${metric?`<b>${escapeHTML(metric)}</b>`:""}</div>`;
  };
  const teamPlayerLine=(item,teamIndex)=>{
    const selected=selection?.teamIndex===teamIndex&&String(selection.playerId)===String(item.id);
    if(!editing)return playerLine(item);
    const playerName=item.nickname||item.name||"นักเตะ";
    return `<div class="team-plan-swap-player ${selected?"selected":""}">${playerLine(item)}<button type="button" class="button button-secondary button-small" data-action="team-plan-swap-pick" data-team-plan-id="${escapeHTML(planId)}" data-team-index="${teamIndex}" data-player-id="${escapeHTML(item.id)}" aria-label="เลือก ${escapeHTML(playerName)} จากทีม ${teamIndex+1} เพื่อสลับ" aria-pressed="${selected}" ${teamPlanSwapSaving?"disabled":""}>${teamPlanSwapSaving?"กำลังบันทึก…":selected?"เลือกแล้ว":"เลือกสลับ"}</button></div>`;
  };
  const swapHint=editing
    ?selection
      ?`<p class="team-plan-swap-hint" role="status">เลือก ${escapeHTML(selection.playerName||"นักเตะ")} จากทีม ${selection.teamIndex+1} แล้ว · เลือกนักเตะจากทีมอื่นเพื่อสลับ หรือแตะคนเดิมเพื่อยกเลิก</p>`
      :`<p class="team-plan-swap-hint" role="status">เลือกนักเตะหนึ่งคน แล้วเลือกนักเตะจากทีมอื่นเพื่อสลับตำแหน่งกัน</p>`
    :"";
  const comparisonMarkup=`<section class="team-plan-comparison" aria-label="ข้อมูลเปรียบเทียบทีม">
    <div class="team-plan-comparison-heading"><div><h4>เปรียบเทียบความพร้อมแต่ละทีม</h4><p>คะแนนเฉลี่ยและสัดส่วนตำแหน่งจากข้อมูลที่มี</p></div></div>
    <div class="team-plan-comparison-grid">${teamSummaries.map((summary)=>`<article class="team-plan-comparison-card">
      <header><strong>ทีม ${summary.index+1}</strong><span>${summary.size} คน</span></header>
      <dl>
        <div><dt>ทักษะเฉลี่ย</dt><dd>${escapeHTML(summary.skill.average)}</dd><small>${summary.skill.coverage}/${summary.size} คนมีข้อมูล${summary.skill.range?` · ${escapeHTML(summary.skill.range)}`:""}</small></div>
        <div><dt>IDP เฉลี่ย</dt><dd>${escapeHTML(summary.idp.average)}</dd><small>${summary.idp.coverage}/${summary.size} คนมีข้อมูล${summary.idp.range?` · ${escapeHTML(summary.idp.range)}`:""}</small></div>
        <div><dt>ทักษะตั้งแต่ 4/5</dt><dd>${summary.highSkillCount} คน</dd><small>จากผู้เล่นที่มีคะแนน</small></div>
        <div class="team-plan-position-summary"><dt>ตำแหน่ง</dt><dd>${summary.positions.length?summary.positions.map(([position,count])=>`${escapeHTML(position)} ${count}`).join(" · "):"ไม่มีข้อมูล"}</dd></div>
      </dl>
    </article>`).join("")}</div>
  </section>`;
  const skillGroups=[...new Set(FOOTBALL_SKILL_CATEGORIES.map(({group})=>group))];
  const skillComparisonMarkup=`<section class="team-plan-skill-comparison" aria-label="เปรียบเทียบทักษะฟุตบอลรายด้าน">
    <div class="team-plan-comparison-heading"><div><h4>เปรียบเทียบทักษะฟุตบอลรายด้าน</h4><p>คะแนนล่าสุดจากการประเมินแต่ละคน เต็ม 5 · — หมายถึงยังไม่มีข้อมูล</p></div><button type="button" class="button button-secondary button-small" data-add-record="development">＋ ประเมินทักษะ</button></div>
    <div class="table-wrap team-plan-skill-table-wrap"><table class="team-plan-skill-table">
      <thead><tr><th scope="col">ทักษะ</th>${teamSummaries.map((summary)=>`<th scope="col">ทีม ${summary.index+1}<small>${summary.size} คน</small></th>`).join("")}</tr></thead>
      <tbody>${skillGroups.map((group)=>`<tr class="team-plan-skill-group"><th scope="rowgroup" colspan="${teamSummaries.length+1}">${escapeHTML(group)}</th></tr>${FOOTBALL_SKILL_CATEGORIES.filter((skill)=>skill.group===group).map((skill)=>`<tr><th scope="row">${escapeHTML(skill.label)}</th>${teamSummaries.map((summary)=>{const metric=summary.footballSkills.find((item)=>item.label===skill.label);return `<td><strong>${metric?.average===null||metric?.average===undefined?"—":`${metric.average.toFixed(1)}/5`}</strong><small>${metric?.count?`${metric.count} คนมีคะแนน`:"ยังไม่มีข้อมูล"}</small></td>`;}).join("")}</tr>`).join("")}`).join("")}</tbody>
    </table></div>
  </section>`;
  return `<div class="panel team-plan"><div class="panel-heading"><div><h3>${escapeHTML(plan.group || "ทุกกลุ่ม")} · ${formatDate(plan.date)}</h3><p>${escapeHTML(plan.method || "")} · ${teams.reduce((sum,team)=>sum+team.length,0)} คน · บันทึกไว้ใน Supabase</p></div><div class="toolbar"><button type="button" class="button button-secondary button-small" data-copy-team-plan="${escapeHTML(plan.id)}">คัดลอก</button><button type="button" class="table-action delete" data-delete-team-plan="${escapeHTML(plan.id)}" aria-label="ลบแผนทีม">×</button></div></div>
    <div class="toolbar team-plan-swap-toolbar"><button type="button" class="button ${editing?"button-primary":"button-secondary"} button-small" data-action="team-plan-swap-toggle" data-team-plan-id="${escapeHTML(planId)}" aria-pressed="${editing}">${editing?"เสร็จสิ้นการสลับ":"สลับนักเตะเอง"}</button></div>
    ${swapHint}
    ${comparisonMarkup}
    ${skillComparisonMarkup}
    <div class="team-plan-grid">${teams.map((team,index)=>`<article class="team-plan-card"><header><strong>ทีม ${index+1}</strong><span>${team.length} คน</span></header><div>${team.map((item)=>teamPlayerLine(item,index)).join("")}</div></article>`).join("")}</div>
    ${reserves.length?`<section class="team-plan-extras"><h4>ตัวสำรอง (${reserves.length})</h4>${reserves.map(playerLine).join("")}</section>`:""}
    ${goalkeepers.length?`<section class="team-plan-extras"><h4>ผู้รักษาประตูที่แยกไว้ (${goalkeepers.length})</h4>${goalkeepers.map(playerLine).join("")}</section>`:""}
    ${jokers.length?`<section class="team-plan-extras"><h4>Joker / ฟรีแมน (${jokers.length})</h4>${jokers.map(playerLine).join("")}</section>`:""}
    </div>`;
}

function tacticsFormationRows(teamSize, formation) {
  const parsed = String(formation || "").split("-").map(Number).filter((count) => Number.isInteger(count) && count > 0);
  if (parsed.reduce((sum, count) => sum + count, 0) === Number(teamSize) - 1) return parsed;
  const fallback = { 5: "2-2", 7: "2-3-1", 9: "3-3-2", 11: "4-3-3" }[Number(teamSize)] || "2-3-1";
  return fallback.split("-").map(Number);
}

function tacticsPoint(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(2, Math.min(98, number)) : 50;
}

function tacticsDefaultPlayerPosition(index, teamSize, formation) {
  if (index === 0) return { x: 50, y: 92 };
  const rows = tacticsFormationRows(teamSize, formation);
  let slotIndex = index - 1;
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    if (slotIndex < rows[rowIndex]) {
      return {
        x: ((slotIndex + 1) * 100) / (rows[rowIndex] + 1),
        y: 82 - rowIndex * (30 / Math.max(1, rows.length - 1))
      };
    }
    slotIndex -= rows[rowIndex];
  }
  return { x: 50, y: 52 };
}

function tacticsOpponentPositions(teamSize, formation) {
  const rows = tacticsFormationRows(teamSize, formation);
  const positions = [{ x: 50, y: 8 }];
  rows.forEach((count, rowIndex) => {
    for (let index = 0; index < count; index += 1) {
      positions.push({
        x: 8 + ((index + 1) * 84) / (count + 1),
        y: 22 + rowIndex * (28 / Math.max(1, rows.length - 1))
      });
    }
  });
  return positions;
}

function renderTacticsDrawing(drawing, live = false, selected = false, stepNumber = null, preview = false) {
  const type = ["run", "pass", "shot", "dribble", "area", "pen", "marker", "equipment"].includes(drawing.type) ? drawing.type : "pen";
  const x1 = tacticsPoint(drawing.x1);
  const y1 = tacticsPoint(drawing.y1);
  const x2 = tacticsPoint(drawing.x2 ?? drawing.x1);
  const y2 = tacticsPoint(drawing.y2 ?? drawing.y1);
  const identity = preview ? ` data-preview-drawing-id="${escapeHTML(drawing.id)}"` : live
    ? ' id="tactics-live-shape"'
    : ` data-tactics-drawing-id="${escapeHTML(drawing.id)}"${tacticsTool==="select"?' role="button" tabindex="0"':""}`;
  const selectedClass = selected ? " is-selected" : "";
  const drawingLabel = {
    run: "เส้นวิ่ง",
    pass: "เส้นจ่าย",
    shot: "เส้นยิง",
    dribble: "เส้นเลี้ยง",
    area: "พื้นที่",
    pen: "เส้นวาด",
    marker: "มาร์กเกอร์",
    equipment: "อุปกรณ์"
  }[type];
  const accessibleLabel = !preview&&tacticsTool==="select"&&!live ? ` aria-label="เลือก${drawingLabel}"` : "";
  if (type === "area") {
    return `<g${identity} class="tactics-drawing-group${selectedClass}"${accessibleLabel}><rect class="tactics-drawing-hit tactics-area-hit" x="${Math.min(x1, x2)}" y="${Math.min(y1, y2)}" width="${Math.abs(x2 - x1)}" height="${Math.abs(y2 - y1)}" rx="1.5"></rect><rect class="tactics-drawing tactics-area${selectedClass}" x="${Math.min(x1, x2)}" y="${Math.min(y1, y2)}" width="${Math.abs(x2 - x1)}" height="${Math.abs(y2 - y1)}" rx="1.5"></rect></g>`;
  }
  if (type === "marker" || type === "equipment") {
    const icon = type === "equipment" ? "⚽" : "◆";
    return `<g${identity} class="tactics-drawing-group${selectedClass}"${accessibleLabel}><circle class="tactics-drawing-hit tactics-point-hit" cx="${x1}" cy="${y1}" r="6"></circle><g class="tactics-drawing tactics-${type}${selectedClass}" transform="translate(${x1} ${y1})"><circle r="2.8"></circle><text y=".9">${icon}</text></g></g>`;
  }
  const points = type === "pen" && Array.isArray(drawing.points) && drawing.points.length
    ? drawing.points.map((point) => `${tacticsPoint(point.x)},${tacticsPoint(point.y)}`)
    : [`${x1},${y1}`, `${x2},${y2}`];
  const pointsAttribute = `points="${points.join(" ")}"`;
  const marker = type === "pen" ? "" : `marker-end="url(#${preview?"tactics-preview-arrowhead":"tactics-arrowhead"})"`;
  return `<g${identity} class="tactics-drawing-group${selectedClass}"${accessibleLabel}><polyline class="tactics-drawing-hit" ${pointsAttribute}></polyline><polyline class="tactics-drawing tactics-${type}${selectedClass}" ${pointsAttribute} ${marker}></polyline>${stepNumber?renderTacticsDrawingStepNumber(drawing,stepNumber):""}</g>`;
}

function renderTacticsDrawingHandles(drawing) {
  const type = ["run", "pass", "shot", "dribble", "area", "pen", "marker", "equipment"].includes(drawing.type) ? drawing.type : "pen";
  const points = type === "pen" && Array.isArray(drawing.points) && drawing.points.length
    ? [drawing.points[0], drawing.points[drawing.points.length - 1]]
    : [{ x: drawing.x1, y: drawing.y1 }, { x: drawing.x2 ?? drawing.x1, y: drawing.y2 ?? drawing.y1 }];
  const handles = type === "marker" || type === "equipment" || points.length === 1
    ? [["point", points[0]]]
    : [["start", points[0]], ["end", points[1]]];
  return handles.map(([name, point]) => `<circle class="tactics-edit-handle" data-tactics-drawing-id="${escapeHTML(drawing.id)}" data-tactics-handle="${name}" cx="${tacticsPoint(point.x)}" cy="${tacticsPoint(point.y)}" r="1.8"></circle>`).join("");
}

function renderTacticsDrawingStepNumber(drawing,number) {
  const points=drawing.type==="pen"&&Array.isArray(drawing.points)&&drawing.points.length
    ?drawing.points
    :[{x:drawing.x1,y:drawing.y1},{x:drawing.x2??drawing.x1,y:drawing.y2??drawing.y1}];
  const validPoints=points.map((point)=>({x:Number(point.x),y:Number(point.y)}))
    .filter((point)=>Number.isFinite(point.x)&&Number.isFinite(point.y));
  if(!validPoints.length)return "";
  let total=0;
  const lengths=[];
  for(let index=1;index<validPoints.length;index++){
    const length=Math.hypot(validPoints[index].x-validPoints[index-1].x,validPoints[index].y-validPoints[index-1].y);
    lengths.push(length);
    total+=length;
  }
  let point=validPoints[0];
  if(total>0){
    let distance=total/2;
    for(let index=0;index<lengths.length;index++){
      if(distance<=lengths[index]||index===lengths.length-1){
        const ratio=lengths[index]?distance/lengths[index]:0;
        point={
          x:validPoints[index].x+(validPoints[index+1].x-validPoints[index].x)*ratio,
          y:validPoints[index].y+(validPoints[index+1].y-validPoints[index].y)*ratio
        };
        break;
      }
      distance-=lengths[index];
    }
  }
  return `<g class="tactics-step-number" aria-hidden="true" transform="translate(${tacticsPoint(point.x)} ${tacticsPoint(point.y)})"><circle r="3.1"></circle><text y=".95">${number}</text></g>`;
}

function renderTactics() {
  const positions = data.preferences.tacticsBoard || {};
  const drawings = Array.isArray(data.preferences.tacticsDrawings) ? data.preferences.tacticsDrawings : [];
  const groups = [...new Set(data.players.map((player) => player.group).filter(Boolean))].sort();
  if (!groups.includes(tacticsGroupFilter)) tacticsGroupFilter = "";
  const visiblePlayers = data.players.filter((player) => !tacticsGroupFilter || player.group === tacticsGroupFilter);
  const chosen = Object.keys(positions).filter((id) => visiblePlayers.some((player) => player.id === id));
  const playerOptions = visiblePlayers.filter((player) => !chosen.includes(player.id));
  const setup = data.preferences.tacticsSetup || {};
  const formation = setup.formation || "2-3-1";
  const teamSize = setup.teamSize || "7";
  let tacticsStepNumber=0;
  const savedLineups = Array.isArray(data.lineups)
    ? [...data.lineups].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
    : [];
  const viewClass = tacticsView === "full" ? "" : ` pitch-${tacticsView}-half`;
  const opponentPositions = tacticsOpponentPositions(teamSize, formation);
  const tools = [
    ["move", "✥", "ย้าย"],
    ["select", "↖", "แก้ไข"],
    ["run", "↗", "วิ่ง"],
    ["pass", "➜", "จ่าย"],
    ["shot", "🥅", "ยิง"],
    ["dribble", "〰", "เลี้ยง"],
    ["area", "□", "พื้นที่"],
    ["pen", "✎", "ปากกา"],
    ["equipment", "⚽", "อุปกรณ์"]
  ];
  return `<div class="tactics-workspace" id="tactics-workspace">
    <header class="tactics-board-heading">
      <div><span class="tactics-board-kicker">MATCHDAY · TACTICS</span><h2>กระดานแทคติก</h2><p>แตะเลือกเครื่องมือ แล้วลากบนสนามเพื่อวางแผนการเล่น</p></div>
      <button type="button" class="button button-primary tactics-save-button" data-add-record="tactics">บันทึกแผน</button>
    </header>
    <div class="tactics-board-topbar">
      <div class="tactics-view-tabs" role="group" aria-label="มุมมองสนาม">${[["full","เต็มสนาม"],["top","ครึ่งบน"],["bottom","ครึ่งล่าง"]].map(([view,label]) => `<button type="button" class="${tacticsView === view ? "active" : ""}" data-tactics-view="${view}" aria-pressed="${tacticsView === view}">${label}</button>`).join("")}</div>
      <div class="tactics-board-zoom" role="group" aria-label="ซูมสนาม"><button type="button" data-action="tactics-zoom-out" aria-label="ซูมออก" ${tacticsZoom <= 0.8 ? "disabled" : ""}>−</button><span>${Math.round(tacticsZoom * 100)}%</span><button type="button" data-action="tactics-zoom-in" aria-label="ซูมเข้า" ${tacticsZoom >= 1.2 ? "disabled" : ""}>＋</button></div>
      <button type="button" class="tactics-fullscreen-button" data-action="tactics-fullscreen" aria-label="เปิดเต็มจอ" title="เต็มจอ">⛶</button>
    </div>
    <details class="tactics-settings">
      <summary>ตั้งค่ากระดาน <span>รุ่น ${escapeHTML(tacticsGroupFilter || "ทั้งหมด")} · ${teamSize} คน · ${escapeHTML(formation)}</span></summary>
      <div class="tactics-settings-grid">
        <label class="field">รุ่น<select id="tactics-group-filter" class="filter-select"><option value="">ทุกกลุ่ม</option>${groups.map((group) => `<option value="${escapeHTML(group)}" ${group === tacticsGroupFilter ? "selected" : ""}>${escapeHTML(group)}</option>`).join("")}</select></label>
        <label class="field">ผู้เล่นต่อทีม<select id="tactics-team-size" class="filter-select">${["5","7","9","11"].map((size) => `<option value="${size}" ${size === teamSize ? "selected" : ""}>${size} คน</option>`).join("")}</select></label>
        <label class="field">ฟอร์เมชัน<select id="tactics-formation" class="filter-select">${["2-3-1","3-2-1","2-2-2","3-1-2","4-3-3"].map((item) => `<option ${item === formation ? "selected" : ""}>${item}</option>`).join("")}</select></label>
        <button type="button" class="button button-secondary tactics-opponent-toggle" data-action="toggle-tactics-opponents" aria-pressed="${tacticsShowOpponents}">ทีมคู่แข่ง ${tacticsShowOpponents ? "แสดงอยู่" : "ซ่อนอยู่"}</button>
      </div>
    </details>
    <div class="tactics-board-main">
      <div class="tactics-pitch-stage pitch-view-${escapeHTML(tacticsView)}">
        <div class="pitch${viewClass} tactics-tool-${escapeHTML(tacticsTool)}" id="tactics-pitch" style="zoom:${tacticsZoom}">
          <span class="pitch-center"></span><span class="pitch-penalty-arc pitch-penalty-arc-top"></span><span class="pitch-penalty-arc pitch-penalty-arc-bottom"></span>
          <span class="pitch-box pitch-box-top"></span><span class="pitch-box pitch-box-bottom"></span><span class="pitch-goal pitch-goal-top"></span><span class="pitch-goal pitch-goal-bottom"></span>
          <svg class="tactics-drawing-layer" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="${tacticsTool!=="select"}"><defs><marker id="tactics-arrowhead" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z"></path></marker></defs>${drawings.map((drawing) => {
            const selected=String(drawing.id)===String(tacticsSelectedDrawingId);
            const stepNumber=["run","pass","shot","dribble","pen"].includes(drawing.type)?++tacticsStepNumber:null;
            return `${renderTacticsDrawing(drawing,false,selected,stepNumber)}${selected&&tacticsTool==="select"?renderTacticsDrawingHandles(drawing):""}`;
          }).join("")}</svg>
          ${chosen.map((id,index)=>{
            const player=data.players.find((item)=>item.id===id);
            const pos=positions[id]||tacticsDefaultPlayerPosition(index,teamSize,formation);
            const name=player?.nickname||player?.name||"นักเตะ";
            const jerseyNumber=player?.jerseyNumber!==undefined&&player?.jerseyNumber!==null&&String(player.jerseyNumber).trim()!==""
              ?String(player.jerseyNumber)
              :String(index+1);
            const positionLabel=String(player?.position||"").split(/[,،/|]/)[0].trim();
            const positionCode={
              goalkeeper:"GK",keeper:"GK","ผู้รักษาประตู":"GK",
              defender:"DF","defence":"DF","defense":"DF","กองหลัง":"DF",
              midfielder:"MF","กองกลาง":"MF",
              forward:"FW",striker:"FW","กองหน้า":"FW"
            }[positionLabel.toLocaleLowerCase()]||positionLabel||"—";
            const isGoalkeeper=index===0||/^(GK|goalkeeper|keeper|ผู้รักษาประตู)$/i.test(String(player?.position||"").trim());
            const labelAlignment=Number(pos.x)<18?"align-left":Number(pos.x)>82?"align-right":"";
            return `<div class="pitch-player ${isGoalkeeper?"goalkeeper":""}" style="left:${tacticsPoint(pos.x)}%;top:${tacticsPoint(pos.y)}%"><button class="player-token ${isGoalkeeper?"goalkeeper":""}" type="button" data-player-token="${escapeHTML(id)}" data-player-profile="${escapeHTML(id)}" title="${escapeHTML([name,positionLabel&&`ตำแหน่ง ${positionLabel}`,`เบอร์เสื้อ ${jerseyNumber}`].filter(Boolean).join(" · "))}" aria-label="${escapeHTML(name)} · เบอร์เสื้อ ${escapeHTML(jerseyNumber)}${positionLabel?` · ตำแหน่ง ${escapeHTML(positionLabel)}`:""} · ลากเพื่อย้าย">${renderPlayerAvatar(player,"tactics-player-photo")}<span class="tactics-jersey-number" aria-hidden="true">${escapeHTML(jerseyNumber)}</span></button><span class="pitch-player-label${labelAlignment?` ${labelAlignment}`:""}"><strong><span class="pitch-player-position">${escapeHTML(positionCode)}</span><span class="pitch-player-name">${escapeHTML(name)}</span></strong></span><button class="pitch-player-remove" type="button" data-remove-tactics-player="${escapeHTML(id)}" aria-label="นำ ${escapeHTML(name)} ออกจากกระดาน">×</button></div>`;
          }).join("")}
          ${tacticsShowOpponents ? opponentPositions.map((pos,index)=>`<span class="opponent-token ${index===0?"goalkeeper":""}" style="left:${tacticsPoint(pos.x)}%;top:${tacticsPoint(pos.y)}%" role="img" aria-label="คู่แข่งหมายเลข ${index+1}">${index+1}</span>`).join("") : ""}
          ${chosen.length ? "" : `<div class="tactics-own-side-empty"><strong>ทีมของคุณยังว่าง</strong><span>เลือกไลน์อัพที่บันทึกไว้ หรือเพิ่มนักเตะจากด้านล่าง</span></div>`}
          <span class="ball-marker" style="left:50%;top:50%" aria-hidden="true">⚽</span>
        </div>
      </div>
      <div class="tactics-team-import"><span class="tactics-team-count">ทีมของฉัน <b>${chosen.length}/${teamSize}</b></span>${savedLineups.length ? `<select id="tactics-lineup-select" class="filter-select" aria-label="เลือกแผนไลน์อัพที่บันทึกไว้"><option value="">เลือกแผนไลน์อัพที่บันทึกไว้</option>${savedLineups.map((lineup)=>`<option value="${escapeHTML(lineup.id)}">${escapeHTML([lineup.matchName||"ไลน์อัพ",lineup.formation||"",lineup.teamSize?`${lineup.teamSize} คน`:""].filter(Boolean).join(" · "))}</option>`).join("")}</select><button type="button" class="button button-secondary" data-action="tactics-load-saved-lineup" disabled>โหลดแผน</button>` : `<span class="tactics-no-lineup">ยังไม่มีไลน์อัพที่บันทึก</span>`}</div>
      <div class="tactics-player-control">
        <select id="tactics-player-select" class="filter-select" aria-label="เลือกนักเตะเพื่อวางบนสนาม"><option value="">เพิ่มนักเตะลงสนาม</option>${playerOptions.map((item)=>`<option value="${escapeHTML(item.id)}">${escapeHTML(item.nickname||item.name)}</option>`).join("")}</select>
        <button type="button" class="button button-primary" data-action="add-tactics-player" ${playerOptions.length ? "" : "disabled"}>＋ เพิ่ม</button>
        <button type="button" class="button button-secondary tactics-animation-button" data-action="tactics-play-animation" ${drawings.some((drawing)=>["run","pass","shot","dribble","pen"].includes(drawing.type))?"":"disabled"}>▶ เล่นแผน</button>
        <button type="button" class="button button-secondary" data-action="tactics-undo-drawing" ${drawings.length ? "" : "disabled"} aria-label="ย้อนกลับหนึ่งรายการ">↶</button>
      </div>
      <div class="tactics-tool-dock" role="toolbar" aria-label="เครื่องมือวางแผนแทคติก">${tools.map(([tool,icon,label])=>`<button type="button" class="${tacticsTool===tool?"active":""}" data-tactics-tool="${tool}" aria-pressed="${tacticsTool===tool}"><span aria-hidden="true">${icon}</span><small>${label}</small></button>`).join("")}</div>
      <div class="tactics-board-footer"><span>${tacticsTool==="select"?"เลือกเส้นเพื่อย้าย · ลากจุดจับเพื่อปรับรูปทรง":"การจัดตำแหน่งและเส้นทางจะบันทึกอัตโนมัติ"}</span>${tacticsTool==="select"?`<button type="button" class="button button-secondary tactics-delete-drawing" data-action="tactics-delete-selected-drawing" ${tacticsSelectedDrawingId&&drawings.some((drawing)=>String(drawing.id)===String(tacticsSelectedDrawingId))?"":"disabled"}>ลบเส้นที่เลือก</button>`:""}<button type="button" class="button button-secondary" data-action="clear-tactics-drawings" aria-label="ล้างเส้นทั้งหมดโดยคงผู้เล่นบนกระดาน" ${drawings.length?"":"disabled"}>ล้างเส้น</button><button type="button" class="button button-secondary" data-action="clear-tactics-board" ${chosen.length||drawings.length ? "" : "disabled"}>ล้างกระดาน</button></div>
    </div>
    <details class="tactics-saved-plans"><summary><span class="tactics-saved-plans-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M5 6h14M5 12h14M5 18h14"/></svg></span><span class="tactics-saved-plans-label">แผนแทคติกที่บันทึกไว้</span><span class="tactics-saved-plans-count">${Array.isArray(data.tactics)?data.tactics.length:0} แผน</span><span class="tactics-saved-plans-action"><span>คลิกเพื่อดูรายการ</span><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg></span></summary><section class="panel">${renderCollectionPage("tactics")}</section></details>
  </div>`;
}

function renderTimer() {
  const presets = data.timers;
  const clockValue=timerCycle?formatClock(timerRemaining):"00:45";
  const stateLabel=timerCycle?`รอบที่ ${timerCycle.round}/${timerCycle.rounds} · ${timerCycle.phase==="work"?"ฝึก":"พัก"}`:"พร้อมเริ่มฝึก";
  return `<div class="welcome-row"><div><h2>จับเวลาเวทเทรนนิ่ง</h2><p>จับเวลาช่วงฝึกและพักตามโปรแกรมที่บันทึกไว้</p></div><button class="button button-secondary" data-add-record="timer">＋ เพิ่มโปรแกรม</button></div>
    <section class="panel" style="text-align:center;padding:30px">
      <label class="field" style="max-width:320px;margin:0 auto 15px;text-align:left">โปรแกรม<select id="timer-preset" class="filter-select"><option value="">ตั้งค่าเอง (ฝึก 45 / พัก 15 / 8 รอบ)</option>${presets.map((item)=>`<option value="${escapeHTML(item.id)}">${escapeHTML(item.name)} · ${item.work}/${item.rest} วินาที × ${item.rounds}</option>`).join("")}</select></label>
      <div id="timer-clock" style="font-size:58px;font-weight:800;color:#214a62;letter-spacing:2px">${clockValue}</div><p id="timer-state" class="notice">${stateLabel}</p>
      <div class="toolbar" style="justify-content:center"><button class="button button-primary" data-action="timer-start">เริ่ม</button><button class="button button-secondary" data-action="timer-stop">หยุด / รีเซ็ต</button></div>
    </section>`;
}

