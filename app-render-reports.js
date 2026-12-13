function renderReportCenterCard(item) {
  const requiresPlayer = item.requiresPlayer ? ' data-requires-player="true"' : "";
  return `<button type="button" class="report-center-card ${item.featured ? "is-featured" : ""}" data-action="report-center-route" data-route="${escapeHTML(item.route)}"${requiresPlayer}>
    <span class="report-center-card-icon ${escapeHTML(item.tone)}" aria-hidden="true">${item.icon}</span>
    <span class="report-center-card-copy"><strong>${escapeHTML(item.title)}${item.badge ? `<i>${escapeHTML(item.badge)}</i>` : ""}</strong><small>${escapeHTML(item.description)}</small><b class="${item.ready ? "is-ready" : "is-empty"}">${escapeHTML(item.status)}</b></span>
    <span class="report-center-card-arrow" aria-hidden="true">›</span>
  </button>`;
}

function renderWellnessReportBuilder() {
  const activePlayers=data.players.filter((player)=>!["พักซ้อม","ย้ายอคาเดมี","จบหลักสูตร"].includes(player.status));
  const branchOptions=[...new Set(activePlayers.map(reportCenterBranchKey).filter(Boolean))]
    .map((key)=>({key,label:reportCenterBranchLabel(key),count:activePlayers.filter((player)=>reportCenterBranchKey(player)===key).length}));
  const branchPlayers=reportCenterBranch
    ?activePlayers.filter((player)=>reportCenterBranchKey(player)===reportCenterBranch)
    :activePlayers;
  const groups=[...new Set(branchPlayers.map((player)=>String(player.group||"").trim()).filter(Boolean))]
    .sort((a,b)=>a.localeCompare(b,"th"));
  const monthDate=new Date(`${reportCenterWellnessMonth}-01T00:00:00`);
  const monthLabel=new Intl.DateTimeFormat("th-TH",{month:"long",year:"numeric"}).format(monthDate);
  const monthStart=`${reportCenterWellnessMonth}-01`;
  const monthEnd=`${reportCenterWellnessMonth}-${String(new Date(monthDate.getFullYear(),monthDate.getMonth()+1,0).getDate()).padStart(2,"0")}`;
  const periodStart=reportCenterWellnessMode==="selection"?reportCenterWellnessStartDate:monthStart;
  const periodEnd=reportCenterWellnessMode==="selection"?reportCenterWellnessEndDate:monthEnd;
  const playerIds=new Set(branchPlayers.filter((player)=>!reportCenterGroup||String(player.group||"")==reportCenterGroup).map((player)=>String(player.id)));
  const records=data.wellness.filter((item)=>String(item.date||"")>=periodStart&&String(item.date||"")<=periodEnd&&playerIds.has(String(item.playerId)));
  const validRpe=records.filter((item)=>Number(item.rpe)>=1&&Number(item.rpe)<=10);
  const rpeAverage=validRpe.length?(validRpe.reduce((sum,item)=>sum+Number(item.rpe),0)/validRpe.length).toFixed(1):"—";
  const presentKeys=new Set(data.attendance.filter((item)=>String(item.date||"")>=periodStart&&String(item.date||"")<=periodEnd&&["มา","สาย"].includes(item.status)&&playerIds.has(String(item.playerId))).map((item)=>`${item.playerId}|${item.date}`));
  const rpeKeys=new Set(validRpe.map((item)=>`${item.playerId}|${item.date}`));
  const coverage=presentKeys.size?Math.round([...presentKeys].filter((key)=>rpeKeys.has(key)).length/presentKeys.size*100):0;
  const enough=validRpe.length>=3;
  return `<div class="wellness-report-builder">
    <button type="button" class="report-center-back" data-action="report-center-back">‹ กลับศูนย์รวมรายงาน</button>
    <div class="wellness-report-heading"><span aria-hidden="true">♡</span><div><small>WELLNESS REPORT</small><h2>โหลด · Wellness · การเข้าเรียน</h2><p>รายงานข้อมูลสุขภาพ RPE และการเข้าเรียนรายบุคคล</p></div></div>
    <section class="wellness-report-block">
      <div class="report-center-scope-row"><span class="report-center-scope-icon" aria-hidden="true">⌖</span><strong>สนาม</strong><div class="report-center-scope-chips"><button type="button" data-action="wellness-report-branch" data-branch="" class="${!reportCenterBranch?"is-selected":""}">ทุกสนาม <i>${activePlayers.length}</i></button>${branchOptions.map((branch)=>`<button type="button" data-action="wellness-report-branch" data-branch="${escapeHTML(branch.key)}" class="${reportCenterBranch===branch.key?"is-selected":""}">${escapeHTML(branch.label)} <i>${branch.count}</i></button>`).join("")}</div></div>
      <div class="report-center-scope-row"><span class="report-center-scope-icon" aria-hidden="true">♟</span><strong>รุ่น</strong><div class="report-center-scope-chips"><button type="button" data-action="wellness-report-group" data-group="" class="${!reportCenterGroup?"is-selected":""}">ทุกรุ่น <i>${branchPlayers.length}</i></button>${groups.map((group)=>`<button type="button" data-action="wellness-report-group" data-group="${escapeHTML(group)}" class="${reportCenterGroup===group?"is-selected":""}">${escapeHTML(group)} <i>${branchPlayers.filter((player)=>String(player.group||"")==group).length}</i></button>`).join("")}</div></div>
    </section>
    ${reportCenterWellnessMode==="monthly"
      ?`<section class="wellness-report-month"><button type="button" data-action="wellness-report-month-step" data-step="-1" aria-label="เดือนก่อนหน้า">‹</button><strong>${escapeHTML(monthLabel)}</strong><button type="button" data-action="wellness-report-month-step" data-step="1" aria-label="เดือนถัดไป">›</button></section>`
      :`<section class="wellness-report-date-range"><label>วันเริ่ม<input type="date" data-wellness-report-start value="${escapeHTML(reportCenterWellnessStartDate)}" max="${escapeHTML(reportCenterWellnessEndDate)}"></label><span>–</span><label>วันสิ้นสุด<input type="date" data-wellness-report-end value="${escapeHTML(reportCenterWellnessEndDate)}" min="${escapeHTML(reportCenterWellnessStartDate)}"></label></section><p class="wellness-report-range-label">${escapeHTML(formatDate(reportCenterWellnessStartDate,{day:"numeric",month:"short"})+" – "+formatDate(reportCenterWellnessEndDate,{day:"numeric",month:"short",year:"numeric"}))}</p>`}
    <div class="wellness-report-tabs"><button type="button" class="${reportCenterWellnessMode==="monthly"?"is-selected":""}" data-action="wellness-report-mode" data-mode="monthly">รายเดือน</button><button type="button" class="${reportCenterWellnessMode==="selection"?"is-selected":""}" data-action="wellness-report-mode" data-mode="selection">เลือกช่วงวัน</button></div>
    <section class="wellness-report-status ${enough?"is-ready":""}"><span aria-hidden="true">${enough?"✓":"!"}</span><div><strong>${validRpe.length?"ข้อมูลครบถ้วน":"ยังไม่มีข้อมูลครบถ้วน"}</strong><small>ยังไม่มีบันทึก RPE หรือ Wellness อย่างน้อย 3 ครั้ง</small></div></section>
    <div class="wellness-report-metrics"><article><small>RPE เฉลี่ย</small><strong>${rpeAverage}</strong><span>/10</span></article><article><small>กรอกข้อมูล</small><strong>${coverage}%</strong><span>ของการมาซ้อม</span></article><article><small>นักเตะที่มี RPE</small><strong>${new Set(validRpe.map((item)=>String(item.playerId))).size}/${playerIds.size}</strong><span>คน</span></article></div>
    <footer class="wellness-report-footer"><span>${validRpe.length?"พร้อมสร้างรายงาน":"ยังไม่มีข้อมูลเพียงพอ"}</span><button type="button" class="button button-primary" data-action="wellness-report-generate">สร้างรายงาน <i>›</i></button></footer>
  </div>`;
}

function buildWellnessReportPreview() {
  const activePlayers=data.players.filter((player)=>!["พักซ้อม","ย้ายอคาเดมี","จบหลักสูตร"].includes(player.status));
  const branchPlayers=reportCenterBranch?activePlayers.filter((player)=>reportCenterBranchKey(player)===reportCenterBranch):activePlayers;
  const players=branchPlayers.filter((player)=>!reportCenterGroup||String(player.group||"")==reportCenterGroup);
  const playerIds=new Set(players.map((player)=>String(player.id)));
  const monthDate=new Date(`${reportCenterWellnessMonth}-01T00:00:00`);
  const monthStart=`${reportCenterWellnessMonth}-01`;
  const monthEnd=`${reportCenterWellnessMonth}-${String(new Date(monthDate.getFullYear(),monthDate.getMonth()+1,0).getDate()).padStart(2,"0")}`;
  const periodStart=reportCenterWellnessMode==="selection"?reportCenterWellnessStartDate:monthStart;
  const periodEnd=reportCenterWellnessMode==="selection"?reportCenterWellnessEndDate:monthEnd;
  const records=data.wellness.filter((item)=>String(item.date||"")>=periodStart&&String(item.date||"")<=periodEnd&&playerIds.has(String(item.playerId)));
  const validRpe=records.filter((item)=>Number(item.rpe)>=1&&Number(item.rpe)<=10);
  const rpeAverage=validRpe.length?(validRpe.reduce((sum,item)=>sum+Number(item.rpe),0)/validRpe.length).toFixed(1):"—";
  const presentKeys=new Set(data.attendance.filter((item)=>String(item.date||"")>=periodStart&&String(item.date||"")<=periodEnd&&["มา","สาย"].includes(item.status)&&playerIds.has(String(item.playerId))).map((item)=>`${item.playerId}|${item.date}`));
  const rpeKeys=new Set(validRpe.map((item)=>`${item.playerId}|${item.date}`));
  const coverage=presentKeys.size?Math.round([...presentKeys].filter((key)=>rpeKeys.has(key)).length/presentKeys.size*100):0;
  const academyName=data.academy?.name||"อคาเดมีของฉัน";
  const periodLabel=reportCenterWellnessMode==="selection"
    ?`${formatDate(periodStart,{day:"numeric",month:"short"})} – ${formatDate(periodEnd,{day:"numeric",month:"short",year:"numeric"})}`
    :new Intl.DateTimeFormat("th-TH",{month:"long",year:"numeric"}).format(monthDate);
  const scopeLabel=[reportCenterBranch?reportCenterBranchLabel(reportCenterBranch):"ทุกสนาม",reportCenterGroup||"ทุกรุ่น"].join(" · ");
  const academyInitial=String(academyName).trim().charAt(0).toLocaleUpperCase()||"A";
  const academyLogoPath=String(data.academy?.profilePhotoPath||"");
  const reportCode=`WR-${todayISO().replace(/-/g,"").slice(2)}-${String(players.length).padStart(2,"0")}`;
  const rpeDistribution=Array.from({length:10},(_,index)=>{
    const rpe=index+1;
    const count=validRpe.filter((item)=>Number(item.rpe)>=rpe&&Number(item.rpe)<rpe+1).length;
    return {rpe,count};
  });
  const maxRpeCount=Math.max(1,...rpeDistribution.map((item)=>item.count));
  const rpeBars=rpeDistribution.map((item)=>`<div class="wellness-preview-rpe-bar"><span style="height:${Math.max(item.count?18:5,item.count/maxRpeCount*100)}%"></span><strong>${item.count||"—"}</strong><small>${item.rpe}</small></div>`).join("");
  const playerRows=players.map((player)=>{
    const attendance=data.attendance.filter((item)=>String(item.playerId)==String(player.id)&&String(item.date||"")>=periodStart&&String(item.date||"")<=periodEnd&&["มา","สาย"].includes(item.status)).length;
    const playerRpe=validRpe.filter((item)=>String(item.playerId)==String(player.id));
    const average=playerRpe.length?(playerRpe.reduce((sum,item)=>sum+Number(item.rpe),0)/playerRpe.length).toFixed(1):"—";
    const load=playerRpe.reduce((sum,item)=>sum+Number(item.rpe||0)*Math.max(0,Number(item.duration||0)),0);
    return `<tr><td>${escapeHTML(player.nickname||player.name||"ไม่ระบุชื่อ")}</td><td>${escapeHTML(player.group||"—")}</td><td>${attendance}</td><td>${playerRpe.length}</td><td>${average}</td><td>${load?load.toLocaleString("th-TH")+" AU":"—"}</td></tr>`;
  }).join("");
  const readiness=coverage>=80&&validRpe.length>=3?"ข้อมูลพร้อมสำหรับการติดตามภาระการฝึกและ RPE":"ข้อมูลยังไม่ครบถ้วน กรุณาบันทึก RPE และเช็คชื่อเพิ่มเติม";
  return `<div class="report-center-report-preview wellness-report-preview">
    <button type="button" class="report-center-back" data-action="report-center-preview-back">‹ กลับไปแก้ไขรายงาน</button>
    <article class="report-center-print-sheet wellness-print-sheet">
      <header class="wellness-preview-header">
        <div class="wellness-preview-brand"><span class="wellness-preview-logo player-photo" ${academyLogoPath?`data-player-photo-path="${escapeHTML(academyLogoPath)}"`:""} data-player-photo-initial="${escapeHTML(academyInitial)}">${academyLogoPath?"":escapeHTML(academyInitial)}</span><div><small>WELLNESS REPORT · ${escapeHTML(reportCode)}</small><h2>${escapeHTML(academyName)}</h2><p>${escapeHTML(periodLabel)} · ${escapeHTML(scopeLabel)}</p></div></div>
        <div class="wellness-preview-issued"><small>ISSUED</small><strong>${escapeHTML(formatDate(todayISO()))}</strong></div>
      </header>
      <div class="wellness-preview-overview"><span>ภาพรวมความพร้อมและ RPE</span><strong>${escapeHTML(periodLabel)}</strong></div>
      <div class="wellness-preview-kpis">
        <div><small>RPE เฉลี่ย</small><strong>${rpeAverage}</strong><span>/10</span></div>
        <div><small>กรอกข้อมูล</small><strong>${coverage}%</strong><span>ของการมาซ้อม</span></div>
        <div><small>นักเตะที่มี RPE</small><strong>${new Set(validRpe.map((item)=>String(item.playerId))).size}/${players.length}</strong><span>คน</span></div>
        <div><small>รายการ RPE</small><strong>${validRpe.length}</strong><span>ครั้ง</span></div>
      </div>
      <section class="wellness-preview-grid">
        <div class="wellness-preview-chart"><div class="wellness-preview-section-heading"><h3>การกระจาย RPE</h3><span>ระดับ 1–10</span></div><div class="wellness-preview-rpe-chart">${rpeBars}</div></div>
        <div class="wellness-preview-readiness"><div class="wellness-preview-section-heading"><h3>ความพร้อมข้อมูล</h3><span>${coverage}% ครบถ้วน</span></div><div class="wellness-preview-progress"><i style="width:${coverage}%"></i></div><strong>${coverage>=80?"พร้อมติดตาม":"ควรเพิ่มข้อมูล"}</strong><p>${escapeHTML(readiness)}</p></div>
      </section>
      <section class="wellness-preview-player-section"><div class="wellness-preview-section-heading"><h3>รายชื่อนักเตะ</h3><span>${players.length} คนในขอบเขต</span></div><div class="wellness-preview-table-wrap"><table><thead><tr><th>นักเตะ</th><th>รุ่น</th><th>มาซ้อม</th><th>RPE</th><th>RPE เฉลี่ย</th><th>โหลด</th></tr></thead><tbody>${playerRows||`<tr><td colspan="6">ยังไม่มีนักเตะในขอบเขตที่เลือก</td></tr>`}</tbody></table></div></section>
      <section class="wellness-preview-insight"><h3>ข้อสรุปและคำแนะนำโค้ช</h3><p>${coverage>=80?"ระบบบันทึก RPE ครอบคลุมการมาซ้อมในช่วงที่เลือก และสามารถใช้เป็นฐานติดตามภาระการฝึกต่อได้":"ควรตรวจข้อมูลเช็คชื่อและบันทึก RPE ให้ครอบคลุมอย่างน้อย 3 ครั้งต่อผู้เล่นก่อนสรุปภาระการฝึกเชิงเปรียบเทียบ"}</p></section>
      <footer class="wellness-preview-footer"><div><small>หมายเหตุโค้ช</small><span>—</span></div><div><small>ผู้จัดทำ</small><strong>${escapeHTML(data.academy?.manager||"ผู้ดูแลอคาเดมี")}</strong><span>${escapeHTML(academyName)}</span></div></footer>
    </article>
    <footer class="report-center-report-actions"><span>รายงานนี้สร้างจากข้อมูล Wellness และ RPE ที่บันทึกไว้</span><button type="button" class="button button-primary" data-action="report-center-print">พิมพ์ / บันทึก PDF</button></footer>
  </div>`;
}

function buildScoreProfileReportPreview() {
  const player=data.players.find((item)=>String(item.id)==String(selectedPlayerProfileId));
  if(!player)return "";
  const scores=[...data.scores].filter((item)=>String(item.playerId)==String(player.id))
    .sort((a,b)=>String(a.date||"").localeCompare(String(b.date||"")));
  const latest=scores[scores.length-1];
  const previous=scores[scores.length-2];
  const academyName=data.academy?.name||"อคาเดมีของฉัน";
  const academyLogoPath=String(data.academy?.profilePhotoPath||"");
  const academyInitial=String(academyName).trim().charAt(0).toLocaleUpperCase()||"A";
  const categoryRows=TRAINING_SCORE_CATEGORIES.map(([key,label])=>{
    const current=latest?Number(latest[key]):null;
    const prior=previous?Number(previous[key]):null;
    const currentValid=Number.isFinite(current)&&current>0?current:null;
    const priorValid=Number.isFinite(prior)&&prior>0?prior:null;
    const change=currentValid!==null&&priorValid!==null?currentValid-priorValid:null;
    return {label,current:currentValid,previous:priorValid,change};
  });
  const values=categoryRows.map((item)=>item.current).filter((value)=>value!==null);
  const average=values.length?values.reduce((sum,value)=>sum+value,0)/values.length:null;
  const reportCode=`SR-${String(player.id||"").replace(/[^A-Za-z0-9]/g,"").slice(-6).toUpperCase()||"PLAYER"}-${todayISO().replace(/-/g,"").slice(2)}`;
  const radarPoints=(radius)=>categoryRows.map((_,index)=>{
    const angle=Math.PI*2*index/categoryRows.length-Math.PI/2;
    return `${(100+Math.cos(angle)*radius).toFixed(1)},${(94+Math.sin(angle)*radius).toFixed(1)}`;
  }).join(" ");
  const radarValue=categoryRows.map((item,index)=>{
    const angle=Math.PI*2*index/categoryRows.length-Math.PI/2;
    const radius=item.current?item.current*6:0;
    return `${(100+Math.cos(angle)*radius).toFixed(1)},${(94+Math.sin(angle)*radius).toFixed(1)}`;
  }).join(" ");
  const radarGrid=[12,24,36,48,60].map((radius)=>`<polygon points="${radarPoints(radius)}"></polygon>`).join("");
  const radarAxes=categoryRows.map((_,index)=>{
    const angle=Math.PI*2*index/categoryRows.length-Math.PI/2;
    return `<line x1="100" y1="94" x2="${(100+Math.cos(angle)*60).toFixed(1)}" y2="${(94+Math.sin(angle)*60).toFixed(1)}"></line>`;
  }).join("");
  const rows=categoryRows.map((item)=>`<div class="score-profile-table-row"><span>${escapeHTML(item.label)}</span><strong>${item.previous===null?"—":`${item.previous}/10`}</strong><i><b style="width:${item.current===null?0:item.current*10}%"></b></i><strong>${item.current===null?"—":`${item.current}/10`}</strong><em>${item.change===null?"—":`${item.change>0?"+":""}${item.change.toFixed(1)}`}</em></div>`).join("");
  const strengths=[...categoryRows].filter((item)=>item.current!==null).sort((a,b)=>b.current-a.current).slice(0,3);
  const topLabels=strengths.map((item)=>item.label).join(" · ")||"ยังไม่มีข้อมูล";
  return `<div class="report-center-report-preview score-profile-preview">
    <button type="button" class="report-center-back" data-action="report-center-preview-back">‹ กลับไปเลือกรายชื่อนักเตะ</button>
    <article class="report-center-print-sheet score-profile-print-sheet compact-player-profile">
      <aside class="compact-profile-sidebar">
        ${renderPlayerAvatar(player,"compact-profile-avatar")}
        <small>PLAYER PROFILE</small>
        <h2>${escapeHTML(player.nickname||player.name||"นักเตะ")}</h2>
        <dl><div><dt>รุ่น</dt><dd>${escapeHTML(player.group||"—")}</dd></div><div><dt>ตำแหน่ง</dt><dd>${escapeHTML(player.position||"—")}</dd></div></dl>
        <section><h3>PROFILE RADAR</h3><div class="compact-profile-radar"><svg viewBox="0 0 200 188" role="img" aria-label="กราฟคะแนนฝึกซ้อม">${radarGrid}${radarAxes}${radarValue?`<polygon class="player-report-radar-value" points="${radarValue}"></polygon>`:""}</svg></div></section>
        <div class="compact-profile-averages"><div><small>SCORE AVG</small><strong>${average===null?"—":average.toFixed(1)}<i>/10</i></strong></div><div><small>RECORDED</small><strong>${scores.length}<i>ครั้ง</i></strong></div></div>
      </aside>
      <div class="compact-profile-main">
        <header class="compact-profile-header"><span class="compact-profile-academy-mark player-photo" ${academyLogoPath?`data-player-photo-path="${escapeHTML(academyLogoPath)}"`:""} data-player-photo-initial="${escapeHTML(academyInitial)}">${academyLogoPath?"":escapeHTML(academyInitial)}</span><div><small>TRAINING SCORE · ${escapeHTML(reportCode)}</small><h2>${escapeHTML(academyName)}</h2><p>คะแนนฝึกซ้อมและโปรไฟล์ทักษะนักเตะ</p></div><div><small>ISSUED</small><strong>${escapeHTML(formatDate(todayISO()))}</strong></div></header>
        <section class="score-profile-kpis"><div><small>คะแนนล่าสุด</small><strong>${average===null?"—":average.toFixed(1)}</strong><span>/10</span></div><div><small>รายการประเมิน</small><strong>${scores.length}</strong><span>ครั้ง</span></div><div><small>ครั้งล่าสุด</small><strong>${latest?escapeHTML(formatDate(latest.date,{day:"numeric",month:"short"})):"—"}</strong></div></section>
        <section class="score-profile-section"><div class="wellness-preview-section-heading"><h3>คะแนนฝึกซ้อมรายด้าน</h3><span>SCALE 1–10</span></div><div class="score-profile-table-heading"><span>ITEM</span><strong>${escapeHTML(previous?formatDate(previous.date,{day:"numeric",month:"short"}):"ก่อนหน้า")}</strong><i>SCALE 1–10</i><strong>CURRENT</strong><em>CHANGE</em></div><div class="score-profile-table">${rows||`<p class="compact-profile-empty">ยังไม่มีข้อมูลคะแนน</p>`}</div></section>
        <section class="score-profile-insight"><h3>KEY TAKEAWAYS</h3><p>จุดเด่น: ${escapeHTML(topLabels)}</p><p>ข้อแนะนำ: ใช้ 2–3 หัวข้อที่มีค่าต่ำกว่าเป็นเป้าหมายฝึกในรอบถัดไป</p></section>
      </div>
    </article>
    <footer class="report-center-report-actions"><span>รายงานสร้างจากคะแนนฝึกซ้อมที่บันทึกไว้</span><button type="button" class="button button-primary" data-action="report-center-print">ดาวน์โหลด PDF</button></footer>
  </div>`;
}

function buildMatchProfileReportPreview() {
  const player=data.players.find((item)=>String(item.id)==String(selectedPlayerProfileId));
  if(!player)return "";
  const matches=[...data.matches].filter((item)=>Array.isArray(item.players)&&item.players.some((id)=>String(id)==String(player.id)))
    .sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
  const lineups=[...data.lineups].filter((item)=>(item.playerStats||[]).some((stat)=>String(stat.playerId)==String(player.id)))
    .sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
  const stats=lineups.map((item)=>{
    const stat=(item.playerStats||[]).find((entry)=>String(entry.playerId)==String(player.id))||{};
    return {date:item.date,name:item.matchName||item.name||"แมตช์",opponent:item.opponent||"—",minutes:Number(stat.minutes||0),goals:Number(stat.goals||0),assists:Number(stat.assists||0),rating:Number(stat.rating||0),result:item.result||"—"};
  });
  const matchCount=stats.length||matches.length;
  const goals=stats.reduce((sum,item)=>sum+item.goals,0);
  const assists=stats.reduce((sum,item)=>sum+item.assists,0);
  const minutes=stats.reduce((sum,item)=>sum+item.minutes,0);
  const ratings=stats.map((item)=>item.rating).filter((value)=>value>0);
  const rating=ratings.length?(ratings.reduce((sum,value)=>sum+value,0)/ratings.length).toFixed(1):"—";
  const academyName=data.academy?.name||"อคาเดมีของฉัน";
  const academyInitial=String(academyName).trim().charAt(0).toLocaleUpperCase()||"A";
  const academyLogoPath=String(data.academy?.profilePhotoPath||"");
  const reportCode=`MP-${String(player.id||"").replace(/[^A-Za-z0-9]/g,"").slice(-6).toUpperCase()||"PLAYER"}-${todayISO().replace(/-/g,"").slice(2)}`;
  const rows=stats.map((item)=>`<tr><td>${escapeHTML(formatDate(item.date))}</td><td>${escapeHTML(item.name)}</td><td>${escapeHTML(item.opponent)}</td><td>${item.minutes}</td><td>${item.goals}</td><td>${item.assists}</td><td>${item.rating||"—"}</td><td>${escapeHTML(item.result)}</td></tr>`).join("");
  return `<div class="report-center-report-preview match-profile-preview">
    <button type="button" class="report-center-back" data-action="report-center-preview-back">‹ กลับไปเลือกรายชื่อนักเตะ</button>
    <article class="report-center-print-sheet match-profile-print-sheet compact-player-profile">
      <aside class="compact-profile-sidebar">
        ${renderPlayerAvatar(player,"compact-profile-avatar")}
        <small>PLAYER PROFILE</small>
        <h2>${escapeHTML(player.nickname||player.name||"นักเตะ")}</h2>
        <dl><div><dt>รุ่น</dt><dd>${escapeHTML(player.group||"—")}</dd></div><div><dt>ตำแหน่ง</dt><dd>${escapeHTML(player.position||"—")}</dd></div></dl>
        <section><h3>CAREER SUMMARY</h3><p class="match-profile-sidebar-note">สรุปผลงานจากข้อมูลแมตช์และไลน์อัพที่บันทึกไว้ของนักเตะคนนี้</p></section>
      </aside>
      <div class="compact-profile-main">
        <header class="compact-profile-header"><span class="compact-profile-academy-mark player-photo" ${academyLogoPath?`data-player-photo-path="${escapeHTML(academyLogoPath)}"`:""} data-player-photo-initial="${escapeHTML(academyInitial)}">${academyLogoPath?"":escapeHTML(academyInitial)}</span><div><small>MATCH PROFILE · ${escapeHTML(reportCode)}</small><h2>${escapeHTML(academyName)}</h2><p>โปรไฟล์ผลงานการแข่งขันรายบุคคล</p></div><div><small>ISSUED</small><strong>${escapeHTML(formatDate(todayISO()))}</strong></div></header>
        <section class="match-profile-kpis"><div><small>MATCHES</small><strong>${matchCount}</strong></div><div><small>GOALS</small><strong>${goals}</strong></div><div><small>ASSISTS</small><strong>${assists}</strong></div><div><small>MINUTES</small><strong>${minutes}</strong></div><div><small>RATING</small><strong>${rating}</strong></div></section>
        <section class="match-profile-section"><div class="wellness-preview-section-heading"><h3>ประวัติการแข่งขัน</h3><span>${stats.length} รายการ</span></div><div class="match-profile-table-wrap"><table><thead><tr><th>วันที่</th><th>รายการ</th><th>คู่แข่ง</th><th>นาที</th><th>ประตู</th><th>แอสซิสต์</th><th>เรตติ้ง</th><th>ผล</th></tr></thead><tbody>${rows||`<tr><td colspan="8">ยังไม่มีข้อมูลผลงานการแข่งขัน</td></tr>`}</tbody></table></div></section>
        <section class="match-profile-insight"><h3>KEY TAKEAWAYS</h3><p>ผลงานรวม: ${goals} ประตู · ${assists} แอสซิสต์ · ${minutes} นาที</p><p>เรตติ้งเฉลี่ย: ${rating==="—"?"ยังไม่มีข้อมูล":`${rating}/10`}</p></section>
      </div>
    </article>
    <footer class="report-center-report-actions"><span>รายงานสร้างจากข้อมูลแมตช์และไลน์อัพที่บันทึกไว้</span><button type="button" class="button button-primary" data-action="report-center-print">พิมพ์ / บันทึก PDF</button></footer>
  </div>`;
}

function buildIdpReportPreview() {
  const player=data.players.find((item)=>String(item.id)==String(selectedPlayerProfileId));
  if(!player)return "";
  const records=[...data.developments].filter((item)=>String(item.playerId)==String(player.id))
    .sort((a,b)=>String(a.date||"").localeCompare(String(b.date||"")));
  const categoryRows=IDP_CATEGORIES.map((category)=>{
    const latest=records.filter((item)=>String(item.category||"")==category).slice(-1)[0];
    const rating=Number(latest?.rating);
    return {
      category,
      rating:Number.isFinite(rating)&&rating>0?Math.min(5,rating):null,
      goal:latest?.goal||"",
      note:latest?.note||"",
      date:latest?.date||""
    };
  });
  const rated=categoryRows.filter((item)=>item.rating!==null);
  const average=rated.length?rated.reduce((sum,item)=>sum+item.rating,0)/rated.length:null;
  const academyName=data.academy?.name||"อคาเดมีของฉัน";
  const academyInitial=String(academyName).trim().charAt(0).toLocaleUpperCase()||"A";
  const academyLogoPath=String(data.academy?.profilePhotoPath||"");
  const reportCode=`IDP-${String(player.id||"").replace(/[^A-Za-z0-9]/g,"").slice(-6).toUpperCase()||"PLAYER"}-${todayISO().replace(/-/g,"").slice(2)}`;
  const radarPoints=(radius)=>categoryRows.map((_,index)=>{
    const angle=Math.PI*2*index/categoryRows.length-Math.PI/2;
    return `${(100+Math.cos(angle)*radius).toFixed(1)},${(94+Math.sin(angle)*radius).toFixed(1)}`;
  }).join(" ");
  const radarValue=categoryRows.map((item,index)=>{
    const angle=Math.PI*2*index/categoryRows.length-Math.PI/2;
    const radius=item.rating?item.rating*12:0;
    return `${(100+Math.cos(angle)*radius).toFixed(1)},${(94+Math.sin(angle)*radius).toFixed(1)}`;
  }).join(" ");
  const radarGrid=[12,24,36,48,60].map((radius)=>`<polygon points="${radarPoints(radius)}"></polygon>`).join("");
  const radarAxes=categoryRows.map((_,index)=>{
    const angle=Math.PI*2*index/categoryRows.length-Math.PI/2;
    return `<line x1="100" y1="94" x2="${(100+Math.cos(angle)*60).toFixed(1)}" y2="${(94+Math.sin(angle)*60).toFixed(1)}"></line>`;
  }).join("");
  const rows=categoryRows.map((item)=>`<div class="idp-report-row"><span>${escapeHTML(item.category)}</span><strong>${item.rating===null?"—":`${item.rating}/5`}</strong><i><b style="width:${item.rating===null?0:item.rating*20}%"></b></i><div><strong>${escapeHTML(item.goal||"ยังไม่ได้กำหนดเป้าหมาย")}</strong><small>${escapeHTML(item.note||"ยังไม่มีข้อสังเกต")}</small></div></div>`).join("");
  const top=[...rated].sort((a,b)=>b.rating-a.rating)[0];
  const focus=[...rated].sort((a,b)=>a.rating-b.rating)[0];
  return `<div class="report-center-report-preview idp-report-preview">
    <button type="button" class="report-center-back" data-action="report-center-preview-back">‹ กลับไปเลือกรายชื่อนักเตะ</button>
    <article class="report-center-print-sheet idp-report-print-sheet compact-player-profile">
      <aside class="compact-profile-sidebar">
        ${renderPlayerAvatar(player,"compact-profile-avatar")}
        <small>PLAYER PROFILE</small>
        <h2>${escapeHTML(player.nickname||player.name||"นักเตะ")}</h2>
        <dl><div><dt>รุ่น</dt><dd>${escapeHTML(player.group||"—")}</dd></div><div><dt>ตำแหน่ง</dt><dd>${escapeHTML(player.position||"—")}</dd></div></dl>
        <section><h3>PROFILE RADAR</h3><div class="compact-profile-radar"><svg viewBox="0 0 200 188" role="img" aria-label="กราฟแผนพัฒนา">${radarGrid}${radarAxes}${radarValue?`<polygon class="player-report-radar-value" points="${radarValue}"></polygon>`:""}</svg></div></section>
        <div class="compact-profile-averages"><div><small>IDP AVG</small><strong>${average===null?"—":average.toFixed(1)}<i>/5</i></strong></div><div><small>GOALS</small><strong>${categoryRows.filter((item)=>item.goal).length}<i>หัวข้อ</i></strong></div></div>
      </aside>
      <div class="compact-profile-main">
        <header class="compact-profile-header"><span class="compact-profile-academy-mark player-photo" ${academyLogoPath?`data-player-photo-path="${escapeHTML(academyLogoPath)}"`:""} data-player-photo-initial="${escapeHTML(academyInitial)}">${academyLogoPath?"":escapeHTML(academyInitial)}</span><div><small>INDIVIDUAL DEVELOPMENT PLAN · ${escapeHTML(reportCode)}</small><h2>${escapeHTML(academyName)}</h2><p>แผนพัฒนาและเป้าหมายรายบุคคล</p></div><div><small>ISSUED</small><strong>${escapeHTML(formatDate(todayISO()))}</strong></div></header>
        <section class="idp-report-kpis"><div><small>คะแนนเฉลี่ย</small><strong>${average===null?"—":average.toFixed(1)}</strong><span>/5</span></div><div><small>หัวข้อที่ประเมิน</small><strong>${rated.length}/${categoryRows.length}</strong><span>ด้าน</span></div><div><small>เป้าหมายกำหนด</small><strong>${categoryRows.filter((item)=>item.goal).length}</strong><span>หัวข้อ</span></div></section>
        <section class="idp-report-section"><div class="wellness-preview-section-heading"><h3>แผนพัฒนา 6 ด้าน</h3><span>คะแนนและเป้าหมาย</span></div><div class="idp-report-table-heading"><span>ด้านพัฒนา</span><strong>คะแนน</strong><i>ระดับ 1–5</i><strong>เป้าหมาย / ข้อสังเกต</strong></div><div class="idp-report-table">${rows||`<p class="compact-profile-empty">ยังไม่มีข้อมูล IDP</p>`}</div></section>
        <section class="idp-report-insight"><h3>KEY TAKEAWAYS</h3><p>จุดเด่น: ${escapeHTML(top?top.category:"ยังไม่มีข้อมูล")}${top?` · ${top.rating}/5`:""}</p><p>ควรเน้นพัฒนา: ${escapeHTML(focus?focus.category:"ยังไม่มีข้อมูล")}${focus?` · ${focus.rating}/5`:""}</p></section>
      </div>
    </article>
    <footer class="report-center-report-actions"><span>รายงานสร้างจากแผนพัฒนาและเป้าหมายที่บันทึกไว้</span><button type="button" class="button button-primary" data-action="report-center-print">พิมพ์ / บันทึก PDF</button></footer>
  </div>`;
}

function buildPlayerProgressReportPreview() {
  const reportHtml = renderPlayerProgressReport();
  const articleIndex = reportHtml.indexOf('<article class="player-progress-report');
  const articleHtml = articleIndex >= 0 ? reportHtml.slice(articleIndex) : reportHtml;
  return `<div class="report-center-report-preview player-progress-report-preview">
    <button type="button" class="report-center-back" data-action="report-center-preview-back">‹ กลับไปเลือกนักเตะ</button>
    <div class="report-center-print-sheet player-progress-print-sheet">${articleHtml}</div>
    <footer class="report-center-report-actions"><span>รายงานนี้สร้างจากข้อมูลทักษะ วัดใจ และสถิติแมตช์ของนักเตะ</span><button type="button" class="button button-primary" data-action="report-center-print">ดาวน์โหลด PDF</button></footer>
  </div>`;
}

function renderReportCenterPlayerPicker() {
  const route = reportCenterPendingRoute;
  const title = route === "playerProgressReport"
    ? "สรุปพัฒนาการนักเตะ"
    : route === "scoreProfileReport"
      ? "คะแนนฝึกซ้อม · โปรไฟล์ทักษะ"
      : route === "idpReport"
        ? "แผนพัฒนา IDP · เป้าหมาย"
        : route === "matchProfileReport"
          ? "โปรไฟล์ผลงานการแข่งขัน"
          : "เลือกนักเตะ";
  const activePlayers = data.players.filter((player) => !["พักซ้อม", "ย้ายอคาเดมี", "จบหลักสูตร"].includes(player.status));
  const branchPlayers = activePlayers.filter((player) => !reportCenterBranch || reportCenterBranchKey(player) === reportCenterBranch);
  const groups = [...new Set(branchPlayers.map((player) => String(player.group || "").trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "th"));
  const players = branchPlayers.filter((player) => !reportCenterGroup || String(player.group || "").trim() === reportCenterGroup)
    .sort((a, b) => String(a.nickname || a.name || "")
    .localeCompare(String(b.nickname || b.name || ""), "th"));
  const branchOptions = [...new Set(activePlayers.map(reportCenterBranchKey).filter(Boolean))]
    .map((key) => ({ key, label: reportCenterBranchLabel(key), count: activePlayers.filter((player) => reportCenterBranchKey(player) === key).length }));
  const branchChips = `<button type="button" class="${!reportCenterBranch ? "is-selected" : ""}" data-action="report-center-branch" data-branch="">${escapeHTML("ทั้งหมด")} <i>${activePlayers.length}</i></button>${branchOptions.map((branch) => `<button type="button" class="${reportCenterBranch === branch.key ? "is-selected" : ""}" data-action="report-center-branch" data-branch="${escapeHTML(branch.key)}">${escapeHTML(branch.label)} <i>${branch.count}</i></button>`).join("")}`;
  const groupChips = `<button type="button" class="${!reportCenterGroup ? "is-selected" : ""}" data-action="report-center-group" data-group="">ทั้งหมด <i>${branchPlayers.length}</i></button>${groups.map((group) => `<button type="button" class="${reportCenterGroup === group ? "is-selected" : ""}" data-action="report-center-group" data-group="${escapeHTML(group)}">${escapeHTML(group)} <i>${branchPlayers.filter((player) => String(player.group || "").trim() === group).length}</i></button>`).join("")}`;
  return `<div class="report-center-player-picker">
    <button type="button" class="report-center-back" data-action="report-center-back">‹ กลับศูนย์รวมรายงาน</button>
    <div class="report-center-player-heading"><span class="report-center-player-heading-icon" aria-hidden="true">♟</span><div><strong>${escapeHTML(title)}</strong><small>เลือกนักเตะเพื่อสร้างรายงาน</small></div></div>
    <section class="report-center-player-scope">
      <div class="report-center-player-filter-row"><span aria-hidden="true">⌖</span><strong>สนาม</strong><div class="report-center-player-chips">${branchChips}</div></div>
      <div class="report-center-player-filter-row"><span aria-hidden="true">♟</span><strong>รุ่น</strong><div class="report-center-player-chips">${groupChips}</div></div>
    </section>
    <div class="report-center-player-list">${players.map((player) => `<button type="button" class="report-center-player-row" data-action="report-center-select-player" data-player-id="${escapeHTML(player.id)}">
      <span class="report-center-player-check" aria-hidden="true"></span>
      ${renderPlayerAvatar(player, "report-center-player-avatar")}<span class="report-center-player-copy"><strong>${escapeHTML(player.nickname || player.name || "ไม่ระบุชื่อ")}</strong><small>${escapeHTML(player.group || "ไม่ระบุรุ่น")}</small></span><span class="report-center-player-open" aria-hidden="true">สร้างรายงาน <i>›</i></span>
    </button>`).join("") || `<div class="report-center-empty"><strong>ไม่พบนักเตะในตัวกรองนี้</strong><small>เลือกสนามหรือรุ่นอื่นเพื่อดูรายชื่อนักเตะ</small></div>`}</div>
  </div>`;
}

function renderReportCenterAgeGroupPicker() {
  const activePlayers = data.players.filter((player) => !["พักซ้อม", "ย้ายอคาเดมี", "จบหลักสูตร"].includes(player.status));
  const groups = [...new Set([
    ...activePlayers.map((player) => String(player.group || "").trim()).filter(Boolean),
    ...["U-5","U-6","U-7","U-8","U-9","U-10","U-11","U-12","U-13","U-14","U-15"]
  ])].sort((a, b) => {
    const ai = Number(String(a).match(/\d+/)?.[0] || 999);
    const bi = Number(String(b).match(/\d+/)?.[0] || 999);
    return ai - bi || a.localeCompare(b, "th");
  });
  const cards = groups.map((group) => {
    const players = activePlayers.filter((player) => String(player.group || "").trim() === group);
    const playerIds = new Set(players.map((player) => String(player.id)));
    const withData = players.filter((player) => playerIds.has(String(player.id))
      && (data.attendance?.some((item) => String(item.playerId) === String(player.id))
        || data.wellness?.some((item) => String(item.playerId) === String(player.id))
        || data.scores?.some((item) => String(item.playerId) === String(player.id)))).length;
    const initial = group.replace(/[^0-9]/g, "") || "—";
    return `<button type="button" class="report-center-age-card" data-action="report-center-select-age-group" data-group="${escapeHTML(group)}">
      <span class="report-center-age-badge" aria-hidden="true">${escapeHTML(initial)}</span>
      <span class="report-center-age-copy"><strong>${escapeHTML(group)}</strong><small>${players.length} คน · มีข้อมูล ${withData} คน</small></span>
      <span class="report-center-age-action">สร้างรายงาน <i aria-hidden="true">›</i></span>
    </button>`;
  }).join("");
  return `<div class="report-center-age-picker">
    <button type="button" class="report-center-back" data-action="report-center-back">‹ กลับศูนย์รวมรายงาน</button>
    <div class="report-center-picker-heading"><span class="report-center-picker-kicker">GROUP SUMMARY</span><strong>สรุปผู้เล่นแยกตามรุ่น</strong><small>เลือกรุ่นเพื่อสร้างรายงานสรุปการเข้าเรียนและผลพัฒนาการ</small></div>
    <div class="report-center-age-list">${cards}</div>
  </div>`;
}

function buildAgeGroupSummaryPreview() {
  const group = reportCenterPendingGroup || reportCenterGroup || attendanceTrendGroup || "";
  const activePlayers = data.players.filter((player) => !["พักซ้อม", "ย้ายอคาเดมี", "จบหลักสูตร"].includes(player.status));
  const players = activePlayers.filter((player) => !group || String(player.group || "").trim() === group);
  const playerIds = new Set(players.map((player) => String(player.id)));
  const endDate = todayISO();
  const startDate = shiftISODate(endDate, -89);
  const records = data.attendance.filter((item) =>
    String(item.date || "") >= startDate &&
    String(item.date || "") <= endDate &&
    playerIds.has(String(item.playerId)) &&
    item.status !== "ยังไม่เช็ค");
  const present = records.filter((item) => ["มา", "สาย"].includes(item.status)).length;
  const rate = records.length ? Math.round(present / records.length * 100) : 0;
  const withData = players.filter((player) =>
    data.attendance?.some((item) => String(item.playerId) === String(player.id)) ||
    data.wellness?.some((item) => String(item.playerId) === String(player.id)) ||
    data.scores?.some((item) => String(item.playerId) === String(player.id))).length;
  const academyName = data.academy?.name || "อคาเดมีของฉัน";
  const academyInitial = String(academyName).trim().charAt(0).toLocaleUpperCase() || "A";
  const academyLogoPath = String(data.academy?.profilePhotoPath || "");
  const scoreByPlayer = players.map((player) => {
    const values = data.scores.filter((item) => String(item.playerId) === String(player.id)).flatMap(trainingScoreValues);
    const average = values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
    return { player, average };
  }).filter((item) => item.average !== null).sort((a, b) => b.average - a.average);
  const topPlayer = scoreByPlayer[0];
  const reportCode = `GROUP-${String(group || "ALL").replace(/[^A-Za-z0-9ก-๙]/g,"").toUpperCase()}-${todayISO().replace(/-/g,"").slice(2)}`;
  return `<div class="report-center-report-preview age-group-report-preview">
    <button type="button" class="report-center-back" data-action="report-center-age-group-preview-back">‹ กลับไปเลือกรุ่น</button>
    <article class="report-center-print-sheet age-group-print-sheet">
      <header class="report-center-report-header age-group-report-header">
        <div class="report-center-report-brand"><span class="report-center-academy-crest player-photo" ${academyLogoPath ? `data-player-photo-path="${escapeHTML(academyLogoPath)}"` : ""} data-player-photo-initial="${escapeHTML(academyInitial)}">${academyLogoPath ? "" : escapeHTML(academyInitial)}</span><div><small>GROUP PERFORMANCE REPORT · ${escapeHTML(reportCode)}</small><h2>${escapeHTML(academyName)}</h2><span>สรุปพัฒนาการทั้งรุ่น · ${escapeHTML(group || "ทุกรุ่น")} · ${players.length} คน</span></div></div>
        <div class="age-group-report-rate"><strong>${rate}%</strong><small>เข้าซ้อม 90 วัน</small></div>
      </header>
      <section class="age-group-report-section age-group-ranking">
        <h3><span aria-hidden="true">♛</span> อันดับคะแนนฝึกซ้อม</h3>
        ${topPlayer ? `<div class="age-group-empty-line"><strong>${escapeHTML(topPlayer.player.nickname || topPlayer.player.name || "นักเตะ")}</strong><span>${topPlayer.average.toFixed(1)}/10</span></div>` : `<p>ยังไม่มีคะแนนฝึกซ้อม</p>`}
      </section>
      <section class="age-group-report-section">
        <h3><span aria-hidden="true">⚠</span> จุดที่ต้องพัฒนาสำหรับรุ่น</h3>
        <p>${withData ? "ยังไม่มีข้อมูลเพียงพอสำหรับวินิจฉัยจุดพัฒนาเฉพาะรุ่น" : "ยังไม่มีผลประเมินหรือคะแนนฝึกซ้อมสำหรับรุ่นนี้"}</p>
      </section>
      <section class="age-group-attendance-section">
        <h3><span aria-hidden="true">▧</span> อันดับเข้าซ้อม (90 วัน)</h3>
        ${players.length ? `<div class="age-group-attendance-row"><span>◷ ฝึกซ้อม</span><div class="age-group-attendance-track"><i style="width:${rate}%"></i></div><strong>${rate}%</strong></div>` : `<p>ยังไม่มีนักเตะในรุ่นนี้</p>`}
      </section>
      <footer class="age-group-report-footer"><div><strong>หมายเหตุจากโค้ช</strong><span>—</span></div><div><small>Staff Coach ${escapeHTML(academyName)}</small><span>${escapeHTML(formatDate(todayISO()))}</span></div></footer>
    </article>
    <footer class="report-center-report-actions"><span>รายงานนี้สร้างจากข้อมูลที่บันทึกไว้ในระบบ</span><button type="button" class="button button-primary" data-action="report-center-print">พิมพ์ / บันทึก PDF</button></footer>
  </div>`;
}

function reportCenterBranchKey(player) {
  const value = String(player.branchId || player.branch_id || player.branch || "");
  const branch = data.branches.find((item) => String(item.id) === value || String(item.name) === value);
  return String(branch?.id || branch?.name || value);
}

function reportCenterBranchLabel(key) {
  const branch = data.branches.find((item) => String(item.id) === key || String(item.name) === key);
  return String(branch?.name || key || "ไม่ระบุสนาม");
}

function reportCenterScopedPlayers() {
  return data.players.filter((player) => {
    if (["พักซ้อม", "ย้ายอคาเดมี", "จบหลักสูตร"].includes(player.status)) return false;
    if (reportCenterBranch && reportCenterBranchKey(player) !== reportCenterBranch) return false;
    if (Array.isArray(reportCenterTeamGroups) && !reportCenterTeamGroups.includes(String(player.group || "").trim())) return false;
    return true;
  });
}

function reportCenterTeamGroupLabel() {
  const allGroups = [...new Set(data.players.map((player) => String(player.group || "").trim()).filter(Boolean))];
  const groups = Array.isArray(reportCenterTeamGroups) ? reportCenterTeamGroups : allGroups;
  return groups.length === allGroups.length && allGroups.every((group) => groups.includes(group))
    ? "ทุกรุ่น"
    : groups.join(", ") || "ไม่เลือกรุ่น";
}

function renderTeamOverviewBuilder() {
  const activePlayers = data.players.filter((player) => !["พักซ้อม", "ย้ายอคาเดมี", "จบหลักสูตร"].includes(player.status));
  const branchOptions = [...new Set(activePlayers.map(reportCenterBranchKey).filter(Boolean))]
    .map((key) => ({ key, label: reportCenterBranchLabel(key) }));
  const groupOptions = [...new Set(activePlayers.map((player) => String(player.group || "").trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "th"));
  const selectedGroups = Array.isArray(reportCenterTeamGroups) ? reportCenterTeamGroups : groupOptions;
  const allGroupsSelected = groupOptions.length === selectedGroups.length && groupOptions.every((group) => selectedGroups.includes(group));
  const groups = [
    { title: "ภาพรวมทีม", items: [
      ["roster", "จำนวนนักเตะ", "จำนวนรายชื่อและการแบ่งตามรุ่น", "♟"],
      ["attention", "เรื่องที่ควรติดตาม", "การขาดซ้อม การบาดเจ็บ และการชำระเงิน", "◉"],
      ["groupSummary", "เปรียบเทียบตามรุ่น", "จำนวนสมาชิกและอัตราเข้าซ้อม", "▥"],
      ["branchSummary", "เปรียบเทียบตามสนาม", "แสดงเมื่อมีข้อมูลมากกว่าหนึ่งสนาม", "⌖"],
      ["monthCompare", "เปรียบเทียบ 2 เดือน", "เทียบอัตราเข้าซ้อมกับเดือนก่อน", "↔"]
    ] },
    { title: "การซ้อม", items: [
      ["attendance", "สรุปการเข้าซ้อม", "จำนวนครั้งและอัตราการเข้าร่วม", "✓"],
      ["trend6", "แนวโน้ม 6 เดือน", "อัตราเข้าซ้อมและ RPE เฉลี่ยรายเดือน", "⌁"],
      ["scores", "คะแนนการฝึกซ้อม", "คะแนนเฉลี่ยจากการประเมินโค้ช", "★"],
      ["skills", "ค่าเฉลี่ยทักษะ", "สรุปคะแนนพัฒนาการรายด้าน", "⬡"],
      ["topDevelopment", "Top พัฒนาการ", "3 อันดับที่คะแนนสูงสุด", "↗"],
      ["fitnessTests", "ทดสอบสมรรถภาพ", "ค่าเฉลี่ยและจำนวนรายการทดสอบ", "🏃"],
      ["idp", "แผนพัฒนา IDP", "เป้าหมายและรายการพัฒนาการ", "🎯"],
      ["wellness", "สุขภาพนัก", "ความพร้อมและอาการเจ็บ", "💚"],
      ["rpe", "RPE / Training Load", "RPE เฉลี่ยและภาระการฝึก", "🔥"],
      ["activities", "สรุปกิจกรรม", "ซ้อม / แข่ง / กิจกรรม / วันหยุด", "▦"]
    ] },
    { title: "แข่งขัน", items: [
      ["matchStats", "สถิติการแข่งขัน", "ชนะ-เสมอ-แพ้ · พร้อมสรุปประตู", "⚽"],
      ["topScorer", "ดาวซัลโว", "ผู้ทำประตูสูงสุด", "⚽"]
    ] },
    { title: "การเงิน", items: [
      ["finance", "การเงิน", "🔒 ต้องตั้ง PIN ก่อน", "💰", true],
      ["profitLoss", "กำไร/ขาดทุน + กำไรสุทธิ", "🔒 ต้องตั้ง PIN ก่อน", "▤", true]
    ] }
  ];
  const totalSections = groups.reduce((count, group) => count + group.items.length, 0);
  const selectedSections = Object.values(reportCenterSections).filter(Boolean).length;
  const monthLabel = new Intl.DateTimeFormat("th-TH", { month: "long", year: "numeric" })
    .format(new Date(`${reportCenterMonth}-01T00:00:00`));
  const groupCount = (name) => activePlayers.filter((player) => String(player.group || "").trim() === name).length;
  return `<div class="report-center-builder">
    <button type="button" class="report-center-back" data-action="report-center-back">‹ กลับศูนย์รวมรายงาน</button>
    <div class="report-center-builder-heading"><span class="report-center-builder-icon" aria-hidden="true">▣</span><div><small>TEAM REPORT</small><h2>รายงานภาพรวมทีม</h2><p>กำหนดช่วงเวลา ขอบเขต และหัวข้อก่อนสร้างรายงาน</p></div></div>
    <section class="report-center-builder-block">
      <div class="report-center-builder-block-heading"><span>01</span><div><h3>เลือกรุ่น <small>(เลือกได้หลายรุ่น)</small></h3></div></div>
      <div class="report-center-team-group-chips"><button type="button" data-action="report-center-team-groups-all" class="${allGroupsSelected ? "is-selected" : ""}" aria-pressed="${allGroupsSelected}">ทั้งหมด</button>${groupOptions.map((group) => `<button type="button" data-action="report-center-team-group" data-group="${escapeHTML(group)}" class="${selectedGroups.includes(group) && !allGroupsSelected ? "is-selected" : ""}" aria-pressed="${selectedGroups.includes(group) && !allGroupsSelected}">${escapeHTML(group)} <i>${groupCount(group)}</i></button>`).join("")}</div>
    </section>
    <section class="report-center-builder-block">
      <div class="report-center-builder-block-heading"><span>02</span><div><h3>ช่วงเวลา</h3></div></div>
      <div class="report-center-period-tabs"><button type="button" data-action="report-center-period" data-period="month" class="${reportCenterPeriod === "month" ? "is-selected" : ""}">รายเดือน</button><button type="button" data-action="report-center-period" data-period="all" class="${reportCenterPeriod === "all" ? "is-selected" : ""}">ทั้งหมด</button></div>
      ${reportCenterPeriod === "month" ? `<div class="report-center-month-nav"><button type="button" data-action="report-center-month-step" data-step="-1" aria-label="เดือนก่อนหน้า">‹</button><strong>${escapeHTML(monthLabel)}</strong><button type="button" data-action="report-center-month-step" data-step="1" aria-label="เดือนถัดไป">›</button></div>` : `<p class="report-center-all-period">ตั้งแต่เริ่มบันทึกข้อมูลจนถึงปัจจุบัน</p>`}
    </section>
    <section class="report-center-builder-block report-center-section-picker">
      <div class="report-center-builder-block-heading"><span>03</span><div><h3>หัวข้อในรายงาน</h3><p>เลือกหัวข้อที่ต้องการแสดง <b>· เปิด ${selectedSections} จาก ${totalSections}</b></p></div></div>
      ${groups.map((group) => `<section class="report-center-section-group"><h4>${escapeHTML(group.title)}</h4><div class="report-center-option-grid">${group.items.map(([key, title, description, icon, locked]) => {
        const unavailable = key === "branchSummary" && branchOptions.length < 2;
        const periodUnavailable = ["monthCompare", "trend6"].includes(key) && reportCenterPeriod === "all";
        const disabled = locked || unavailable || periodUnavailable;
        const selected = Boolean(reportCenterSections[key]);
        return `<article class="report-center-builder-option ${selected ? "is-selected" : ""} ${locked ? "is-locked" : ""} ${disabled ? "is-disabled" : ""}"><span class="report-center-option-icon" aria-hidden="true">${icon}</span><span class="report-center-option-copy"><strong>${escapeHTML(title)}</strong><small>${escapeHTML(locked ? description : unavailable ? "ต้องมีข้อมูลอย่างน้อย 2 สนาม" : periodUnavailable ? "ใช้ได้เฉพาะรายเดือน" : description)}</small></span><button type="button" role="switch" aria-label="${escapeHTML(title)}" aria-checked="${selected}" data-action="report-center-section" data-section="${key}" ${disabled ? "disabled" : ""}><i></i></button></article>`;
      }).join("")}</div></section>`).join("")}
    </section>
    <footer class="report-center-builder-footer"><span>สร้างจากข้อมูลที่บันทึกไว้ในระบบ</span><button type="button" class="button button-primary" data-action="report-center-generate">สร้างรายงาน <span aria-hidden="true">→</span></button></footer>
  </div>`;
}

function reportCenterFitnessHistories(player) {
  const catalog = Array.isArray(data.preferences?.fitnessTestCatalog) ? data.preferences.fitnessTestCatalog : [];
  const histories = new Map();
  data.fitnessTests.filter((item) => String(item.playerId) === String(player.id)
    && String(item.test || "").trim()
    && String(item.date || "").trim()
    && String(item.result ?? "").trim() !== ""
    && Number.isFinite(Number(item.result))).forEach((item) => {
    const catalogUnit = catalog.find((test) => test.name === item.test)?.unit || "";
    const unit = String(item.unit || catalogUnit).trim();
    const key = `${item.test}\u001f${unit}`;
    if (!histories.has(key)) histories.set(key, { test: String(item.test), unit, results: [] });
    histories.get(key).results.push(item);
  });
  return [...histories.values()].map((item) => ({
    ...item,
    results: item.results.sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")))
  })).filter((item) => item.results.length >= 2);
}

function renderFitnessDevelopmentBuilder() {
  const activePlayers = data.players.filter((player) => !["พักซ้อม", "ย้ายอคาเดมี", "จบหลักสูตร"].includes(player.status));
  const branchOptions = [...new Set(activePlayers.map(reportCenterBranchKey).filter(Boolean))]
    .map((key) => ({ key, label: reportCenterBranchLabel(key) }));
  const branchScopedPlayers = reportCenterBranch
    ? activePlayers.filter((player) => reportCenterBranchKey(player) === reportCenterBranch)
    : activePlayers;
  const groupOptions = [...new Set(branchScopedPlayers.map((player) => String(player.group || "").trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "th"));
  const scopedPlayers = branchScopedPlayers.filter((player) => !reportCenterGroup || String(player.group || "").trim() === reportCenterGroup);
  const eligiblePlayers = scopedPlayers.filter((player) => reportCenterFitnessHistories(player).length > 0)
    .sort((a, b) => String(a.nickname || a.name || "").localeCompare(String(b.nickname || b.name || ""), "th"));
  const selectedIds = new Set(reportCenterFitnessSelectedPlayerIds.map(String));
  const selectedCount = eligiblePlayers.filter((player) => selectedIds.has(String(player.id))).length;
  const branchCount = (key) => activePlayers.filter((player) => reportCenterBranchKey(player) === key).length;
  const groupCount = (group) => branchScopedPlayers.filter((player) => String(player.group || "").trim() === group).length;
  const playersMarkup = eligiblePlayers.map((player) => {
    const histories = reportCenterFitnessHistories(player);
    const latest = histories.flatMap((history) => history.results.map((item) => ({ ...item, test: history.test, unit: history.unit })))
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))[0];
    const selected = selectedIds.has(String(player.id));
    return `<button type="button" class="report-center-fitness-player ${selected ? "is-selected" : ""}" data-action="report-center-fitness-select-player" data-player-id="${escapeHTML(player.id)}" aria-pressed="${selected}">
      ${renderPlayerAvatar(player, "report-center-fitness-avatar")}<span><strong>${escapeHTML(player.nickname || player.name || "ไม่ระบุชื่อ")}</strong><small>${escapeHTML(player.group || "ไม่ระบุรุ่น")} · เปรียบเทียบได้ ${histories.length} รายการ</small><small>ล่าสุด ${escapeHTML(latest?.test || "ทดสอบ")} · ${escapeHTML(latest?.result ?? "—")} ${escapeHTML(latest?.unit || "")} · ${escapeHTML(formatDate(latest?.date))}</small></span><i aria-hidden="true">${selected ? "✓" : "+"}</i>
    </button>`;
  }).join("");
  const emptyMessage = !activePlayers.length
    ? ["ยังไม่มีรายชื่อนักเตะ", "เพิ่มรายชื่อนักเตะก่อนสร้างรายงาน"]
    : ["ยังไม่มีนักเตะที่มีข้อมูล", "ต้องมีผลทดสอบรายการเดียวกันอย่างน้อย 2 ครั้ง"];
  return `<div class="report-center-fitness-builder">
    <button type="button" class="report-center-back" data-action="report-center-back">‹ เปลี่ยนแบบ</button>
    <div class="report-center-builder-heading"><span class="report-center-builder-icon is-red" aria-hidden="true">◴</span><div><small>FITNESS REPORT</small><h2>พัฒนาการสมรรถภาพ</h2><p>เลือกนักเตะที่มีผลทดสอบย้อนหลังเพื่อเปรียบเทียบ</p></div></div>
    <section class="report-center-builder-block report-center-fitness-scope">
      <div class="report-center-scope-row"><span class="report-center-scope-icon" aria-hidden="true">▦</span><strong>สนาม</strong><div class="report-center-scope-chips"><button type="button" data-action="report-center-branch" data-branch="" class="${!reportCenterBranch ? "is-selected" : ""}">ทั้งหมด <i>${activePlayers.length}</i></button>${branchOptions.map((branch) => `<button type="button" data-action="report-center-branch" data-branch="${escapeHTML(branch.key)}" class="${reportCenterBranch === branch.key ? "is-selected" : ""}">${escapeHTML(branch.label)} <i>${branchCount(branch.key)}</i></button>`).join("")}</div></div>
      <div class="report-center-scope-row"><span class="report-center-scope-icon" aria-hidden="true">♟</span><strong>รุ่น</strong><div class="report-center-scope-chips"><button type="button" data-action="report-center-group" data-group="" class="${!reportCenterGroup ? "is-selected" : ""}">ทั้งหมด <i>${branchScopedPlayers.length}</i></button>${groupOptions.map((group) => `<button type="button" data-action="report-center-group" data-group="${escapeHTML(group)}" class="${reportCenterGroup === group ? "is-selected" : ""}">${escapeHTML(group)} <i>${groupCount(group)}</i></button>`).join("")}</div></div>
    </section>
    ${eligiblePlayers.length ? `<div class="report-center-fitness-roster">${playersMarkup}</div>` : `<div class="report-center-fitness-empty"><span aria-hidden="true">◴</span><strong>${emptyMessage[0]}</strong><small>${emptyMessage[1]}</small></div>`}
    <footer class="report-center-fitness-footer"><span><strong>${scopedPlayers.length} คน</strong> · เลือกแล้ว ${selectedCount} คน<small>${eligiblePlayers.length ? "เลือกนักเตะเพื่อสร้างรายงานเปรียบเทียบ" : "ต้องมีผลทดสอบอย่างน้อย 2 ครั้ง"}</small></span>${selectedCount ? `<button type="button" class="button button-primary" data-action="report-center-fitness-generate">สร้างรายงาน <span aria-hidden="true">→</span></button>` : ""}</footer>
  </div>`;
}

function startFitnessDevelopmentBuilder() {
  reportCenterBuilderRoute = "fitness";
  reportCenterPeriod = "all";
  reportCenterBranch = "";
  reportCenterGroup = "";
  reportCenterFitnessSelectedPlayerIds = [];
  reportCenterPreviewHtml = "";
}

function reportCenterFitnessDirection(testName, unit) {
  if (/(วินาที|นาที|second|minute|^s$|^sec$|^min$)/i.test(String(unit || "").trim())) return "asc";
  if (!String(unit || "").trim() && /(เวลา|วิ่ง|sprint|speed|run)/i.test(testName)) return "asc";
  return "desc";
}

function buildFitnessDevelopmentReportPreview() {
  const playerIds = new Set(reportCenterFitnessSelectedPlayerIds.map(String));
  const players = data.players.filter((player) => playerIds.has(String(player.id)));
  const safe = (value) => escapeHTML(value == null || value === "" ? "—" : String(value));
  const resultsMarkup = players.map((player) => {
    const histories = reportCenterFitnessHistories(player);
    const rows = histories.map((history) => {
      const previous = history.results[history.results.length - 2];
      const latest = history.results[history.results.length - 1];
      const delta = Number(latest.result) - Number(previous.result);
      const better = reportCenterFitnessDirection(history.test, history.unit) === "asc" ? delta < 0 : delta > 0;
      const unchanged = delta === 0;
      const changeLabel = unchanged ? "คงที่" : `${better ? "ดีขึ้น" : "ลดลง"} ${Math.abs(delta).toFixed(2)} ${history.unit}`.trim();
      const trend = history.results.slice(-6).map((item) => `<span><small>${safe(formatDate(item.date))}</small><strong>${safe(item.result)} ${safe(history.unit)}</strong></span>`).join("");
      return `<section class="report-center-report-section"><h3><span>${safe(history.test)}${history.unit ? ` · ${safe(history.unit)}` : ""}</span></h3><div class="report-center-fitness-comparison"><div><small>ครั้งก่อน · ${safe(formatDate(previous.date))}</small><strong>${safe(previous.result)} ${safe(history.unit)}</strong></div><i aria-hidden="true">→</i><div><small>ครั้งล่าสุด · ${safe(formatDate(latest.date))}</small><strong>${safe(latest.result)} ${safe(history.unit)}</strong></div><b class="${unchanged ? "is-even" : better ? "is-better" : "is-worse"}">${safe(changeLabel)}</b></div><div class="report-center-fitness-history">${trend}</div></section>`;
    }).join("");
    return `<article class="report-center-fitness-player-report"><header>${renderPlayerAvatar(player, "report-center-fitness-avatar")}<span><strong>${safe(player.nickname || player.name || "ไม่ระบุชื่อ")}</strong><small>${safe(player.group || "ไม่ระบุรุ่น")} · ${safe(reportCenterBranchLabel(reportCenterBranchKey(player)))}</small></span></header><div class="report-center-report-grid">${rows}</div></article>`;
  }).join("");
  const academyName = data.academy?.name || "อคาเดมีของฉัน";
  const academyInitial = String(academyName).trim().charAt(0).toLocaleUpperCase() || "A";
  const academyLogoPath = String(data.academy?.profilePhotoPath || "");
  const issueDate = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", year: "2-digit" }).format(new Date());
  return `<div class="report-center-report-preview">
    <button type="button" class="report-center-back" data-action="report-center-preview-back">‹ กลับไปแก้ไข</button>
    <article class="report-center-print-sheet">
      <header class="report-center-report-header"><div class="report-center-report-brand"><span class="report-center-academy-crest player-photo" ${academyLogoPath ? `data-player-photo-path="${safe(academyLogoPath)}"` : ""} data-player-photo-initial="${safe(academyInitial)}">${safe(academyInitial)}</span><div><small>FITNESS REPORT · พัฒนาการสมรรถภาพ</small><h2>${safe(academyName)}</h2><span>${players.length} นักเตะ · ${safe(reportCenterBranch ? reportCenterBranchLabel(reportCenterBranch) : "ทุกสนาม")} · ${safe(reportCenterGroup || "ทุกรุ่น")}</span></div></div><div class="report-center-report-issued"><small>ISSUED</small><strong>${safe(issueDate)}</strong></div></header>
      <div class="report-center-report-grid">${resultsMarkup || `<p class="report-center-report-empty">ยังไม่มีนักเตะที่เลือก</p>`}</div>
    </article>
    <footer class="report-center-report-actions"><span>เปรียบเทียบจากผลทดสอบรายการเดียวกัน</span><button type="button" class="button button-primary" data-action="report-center-print">พิมพ์ / บันทึก PDF</button></footer>
  </div>`;
}

function renderScheduleReportBuilder() {
  const activePlayers = data.players.filter((player) => !["พักซ้อม", "ย้ายอคาเดมี", "จบหลักสูตร"].includes(player.status));
  const branchOptions = [...new Set(activePlayers.map(reportCenterBranchKey).filter(Boolean))]
    .map((key) => ({ key, label: reportCenterBranchLabel(key), count: activePlayers.filter((player) => reportCenterBranchKey(player) === key).length }));
  const branchScopedPlayers = reportCenterBranch
    ? activePlayers.filter((player) => reportCenterBranchKey(player) === reportCenterBranch)
    : activePlayers;
  const groups = [...new Set(branchScopedPlayers.map((player) => String(player.group || "").trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "th"));
  const monthLabel = new Intl.DateTimeFormat("th-TH", { month: "long", year: "numeric" })
    .format(new Date(`${String(reportCenterScheduleAnchor).slice(0, 7)}-01T00:00:00`));
  const weekAnchor = new Date(`${reportCenterScheduleAnchor}T00:00:00`);
  weekAnchor.setDate(weekAnchor.getDate() - weekAnchor.getDay());
  const weekStart = `${weekAnchor.getFullYear()}-${String(weekAnchor.getMonth() + 1).padStart(2, "0")}-${String(weekAnchor.getDate()).padStart(2, "0")}`;
  const weekEndDate = new Date(weekAnchor);
  weekEndDate.setDate(weekEndDate.getDate() + 6);
  const weekEnd = `${weekEndDate.getFullYear()}-${String(weekEndDate.getMonth() + 1).padStart(2, "0")}-${String(weekEndDate.getDate()).padStart(2, "0")}`;
  const weekLabel = `${formatDate(weekStart, { day: "numeric", month: "short" })} – ${formatDate(weekEnd, { day: "numeric", month: "short", year: "numeric" })}`;
  return `<div class="report-center-builder">
    <button type="button" class="report-center-back" data-action="report-center-back">‹ กลับศูนย์รวมรายงาน</button>
    <div class="report-center-builder-heading"><span class="report-center-builder-icon" aria-hidden="true">▦</span><div><small>SCHEDULE REPORT</small><h2>สร้างตารางฝึกซ้อม</h2><p>เลือกรูปแบบช่วงเวลา ขอบเขต และรุ่นก่อนสร้างรายงาน</p></div></div>
    <section class="report-center-builder-block">
      <div class="report-center-builder-block-heading"><span>01</span><div><h3>ช่วงเวลา</h3><p>เลือกรูปแบบรายงานที่ต้องการ</p></div></div>
      <div class="report-center-period-tabs"><button type="button" data-action="report-center-schedule-mode" data-mode="month" class="${reportCenterScheduleMode === "month" ? "is-selected" : ""}">ทั้งเดือน · ปฏิทิน</button><button type="button" data-action="report-center-schedule-mode" data-mode="week" class="${reportCenterScheduleMode === "week" ? "is-selected" : ""}">รายสัปดาห์ · รายละเอียด</button></div>
      <div class="report-center-month-nav"><button type="button" data-action="report-center-schedule-step" data-step="-1" aria-label="ช่วงก่อนหน้า">‹</button><strong>${escapeHTML(reportCenterScheduleMode === "month" ? monthLabel : weekLabel)}</strong><button type="button" data-action="report-center-schedule-step" data-step="1" aria-label="ช่วงถัดไป">›</button></div>
    </section>
    <section class="report-center-builder-block">
      <div class="report-center-builder-block-heading"><span>02</span><div><h3>ขอบเขตข้อมูล</h3><p>เลือกสนามและรุ่นที่ต้องการแสดง</p></div></div>
      <div class="report-center-scope-row"><span class="report-center-scope-icon" aria-hidden="true">⌖</span><strong>สนาม</strong><div class="report-center-scope-chips"><button type="button" data-action="report-center-schedule-branch" data-branch="" class="${!reportCenterBranch ? "is-selected" : ""}">ทั้งหมด <i>${activePlayers.length}</i></button>${branchOptions.map((branch) => `<button type="button" data-action="report-center-schedule-branch" data-branch="${escapeHTML(branch.key)}" class="${reportCenterBranch === branch.key ? "is-selected" : ""}">${escapeHTML(branch.label)} <i>${branch.count}</i></button>`).join("")}</div></div>
      <div class="report-center-scope-row"><span class="report-center-scope-icon" aria-hidden="true">♟</span><strong>รุ่น</strong><div class="report-center-scope-chips"><button type="button" data-action="report-center-schedule-group" data-group="" class="${!reportCenterGroup ? "is-selected" : ""}">ทุกรุ่น <i>${branchScopedPlayers.length}</i></button>${groups.map((group) => `<button type="button" data-action="report-center-schedule-group" data-group="${escapeHTML(group)}" class="${reportCenterGroup === group ? "is-selected" : ""}">${escapeHTML(group)} <i>${branchScopedPlayers.filter((player) => String(player.group || "").trim() === group).length}</i></button>`).join("")}</div></div>
    </section>
    <section class="report-center-builder-block">
      <div class="report-center-builder-block-heading"><span>03</span><div><h3>ข้อความพิเศษ</h3><p>เพิ่มข้อความหรือหมายเหตุให้แสดงในรายงาน</p></div></div>
      <div class="report-center-schedule-options">
        <div class="report-center-schedule-option"><div><strong>แสดงโค้ชประจำรายการ</strong><small>แสดงชื่อโค้ชหรือผู้ดูแลที่บันทึกไว้</small></div><button type="button" role="switch" aria-label="แสดงโค้ชประจำรายการ" aria-checked="${reportCenterScheduleShowCoaches}" data-action="report-center-schedule-toggle-coaches"><i></i></button></div>
        <div class="report-center-schedule-option"><div><strong>แสดงรายละเอียดแต่ละรายการ</strong><small>แสดงหมายเหตุ ประเภท และข้อมูลเพิ่มเติมของกิจกรรม</small></div><button type="button" role="switch" aria-label="แสดงรายละเอียดแต่ละรายการ" aria-checked="${reportCenterScheduleShowDetails}" data-action="report-center-schedule-toggle-details"><i></i></button></div>
        <label class="field"><span>ข้อความเพิ่มเติม <small>· ไม่บังคับ</small></span><textarea data-action="report-center-schedule-note" maxlength="500" placeholder="เช่น ขอให้นักเตะมาถอนก่อนซ้อม 15 นาที">${escapeHTML(reportCenterScheduleNote)}</textarea></label>
      </div>
    </section>
    <footer class="report-center-builder-footer"><span>สร้างจากตารางที่บันทึกไว้ในระบบ</span><button type="button" class="button button-primary" data-action="report-center-schedule-generate">สร้างตารางฝึกซ้อม <span aria-hidden="true">→</span></button></footer>
  </div>`;
}

function buildScheduleReportPreview() {
  const month = String(reportCenterScheduleAnchor).slice(0, 7);
  const monthDate = new Date(`${month}-01T00:00:00`);
  let startDate;
  let endDate;
  if (reportCenterScheduleMode === "month") {
    startDate = `${month}-01`;
    endDate = `${month}-${String(new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0).getDate()).padStart(2, "0")}`;
  } else {
    const anchor = new Date(`${reportCenterScheduleAnchor}T00:00:00`);
    anchor.setDate(anchor.getDate() - anchor.getDay());
    startDate = `${anchor.getFullYear()}-${String(anchor.getMonth() + 1).padStart(2, "0")}-${String(anchor.getDate()).padStart(2, "0")}`;
    anchor.setDate(anchor.getDate() + 6);
    endDate = `${anchor.getFullYear()}-${String(anchor.getMonth() + 1).padStart(2, "0")}-${String(anchor.getDate()).padStart(2, "0")}`;
  }
  const items = data.schedule.filter((item) => {
    if (String(item.date || "") < startDate || String(item.date || "") > endDate) return false;
    if (reportCenterGroup && String(item.group || "") !== reportCenterGroup) return false;
    if (reportCenterBranch) {
      const branch = String(item.branchId || item.branch || "");
      if (branch && branch !== reportCenterBranch) return false;
    }
    return true;
  }).sort((a, b) => `${a.date} ${a.time || ""}`.localeCompare(`${b.date} ${b.time || ""}`));
  const academyName = data.academy?.name || "อคาเดมีของฉัน";
  const academyInitial = String(academyName).trim().charAt(0).toLocaleUpperCase() || "A";
  const academyLogoPath = String(data.academy?.profilePhotoPath || "");
  const periodLabel = reportCenterScheduleMode === "month"
    ? new Intl.DateTimeFormat("th-TH", { month: "long", year: "numeric" }).format(monthDate)
    : `${formatDate(startDate, { day: "numeric", month: "short" })} – ${formatDate(endDate, { day: "numeric", month: "short", year: "numeric" })}`;
  const coachName = (item) => {
    const coachId = String(item.coachId || item.coach_id || item.coach || "");
    if (!coachId) return "";
    const coach = (data.coaches || []).find((entry) => String(entry.id) === coachId);
    return coach ? String(coach.nickname || coach.name || "โค้ช") : coachId;
  };
  const rows = items.map((item) => {
    const detail = reportCenterScheduleShowDetails && item.note ? `<small>${escapeHTML(item.note)}</small>` : "";
    const coach = reportCenterScheduleShowCoaches ? `<td>${escapeHTML(coachName(item) || "—")}</td>` : "";
    return `<tr><td>${escapeHTML(formatDate(item.date))}<small>${escapeHTML(item.time || "")}</small></td><td><strong>${escapeHTML(item.title || "กิจกรรม")}</strong>${detail}</td><td>${escapeHTML(item.type || "ซ้อม")}</td><td>${escapeHTML(item.group || "ทุกรุ่น")}</td><td>${escapeHTML(branchName(item.branch) === "—" ? item.location || "ไม่ระบุสนาม" : branchName(item.branch))}</td>${coach}</tr>`;
  }).join("");
  const coachHeader = reportCenterScheduleShowCoaches ? "<th>โค้ช</th>" : "";
  return `<div class="report-center-report-preview">
    <button type="button" class="report-center-back" data-action="report-center-preview-back">‹ กลับไปแก้ไข</button>
    <article class="report-center-print-sheet">
      <header class="report-center-report-header"><div class="report-center-report-brand"><span class="report-center-academy-crest player-photo" ${academyLogoPath ? `data-player-photo-path="${escapeHTML(academyLogoPath)}"` : ""} data-player-photo-initial="${escapeHTML(academyInitial)}">${escapeHTML(academyInitial)}</span><div><small>SCHEDULE REPORT · ตารางฝึกซ้อม</small><h2>${escapeHTML(academyName)}</h2><span>${escapeHTML(periodLabel)} · ${escapeHTML(reportCenterBranch ? reportCenterBranchLabel(reportCenterBranch) : "ทุกสนาม")} · ${escapeHTML(reportCenterGroup || "ทุกรุ่น")}</span></div></div><div class="report-center-report-issued"><small>ISSUED</small><strong>${escapeHTML(formatDate(todayISO()))}</strong></div></header>
      ${reportCenterScheduleNote ? `<div class="report-center-report-overview-line"><strong>ข้อความพิเศษ</strong><span>${escapeHTML(reportCenterScheduleNote)}</span></div>` : ""}
      ${items.length ? `<div class="report-center-report-section"><h3><span>รายการฝึกซ้อมและกิจกรรม</span><small>${items.length} รายการ</small></h3><div class="table-wrap"><table class="report-center-schedule-table"><thead><tr><th>วันและเวลา</th><th>กิจกรรม</th><th>ประเภท</th><th>รุ่น</th><th>สนาม</th>${coachHeader}</tr></thead><tbody>${rows}</tbody></table></div></div>` : `<div class="report-center-empty"><strong>ไม่มีตารางในช่วงที่เลือก</strong><small>กลับไปเลือกช่วงเวลาหรือขอบเขตอื่น</small></div>`}
      <footer class="report-center-report-footer"><div><strong>หมายเหตุจากโค้ช</strong><span>—</span></div><div class="report-center-report-sign"><small>ผู้จัดทำ / ผู้จัดการอคาเดมี</small><strong>${escapeHTML(data.academy?.manager || "ผู้จัดการอคาเดมี")}</strong><span>${escapeHTML(academyName)}</span></div></footer>
    </article>
    <footer class="report-center-report-actions"><span>รายงานนี้สร้างจากข้อมูลตารางฝึกซ้อมที่บันทึกไว้</span><button type="button" class="button button-primary" data-action="report-center-print">พิมพ์ / บันทึก PDF</button></footer>
  </div>`;
}

function startScheduleReportBuilder() {
  reportCenterBuilderRoute = "schedule";
  reportCenterScheduleMode = "month";
  reportCenterScheduleAnchor = todayISO();
  reportCenterBranch = "";
  reportCenterGroup = "";
  reportCenterScheduleNote = "";
  reportCenterScheduleShowCoaches = true;
  reportCenterScheduleShowDetails = true;
  reportCenterPreviewHtml = "";
}

function startTeamAnalysisBuilder() {
  reportCenterBuilderRoute="teamAnalysis";
  reportCenterMonth=todayISO().slice(0,7);
  reportCenterBranch="";
  reportCenterGroup="";
  reportCenterPreviewHtml="";
}

function renderTeamAnalysisBuilder() {
  const activePlayers=data.players.filter((player)=>!["พักซ้อม","ย้ายอคาเดมี","จบหลักสูตร"].includes(player.status));
  const branchOptions=[...new Set(activePlayers.map(reportCenterBranchKey).filter(Boolean))]
    .map((key)=>({key,label:reportCenterBranchLabel(key),count:activePlayers.filter((player)=>reportCenterBranchKey(player)===key).length}));
  const branchPlayers=reportCenterBranch
    ?activePlayers.filter((player)=>reportCenterBranchKey(player)===reportCenterBranch)
    :activePlayers;
  const groups=[...new Set(branchPlayers.map((player)=>String(player.group||"").trim()).filter(Boolean))]
    .sort((a,b)=>a.localeCompare(b,"th"));
  const monthLabel=new Intl.DateTimeFormat("th-TH",{month:"long",year:"numeric"})
    .format(new Date(`${reportCenterMonth}-01T00:00:00`));
  return `<div class="team-analysis-builder">
    <button type="button" class="report-center-back" data-action="report-center-back">‹ กลับศูนย์รวมรายงาน</button>
    <div class="team-analysis-heading"><span aria-hidden="true">♧</span><div><small>TEAM ANALYSIS REPORT</small><h2>วิเคราะห์ฟอร์ม / การเล่นของทีม</h2><p>เลือกช่วงเวลา สนาม และรุ่นก่อนสร้างรายงาน</p></div></div>
    <section class="team-analysis-block">
      <div class="report-center-scope-row"><span class="report-center-scope-icon" aria-hidden="true">⌖</span><strong>สนาม</strong><div class="report-center-scope-chips"><button type="button" data-action="report-center-branch" data-branch="" class="${!reportCenterBranch?"is-selected":""}">ทุกสนาม <i>${activePlayers.length}</i></button>${branchOptions.map((branch)=>`<button type="button" data-action="report-center-branch" data-branch="${escapeHTML(branch.key)}" class="${reportCenterBranch===branch.key?"is-selected":""}">${escapeHTML(branch.label)} <i>${branch.count}</i></button>`).join("")}</div></div>
      <div class="report-center-scope-row"><span class="report-center-scope-icon" aria-hidden="true">♟</span><strong>รุ่น</strong><div class="report-center-scope-chips"><button type="button" data-action="report-center-group" data-group="" class="${!reportCenterGroup?"is-selected":""}">ทุกรุ่น <i>${branchPlayers.length}</i></button>${groups.map((group)=>`<button type="button" data-action="report-center-group" data-group="${escapeHTML(group)}" class="${reportCenterGroup===group?"is-selected":""}">${escapeHTML(group)} <i>${branchPlayers.filter((player)=>String(player.group||"").trim()==group).length}</i></button>`).join("")}</div></div>
    </section>
    <section class="team-analysis-month"><button type="button" data-action="report-center-month-step" data-step="-1" aria-label="เดือนก่อนหน้า">‹</button><strong>${escapeHTML(monthLabel)}</strong><button type="button" data-action="report-center-month-step" data-step="1" aria-label="เดือนถัดไป">›</button></section>
    <footer class="team-analysis-footer"><span>สร้างจากข้อมูลแมตช์ที่บันทึกไว้</span><button type="button" class="button button-primary" data-action="report-center-analysis-generate">สร้างรายงาน <i>›</i></button></footer>
  </div>`;
}

function buildTeamAnalysisPreview() {
  const monthStart=`${reportCenterMonth}-01`;
  const monthDate=new Date(`${reportCenterMonth}-01T00:00:00`);
  const monthEnd=`${reportCenterMonth}-${String(new Date(monthDate.getFullYear(),monthDate.getMonth()+1,0).getDate()).padStart(2,"0")}`;
  const matches=data.matches.filter((item)=>{
    if(String(item.date||"")<monthStart||String(item.date||"")>monthEnd)return false;
    if(reportCenterGroup&&String(item.group||"")!==reportCenterGroup)return false;
    if(reportCenterBranch){
      const branch=String(item.branchId||item.branch||"");
      if(branch&&branch!==reportCenterBranch)return false;
    }
    return true;
  }).sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
  const wins=matches.filter((item)=>item.result==="ชนะ").length;
  const draws=matches.filter((item)=>item.result==="เสมอ").length;
  const losses=matches.filter((item)=>item.result==="แพ้").length;
  const goals=matches.reduce((sum,item)=>sum+Number(item.homeScore||0),0);
  const conceded=matches.reduce((sum,item)=>sum+Number(item.awayScore||0),0);
  const winRate=matches.length?Math.round(wins/matches.length*100):0;
  const academyName=data.academy?.name||"อคาเดมีของฉัน";
  const academyInitial=String(academyName).trim().charAt(0).toLocaleUpperCase()||"A";
  const academyLogoPath=String(data.academy?.profilePhotoPath||"");
  const scopeLabel=[reportCenterBranch?reportCenterBranchLabel(reportCenterBranch):"ทุกสนาม",reportCenterGroup||"ทุกรุ่น"].join(" · ");
  const periodLabel=new Intl.DateTimeFormat("th-TH",{month:"long",year:"numeric"}).format(monthDate);
  const rows=matches.map((item)=>`<tr><td>${escapeHTML(formatDate(item.date))}</td><td>${escapeHTML(item.name||item.opponent||"แมตช์")}</td><td>${escapeHTML(item.opponent||"—")}</td><td>${escapeHTML(item.homeScore!==""&&item.homeScore!==undefined&&item.awayScore!==""&&item.awayScore!==undefined?`${item.homeScore}-${item.awayScore}`:"—")}</td><td>${escapeHTML(item.result||"—")}</td></tr>`).join("");
  return `<div class="report-center-report-preview team-analysis-preview">
    <button type="button" class="report-center-back" data-action="report-center-preview-back">‹ กลับไปแก้ไขรายงาน</button>
    <article class="report-center-print-sheet team-analysis-print-sheet">
      <header class="team-analysis-header"><div class="team-analysis-brand"><span class="team-analysis-logo player-photo" ${academyLogoPath?`data-player-photo-path="${escapeHTML(academyLogoPath)}"`:""} data-player-photo-initial="${escapeHTML(academyInitial)}">${academyLogoPath?"":escapeHTML(academyInitial)}</span><div><small>TEAM ANALYSIS REPORT</small><h2>${escapeHTML(academyName)}</h2><p>${escapeHTML(periodLabel)} · ${escapeHTML(scopeLabel)}</p></div></div><div class="team-analysis-issued"><small>ISSUED</small><strong>${escapeHTML(formatDate(todayISO()))}</strong></div></header>
      <div class="team-analysis-kpis"><div><small>แมตช์</small><strong>${matches.length}</strong></div><div><small>ชนะ-เสมอ-แพ้</small><strong>${wins}-${draws}-${losses}</strong></div><div><small>อัตราชนะ</small><strong>${winRate}%</strong></div><div><small>ประตูได้-เสีย</small><strong>${goals}-${conceded}</strong></div></div>
      <section class="team-analysis-form"><div><h3>ฟอร์มทีม</h3><span>${matches.length?`${wins} ชนะ · ${draws} เสมอ · ${losses} แพ้`:"ยังไม่มีข้อมูลแมตช์"}</span></div><div class="team-analysis-form-bar"><i style="width:${matches.length?wins/matches.length*100:0}%"></i><i style="width:${matches.length?draws/matches.length*100:0}%"></i><i style="width:${matches.length?losses/matches.length*100:0}%"></i></div></section>
      <section class="team-analysis-table"><div class="team-analysis-section-heading"><h3>ประวัติการแข่งขัน</h3><span>${matches.length} รายการ</span></div><div class="team-analysis-table-wrap"><table><thead><tr><th>วันที่</th><th>รายการ</th><th>คู่แข่ง</th><th>สกอร์</th><th>ผล</th></tr></thead><tbody>${rows||`<tr><td colspan="5">ยังไม่มีแมตช์ในช่วงที่เลือก</td></tr>`}</tbody></table></div></section>
      <section class="team-analysis-insight"><h3>ข้อสรุปโค้ช</h3><p>${matches.length?`ทีมชนะ ${wins} จาก ${matches.length} แมตช์ ยิงได้ ${goals} ประตู และเสีย ${conceded} ประตู ในช่วงที่เลือก`:"ยังไม่มีข้อมูลแมตช์เพียงพอสำหรับวิเคราะห์ฟอร์ม"}</p></section>
      <footer class="team-analysis-footer"><div><small>หมายเหตุโค้ช</small><span>—</span></div><div><small>ผู้จัดทำ</small><strong>${escapeHTML(data.academy?.manager||"ผู้ดูแลอคาเดมี")}</strong><span>${escapeHTML(academyName)}</span></div></footer>
    </article>
    <footer class="report-center-report-actions"><span>รายงานสร้างจากข้อมูลแมตช์ที่บันทึกไว้</span><button type="button" class="button button-primary" data-action="report-center-print">พิมพ์ / บันทึก PDF</button></footer>
  </div>`;
}

function startTeamReportBuilder() {
  reportCenterBuilderRoute = "teamReport";
  reportCenterPeriod = "month";
  reportCenterMonth = todayISO().slice(0, 7);
  reportCenterBranch = "";
  reportCenterGroup = "";
  reportCenterTeamGroups = null;
  reportCenterPreviewHtml = "";
  reportCenterSections = {
    roster: true,
    attention: true,
    groupSummary: true,
    branchSummary: true,
    monthCompare: false,
    attendance: true,
    trend6: true,
    scores: true,
    skills: true,
    topDevelopment: true,
    fitnessTests: true,
    idp: true,
    wellness: true,
    rpe: true,
    activities: true,
    matchStats: true,
    topScorer: true,
    finance: false,
    profitLoss: false
  };
}

function buildTeamOverviewReportPreview() {
  const players = reportCenterScopedPlayers();
  const playerIds = new Set(players.map((player) => String(player.id)));
  const monthly = reportCenterPeriod === "month";
  const month = reportCenterMonth || todayISO().slice(0, 7);
  const monthDate = new Date(`${month}-01T00:00:00`);
  const monthStart = `${month}-01`;
  const monthEnd = `${month}-${String(new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0).getDate()).padStart(2, "0")}`;
  const selectedGroups = Array.isArray(reportCenterTeamGroups) ? new Set(reportCenterTeamGroups) : new Set();
  const scopedRoster = data.players.filter((player) => {
    const group = String(player.group || "").trim();
    if (Array.isArray(reportCenterTeamGroups) && !selectedGroups.has(group)) return false;
    if (!Array.isArray(reportCenterTeamGroups) && reportCenterGroup && group !== reportCenterGroup) return false;
    return !reportCenterBranch || reportCenterBranchKey(player) === reportCenterBranch;
  });
  const restingPlayers = scopedRoster.filter((player) => player.status === "พักซ้อม").length;
  const inPeriod = (item) => !monthly || (String(item.date || "") >= monthStart && String(item.date || "") <= monthEnd);
  const inSelectedScope = (item) => {
    if (!inPeriod(item)) return false;
    if (Array.isArray(reportCenterTeamGroups) && item.group && !selectedGroups.has(String(item.group).trim())) return false;
    const branch = String(item.branchId || item.branch || "");
    if (reportCenterBranch && branch && branch !== reportCenterBranch && branch !== reportCenterBranchLabel(reportCenterBranch)) return false;
    return true;
  };
  const attendance = data.attendance.filter((item) => playerIds.has(String(item.playerId)) && inPeriod(item));
  const scores = data.scores.filter((item) => playerIds.has(String(item.playerId)) && inPeriod(item));
  const developments = data.developments.filter((item) => playerIds.has(String(item.playerId)) && inPeriod(item));
  const wellness = data.wellness.filter((item) => playerIds.has(String(item.playerId)) && inPeriod(item));
  const fitnessTests = data.fitnessTests.filter((item) => playerIds.has(String(item.playerId)) && inPeriod(item));
  const matches = data.matches.filter(inSelectedScope);
  const lineups = data.lineups.filter(inPeriod);
  const activities = data.schedule.filter(inSelectedScope);
  const checkedAttendance = attendance.filter((item) => item.status !== "ยังไม่เช็ค");
  const present = checkedAttendance.filter((item) => ["มา", "สาย"].includes(item.status)).length;
  const rate = checkedAttendance.length ? Math.round(present / checkedAttendance.length * 100) : 0;
  const safe = (value) => escapeHTML(value == null || value === "" ? "—" : String(value));
  const average = (values) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  const bar = (value) => `<span class="report-center-report-bar"><i style="width:${Math.max(0, Math.min(100, Number(value) || 0))}%"></i></span>`;
  const percentage = (value) => value === null ? "—" : `${Math.round(value)}%`;
  const table = (headers, rows) => `<div class="report-center-report-table-wrap"><table class="report-center-report-table"><thead><tr>${headers.map((value) => `<th>${safe(value)}</th>`).join("")}</tr></thead><tbody>${rows.length ? rows.map((row) => `<tr>${row.map((value) => `<td>${safe(value)}</td>`).join("")}</tr>`).join("") : `<tr><td colspan="${headers.length}">ยังไม่มีข้อมูลในช่วงเวลาที่เลือก</td></tr>`}</tbody></table></div>`;
  const sections = [];
  const sectionOrder = ["attention", "groupSummary", "branchSummary", "attendance", "topDevelopment", "wellness", "rpe", "activities", "scores", "fitnessTests", "idp", "monthCompare", "trend6", "skills", "matchStats", "topScorer"];
  const sectionIcons = {
    attention: "⚠️", groupSummary: "🏷️", branchSummary: "🏟️", monthCompare: "↔️",
    attendance: "📅", trend6: "📈", scores: "⭐", skills: "📊", topDevelopment: "🏆",
    fitnessTests: "🏃", idp: "📈", wellness: "💚", rpe: "🔥", activities: "🗓️",
    matchStats: "⚽", topScorer: "🥇", finance: "💰", profitLoss: "🧾"
  };
  const addSection = (key, title, content) => {
    if (reportCenterSections[key]) sections.push({ key, html: `<section class="report-center-report-section report-section-${key}"><h3><span><i aria-hidden="true">${sectionIcons[key] || "•"}</i>${safe(title)}</span></h3>${content}</section>` });
  };
  const absentCount = attendance.filter((item) => ["ขาด", "เจ็บ"].includes(item.status)).length;
  const unpaid = (data.payments || []).filter((item) => playerIds.has(String(item.playerId))
    && !["ชำระแล้ว", "จ่ายแล้ว", "paid"].includes(String(item.status || "").toLowerCase())
    && (!monthly || String(item.dueDate || item.date || "").startsWith(month)));
  const attentionGroups = [...new Set(players.map((player) => String(player.group || "ไม่ระบุรุ่น")))].map((group) => {
    const ids = new Set(players.filter((player) => String(player.group || "ไม่ระบุรุ่น") === group).map((player) => String(player.id)));
    const records = attendance.filter((item) => ids.has(String(item.playerId)));
    const attended = records.filter((item) => ["มา", "สาย"].includes(item.status)).length;
    return { group, rate: records.length ? Math.round(attended / records.length * 100) : null, count: ids.size };
  });
  const needsAttention = attentionGroups.filter((item) => item.rate !== null && item.rate < 80).sort((a, b) => a.rate - b.rate).slice(0, 2);
  const bestGroup = attentionGroups.find((item) => item.rate === 100);
  const attentionRows = [
    ...needsAttention.map((item) => `<div class="report-center-attention-row"><span class="report-center-attention-icon is-alert">↘</span><span><strong>${safe(item.group)} เข้าเรียนน้อย ${item.count} คน</strong><small>อัตราเข้าซ้อม ${item.rate}%</small></span></div>`),
    bestGroup ? `<div class="report-center-attention-row"><span class="report-center-attention-icon is-good">✿</span><span><strong>จุดเด่น: ${safe(bestGroup.group)} เข้าเรียนสูงสุด</strong><small>อัตราเข้าซ้อม 100%</small></span></div>` : ""
  ].filter(Boolean).join("");
  addSection("attention", "เรื่องที่ควรดูแล", `${attentionRows || `<p class="report-center-report-empty">ยังไม่มีประเด็นที่ต้องติดตามเป็นพิเศษ</p>`}<div class="report-center-attention-foot">ขาด/เจ็บ ${absentCount} ครั้ง · พักซ้อม ${restingPlayers} คน${unpaid.length ? ` · ค้างชำระ ${unpaid.length} รายการ` : ""}</div>`);
  const groupRows = [...new Set(players.map((player) => String(player.group || "ไม่ระบุรุ่น")))].sort((a, b) => a.localeCompare(b, "th")).map((group) => {
    const groupPlayers = players.filter((player) => String(player.group || "ไม่ระบุรุ่น") === group);
    const ids = new Set(groupPlayers.map((player) => String(player.id)));
    const records = checkedAttendance.filter((item) => ids.has(String(item.playerId)));
    const attended = records.filter((item) => ["มา", "สาย"].includes(item.status)).length;
    const groupScores = scores.filter((item) => ids.has(String(item.playerId))).flatMap(trainingScoreValues).map(Number).filter((value) => value > 0);
    const groupWellness = wellness.filter((item) => ids.has(String(item.playerId))).map((item) => Number(item.energy)).filter((value) => value > 0);
    const attendanceRate = records.length ? Math.round(attended / records.length * 100) : null;
    const skillAverage = average(groupScores);
    const wellnessAverage = average(groupWellness);
    return `<div class="report-center-group-row"><strong>${safe(group)}</strong><span>${ids.size}</span><b class="${attendanceRate !== null && attendanceRate < 75 ? "is-warning" : ""}">${percentage(attendanceRate)}</b><b class="is-skill">${skillAverage === null ? "—" : skillAverage.toFixed(1)}</b><small>${wellnessAverage === null ? "—" : `${Math.round(wellnessAverage * 20)}%`}</small></div>`;
  }).join("");
  addSection("groupSummary", "แยกตามรุ่น", `<div class="report-center-group-head"><span>รุ่น</span><span>คน</span><span>เข้าเรียน</span><span>ทักษะ</span><span>WELLNESS</span></div><div class="report-center-group-list">${groupRows || `<p class="report-center-report-empty">ยังไม่มีรายชื่อนักเตะ</p>`}</div>`);
  const branchRows = [...new Set(players.map(reportCenterBranchKey).filter(Boolean))].map((key) => {
    const ids = new Set(players.filter((player) => reportCenterBranchKey(player) === key).map((player) => String(player.id)));
    const records = checkedAttendance.filter((item) => ids.has(String(item.playerId)));
    const attended = records.filter((item) => ["มา", "สาย"].includes(item.status)).length;
    const attendanceRate = records.length ? Math.round(attended / records.length * 100) : null;
    return `<div class="report-center-branch-row"><strong>${safe(reportCenterBranchLabel(key))}<small>${ids.size} คน</small></strong>${bar(attendanceRate)}<b class="${attendanceRate !== null && attendanceRate < 75 ? "is-warning" : ""}">${percentage(attendanceRate)}</b></div>`;
  }).join("");
  addSection("branchSummary", "แยกตามสนาม", branchRows || `<p class="report-center-report-empty">ยังไม่มีข้อมูลสนาม</p>`);
  if (reportCenterSections.monthCompare && monthly) {
    const previous = new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1);
    const previousKey = `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, "0")}`;
    const monthRate = (key) => {
      const records = data.attendance.filter((item) => playerIds.has(String(item.playerId)) && item.status !== "ยังไม่เช็ค" && String(item.date || "").startsWith(key));
      const attended = records.filter((item) => ["มา", "สาย"].includes(item.status)).length;
      return records.length ? `${Math.round(attended / records.length * 100)}%` : "—";
    };
    addSection("monthCompare", "เปรียบเทียบ 2 เดือน", `<div class="report-center-report-pair"><div><small>${safe(monthLabelForReport(previousKey))}</small><strong>${monthRate(previousKey)}</strong></div><span>→</span><div><small>${safe(monthLabelForReport(month))}</small><strong>${monthRate(month)}</strong></div></div>`);
  }
  const trainingSessions = activities.filter((item) => ["ซ้อม", "training"].includes(String(item.type || "").toLowerCase())).length;
  addSection("attendance", "สรุปการเข้าซ้อม", `<div class="report-center-attendance-overview"><div><strong>${trainingSessions}</strong><span>ครั้ง · จำนวนครั้งซ้อม</span></div><div><strong>${safe(monthly ? monthLabelForReport(month) : "ทั้งหมด")}</strong><span>ช่วงเวลา</span></div></div><div class="report-center-attendance-detail"><span>อัตราเข้าซ้อม <strong>${rate}%</strong></span><span>มา / สาย <strong>${present}</strong></span><span>บันทึกที่เช็คแล้ว <strong>${checkedAttendance.length}</strong></span></div>`);
  if (reportCenterSections.trend6 && monthly) {
    const trendRows = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(monthDate.getFullYear(), monthDate.getMonth() - 5 + index, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const records = data.attendance.filter((item) => playerIds.has(String(item.playerId)) && item.status !== "ยังไม่เช็ค" && String(item.date || "").startsWith(key));
      const attended = records.filter((item) => ["มา", "สาย"].includes(item.status)).length;
      return {
        label: new Intl.DateTimeFormat("th-TH", { month: "short" }).format(date),
        value: records.length ? Math.round(attended / records.length * 100) : null
      };
    });
    const points = trendRows.map((item, index) => item.value === null ? "" : `${12 + index * 56},${88 - item.value * .68}`).filter(Boolean).join(" ");
    const circles = trendRows.map((item, index) => item.value === null ? "" : `<circle cx="${12 + index * 56}" cy="${88 - item.value * .68}" r="2.7" fill="#123966"/>`).join("");
    const trendMarkup = `<div class="report-center-trend-chart"><div class="report-center-trend-axis"><span>100</span><span>50</span><span>0</span></div><svg viewBox="0 0 300 102" role="img" aria-label="แนวโน้มอัตราเข้าซ้อม 6 เดือน"><path d="M12 20H292M12 54H292M12 88H292" stroke="#edf1f5" stroke-width="1"/>${points ? `<polyline points="${points}" fill="none" stroke="#123966" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` : ""}${circles}</svg></div><div class="report-center-trend-labels">${trendRows.map((item) => `<span>${safe(item.label)}</span>`).join("")}</div>`;
    addSection("trend6", "แนวโน้มย้อนหลัง 6 เดือน", trendMarkup);
  }
  const scoreValues = scores.flatMap(trainingScoreValues).map(Number).filter((value) => Number.isFinite(value) && value > 0);
  const scoreCategoryRows = TRAINING_SCORE_CATEGORIES.map(([key, label]) => {
    const values = scores.map((item) => Number(item[key])).filter((value) => Number.isFinite(value) && value > 0);
    return { label, value: average(values) };
  }).filter((item) => item.value !== null);
  if (!scoreCategoryRows.length) {
    [["skill", "ทักษะฟุตบอล"], ["effort", "ความพยายาม"], ["teamwork", "ทีมเวิร์ก"]].forEach(([key, label]) => {
      const values = scores.map((item) => Number(item[key]) * 2).filter((value) => Number.isFinite(value) && value > 0);
      const value = average(values);
      if (value !== null) scoreCategoryRows.push({ label, value });
    });
  }
  const scoreMarkup = `<div class="report-center-score-summary"><strong>เฉลี่ย ${average(scoreValues)?.toFixed(1) || "—"}<small>/10</small></strong><span>${scores.length} แบบประเมิน · ${monthly ? safe(monthLabelForReport(month)) : "ทั้งหมด"}</span></div>${scoreCategoryRows.map((item) => `<div class="report-center-score-row"><span>${safe(item.label)}</span>${bar(item.value * 10)}<b>${item.value.toFixed(1)}</b></div>`).join("") || `<p class="report-center-report-empty">ยังไม่มีคะแนนฝึกซ้อม</p>`}`;
  addSection("scores", "คะแนนฝึกซ้อม", scoreMarkup);
  const skills = [...new Set(developments.map((item) => String(item.category || item.skill || item.area || "ทักษะทั่วไป")))].map((skill) => {
    const values = developments.filter((item) => String(item.category || item.skill || item.area || "ทักษะทั่วไป") === skill).map((item) => Number(item.rating)).filter((value) => value > 0);
    return { skill, value: average(values) };
  }).filter((item) => item.value !== null).sort((a, b) => b.value - a.value);
  addSection("skills", "ทักษะเฉลี่ย", skills.slice(0, 5).map((item) => `<div class="report-center-score-row"><span>${safe(item.skill)}</span>${bar(item.value * 20)}<b>${item.value.toFixed(1)}/5</b></div>`).join("") || `<p class="report-center-report-empty">ยังไม่มีการประเมินทักษะ</p>`);
  const developmentRows = players.map((player) => {
    const values = developments.filter((item) => String(item.playerId) === String(player.id)).map((item) => Number(item.rating)).filter((value) => value > 0);
    return { player, value: average(values) };
  }).filter((item) => item.value !== null).sort((a, b) => b.value - a.value).slice(0, 3)
    .map((item, index) => `<div class="report-center-leader-row"><span class="report-center-medal">${["🥇", "🥈", "🥉"][index]}</span><strong>${safe(item.player.nickname || item.player.name || "ไม่ระบุชื่อ")}</strong><small>${safe(item.player.group || "ไม่ระบุรุ่น")}</small><b>${item.value.toFixed(1)}</b></div>`);
  addSection("topDevelopment", "Top พัฒนาการ", developmentRows.join("") || `<p class="report-center-report-empty">ยังไม่มีข้อมูลพัฒนาการ</p>`);
  const fitnessGroups = [...new Set(fitnessTests.map((item) => `${item.test || "ทดสอบ"} · ${item.unit || "หน่วยไม่ระบุ"}`))];
  const fitnessRows = fitnessGroups.map((label) => {
    const records = fitnessTests.filter((item) => `${item.test || "ทดสอบ"} · ${item.unit || "หน่วยไม่ระบุ"}` === label);
    const values = records.map((item) => Number(item.result)).filter((value) => Number.isFinite(value) && value > 0);
    return `<div class="report-center-fitness-row"><strong>${safe(label)}</strong><span>${average(values)?.toFixed(1) || "—"}</span><small>${records.length} ผล</small></div>`;
  });
  addSection("fitnessTests", "ทดสอบสมรรถภาพ", fitnessRows.join("") || `<p class="report-center-report-empty">ยังไม่มีผลทดสอบสมรรถภาพ</p>`);
  const ratedDevelopments = developments.filter((item) => Number(item.rating) > 0);
  const assessedPlayerIds = new Set(ratedDevelopments.map((item) => String(item.playerId)));
  const idpCategories = [...new Set(ratedDevelopments.map((item) => String(item.category || item.skill || item.area || "พัฒนาการ")))]
    .map((category) => {
      const values = ratedDevelopments.filter((item) => String(item.category || item.skill || item.area || "พัฒนาการ") === category)
        .map((item) => Number(item.rating)).filter((value) => Number.isFinite(value) && value > 0);
      return { category, value: average(values) };
    }).sort((a, b) => b.value - a.value);
  const idpMarkup = `<p class="report-center-idp-summary">ประเมินแล้ว ${assessedPlayerIds.size}/${players.length} คน</p>${idpCategories.map((item) => `<div class="report-center-idp-row"><span aria-hidden="true">🎯</span><strong>${safe(item.category)}</strong>${bar(item.value * 20, item.value < 3 ? "red" : "orange")}<b>${item.value.toFixed(1)}/5</b></div>`).join("") || `<p class="report-center-report-empty">ยังไม่มีแผนพัฒนารายบุคคล</p>`}`;
  addSection("idp", "แผนพัฒนา IDP", idpMarkup);
  const wellnessValues = (key) => wellness.map((item) => Number(item[key])).filter((value) => Number.isFinite(value) && value > 0);
  const wellnessRecords = wellness.map((item) => {
    const values = [item.sleep, item.energy, item.soreness, item.stress, item.readiness].map(Number).filter((value) => value > 0);
    return { item, score: values.length ? Math.round(average(values) * 20) : null };
  }).filter((record) => record.score !== null);
  const wellnessScores = wellnessRecords.map((record) => record.score);
  const wellnessReadiness = average(wellnessScores);
  const wellnessAlerts = new Set(wellnessRecords.filter((record) => record.score < 60).map((record) => String(record.item.playerId))).size;
  addSection("wellness", "สุขภาพทีม", `<div class="report-center-wellness-summary"><span>ความพร้อม</span><strong class="${(wellnessReadiness || 0) < 60 ? "is-warning" : "is-positive"}">${wellnessReadiness === null ? "—" : `${Math.round(wellnessReadiness)}%`}</strong><span>มีปัญหาสุขภาพ</span><b>${wellnessAlerts} คน</b></div>`);
  const rpeValues = wellnessValues("rpe");
  const trainingLoadEntries = wellness.map((item, index) => ({
    playerId: String(item.playerId || `record-${index}`),
    value: Number(item.trainingLoad || item.load || (Number(item.duration) > 0 ? Number(item.rpe) * Number(item.duration) : 0))
  })).filter((record) => Number.isFinite(record.value) && record.value > 0);
  const trainingLoadByPlayer = new Map();
  trainingLoadEntries.forEach((record) => trainingLoadByPlayer.set(record.playerId,
    (trainingLoadByPlayer.get(record.playerId) || 0) + record.value));
  const playerTrainingLoads = [...trainingLoadByPlayer.values()];
  const trainingLoadTotal = trainingLoadEntries.reduce((sum, record) => sum + record.value, 0);
  const averageTrainingLoad = average(playerTrainingLoads);
  const rpeAverage = average(rpeValues);
  const loadWarning = rpeAverage !== null && rpeAverage >= 7.5;
  const rpeMarkup = `<div class="report-center-rpe-kpis"><div class="${loadWarning ? "is-warning" : ""}"><strong>${rpeAverage?.toFixed(1) || "—"}</strong><span>RPE เฉลี่ย</span></div><div><strong>${averageTrainingLoad === null ? "—" : Math.round(averageTrainingLoad)}</strong><span>Load เฉลี่ย/คน</span></div><div><strong>${trainingLoadEntries.length ? Math.round(trainingLoadTotal) : "—"}</strong><span>Load รวม (AU)</span></div></div>${loadWarning ? `<p class="report-center-rpe-alert">⚠️ RPE เฉลี่ยอยู่ในระดับหนัก — ควรมีวันพักฟื้น</p>` : ""}`;
  addSection("rpe", `RPE / Training Load รวมทีม (${trainingLoadEntries.length} ครั้ง)`, rpeMarkup);
  const activityTypes = [
    { key: ["ซ้อม", "training"], label: "ซ้อม", icon: "⚽", tone: "training" },
    { key: ["แข่ง", "match"], label: "แข่ง", icon: "🏆", tone: "match" },
    { key: ["กิจกรรม", "activity"], label: "กิจกรรม", icon: "📌", tone: "activity" },
    { key: ["หยุด", "holiday", "rest"], label: "วันหยุด", icon: "🛏️", tone: "rest" }
  ];
  const activityMarkup = `<div class="report-center-activity-kpis">${activityTypes.map((type) => {
    const count = activities.filter((item) => type.key.includes(String(item.type || "").toLowerCase())).length;
    return `<div class="is-${type.tone}"><strong>${count}</strong><span>${type.icon} ${type.label}</span></div>`;
  }).join("")}</div>`;
  addSection("activities", `สรุปกิจกรรม (${activities.length} ครั้ง)`, activityMarkup);
  const matchStats = matches.reduce((summary, match) => {
    if (match.homeScore === "" || match.homeScore === undefined || match.awayScore === "" || match.awayScore === undefined) return summary;
    const home = Number(match.homeScore);
    const away = Number(match.awayScore);
    if (!Number.isFinite(home) || !Number.isFinite(away)) return summary;
    if (match.result === "ชนะ" || match.result === "เสมอ" || match.result === "แพ้") summary[match.result === "ชนะ" ? "win" : match.result === "เสมอ" ? "draw" : "loss"] += 1;
    else if (home === away) summary.draw += 1;
    else if (home > away) summary.win += 1;
    else summary.loss += 1;
    summary.goals += home;
    return summary;
  }, { win: 0, draw: 0, loss: 0, goals: 0 });
  addSection("matchStats", "สถิติการแข่งขัน", `<div class="report-center-report-stat-grid"><div><strong>${matches.length}</strong><span>แมตช์</span></div><div><strong>${matchStats.win}-${matchStats.draw}-${matchStats.loss}</strong><span>ชนะ-เสมอ-แพ้</span></div><div><strong>${matchStats.goals}</strong><span>ประตู</span></div></div>`);
  const scorerTotals = new Map();
  lineups.forEach((lineup) => (lineup.playerStats || []).forEach((stat) => {
    const playerId = String(stat.playerId || "");
    if (!playerIds.has(playerId)) return;
    scorerTotals.set(playerId, (scorerTotals.get(playerId) || 0) + Number(stat.goals || 0));
  }));
  const scorerRows = [...scorerTotals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, goals]) => {
    const player = players.find((item) => String(item.id) === id);
    return [player?.nickname || player?.name || "นักเตะ", player?.group || "ไม่ระบุรุ่น", goals];
  });
  addSection("topScorer", "ดาวซัลโว", table(["นักเตะ", "รุ่น", "ประตู"], scorerRows));
  const periodLabel = monthly ? monthLabelForReport(month) : "ทั้งหมด";
  const scopeLabel = [reportCenterBranch ? reportCenterBranchLabel(reportCenterBranch) : "ทุกสนาม", reportCenterTeamGroupLabel()].join(" · ");
  const academyName = data.academy?.name || "อคาเดมีของฉัน";
  const academyInitial = String(academyName).trim().charAt(0).toLocaleUpperCase() || "A";
  const academyLogoPath = String(data.academy?.profilePhotoPath || "");
  const issueDate = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", year: "numeric" }).format(new Date());
  sections.sort((a, b) => sectionOrder.indexOf(a.key) - sectionOrder.indexOf(b.key));
  return `<div class="report-center-report-preview">
    <button type="button" class="report-center-back" data-action="report-center-preview-back">‹ กลับไปแก้ไข</button>
    <article class="report-center-print-sheet team-report-print-sheet">
      <header class="report-center-report-header">
        <div class="report-center-report-brand"><span class="report-center-academy-crest player-photo" ${academyLogoPath ? `data-player-photo-path="${safe(academyLogoPath)}"` : ""} data-player-photo-initial="${safe(academyInitial)}">${safe(academyInitial)}</span><div><small>รายงานภาพรวมทีม · TEAM REPORT</small><h2>${safe(academyName)}</h2><span>ภาพรวม${monthly ? `เดือน${safe(periodLabel)}` : "ทั้งหมด"} · ${safe(issueDate)}</span><span class="report-center-report-scope">${safe(scopeLabel)}</span></div></div>
      </header>
      <div class="report-center-report-kpis report-center-report-overview">
        ${reportCenterSections.roster ? `<div class="is-roster"><small>นักเตะในทีม</small><strong>${players.length}<i>คน</i></strong><span>กำลังเรียน</span></div><div class="is-resting"><small>สถานะสมาชิก</small><strong>${restingPlayers}<i>คน</i></strong><span>หยุดพัก</span></div>` : ""}
        ${reportCenterSections.attendance ? `<div class="is-attendance"><small>เข้าเรียนเฉลี่ย</small><strong class="${rate < 80 ? "is-warning" : "is-positive"}">${rate}<i>%</i></strong><span class="report-center-attendance-goal ${rate >= 80 ? "is-met" : ""}">⚠️ เป้า 80% · ${rate >= 80 ? `+${rate - 80}` : `-${80 - rate}`}</span></div>` : ""}
        ${reportCenterSections.scores ? `<div class="is-score"><small>ทักษะเฉลี่ย</small><strong>${scoreValues.length ? average(scoreValues).toFixed(1) : "—"}<i>/10</i></strong><span>จาก ${scores.length} แบบประเมิน</span></div>` : ""}
      </div>
      <div class="report-center-report-grid">${sections.map((section) => section.html).join("") || `<div class="report-center-empty"><strong>ยังไม่ได้เลือกหัวข้อรายงาน</strong><small>กลับไปเลือกอย่างน้อยหนึ่งหัวข้อก่อนสร้างรายงาน</small></div>`}</div>
      <footer class="report-center-report-footer"><div><strong>หมายเหตุจากโค้ช</strong><span>—</span></div><div class="report-center-report-sign"><small>ผู้จัดทำ / ผู้จัดการอคาเดมี</small><strong>${safe(data.academy?.manager || "ผู้จัดการอคาเดมี")}</strong><span>${safe(academyName)}</span></div></footer>
    </article>
    <footer class="report-center-report-actions"><span>รายงานนี้สร้างจากข้อมูลที่บันทึกไว้ในระบบ</span><button type="button" class="button button-primary" data-action="report-center-print">พิมพ์ / บันทึก PDF</button></footer>
  </div>`;
}

function monthLabelForReport(month) {
  return new Intl.DateTimeFormat("th-TH", { month: "long", year: "numeric" }).format(new Date(`${month}-01T00:00:00`));
}

function renderReportCenterContent() {
  if (reportCenterPendingRoute === "ageGroupSummary") return renderReportCenterAgeGroupPicker();
  if (reportCenterPendingRoute) return renderReportCenterPlayerPicker();
  if (reportCenterPreviewHtml) return reportCenterPreviewHtml;
  if (reportCenterBuilderRoute === "attendanceSummary") return renderAttendanceSummaryReportBuilder();
  if (reportCenterBuilderRoute === "teamReport") return renderTeamOverviewBuilder();
  if (reportCenterBuilderRoute === "teamAnalysis") return renderTeamAnalysisBuilder();
  if (reportCenterBuilderRoute === "fitness") return renderFitnessDevelopmentBuilder();
  if (reportCenterBuilderRoute === "schedule") return renderScheduleReportBuilder();
  if (reportCenterBuilderRoute === "wellness") return renderWellnessReportBuilder();
  const month = todayISO().slice(0, 7);
  const thisMonth = (items) => items.filter((item) => String(item.date || "").startsWith(month));
  const recentFrom = shiftDate(-6);
  const activePlayers = data.players.filter((player) => !["พักซ้อม", "ย้ายอคาเดมี", "จบหลักสูตร"].includes(player.status));
  const monthlyAttendance = thisMonth(data.attendance);
  const monthlySessions = thisMonth(data.schedule);
  const monthlyTransactions = thisMonth(data.transactions);
  const monthlyIncome = monthlyTransactions.filter((item) => item.type === "รายรับ")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const monthlyExpense = monthlyTransactions.filter((item) => item.type === "รายจ่าย")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const recentRpe = data.wellness.filter((item) => item.date >= recentFrom && item.date <= todayISO()
    && Number(item.rpe) > 0);
  const scorePlayers = new Set(data.scores.map((item) => String(item.playerId)));
  const playerProgress = new Set([
    ...data.scores.map((item) => String(item.playerId)),
    ...data.wellness.map((item) => String(item.playerId)),
    ...data.developments.map((item) => String(item.playerId)),
    ...data.fitnessTests.map((item) => String(item.playerId))
  ]);
  const recentMatchCount = data.matches.length;
  const teamReports = [
    { title: "รายงานภาพรวมทีม", description: "กิจกรรม · เช็คชื่อ · รุ่น · เดือน · เข้าซ้อม · แมตช์ · งบการเงิน", status: `นักเตะ ${data.players.length} คน · ภาพรวมบันทึกทั้งหมด`, route: "teamReport", icon: "▣", tone: "blue", featured: true, ready: data.players.length > 0 },
    { title: "สรุปโหลดรายสัปดาห์", description: "ภาพรวมทีมจาก RPE และความพร้อม · ติดตามแยกรุ่น · ดูแนวโน้ม", status: recentRpe.length >= activePlayers.length && activePlayers.length ? `มีข้อมูล RPE ${recentRpe.length} รายการใน 7 วัน` : `ยังไม่มีข้อมูล RPE เพียงพอ · ${recentRpe.length} รายการใน 7 วัน`, route: "wellness", icon: "▥", tone: "orange", badge: "ใหม่", ready: recentRpe.length > 0 },
    { title: "สรุปการมาซ้อม", description: "สรุปการมาซ้อมรายรุ่น · แยกรุ่น · เป็นรายงาน", status: monthlyAttendance.length ? `มีข้อมูล ${monthlyAttendance.length} รายการ` : "ยังไม่มีข้อมูลเช็คชื่อในเดือนนี้", route: "attendanceSummary", icon: "▥", tone: "blue", ready: monthlyAttendance.length > 0 },
    { title: "ตารางฝึกซ้อม", description: "ปฏิทินฝึกซ้อม · รายละเอียดรายสัปดาห์ · ส่งผู้ปกครองหรือติดบอร์ด", status: monthlySessions.length ? `${monthlySessions.length} รายการในเดือนนี้` : "เดือนนี้ยังไม่มีตาราง", route: "schedule", icon: "▦", tone: "blue", ready: monthlySessions.length > 0 },
    { title: "งบกำไรขาดทุนประจำเดือน", description: "รายได้ · ค่าใช้จ่าย · กำไรสุทธิ · ดูรายการตามเดือน", status: monthlyTransactions.length ? `รายรับ ${formatMoney(monthlyIncome)} · ค่าใช้จ่าย ${formatMoney(monthlyExpense)}` : "ยังไม่มีรายการการเงินเดือนนี้", route: "finance", icon: "⚖", tone: "blue", ready: monthlyTransactions.length > 0 },
    { title: "สรุปรุ่น (สำหรับโค้ช)", description: "แนวโน้มการเข้าเรียนแยกรุ่น · เทียบช่วงเวลา · ดูกลุ่มที่ควรติดตาม", status: monthlyAttendance.length ? `พร้อมสรุป ${activePlayers.length} คน · ${monthlyAttendance.length} บันทึก` : "ยังไม่มีข้อมูลเช็คชื่อในเดือนนี้", route: "ageGroupSummary", icon: "♟", tone: "blue", ready: monthlyAttendance.length > 0 }
  ];
  const playerReports = [
    { title: "สรุปผลการพัฒนารายบุคคล", description: "รวมทักษะ · คะแนนฝึกซ้อม · สมรรถภาพ · IDP · แมตช์ · ความเป็นอยู่", status: playerProgress.size ? `พร้อมทำ ${playerProgress.size} คน` : "ยังไม่มีข้อมูลพัฒนาการ", route: "playerProgressReport", icon: "✪", tone: "red", requiresPlayer: true, ready: playerProgress.size > 0 },
    { title: "พัฒนาการสมรรถภาพ", description: "เทียบผลทดสอบย้อนหลัง · ดูแนวโน้ม · จัดอันดับตามรายการ", status: data.fitnessTests.length ? `มีผลทดสอบ ${data.fitnessTests.length} รายการ` : "ยังไม่มีข้อมูลทดสอบ", route: "fitness", icon: "◴", tone: "red", ready: data.fitnessTests.length > 0 },
    { title: "ทักษะ · วัดใจ · สถิติแมตช์", description: "ทักษะ 6 ด้าน · วัดใจ/จิตใจ · ผลงานในสนาม", status: data.players.length ? `เลือกนักเตะ ${data.players.length} คน` : "ยังไม่มีรายชื่อนักเตะ", route: "playerProgressReport", icon: "⬡", tone: "red", requiresPlayer: true, ready: data.players.length > 0 },
    { title: "โหลด · Wellness · การเข้าเรียน", description: "RPE เฉลี่ย · ความพร้อมร่างกาย · สถิติการเข้าเรียนรายบุคคล", status: data.wellness.length || data.attendance.length ? `Wellness ${data.wellness.length} · เช็คชื่อ ${data.attendance.length} รายการ` : "ยังไม่มีข้อมูลสุขภาพ", route: "wellnessReport", icon: "♥", tone: "red", ready: data.wellness.length + data.attendance.length > 0 },
    { title: "คะแนนฝึกซ้อม · โปรไฟล์ทักษะ", description: "คะแนนฝึกซ้อมเฉลี่ยรายหมวด · เจาะทักษะจากการประเมิน", status: scorePlayers.size ? `พร้อมทำ ${scorePlayers.size} คน` : "ยังไม่มีข้อมูลคะแนน", route: "scoreProfileReport", icon: "★", tone: "red", requiresPlayer: true, ready: scorePlayers.size > 0 },
    { title: "แผนพัฒนา IDP · เป้าหมาย", description: "เป้าหมายที่ตั้งไว้ · แผนความคืบหน้า · มุมมองนักเตะ", status: data.developments.length ? `มีการประเมิน ${data.developments.length} รายการ` : "ยังไม่มีข้อมูล IDP", route: "idpReport", icon: "◎", tone: "red", requiresPlayer: true, ready: data.developments.length > 0 },
    { title: "โปรไฟล์ผลงานการแข่งขัน", description: "สถิติบุคคล · ประวัติแมตช์ · ทำโปรไฟล์นักเตะ", status: data.lineups.length ? `มีข้อมูลไลน์อัพ ${data.lineups.length} รายการ` : "ยังไม่มีข้อมูลผลงาน", route: "matchProfileReport", icon: "🏆", tone: "red", requiresPlayer: true, ready: data.lineups.length > 0 },
    { title: "วิเคราะห์ฟอร์ม / การเล่นของทีม", description: "ภาพรวมการแข่งขัน · สถิติทีม · ผลงานและคู่แข่งขัน", status: recentMatchCount ? `มีข้อมูลการแข่งขัน ${recentMatchCount} แมตช์` : "ยังไม่มีข้อมูลแมตช์", route: "teamAnalysisReport", icon: "♧", tone: "red", ready: recentMatchCount > 0 }
  ];
  return `<section class="report-center-section"><h3>TEAM REPORTS · รายงานทีม</h3>${teamReports.map(renderReportCenterCard).join("")}</section>
    <section class="report-center-section"><h3>PLAYER REPORTS · รายงานรายคน</h3>${playerReports.map(renderReportCenterCard).join("")}</section>
    <footer class="report-center-footer"><span>รายงานแต่ละแบบเปิดดูรายละเอียดและเครื่องมือส่งออกในหน้าที่เกี่ยวข้อง</span><div><button type="button" data-action="export-csv">CSV รวม</button><button type="button" data-action="export-attendance">CSV เช็คชื่อ</button><button type="button" data-action="export-json">สำรองข้อมูล</button></div></footer>`;
}

function renderAttendanceSummaryReportBuilder() {
  const from = reportCenterAttendanceFrom || shiftDate(-6);
  const to = reportCenterAttendanceTo || todayISO();
  const selectedGroups = new Set(reportCenterAttendanceGroups);
  const groups = [...new Set(data.players.map((player) => String(player.group || "").trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "th"));
  const groupSummaries = groups.map((group) => {
    const players = data.players.filter((player) => String(player.group || "").trim() === group);
    const playerIds = new Set(players.map((player) => String(player.id)));
    const records = data.attendance.filter((item) => item.date >= from && item.date <= to
      && playerIds.has(String(item.playerId)) && item.status && item.status !== "ยังไม่เช็ค");
    const present = records.filter((item) => ["มา", "สาย"].includes(item.status)).length;
    return { group, players, checked: records.length, present, rate: records.length ? Math.round(present / records.length * 100) : 0 };
  });
  const period = `${formatDate(from, { day: "numeric", month: "short", year: "numeric" })} – ${formatDate(to, { day: "numeric", month: "short", year: "numeric" })}`;
  return `<section class="attendance-summary-builder">
    <p class="attendance-summary-builder-period">${escapeHTML(period)}</p>
    <section class="attendance-summary-builder-block">
      <div class="attendance-summary-builder-label"><span>1</span><strong>รุ่นที่ต้องการรายงาน</strong></div>
      <div class="attendance-summary-builder-groups">${groupSummaries.map(({ group, players }) => {
        const selected = selectedGroups.has(group);
        return `<button type="button" class="attendance-summary-group-chip${selected ? " is-selected" : ""}" data-action="attendance-summary-group-toggle" data-group="${escapeHTML(group)}" aria-pressed="${selected}">${selected ? "✓ " : ""}${escapeHTML(group)} <small>${players.length}</small></button>`;
      }).join("") || `<span class="attendance-summary-no-groups">ยังไม่มีรุ่นในรายชื่อนักเตะ</span>`}</div>
    </section>
    <section class="attendance-summary-builder-block">
      <div class="attendance-summary-builder-label"><span>2</span><strong>ช่วงวันที่</strong></div>
      <div class="attendance-summary-builder-dates"><label>ตั้งแต่<input id="attendance-report-from" type="date" value="${escapeHTML(from)}"></label><i>–</i><label>ถึง<input id="attendance-report-to" type="date" value="${escapeHTML(to)}"></label></div>
    </section>
    <section class="attendance-summary-builder-block">
      <div class="attendance-summary-builder-label"><span>3</span><strong>รูปแบบรายงาน</strong></div>
      <div class="attendance-summary-format-options">
        <button type="button" class="attendance-summary-format${reportCenterAttendanceMode === "combined" ? " is-selected" : ""}" data-action="attendance-summary-mode" data-mode="combined" aria-pressed="${reportCenterAttendanceMode === "combined"}"><span class="attendance-summary-radio"></span><span><strong>รูปเล่ม รวมทุกรุ่นที่เลือก</strong><small>ภาพรวมและสรุปข้อมูลของทุกกลุ่มในรายงานเดียว</small></span></button>
        <button type="button" class="attendance-summary-format${reportCenterAttendanceMode === "separate" ? " is-selected" : ""}" data-action="attendance-summary-mode" data-mode="separate" aria-pressed="${reportCenterAttendanceMode === "separate"}"><span class="attendance-summary-radio"></span><span><strong>แยกรุ่นละฉบับ</strong><small>จัดแต่ละรุ่นเป็นส่วนแยก เหมาะสำหรับส่งผู้ปกครอง/เจ้าของสโมสร</small></span></button>
      </div>
      <button type="button" class="attendance-summary-player-toggle" data-action="attendance-summary-toggle-players" role="switch" aria-checked="${reportCenterAttendanceShowPlayers}"><span>แสดงแถบสรุปของแต่ละคน</span><i></i></button>
    </section>
    <section class="attendance-summary-builder-list" aria-label="สร้างรายงานแยกรุ่น">
      ${groupSummaries.filter(({ group }) => selectedGroups.has(group)).map(({ group, players, checked, rate }) => `<article class="attendance-summary-builder-row"><div><strong>${escapeHTML(group)}</strong><small>${players.length} คน · ${rate}%</small><span>${checked} รายการที่เช็คชื่อ</span></div><button type="button" data-action="attendance-summary-generate" data-group="${escapeHTML(group)}">▤ สร้างรุ่นนี้</button></article>`).join("") || `<p class="attendance-summary-builder-empty">เลือกรุ่นอย่างน้อยหนึ่งรุ่นเพื่อสร้างรายงาน</p>`}
    </section>
    <footer class="attendance-summary-builder-footer"><span>เลือกแล้ว ${groupSummaries.filter(({ group }) => selectedGroups.has(group)).length} จาก ${groups.length} รุ่น</span><button type="button" data-action="attendance-summary-generate">▤ สร้างรายงาน</button></footer>
  </section>`;
}

function openReportCenterDialog() {
  let dialog = $("#report-center-dialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "report-center-dialog";
    dialog.className = "report-center-dialog";
    dialog.setAttribute("aria-label", "ศูนย์รวมรายงาน");
    dialog.addEventListener("close", () => {
      reportCenterPendingRoute = "";
      reportCenterBuilderRoute = "";
      reportCenterPreviewHtml = "";
    });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    document.body.append(dialog);
  }
  reportCenterPendingRoute = "";
  reportCenterBuilderRoute = "";
  reportCenterPreviewHtml = "";
  dialog.innerHTML = `<div class="report-center-shell">
    <header class="report-center-header"><span class="report-center-document" aria-hidden="true">▤</span><strong>ศูนย์รวมรายงาน</strong><button type="button" data-action="report-center-close" aria-label="ปิดศูนย์รวมรายงาน">×</button></header>
    <div class="report-center-scroll" id="report-center-content">${renderReportCenterContent()}</div>
  </div>`;
  dialog.classList.remove("is-attendance-builder", "is-attendance-preview", "is-team-report-builder", "is-team-report-preview");
  if (!dialog.open) dialog.showModal();
}

function renderReports() {
  const month = todayISO().slice(0,7);
  const thisMonth = (items) => items.filter((item)=>String(item.date||"").startsWith(month));
  const attendance = thisMonth(data.attendance);
  const present = attendance.filter((item)=>["มา","สาย"].includes(item.status)).length;
  const rate = attendance.length ? Math.round(present / attendance.length * 100) : 0;
  const sessions = thisMonth(data.schedule).length;
  return `<div class="welcome-row"><div><h2>ศูนย์รวมรายงาน</h2><p>ภาพรวมข้อมูลที่บันทึกไว้ใน Supabase</p></div><div class="toolbar"><button class="button button-secondary" data-action="report-center-open">เปิดศูนย์รวมรายงาน</button><button class="button button-primary" data-action="export-json">สำรองข้อมูล JSON</button></div></div>
    <div class="stats-grid">${statCard("นักเตะ",data.players.length,"♟","รายชื่อในระบบ")}
      ${statCard("เข้าเรียนเดือนนี้",`${rate}%`,"✓",`${present} จาก ${attendance.length} บันทึก`)}
      ${statCard("ตารางเดือนนี้",sessions,"▦","กิจกรรมที่บันทึก","blue")}
      ${statCard("บันทึกพัฒนาการ",data.developments.length,"↗","การประเมินทั้งหมด","orange")}</div>
    <section class="panel"><div class="panel-heading"><div><h3>ดาวน์โหลดรายงาน</h3><p>เลือกไฟล์ที่ต้องการเก็บไว้หรือพิมพ์เป็น PDF</p></div></div>
      <div class="toolbar"><button class="button button-secondary" data-action="export-csv">ดาวน์โหลด CSV รวม</button><button class="button button-secondary" data-action="export-attendance">CSV เช็คชื่อ</button><button class="button button-secondary" data-action="print">พิมพ์รายงาน / PDF</button><button class="button button-secondary" data-action="export-json">สำรองข้อมูล JSON</button></div>
      <div class="notice">ไฟล์สำรองอาจมีข้อมูลติดต่อและบันทึกสุขภาพ โปรดจัดเก็บอย่างปลอดภัย ข้อมูลจะไม่ถูกส่งขึ้นเซิร์ฟเวอร์</div>
    </section>
    <div class="feature-grid">${["attendanceSummary","teamReport","development","compare","playerAttendance","attendanceTrends"].map((route)=>`<button class="feature-card quick-link" type="button" ${route==="teamReport"?'data-action="open-team-report-builder"':`data-page="${route}"`}><h3>${escapeHTML(routeInfo[route][0])}</h3><p>${escapeHTML(routeInfo[route][1])}</p></button>`).join("")}</div>`;
}

function renderAttendanceSummary() {
  const from = $("#summary-from")?.value || shiftDate(-6);
  const to = $("#summary-to")?.value || todayISO();
  const group = $("#summary-group")?.value || "";
  const records = data.attendance.filter((item)=>item.date>=from&&item.date<=to&&(!group||data.players.find((player)=>player.id===item.playerId)?.group===group));
  const statuses = ["มา","สาย","ขาด","ลา","เจ็บ"];
  const counts = Object.fromEntries(statuses.map((status)=>[status,records.filter((item)=>item.status===status).length]));
  const groups = [...new Set(data.players.map((item)=>item.group).filter(Boolean))].sort();
  const checked=records.filter((item)=>item.status&&item.status!=="ยังไม่เช็ค").length;
  const present=counts["มา"]+counts["สาย"];
  const rate=checked?Math.round(present/checked*100):0;
  const periodLabel=`${formatDate(from,{day:"numeric",month:"short"})} – ${formatDate(to,{day:"numeric",month:"short",year:"numeric"})}`;
  const groupRows=groups.filter((item)=>!group||item===group).map((item)=>{
    const players=data.players.filter((player)=>player.group===item);
    const playerIds=new Set(players.map((player)=>String(player.id)));
    const groupRecords=records.filter((record)=>playerIds.has(String(record.playerId)));
    const groupChecked=groupRecords.filter((record)=>record.status&&record.status!=="ยังไม่เช็ค").length;
    const groupPresent=groupRecords.filter((record)=>["มา","สาย"].includes(record.status)).length;
    const groupRate=groupChecked?Math.round(groupPresent/groupChecked*100):0;
    return `<article class="attendance-summary-group-row" data-group-row="${escapeHTML(item)}"><div><strong>${escapeHTML(item)}</strong><small>${players.length} คน · ${groupChecked} บันทึก</small></div><div class="attendance-summary-progress"><i style="width:${groupRate}%"></i></div><strong>${groupRate}%</strong><span>${groupPresent}/${groupChecked} มา/สาย</span></article>`;
  }).join("");
  const playerRows=data.players.filter((player)=>!group||player.group===group).map((player)=>{
    const playerRecords=records.filter((item)=>item.playerId===player.id);
    const n=Object.fromEntries(statuses.map((status)=>[status,playerRecords.filter((item)=>item.status===status).length]));
    const playerChecked=playerRecords.filter((item)=>item.status&&item.status!=="ยังไม่เช็ค").length;
    const playerRate=playerChecked?Math.round((n["มา"]+n["สาย"])/playerChecked*100):0;
    return `<tr data-group-row="${escapeHTML(player.group||"")}"><td>${renderPlayerNameLink(player)}</td><td>${escapeHTML(player.group||"—")}</td>${statuses.map((status)=>`<td>${n[status]}</td>`).join("")}<td><strong>${playerRate}%</strong></td></tr>`;
  }).join("");
  return `<div class="attendance-summary-page">
    <header class="attendance-summary-hero">
      <div><span>ATTENDANCE REPORT</span><h2>สรุปการมาซ้อม</h2><p>ภาพรวมการเข้าเรียน แยกรุ่น และผู้ที่ควรติดตามในช่วงที่เลือก</p></div>
      <div class="attendance-summary-actions"><button type="button" class="button button-primary" data-action="open-attendance-summary-builder">สร้างรายงาน</button><button type="button" class="button button-secondary" data-action="export-attendance">ส่งออก Excel</button></div>
    </header>
    <section class="attendance-summary-filter">
      <div><span>ช่วงเวลา</span><label>ตั้งแต่<input id="summary-from" type="date" value="${escapeHTML(from)}"></label><i>–</i><label>ถึง<input id="summary-to" type="date" value="${escapeHTML(to)}"></label></div>
      <label>รุ่น<select id="summary-group"><option value="">ทุกรุ่น</option>${groups.map((item)=>`<option ${item===group?"selected":""}>${escapeHTML(item)}</option>`).join("")}</select></label>
      <p>${escapeHTML(periodLabel)} · ${escapeHTML(group||"ทุกรุ่น")}</p>
    </section>
    <section class="attendance-summary-overview">
      <article class="attendance-summary-rate"><span>อัตราการมาซ้อม</span><strong>${rate}%</strong><small>${present} จาก ${checked} รายการที่เช็คชื่อ</small></article>
      <div class="attendance-summary-kpis">
        <article><span>มา / สาย</span><strong>${present}</strong><small>${counts["มา"]} มา · ${counts["สาย"]} สาย</small></article>
        <article><span>ขาด</span><strong>${counts["ขาด"]}</strong><small>ไม่มาโดยไม่แจ้ง</small></article>
        <article><span>ลา / เจ็บ</span><strong>${counts["ลา"]+counts["เจ็บ"]}</strong><small>${counts["ลา"]} ลา · ${counts["เจ็บ"]} เจ็บ</small></article>
        <article><span>บันทึกทั้งหมด</span><strong>${records.length}</strong><small>ในช่วงที่เลือก</small></article>
      </div>
    </section>
    <section class="attendance-summary-groups"><div class="attendance-summary-section-heading"><div><h3>สรุปแยกรุ่น</h3><p>อัตราการมาซ้อมและจำนวนบันทึกของแต่ละรุ่น</p></div><span>${groupRows?`${group?1:groups.length} รุ่น`:"ไม่มีข้อมูล"}</span></div>${groupRows||`<div class="attendance-summary-empty">ยังไม่มีข้อมูลรุ่นในช่วงนี้</div>`}</section>
    <section class="attendance-summary-table"><div class="attendance-summary-section-heading"><div><h3>รายชื่อนักเตะ</h3><p>เรียงตามรายชื่อ · แสดงสถานะทั้งหมดในช่วงที่เลือก</p></div><span>${data.players.filter((player)=>!group||player.group===group).length} คน</span></div><div class="attendance-summary-table-wrap"><table><thead><tr><th>นักเตะ</th><th>รุ่น</th>${statuses.map((status)=>`<th>${status}</th>`).join("")}<th>อัตรามา / สาย</th></tr></thead><tbody>${playerRows||`<tr><td colspan="${statuses.length+3}">ยังไม่มีข้อมูลนักเตะในตัวกรองนี้</td></tr>`}</tbody></table></div></section>
  </div>`;
}

function renderTeamReport() {
  const active = data.players.filter((item)=>item.status!=="พักซ้อม"&&item.status!=="ย้ายอคาเดมี");
  const upcoming = data.matches.filter((item)=>item.date>=todayISO()).length;
  const income = data.transactions.filter((item)=>item.type==="รายรับ").reduce((sum,item)=>sum+Number(item.amount||0),0);
  const expense = data.transactions.filter((item)=>item.type==="รายจ่าย").reduce((sum,item)=>sum+Number(item.amount||0),0);
  const groupCounts = [...new Set(data.players.map((item)=>item.group).filter(Boolean))].map((group)=>[group,data.players.filter((item)=>item.group===group).length]);
  return `<div class="welcome-row"><div><h2>Team Report</h2><p>รายงานภาพรวมทีมสำหรับผู้บริหารและผู้สนับสนุน</p></div><button class="button button-primary" data-action="print">พิมพ์ / บันทึก PDF</button></div>
    <div class="stats-grid">${statCard("นักเตะที่กำลังฝึก",active.length,"♟","สมาชิก")}
      ${statCard("ทีมงาน",data.coaches.length,"♙","โค้ชและผู้ช่วย","blue")}
      ${statCard("แมตช์ถัดไป",upcoming,"⚽","รายการที่กำลังจะมาถึง","orange")}
      ${statCard("รายรับสุทธิ",formatMoney(income-expense),"฿","รายรับลบรายจ่าย","green")}</div>
    <section class="panel"><div class="panel-heading"><div><h3>จำนวนสมาชิกตามรุ่น</h3><p>ข้อมูลปัจจุบัน</p></div></div>${groupCounts.length?groupCounts.map(([group,total])=>`<div class="metric-row"><span>${escapeHTML(group)}</span><div class="metric-track"><div class="metric-fill" style="width:${Math.min(100,total/Math.max(1,data.players.length)*100)}%"></div></div><strong>${total}</strong></div>`).join(""):`<div class="empty-state">ยังไม่มีข้อมูลสมาชิก</div>`}</section>`;
}

function metricsForPlayer(playerId) {
  const attendance = data.attendance.filter((item)=>item.playerId===playerId);
  const valid = attendance.filter((item)=>item.status!=="ยังไม่เช็ค");
  const attendanceRate = valid.length ? Math.round(valid.filter((item)=>["มา","สาย"].includes(item.status)).length/valid.length*100) : null;
  const scores = data.scores.filter((item)=>item.playerId===playerId);
  const scoreValues=scores.flatMap(trainingScoreValues);
  const avgScore = scoreValues.length ? scoreValues.reduce((sum,value)=>sum+value,0)/scoreValues.length : null;
  const wellness = data.wellness.filter((item)=>item.playerId===playerId);
  const energyValues=wellness.map((item)=>Number(item.energy)).filter((value)=>Number.isFinite(value)&&value>0);
  const energy = energyValues.length ? energyValues.reduce((sum,value)=>sum+value,0)/energyValues.length : null;
  const development = data.developments.filter((item)=>item.playerId===playerId)
    .map((item)=>Number(item.rating)).filter((value)=>Number.isFinite(value)&&value>=1&&value<=5);
  const progress = development.length ? development.reduce((sum,value)=>sum+value,0)/development.length : null;
  return [["อัตราเข้าเรียน",attendanceRate,100,"%"],["คะแนนฝึกซ้อม",avgScore,10,"/10"],["พลังงานเฉลี่ย",energy,5,"/5"],["พัฒนาการ",progress,5,"/5"]];
}

function compareRatingStars(value,scale) {
  if(!Number.isFinite(value)||!Number.isFinite(scale)||scale<=0)return "";
  const fill=Math.max(0,Math.min(100,value/scale*100));
  const starRating=Math.max(0,Math.min(5,value/scale*5)).toFixed(1);
  return `<span class="compare-rating-stars" style="--star-fill:${fill}%" role="img" aria-label="${starRating} จาก 5 ดาว"><i aria-hidden="true">★★★★★</i></span>`;
}

function detailedCompareMetricsForPlayer(playerId) {
  const playerKey=String(playerId);
  const recordsFor=(collection)=>(Array.isArray(data[collection])?data[collection]:[])
    .filter((item)=>String(item.playerId)===playerKey);
  const rows=[];
  const addValue=(section,label,value,unit="",precision=1,observations=0,note="")=>{
    rows.push({key:`${section}|${label}`,section,label,value:Number.isFinite(value)?value:null,unit,precision,observations,note});
  };
  const addAverage=(section,label,values,unit="",precision=1)=>{
    const numericValues=values.filter((value)=>value!==null&&value!==undefined&&value!==""&&Number.isFinite(Number(value))).map(Number);
    addValue(section,label,numericValues.length?numericValues.reduce((sum,value)=>sum+value,0)/numericValues.length:null,unit,precision,numericValues.length,numericValues.length?`จาก ${numericValues.length} รายการ`:"");
  };
  const attendance=recordsFor("attendance");
  const checkedAttendance=attendance.filter((item)=>item.status!=="ยังไม่เช็ค");
  addValue("การเข้าเรียน","เช็คชื่อทั้งหมด",checkedAttendance.length?checkedAttendance.length:null,"ครั้ง",0,checkedAttendance.length,"ข้อมูลสะสม");
  addValue("การเข้าเรียน","อัตรามา / สาย",checkedAttendance.length?checkedAttendance.filter((item)=>["มา","สาย"].includes(item.status)).length/checkedAttendance.length*100:null,"%");
  [["มา","มา"],["สาย","สาย"],["ขาด","ขาด"],["ลา","ลา"],["เจ็บ","เจ็บ"]].forEach(([status,label])=>{
    addValue("การเข้าเรียน",label,checkedAttendance.length?checkedAttendance.filter((item)=>item.status===status).length:null,"ครั้ง",0,checkedAttendance.length,"ข้อมูลสะสม");
  });

  const scores=recordsFor("scores");
  const scoreValues=scores.flatMap(trainingScoreValues);
  addValue("คะแนนฝึกซ้อม","คะแนนเฉลี่ยรวม",scoreValues.length?scoreValues.reduce((sum,value)=>sum+Number(value),0)/scoreValues.length:null,"/10",1,scoreValues.length,scoreValues.length?`จาก ${scoreValues.length} คะแนน`:"");
  addValue("คะแนนฝึกซ้อม","จำนวนรอบที่บันทึก",scores.length?scores.length:null,"รอบ",0,scores.length,"ข้อมูลสะสม");
  TRAINING_SCORE_CATEGORIES.forEach(([key,label])=>{
    addAverage("คะแนนฝึกซ้อม",label,scores.map((item)=>Number(item[key])>0?item[key]:null),"/10");
  });
  [["skill","ทักษะพื้นฐาน"],["effort","ความพยายาม"],["teamwork","ทีมเวิร์ก"]].forEach(([key,label])=>{
    addAverage("คะแนนฝึกซ้อม",`${label} (แบบเดิม)`,scores.map((item)=>Number(item[key])>0?Number(item[key])*2:null),"/10");
  });

  const wellness=recordsFor("wellness");
  addValue("Wellness","จำนวนบันทึก",wellness.length?wellness.length:null,"ครั้ง",0,wellness.length,"ข้อมูลสะสม");
  [["sleep","การนอน",10],["energy","พลังงาน",5],["soreness","อาการล้า",10],["rpe","ความหนักการฝึก (RPE)",10]].forEach(([key,label,scale])=>{
    addAverage("Wellness",label,wellness.map((item)=>Number(item[key])>0?item[key]:null),`/${scale}`);
  });

  const developments=recordsFor("developments");
  const developmentCategories=[...new Set(developments.map((item)=>String(item.category||item.skill||item.area||"").trim()).filter(Boolean))]
    .sort((a,b)=>a.localeCompare(b,"th"));
  const developmentValues=developments.map((item)=>Number(item.rating)).filter((value)=>Number.isFinite(value)&&value>=1&&value<=5);
  addValue("พัฒนาการ","จำนวนการประเมิน",developmentValues.length?developmentValues.length:null,"รายการ",0,developmentValues.length,"ข้อมูลสะสม");
  addAverage("พัฒนาการ","คะแนนเฉลี่ยทุกด้าน",developmentValues,"/5");
  developmentCategories.forEach((category)=>{
    addAverage("พัฒนาการ",category,developments.filter((item)=>String(item.category||item.skill||item.area||"").trim()===category)
      .map((item)=>Number(item.rating)>=1&&Number(item.rating)<=5?item.rating:null),"/5");
  });

  const fitnessTests=recordsFor("fitnessTests");
  addValue("สมรรถภาพ","จำนวนผลทดสอบ",fitnessTests.length?fitnessTests.length:null,"รายการ",0,fitnessTests.length,"ข้อมูลสะสม");
  const latestFitnessByTest=new Map();
  [...fitnessTests].sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))).forEach((item)=>{
    const test=String(item.test||"รายการทดสอบ").trim();
    const unit=String(item.unit||"").trim();
    const key=`${test}|${unit}`;
    if(latestFitnessByTest.has(key)||item.result===null||item.result===undefined||item.result==="")return;
    const result=Number(item.result);
    if(Number.isFinite(result))latestFitnessByTest.set(key,{test,unit,result,date:String(item.date||"")});
  });
  latestFitnessByTest.forEach(({test,unit,result,date})=>{
    addValue("สมรรถภาพ",`${test}${unit?` (${unit})`:""}`,result,unit?` ${unit}`:"",2,1,date?`ผลล่าสุด · ${date}`:"ผลล่าสุด");
  });

  const lineups=(Array.isArray(data.lineups)?data.lineups:[]).map((lineup)=>({
    lineup,
    stat:(Array.isArray(lineup.playerStats)?lineup.playerStats:[]).find((item)=>String(item.playerId)===playerKey)
  })).filter((item)=>item.stat);
  const matches=(Array.isArray(data.matches)?data.matches:[]).filter((match)=>
    Array.isArray(match.players)&&match.players.some((item)=>String(typeof item==="object"?item.playerId||item.id:item)===playerKey));
  const matchCount=lineups.length||matches.length;
  addValue("การแข่งขัน","จำนวนแมตช์",matchCount?matchCount:null,"แมตช์",0,matchCount,"ข้อมูลสะสม");
  [["goals","ประตู","ลูก"],["assists","แอสซิสต์","ครั้ง"],["minutes","นาทีลงสนาม","นาที"]].forEach(([key,label,unit])=>{
    addValue("การแข่งขัน",label,lineups.length?lineups.reduce((sum,item)=>sum+Number(item.stat[key]||0),0):null,unit,0,lineups.length,"ข้อมูลสะสม");
  });
  addAverage("การแข่งขัน","เรตติ้งเฉลี่ย",lineups.map((item)=>Number(item.stat.rating)>0?item.stat.rating:null),"/10");

  const gymLogs=recordsFor("gymLogs");
  const exercises=[...new Set(gymLogs.map((item)=>String(item.exercise||"").trim()).filter(Boolean))];
  addValue("ฝึกยิม","จำนวนบันทึก",gymLogs.length?gymLogs.length:null,"รายการ",0,gymLogs.length,"ข้อมูลสะสม");
  addValue("ฝึกยิม","จำนวนท่าที่ฝึก",exercises.length?exercises.length:null,"ท่า",0,exercises.length,"ข้อมูลสะสม");
  addValue("ฝึกยิม","จำนวนเซ็ตรวม",gymLogs.some((item)=>Number(item.sets)>0)?gymLogs.reduce((sum,item)=>sum+Number(item.sets||0),0):null,"เซ็ต",0,gymLogs.length,"ข้อมูลสะสม");
  return rows;
}

function renderCompare() {
  const isGroupMode=compareMode==="groups";
  const branches=Array.isArray(data.branches)?data.branches:[];
  if(compareBranchFilter&&!branches.some((branch)=>String(branch.id)===String(compareBranchFilter)))compareBranchFilter="";
  const selectedBranch=branches.find((branch)=>String(branch.id)===String(compareBranchFilter));
  const playerBranchId=(player)=>String(player.branch||player.branch_id||player.branchId||"");
  const belongsToBranch=(player,branch)=>playerBranchId(player)===String(branch.id)
    ||Boolean(branch.name)&&playerBranchId(player)===String(branch.name);
  const roster=data.players.filter((player)=>!["ย้ายอคาเดมี","จบหลักสูตร"].includes(player.status)
    &&(!compareBranchFilter||belongsToBranch(player,selectedBranch||{})));
  const groups=[...new Set(roster.map((player)=>String(player.group||"").trim()).filter(Boolean))]
    .sort((a,b)=>a.localeCompare(b,"th"));
  const selections=isGroupMode?compareGroupNames:comparePlayerIds;
  const selectedEntries=selections.map((value)=>{
    if(!value)return null;
    if(!isGroupMode){
      const player=data.players.find((item)=>String(item.id)===String(value));
      return player?{
        key:String(player.id),
        label:String(player.nickname||player.name||"นักเตะ"),
        detail:[player.group,player.position].filter(Boolean).join(" · ")||"รายบุคคล",
        avatar:renderPlayerAvatar(player,"compare-player-avatar"),
        metrics:metricsForPlayer(player.id),
        details:detailedCompareMetricsForPlayer(player.id)
      }:null;
    }
    const members=roster.filter((player)=>String(player.group||"").trim()===String(value));
    if(!members.length)return null;
    const memberMetrics=members.map((player)=>metricsForPlayer(player.id));
    const metrics=memberMetrics[0].map((metric,index)=>{
      const values=memberMetrics.map((playerMetrics)=>playerMetrics[index][1]).filter((value)=>Number.isFinite(value));
      return [
        metric[0],
        values.length?values.reduce((sum,value)=>sum+value,0)/values.length:null,
        metric[2],
        metric[3]
      ];
    });
    const memberDetails=members.map((player)=>detailedCompareMetricsForPlayer(player.id));
    const detailDefinitions=new Map();
    memberDetails.forEach((details)=>details.forEach((detail)=>{
      if(!detailDefinitions.has(detail.key))detailDefinitions.set(detail.key,detail);
    }));
    const details=[...detailDefinitions.values()].map((definition)=>{
      const available=memberDetails.map((playerDetails)=>playerDetails.find((detail)=>detail.key===definition.key))
        .filter((detail)=>detail&&detail.value!==null&&Number.isFinite(detail.value));
      return {
        ...definition,
        value:available.length?available.reduce((sum,detail)=>sum+detail.value,0)/available.length:null,
        contributors:available.length,
        membersCount:members.length
      };
    });
    return {key:String(value),label:String(value),detail:`เฉลี่ยจาก ${members.length} คน`,avatar:'<span class="compare-group-avatar" aria-hidden="true">♟</span>',metrics,details};
  }).filter(Boolean);
  const branchOptions=branches.map((branch)=>{
    const count=data.players.filter((player)=>belongsToBranch(player,branch)).length;
    return `<option value="${escapeHTML(branch.id)}" ${String(branch.id)===String(compareBranchFilter)?"selected":""}>${escapeHTML(branch.name||branch.id)} (${count})</option>`;
  }).join("");
  const slots=Array.from({length:4},(_,index)=>{
    const value=selections[index]||"";
    if(value){
      const entry=selectedEntries.find((item)=>item.key===String(value));
      return `<article class="compare-slot is-filled">
        ${entry?.avatar||'<span class="compare-group-avatar" aria-hidden="true">♟</span>'}
        <span class="compare-slot-copy"><strong>${escapeHTML(entry?.label||value)}</strong><small>${escapeHTML(entry?.detail||"")}</small></span>
        <button type="button" class="compare-slot-remove" data-action="compare-remove-selection" data-slot-index="${index}" aria-label="ลบ ${escapeHTML(entry?.label||value)}">×</button>
      </article>`;
    }
    return `<button type="button" class="compare-slot compare-slot-add" data-action="compare-open-picker" data-slot-index="${index}">
      <span class="compare-slot-plus" aria-hidden="true">＋</span><strong>เพิ่ม${isGroupMode?"รุ่น":"คน"}</strong>${index===0&&!selectedEntries.length?`<small>เลือก 2–4 ${isGroupMode?"รุ่น":"คน"}</small>`:""}
    </button>`;
  }).join("");
  const comparePalette=["#2864d7","#df5261","#079b83","#8a51d5"];
  const metricCards=selectedEntries.length>=2?selectedEntries[0].metrics.map((metric,index)=>`<article class="compare-metric-card">
    <header><span>${escapeHTML(metric[0])}</span><small>เต็ม ${metric[2]}${metric[3]}</small></header>
    <div class="compare-metric-values">${selectedEntries.map((entry,entryIndex)=> {
      const rawValue=entry.metrics[index][1];
      const value=Number(rawValue);
      const hasValue=rawValue!==null&&Number.isFinite(value);
      const width=hasValue?Math.max(0,Math.min(100,value/Number(metric[2]||1)*100)):0;
      const isRating=metric[3]==="/5"||metric[3]==="/10";
      const visual=hasValue&&isRating?compareRatingStars(value,Number(metric[3].slice(1))):`<i><b style="width:${width}%"></b></i>`;
      return `<div class="compare-metric-value" style="--compare-color:${comparePalette[entryIndex]||comparePalette[0]}"><span>${escapeHTML(entry.label)}</span>${visual}<strong>${hasValue?`${value.toFixed(1)}${metric[3]}`:"—"}</strong></div>`;
    }).join("")}</div>
  </article>`).join(""):"";
  const firstEmptySlot=selections.findIndex((value)=>!value);
  const selectedCount=selectedEntries.length;
  const pickerChoices=isGroupMode?groups.map((group)=>({value:group,label:group,detail:`${roster.filter((player)=>String(player.group||"").trim()===group).length} คน`})):roster.map((player)=>({
    value:String(player.id),
    label:String(player.nickname||player.name||"นักเตะ"),
    detail:[player.group,player.position].filter(Boolean).join(" · ")
  }));
  const usedValues=new Set(selections.filter(Boolean).map(String));
  const pickerSearch=String(comparePickerSearch||"").trim().toLocaleLowerCase();
  const pickerItems=pickerChoices.filter((item)=>!usedValues.has(String(item.value))
    &&(!pickerSearch||`${item.label} ${item.detail}`.toLocaleLowerCase().includes(pickerSearch)));
  const comparisonLegend=selectedEntries.map((entry,index)=>`<span class="compare-legend-item" style="--compare-color:${comparePalette[index]||comparePalette[0]}"><i></i>${escapeHTML(entry.label)}</span>`).join("");
  const detailedRowsBySection=new Map();
  selectedEntries.forEach((entry)=>entry.details.forEach((detail)=>{
    if(!detailedRowsBySection.has(detail.section))detailedRowsBySection.set(detail.section,new Map());
    const sectionRows=detailedRowsBySection.get(detail.section);
    if(!sectionRows.has(detail.key))sectionRows.set(detail.key,detail);
  }));
  const detailedTable=selectedEntries.length>=2?`<details class="compare-deep-dive" open>
    <summary><span><strong>ข้อมูลเปรียบเทียบโดยละเอียด</strong><small>คะแนนรายด้าน สุขภาพ สมรรถภาพ และสถิติสะสม</small></span><i aria-hidden="true">⌄</i></summary>
    <div class="compare-detail-scroll"><div class="compare-detail-table" style="--compare-count:${selectedCount}">
      <div class="compare-detail-head"><strong>ตัวชี้วัด</strong>${selectedEntries.map((entry,index)=>`<span style="--compare-color:${comparePalette[index]||comparePalette[0]}"><i></i><strong>${escapeHTML(entry.label)}</strong><small>${escapeHTML(entry.detail)}</small></span>`).join("")}</div>
      ${[...detailedRowsBySection.entries()].map(([section,rows])=>`<div class="compare-detail-section-heading">${escapeHTML(section)}</div>${[...rows.values()].map((definition)=>`<div class="compare-detail-row">
        <span class="compare-detail-label">${escapeHTML(definition.label)}</span>
        ${selectedEntries.map((entry)=>{
          const row=entry.details.find((item)=>item.key===definition.key);
          const hasValue=row&&row.value!==null&&Number.isFinite(row.value);
          const precision=isGroupMode&&row?.precision===0?1:(row?.precision??definition.precision??1);
          const unit=row?.unit||definition.unit||"";
          const displayUnit=isGroupMode&&["ครั้ง","รอบ","รายการ","แมตช์","เซ็ต","ท่า"].includes(unit)?`${unit}/คน`:unit;
          const value=hasValue?`${Number(row.value).toFixed(precision)}${displayUnit}`:"—";
          const note=!row?"ไม่มีข้อมูล":isGroupMode?`มีข้อมูล ${row.contributors}/${row.membersCount} คน`:row.note||(row.observations?`จาก ${row.observations} รายการ`:"");
          const stars=hasValue&&(unit==="/5"||unit==="/10")?compareRatingStars(Number(row.value),Number(unit.slice(1))):"";
          return `<span class="compare-detail-value"><strong>${value}</strong>${stars}<small>${escapeHTML(note)}</small></span>`;
        }).join("")}
      </div>`).join("")}`).join("")}
    </div></div>
    <small class="compare-detail-footnote">${isGroupMode?"รุ่นแสดงค่าเฉลี่ยต่อคน โดยนับเฉพาะผู้เล่นที่มีข้อมูลในตัวชี้วัดนั้น":"แสดงค่าเฉลี่ยหรือผลล่าสุดจากข้อมูลที่บันทึกไว้ของนักเตะแต่ละคน"}</small>
  </details>`:"";
  const pickerPanel=comparePickerSlot>=0?`<section class="compare-picker-panel">
    <header><div><strong>เลือก${isGroupMode?"รุ่น":"นักเตะ"}</strong><small>เลือกได้ไม่ซ้ำกัน สูงสุด 4 ${isGroupMode?"รุ่น":"คน"}</small></div><button type="button" data-action="compare-picker-close" aria-label="ปิด">×</button></header>
    <label class="compare-picker-search"><span aria-hidden="true">⌕</span><input id="compare-picker-search" type="search" value="${escapeHTML(comparePickerSearch)}" placeholder="ค้นหา${isGroupMode?"รุ่น":"นักเตะ"}" aria-label="ค้นหา${isGroupMode?"รุ่น":"นักเตะ"}"></label>
    <div class="compare-picker-list">${pickerItems.length?pickerItems.map((item)=>`<button type="button" class="compare-picker-option" data-action="compare-select-item" data-value="${escapeHTML(item.value)}" data-slot-index="${comparePickerSlot}"><span class="compare-picker-option-icon" aria-hidden="true">${isGroupMode?"♟":'＋'}</span><span><strong>${escapeHTML(item.label)}</strong><small>${escapeHTML(item.detail)}</small></span><i aria-hidden="true">›</i></button>`).join(""):`<p class="compare-picker-empty">ไม่พบรายการที่เลือกได้ในสนามนี้</p>`}</div>
  </section>`:"";
  const emptyState=selectedCount<2?`<section class="compare-empty">
    <span class="compare-empty-icon" aria-hidden="true">⚖</span>
    <strong>${selectedCount?`เลือกเพิ่มอีกอย่างน้อย 1 ${isGroupMode?"รุ่น":"คน"}`:`เลือก${isGroupMode?"รุ่น":"นักเตะ"} 2–4 ${isGroupMode?"รุ่น":"คน"} เพื่อเริ่มเปรียบเทียบ`}</strong>
    <small>${isGroupMode?"ดูค่าเฉลี่ยของแต่ละรุ่น":"เลือกนักเตะ 2–4 คนเพื่อเทียบข้อมูลร่วมกัน"}</small>
    ${firstEmptySlot>=0?`<button type="button" class="compare-empty-cta" data-action="compare-open-picker" data-slot-index="${firstEmptySlot}">＋ ${selectedCount?"เพิ่ม":"เลือก"}${isGroupMode?"รุ่น":"นักเตะ"}</button>`:""}
  </section>`:`<section class="compare-results">
    <header><div><strong>ผลการเปรียบเทียบ</strong><small>${selectedCount} ${isGroupMode?"รุ่น":"คน"} · — หมายถึงยังไม่มีข้อมูล</small></div><div class="compare-result-legend">${comparisonLegend}</div></header>
    <div class="compare-report-actions"><span>บันทึกเป็นไฟล์ หรือแชร์รายงานฉบับละเอียด</span><div>
      <button type="button" class="button button-secondary button-small" data-action="compare-export-csv">ดาวน์โหลด CSV</button>
      <button type="button" class="button button-secondary button-small" data-action="compare-print">พิมพ์ / บันทึก PDF</button>
      <button type="button" class="button button-primary button-small" data-action="compare-share">แชร์รายงาน</button>
    </div></div>
    <div class="compare-metric-grid">${metricCards}</div>
    ${detailedTable}
  </section>`;
  return `<div class="compare-page">
    <header class="compare-hero"><span class="compare-hero-icon" aria-hidden="true">⇄</span><span><strong>เปรียบเทียบนักเตะ</strong><small>วิเคราะห์ข้อมูลเพื่อเปรียบเทียบพัฒนาการอย่างชัดเจน</small></span><span class="compare-hero-mark" aria-hidden="true">⚖</span></header>
    <nav class="compare-mode-tabs" role="tablist" aria-label="รูปแบบการเปรียบเทียบ">
      <button type="button" class="${!isGroupMode?"active":""}" data-action="compare-mode" data-mode="players" aria-pressed="${!isGroupMode}">รายคน</button>
      <button type="button" class="${isGroupMode?"active":""}" data-action="compare-mode" data-mode="groups" aria-pressed="${isGroupMode}">เฉลี่ยรายรุ่น</button>
    </nav>
    <section class="compare-scope"><label for="compare-branch-filter">สนาม</label><select id="compare-branch-filter"><option value="">สนาม: ทุกสนาม (${data.players.length})</option>${branchOptions}</select></section>
    <section class="compare-slots" aria-label="รายการที่เลือก">${slots}</section>
    ${pickerPanel}
    ${emptyState}
  </div>`;
}

function buildCompareExportRows(results) {
  if(!results)return null;
  const participants=[...results.querySelectorAll(".compare-detail-head > span > strong")]
    .map((item)=>item.textContent.trim());
  if(participants.length<2)return null;
  const rows=[["ส่วน","ตัวชี้วัด",...participants]];
  [...results.querySelectorAll(".compare-metric-card")].forEach((card)=>{
    const label=card.querySelector("header span")?.textContent?.trim()||"ภาพรวม";
    const values=[...card.querySelectorAll(".compare-metric-value")].map((item)=>item.querySelector("strong")?.textContent?.trim()||"—");
    rows.push(["ภาพรวม",label,...participants.map((_,index)=>values[index]||"—")]);
  });
  const detailTable=results.querySelector(".compare-detail-table");
  let section="";
  [...(detailTable?.children||[])].forEach((item)=>{
    if(item.classList?.contains("compare-detail-section-heading")){
      section=item.textContent.trim();
      return;
    }
    if(!item.classList?.contains("compare-detail-row"))return;
    const label=item.querySelector(".compare-detail-label")?.textContent?.trim()||"";
    const values=[...item.querySelectorAll(".compare-detail-value")].map((cell)=>{
      const value=cell.querySelector("strong")?.textContent?.trim()||"—";
      const note=cell.querySelector("small")?.textContent?.trim()||"";
      return note?`${value} (${note})`:value;
    });
    rows.push([section,label,...participants.map((_,index)=>values[index]||"—")]);
  });
  return {participants,rows};
}

function compareRowsToCsv(rows) {
  const csvCell=(value)=>{
    const text=String(value??"");
    const safeText=/^\s*[=+\-@]/.test(text)?`'${text}`:text;
    return `"${safeText.replace(/"/g,'""')}"`;
  };
  return `\uFEFF${rows.map((row)=>row.map(csvCell).join(",")).join("\r\n")}`;
}

function exportCompareCsv() {
  const report=buildCompareExportRows(document.querySelector(".compare-results"));
  if(!report){showToast("เลือกอย่างน้อย 2 รายการก่อนบันทึกผลเปรียบเทียบ");return;}
  downloadFile(`player-comparison-${todayISO()}.csv`,compareRowsToCsv(report.rows),"text/csv;charset=utf-8");
  showToast("ดาวน์โหลดผลเปรียบเทียบเป็น CSV แล้ว");
}

async function shareCompareReport() {
  const report=buildCompareExportRows(document.querySelector(".compare-results"));
  if(!report){showToast("เลือกอย่างน้อย 2 รายการก่อนแชร์ผลเปรียบเทียบ");return;}
  const title="รายงานเปรียบเทียบนักเตะ";
  const text=[
    `${title} · ${data.academy?.name||"อคาเดมี"}`,
    `วันที่ ${todayISO()}`,
    ...report.rows.slice(1).map(([section,label,...values])=>`${section} · ${label}: ${values.map((value,index)=>`${report.participants[index]} ${value}`).join(" | ")}`)
  ].join("\n");
  if(typeof File==="function"&&typeof navigator.share==="function"&&typeof navigator.canShare==="function"){
    const file=new File([compareRowsToCsv(report.rows)],`player-comparison-${todayISO()}.csv`,{type:"text/csv;charset=utf-8"});
    let canShareFile=false;
    try{canShareFile=navigator.canShare({files:[file]});}
    catch(error){console.warn("File sharing is unavailable in this browser.",error);}
    if(canShareFile){
      try{await navigator.share({files:[file],title,text:`${title} · ${data.academy?.name||"อคาเดมี"}`});return;}
      catch(error){if(error?.name==="AbortError")return;console.warn("Could not share comparison file; trying text sharing.",error);}
    }
  }
  if(typeof navigator.share==="function"){
    try{await navigator.share({title,text});return;}
    catch(error){if(error?.name==="AbortError")return;console.error("Could not share comparison report.",error);}
  }
  if(navigator.clipboard?.writeText){
    try{await navigator.clipboard.writeText(text);showToast("คัดลอกรายงานแล้ว · นำไปส่งต่อได้");return;}
    catch(error){console.error("Could not copy comparison report.",error);}
  }
  downloadFile(`player-comparison-${todayISO()}.txt`,text,"text/plain;charset=utf-8");
  showToast("แชร์ไม่ได้ · ดาวน์โหลดสรุปรายงานเป็นไฟล์ข้อความแล้ว");
}

function getPlayerAttendanceReportEntries(playerId) {
  const entries=data.attendance.filter((item)=>String(item.playerId)===String(playerId));
  const periodEntries=playerAttendancePeriodMode==="range"
    ?entries.filter((item)=>String(item.date||"")>=playerAttendanceRangeStart&&String(item.date||"")<=playerAttendanceRangeEnd)
    :entries.filter((item)=>String(item.date||"").startsWith(playerAttendanceMonth));
  return periodEntries.sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
}

function getPlayerAttendancePeriodLabel() {
  if(playerAttendancePeriodMode==="range"){
    return `${formatDate(playerAttendanceRangeStart)} – ${formatDate(playerAttendanceRangeEnd)}`;
  }
  const [year,month]=playerAttendanceMonth.split("-").map(Number);
  return new Intl.DateTimeFormat("th-TH",{month:"short",year:"numeric"}).format(new Date(year,month-1,1));
}

function renderPlayerAttendance() {
  const branches=Array.isArray(data.branches)?data.branches:[];
  const allPlayers=data.players.filter((player)=>!["ย้ายอคาเดมี","จบหลักสูตร"].includes(player.status));
  const playerBranchId=(player)=>String(player.branch||player.branch_id||player.branchId||"");
  if(playerAttendanceBranchFilter&&!branches.some((branch)=>String(branch.id)===playerAttendanceBranchFilter)
    &&playerAttendanceBranchFilter!=="__unassigned__")playerAttendanceBranchFilter="";
  const selectedBranch=branches.find((item)=>String(item.id)===playerAttendanceBranchFilter);
  const inBranch=(player)=>!playerAttendanceBranchFilter
    ||(playerAttendanceBranchFilter==="__unassigned__"?!playerBranchId(player)
      :playerBranchId(player)===playerAttendanceBranchFilter||playerBranchId(player)===String(selectedBranch?.name||""));
  const branchPlayers=allPlayers.filter(inBranch);
  const groups=[...new Set(branchPlayers.map((player)=>String(player.group||"").trim()||"ไม่ระบุรุ่น"))]
    .sort((a,b)=>{
      const aAge=Number(String(a).match(/\d+/)?.[0]||999);
      const bAge=Number(String(b).match(/\d+/)?.[0]||999);
      return aAge-bAge||a.localeCompare(b,"th");
    });
  if(playerAttendanceGroupFilter&&!groups.includes(playerAttendanceGroupFilter))playerAttendanceGroupFilter="";
  const groupPlayers=branchPlayers.filter((player)=>!playerAttendanceGroupFilter
    ||(String(player.group||"").trim()||"ไม่ระบุรุ่น")===playerAttendanceGroupFilter);
  const sortBy={
    nickname:(a,b)=>String(a.nickname||a.name||"").localeCompare(String(b.nickname||b.name||""),"th"),
    name:(a,b)=>String(a.name||a.nickname||"").localeCompare(String(b.name||b.nickname||""),"th"),
    group:(a,b)=>String(a.group||"").localeCompare(String(b.group||""),"th")
      ||String(a.nickname||a.name||"").localeCompare(String(b.nickname||b.name||""),"th")
  }[playerAttendanceSort]||((a,b)=>String(a.nickname||a.name||"").localeCompare(String(b.nickname||b.name||""),"th"));
  const players=[...groupPlayers].sort(sortBy);
  const requestedPlayerId=String(playerAttendanceSelectedPlayerId||"");
  const player=players.find((item)=>String(item.id)===requestedPlayerId)||null;
  const branchOptions=`<option value="">ทุกสนาม</option>${branches.map((item)=>`<option value="${escapeHTML(item.id)}" ${String(item.id)===playerAttendanceBranchFilter?"selected":""}>${escapeHTML(item.name||item.id)}</option>`).join("")}${allPlayers.some((item)=>!playerBranchId(item))?`<option value="__unassigned__" ${playerAttendanceBranchFilter==="__unassigned__"?"selected":""}>ไม่ระบุสนาม</option>`:""}`;
  const groupChips=`<button type="button" class="player-attendance-group-chip ${!playerAttendanceGroupFilter?"is-selected":""}" data-action="player-attendance-group" data-group="">ทั้งหมด <i>${branchPlayers.length}</i></button>${groups.map((group)=>`<button type="button" class="player-attendance-group-chip ${playerAttendanceGroupFilter===group?"is-selected":""}" data-action="player-attendance-group" data-group="${escapeHTML(group)}">${escapeHTML(group)} <i>${branchPlayers.filter((item)=>(String(item.group||"").trim()||"ไม่ระบุรุ่น")===group).length}</i></button>`).join("")}`;
  const playerCards=players.map((item)=>{
    const lastEntry=data.attendance.filter((record)=>String(record.playerId)===String(item.id))
      .sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")))[0];
    const lastDate=String(lastEntry?.date||"");
    const daysAgo=/^\d{4}-\d{2}-\d{2}$/.test(lastDate)
      ?Math.max(0,Math.floor((new Date(`${String(todayISO())}T00:00:00`)-new Date(`${lastDate}T00:00:00`))/86400000))
      :null;
    const lastSeen=daysAgo===null?"ยังไม่มีประวัติ":`บันทึก ${daysAgo} วัน`;
    return `<button type="button" class="player-attendance-roster-card" data-action="player-attendance-open" data-player-id="${escapeHTML(item.id)}">
      ${renderPlayerAvatar(item,"player-attendance-roster-avatar")}
      <span class="player-attendance-roster-copy"><strong>${escapeHTML(item.nickname||item.name||"ไม่ระบุชื่อ")}</strong><small>${escapeHTML(item.group||"ไม่ระบุรุ่น")} · ${escapeHTML(lastSeen)}</small></span><i aria-hidden="true">›</i>
    </button>`;
  }).join("");
  if(!player)return `<div class="player-attendance-report">
    <header class="player-attendance-report-hero"><div><span class="player-attendance-kicker">INDIVIDUAL ATTENDANCE</span><h2>รายงานเข้าเรียนรายคน</h2><p>ค้นหาและเลือกนักเตะเพื่อดูประวัติการเข้าเรียน</p></div><span class="player-attendance-hero-mark" aria-hidden="true">▦</span></header>
    <section class="player-attendance-roster-controls">
      <label class="player-attendance-branch-filter"><span>เลือกสนาม</span><select id="player-attendance-branch">${branchOptions}</select></label>
      <div class="player-attendance-group-filter"><strong>รุ่น</strong><div>${groupChips}</div></div>
      <div class="player-attendance-sort"><span>เรียง:</span>${[["nickname","ชื่อเล่น"],["name","ชื่อจริง"],["group","รุ่น"]].map(([key,label])=>`<button type="button" class="${playerAttendanceSort===key?"is-selected":""}" data-action="player-attendance-sort" data-sort="${key}">${label}</button>`).join("")}</div>
    </section>
    <div class="player-attendance-roster-heading"><strong>เลือกรายชื่อนักเตะ</strong><span>${players.length} คน</span></div>
    ${playerCards?`<section class="player-attendance-roster-grid" aria-label="รายชื่อนักเตะ">${playerCards}</section>`:`<div class="player-attendance-empty"><span aria-hidden="true">♟</span><strong>ไม่พบนักเตะในตัวกรองนี้</strong><small>ลองเลือกสนามหรือรุ่นอื่น</small></div>`}
  </div>`;
  const playerId=String(player.id);
  const entries=getPlayerAttendanceReportEntries(playerId);
  const checked=entries.filter((item)=>item.status!=="ยังไม่เช็ค");
  const present=checked.filter((item)=>["มา","สาย"].includes(item.status)).length;
  const rate=checked.length?Math.round(present/checked.length*100):null;
  const academyName=String(data.academy?.name||"อคาเดมีของฉัน");
  const academyInitial=academyName.trim().charAt(0).toLocaleUpperCase()||"A";
  const academyLogoPath=String(data.academy?.profilePhotoPath||"");
  const safeAcademyLogoPath=typeof currentAcademyId==="function"&&academyLogoPath.startsWith(`${currentAcademyId()}/`)?academyLogoPath:"";
  const monthLabel=getPlayerAttendancePeriodLabel();
  const statusLabels={"มา":"เข้าเรียน","สาย":"มาสาย","ขาด":"ขาดเรียน","ลา":"ลา","เจ็บ":"บาดเจ็บ","ยังไม่เช็ค":"ยังไม่เช็ค"};
  const attendanceRows=entries.map((item)=>`<article class="player-attendance-report-entry">
    <span class="player-attendance-report-date"><strong>${escapeHTML(formatDate(item.date))}</strong><small>${escapeHTML(item.date||"")}</small></span>
    <span class="player-attendance-status status-${escapeHTML(String(item.status||"unknown").replace(/[^\p{L}\p{N}]+/gu,"-"))}">${escapeHTML(statusLabels[item.status]||item.status||"ไม่ระบุ")}</span>
    <span class="player-attendance-report-note">${escapeHTML(item.note||"—")}</span>
  </article>`).join("");
  const reportRange=playerAttendancePeriodMode==="month"
    ?`<label class="player-attendance-month-select" for="player-attendance-month"><span aria-hidden="true">▦</span><input id="player-attendance-month" type="month" value="${escapeHTML(playerAttendanceMonth)}" aria-label="เลือกเดือนที่รายงาน"></label>`
    :`<div class="player-attendance-range-select"><label>ตั้งแต่<input id="player-attendance-range-start" type="date" value="${escapeHTML(playerAttendanceDraftRangeStart)}"></label><span>ถึง</span><label>ถึงวันที่<input id="player-attendance-range-end" type="date" value="${escapeHTML(playerAttendanceDraftRangeEnd)}"></label><button type="button" class="player-attendance-range-apply" data-action="player-attendance-apply-range">แสดงรายงาน</button></div>`;
  const statusTotals=[["มา",checked.filter((item)=>item.status==="มา").length],["สาย",checked.filter((item)=>item.status==="สาย").length],
    ["ขาด",checked.filter((item)=>item.status==="ขาด").length],["ลา",checked.filter((item)=>item.status==="ลา").length],
    ["เจ็บ",checked.filter((item)=>item.status==="เจ็บ").length]];
  return `<div class="player-attendance-report">
    <header class="player-attendance-report-hero">
      <div><span class="player-attendance-kicker">INDIVIDUAL ATTENDANCE</span><h2>รายงานเข้าเรียนรายคน</h2><p>ดูบันทึก มา / สาย / ขาด / ลา รายบุคคล สำหรับนักเรียนที่เลือก</p></div>
      <span class="player-attendance-hero-mark" aria-hidden="true">✓</span>
    </header>
    <section class="player-attendance-controls">
      <button type="button" class="player-attendance-back" data-action="player-attendance-back">‹ กลับไปรายชื่อนักเตะ</button>
      <div class="player-attendance-actions"><button type="button" class="button button-secondary" data-action="player-attendance-export">ดาวน์โหลด CSV</button><button type="button" class="button button-primary" data-action="print">พิมพ์ / บันทึก PDF</button></div>
    </section>
    <nav class="player-attendance-period-tabs" aria-label="ช่วงเวลารายงาน">
      <button type="button" class="${playerAttendancePeriodMode==="month"?"is-selected":""}" data-action="player-attendance-period" data-mode="month"><span aria-hidden="true">▦</span> รายเดือน</button>
      <button type="button" class="${playerAttendancePeriodMode==="range"?"is-selected":""}" data-action="player-attendance-period" data-mode="range"><span aria-hidden="true">▦</span> กำหนดช่วงเวลา</button>
    </nav>
    ${reportRange}
    <article class="player-attendance-monthly-card">
      <header class="player-attendance-monthly-card-head">
        <div class="player-attendance-academy">
          <span class="player-attendance-academy-logo player-photo"${safeAcademyLogoPath?` data-player-photo-path="${escapeHTML(safeAcademyLogoPath)}"`:""} data-player-photo-initial="${escapeHTML(academyInitial)}">${safeAcademyLogoPath?"":escapeHTML(academyInitial)}</span>
          <div><small>${escapeHTML(academyName.toLocaleUpperCase())}</small><strong>รายงานการเข้าเรียน</strong><span>${escapeHTML(monthLabel)}</span></div>
        </div>
        <span class="player-attendance-report-chip">ATTENDANCE</span>
      </header>
      <section class="player-attendance-monthly-player">
        ${renderPlayerAvatar(player,"player-attendance-monthly-avatar")}
        <div><strong>${escapeHTML(player.nickname||player.name||"ไม่ระบุชื่อ")}</strong><small>${escapeHTML(player.group||"ไม่ระบุรุ่น")}${player.name&&player.name!==player.nickname?` · ${escapeHTML(player.name)}`:""}</small></div>
        <span class="player-attendance-monthly-rate"><strong>${rate===null?"—":`${rate}%`}</strong><small>อัตราเข้าเรียน</small></span>
      </section>
      <section class="player-attendance-monthly-body">
        <div class="player-attendance-monthly-summary"><strong>สรุปการเข้าเรียน</strong><span>${present}/${checked.length} วันเข้าเรียน</span></div>
        <div class="player-attendance-status-totals">${statusTotals.map(([label,count])=>`<span><i class="status-dot status-${escapeHTML(String(label).replace(/[^\p{L}\p{N}]+/gu,"-"))}"></i>${escapeHTML(label)} <strong>${count}</strong></span>`).join("")}</div>
        ${entries.length?`<div class="player-attendance-report-entries">${attendanceRows}</div>`:`<div class="player-attendance-monthly-empty"><span aria-hidden="true">▤</span><strong>ยังไม่มีข้อมูลเช็คชื่อ${playerAttendancePeriodMode==="month"?"ในเดือนนี้":"ในช่วงวันที่เลือก"}</strong></div>`}
        <footer class="player-attendance-monthly-footer"><span>บันทึกทั้งหมด ${entries.length} รายการ</span><span>สร้างรายงาน ${escapeHTML(formatDate(todayISO()))}</span></footer>
      </section>
    </article>
    <section class="player-attendance-report-safety">
      <span aria-hidden="true">ⓘ</span><span>แสดงผลการเช็คชื่อของนักเตะที่เลือก เฉพาะวันที่อยู่ในช่วงรายงานนี้</span>
    </section>
  </div>`;
}

function exportPlayerAttendanceCsv() {
  const playerId=String(playerAttendanceSelectedPlayerId||"");
  const player=data.players.find((item)=>String(item.id)===playerId);
  if(!player){showToast("เลือกนักเตะก่อนดาวน์โหลดรายงาน");return;}
  const rows=[["วันที่","นักเตะ","รุ่น","สนาม","สถานะ","หมายเหตุ"]];
  getPlayerAttendanceReportEntries(playerId)
    .forEach((item)=>rows.push([item.date||"",player.nickname||player.name||"",player.group||"",branchName(player.branch)||"",item.status||"",item.note||""]));
  const csvCell=(value)=>{
    const text=String(value??"");
    const safeText=/^\s*[=+\-@]/.test(text)?`'${text}`:text;
    return `"${safeText.replace(/"/g,'""')}"`;
  };
  downloadFile(`attendance-${String(player.nickname||player.name||"player").replace(/[<>:"/\\|?*\u0000-\u001F]/g,"-")}-${playerAttendancePeriodMode==="month"?playerAttendanceMonth:`${playerAttendanceRangeStart}-to-${playerAttendanceRangeEnd}`}.csv`,
    `\uFEFF${rows.map((row)=>row.map(csvCell).join(",")).join("\r\n")}`,"text/csv;charset=utf-8");
  showToast("ดาวน์โหลดรายงานการเข้าเรียนตามช่วงเวลาที่เลือกแล้ว");
}

function playerProfileTable(title, records, columns) {
  const entries = [...records].sort((a, b) => String(b.date || b.month || b.dueDate || "").localeCompare(String(a.date || a.month || a.dueDate || "")));
  return `<section class="panel player-profile-history"><div class="panel-heading"><div><h3>${escapeHTML(title)}</h3><p>${records.length} รายการ${records.length > 10 ? " · แสดง 10 รายการล่าสุด" : ""}</p></div></div>
    ${entries.length ? `<div class="table-wrap"><table><thead><tr>${columns.map(([label]) => `<th>${escapeHTML(label)}</th>`).join("")}</tr></thead><tbody>${entries.slice(0, 10).map((record) => `<tr>${columns.map(([, render]) => `<td>${render(record)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : `<div class="empty-state">ยังไม่มีข้อมูล ${escapeHTML(title)} ที่บันทึกไว้</div>`}
  </section>`;
}

function renderPlayerProfileAttendanceCalendar(playerId) {
  const [yearText, monthText] = playerProfileMonth.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const firstDay = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const monthLabel = new Intl.DateTimeFormat("th-TH", { month: "short", year: "numeric" }).format(firstDay);
  const records = data.attendance.filter((item) => item.playerId === playerId && String(item.date || "").startsWith(playerProfileMonth));
  const tracked = records.filter((item) => item.status && item.status !== "ยังไม่เช็ค");
  const attended = tracked.filter((item) => ["มา", "สาย"].includes(item.status)).length;
  const late = tracked.filter((item) => item.status === "สาย").length;
  const absent = tracked.filter((item) => item.status === "ขาด").length;
  const statusByDate = new Map(records.map((item) => [item.date, item.status]));
  const statusLabels = { "มา": "เข้าเรียน", "สาย": "มาสาย", "ขาด": "ขาด", "ลา": "ลา", "เจ็บ": "บาดเจ็บ" };
  const statusIcons = { "มา": "✓", "สาย": "•", "ขาด": "×", "ลา": "↗", "เจ็บ": "!" };
  const weekdayLabels = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
  const blanks = Array.from({ length: firstDay.getDay() }, () => `<span class="player-calendar-blank" aria-hidden="true"></span>`).join("");
  const dayCells = Array.from({ length: daysInMonth }, (_, index) => {
    const day = index + 1;
    const date = `${playerProfileMonth}-${String(day).padStart(2, "0")}`;
    const status = statusByDate.get(date) || "";
    const statusClass = status ? ` ${status === "มา" ? "present" : status === "สาย" ? "late" : status === "ขาด" ? "absent" : status === "ลา" ? "leave" : status === "เจ็บ" ? "injured" : ""}` : "";
    const todayClass = date === todayISO() ? " today" : "";
    const label = `${formatDate(date)}${status ? ` · ${statusLabels[status] || status}` : ""}`;
    return `<span class="player-calendar-day${statusClass}${todayClass}" aria-label="${escapeHTML(label)}"><span>${day}</span>${status ? `<small>${statusIcons[status] || "•"}</small>` : ""}</span>`;
  }).join("");
  const attendanceRate = tracked.length ? `${Math.round(attended / tracked.length * 100)}%` : "—";
  return `<section class="panel player-profile-attendance">
    <div class="panel-heading player-calendar-heading"><div><h3>การซ้อม</h3><p>ประวัติการเช็คชื่อรายเดือน</p></div><div class="player-calendar-month"><button type="button" aria-label="เดือนก่อน" data-player-profile-month="-1">‹</button><strong>${escapeHTML(monthLabel)}</strong><button type="button" aria-label="เดือนถัดไป" data-player-profile-month="1">›</button></div></div>
    <div class="player-attendance-stats"><article><strong>${attendanceRate}</strong><small>เข้าเรียน</small></article><article><strong>${late}</strong><small>มาสาย</small></article><article><strong>${absent}</strong><small>ขาด</small></article></div>
    <div class="player-attendance-calendar" aria-label="ปฏิทินการเช็คชื่อ"><div class="player-calendar-weekdays">${weekdayLabels.map((day) => `<span>${day}</span>`).join("")}</div><div class="player-calendar-days">${blanks}${dayCells}</div></div>
    <div class="player-calendar-legend"><span><i class="present">✓</i> มา</span><span><i class="late">•</i> สาย</span><span><i class="absent">×</i> ขาด</span><span><i class="leave">↗</i> ลา</span><span><i class="injured">!</i> เจ็บ</span></div>
    ${tracked.length ? "" : `<p class="player-calendar-empty">เดือนนี้ยังไม่มีข้อมูลเช็คชื่อ</p>`}
  </section>`;
}

function renderPlayerProfile() {
  const player = data.players.find((item) => item.id === selectedPlayerProfileId);
  if (!player) {
    if (!currentUser || data.players.length === 0) {
      return `<section class="panel"><div class="empty-state"><strong>กำลังโหลดข้อมูลนักเตะ...</strong><p>กรุณารอสักครู่ ระบบกำลังเชื่อมต่อ Supabase</p></div></section>`;
    }
    return `<section class="panel"><div class="empty-state"><strong>ไม่พบข้อมูลนักเตะ</strong><button type="button" class="button button-secondary" data-player-profile-back>กลับหน้าก่อนหน้า</button></div></section>`;
  }
  const related = (collection) => data[collection].filter((item) => item.playerId === player.id);
  const stats = metricsForPlayer(player.id);
  const wellness = related("wellness");
  const rpeValues = wellness.map((item) => Number(item.rpe)).filter((value) => Number.isFinite(value) && value > 0);
  const averageRpe = rpeValues.length ? (rpeValues.reduce((sum, value) => sum + value, 0) / rpeValues.length).toFixed(1) : "—";
  const attendance = related("attendance").filter((item) => item.status !== "ยังไม่เช็ค");
  const attended = attendance.filter((item) => ["มา", "สาย"].includes(item.status)).length;
  const trainingCount = related("scores").length + related("gymLogs").length + related("fitnessTests").length;
  const totalRpe = rpeValues.reduce((sum, value) => sum + value, 0);
  const totalRpeLabel = rpeValues.length ? Number(totalRpe.toFixed(1)) : "—";
  const skillValue = Number(player.skill) > 0 ? Number(player.skill) : Number(stats[1]?.[1] || 0) / 2;
  const skillScale = skillValue > 5 ? 100 : 5;
  const skillLabel = skillValue > 0 ? (skillScale === 100 ? String(Number(skillValue.toFixed(0))) : skillValue.toFixed(1)) : "—";
  const hasScore = related("scores").some((item) => trainingScoreValues(item).length > 0);
  const hasEnergy = wellness.some((item) => Number(item.energy) > 0);
  const hasDevelopment = related("developments").some((item) => Number(item.rating) > 0);
  const involved = (value) => (Array.isArray(value) ? value : String(value || "").split(/[,،\n]/))
    .map((item) => String(item).trim())
    .includes(String(player.id));
  const matches = data.matches.filter((item) => involved(item.players)
    || (Array.isArray(item.liveEvents) && item.liveEvents.some((entry) => String(entry.playerId) === String(player.id))));
  const playerMatchStats = matches.map((match) => {
    const events = (Array.isArray(match.liveEvents) ? match.liveEvents : [])
      .filter((entry) => String(entry.playerId) === String(player.id));
    const count = (type) => events.filter((entry) => entry.type === type).length;
    return {
      ...match,
      attributedEventCount: events.length,
      playerLiveStats: {
        shots: count("shots") + count("goals"),
        goals: count("goals"),
        assists: count("assists"),
        corners: count("corners"),
        fouls: count("fouls")
      }
    };
  });
  const playerMatchTotals = playerMatchStats.reduce((totals, match) => {
    Object.keys(totals).forEach((key) => { totals[key] += match.playerLiveStats[key]; });
    return totals;
  }, { shots: 0, goals: 0, assists: 0, corners: 0, fouls: 0 });
  const attributedMatches = playerMatchStats.filter((match) => match.attributedEventCount > 0).length;
  const hasAttributedStats = playerMatchStats.some((match) => match.attributedEventCount > 0);
  const lineups = data.lineups.filter((item) => involved(item.starters) || involved(item.substitutes));
  const recentActivities = [
    ...related("attendance").map((item) => ({ date: item.date, title: "เช็คชื่อ", detail: item.status || "ยังไม่เช็ค", icon: "✓" })),
    ...wellness.map((item) => ({ date: item.date, title: "Wellness", detail: item.rpe ? `RPE ${item.rpe}` : item.mood || "ประเมินแล้ว", icon: "♡" })),
    ...related("scores").map((item) => ({ date: item.date, title: "คะแนนฝึกซ้อม", detail: `${trainingScoreAverage(item)?.toFixed(1) || "—"}/10 · ${trainingScoreValues(item).length} ด้าน`, icon: "★" })),
    ...related("developments").map((item) => ({ date: item.date, title: "พัฒนาการ", detail: `${item.category || "ประเมิน"} · ${item.rating || "—"}/5`, icon: "↗" })),
    ...related("fitnessTests").map((item) => ({ date: item.date, title: "ทดสอบสมรรถภาพ", detail: `${item.test || "ทดสอบ"} · ${item.result ?? "—"} ${item.unit || ""}`.trim(), icon: "◎" })),
    ...related("gymLogs").map((item) => ({ date: item.date, title: "ฝึกในยิม", detail: item.exercise || "บันทึกการฝึก", icon: "▤" })),
    ...matches.map((item) => ({ date: item.date, title: "แมตช์", detail: `${item.name || "แข่งขัน"} · ${item.opponent || "ไม่ระบุคู่แข่ง"}`, icon: "⚽" }))
  ].filter((item) => item.date).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 5);
  const detailItems = [
    ["ชื่อ-นามสกุล", player.name], ["ชื่อเล่น", player.nickname], ["อายุ", player.age ? `${player.age} ปี` : ""],
    ["วันเกิด", formatDate(player.birthDate)], ["เพศ", player.gender], ["รุ่น / กลุ่ม", player.group],
    ["ส่วนสูง", player.heightCm ? `${player.heightCm} ซม.` : ""], ["น้ำหนัก", player.weightKg ? `${player.weightKg} กก.` : ""],
    ["ตำแหน่ง", player.position], ["โรงเรียน", player.school], ["สนาม / สาขา", branchName(player.branch)], ["วันที่สมัคร", formatDate(player.joined)],
    ["สถานะ", player.status], ["เหตุผลพักซ้อม", player.restReason], ["เริ่มพักซ้อม", formatDate(player.restSince)],
    ["ผู้ปกครอง", player.guardian], ["ความสัมพันธ์", player.guardianRelationship], ["เบอร์ติดต่อ", player.phone], ["ติดต่อสำรอง", player.guardianPhone2], ["สถานะยินยอม PDPA", player.guardianConsent],
    ["LINE", player.lineContact], ["Facebook", player.facebook], ["ค่าเรียนต่อเดือน", player.monthlyFee !== undefined && player.monthlyFee !== "" ? formatMoney(player.monthlyFee) : ""],
    ["สุขภาพ / ข้อควรระวัง", player.medical]
  ].filter(([, value]) => value !== null && value !== undefined && value !== "" && value !== "—");
  const textCell = (value) => escapeHTML(value === null || value === undefined || value === "" ? "—" : value);
  const dateCell = (value) => textCell(value ? formatDate(value) : "");
  const metricAvailability = [hasScore, hasEnergy, hasDevelopment];
  const trainingStats = stats.slice(1).map(([label, value, , suffix], index) => statCard(label, metricAvailability[index] ? `${Number(value).toFixed(1)}${suffix}` : "—", "♟", "จากข้อมูลที่บันทึก")).join("");
  const averageSkillForPlayer = (playerId) => {
    const values = data.scores.filter((item) => item.playerId === playerId).flatMap(trainingScoreValues).map((value) => value / 2);
    if (values.length) return values.reduce((sum, value) => sum + value, 0) / values.length;
    const rosterPlayer = data.players.find((item) => item.id === playerId);
    const rosterSkill = Number(rosterPlayer?.skill);
    return Number.isFinite(rosterSkill) && rosterSkill > 0 ? rosterSkill : null;
  };
  const playerSkillAverage = averageSkillForPlayer(player.id);
  const peerSkillValues = data.players.filter((item) => item.id !== player.id && player.group && item.group === player.group)
    .map((item) => averageSkillForPlayer(item.id)).filter((value) => value !== null);
  const peerSkillAverage = peerSkillValues.length ? peerSkillValues.reduce((sum, value) => sum + value, 0) / peerSkillValues.length : null;
  const latestWellness = [...wellness].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))[0];
  const lineupStatForPlayer = (item) => (item.playerStats || []).find((stats) => String(stats.playerId) === String(player.id)) || {};
  const recentRpe = wellness.filter((item) => item.date >= shiftDate(-6) && item.date <= todayISO())
    .map((item) => Number(item.rpe)).filter((value) => Number.isFinite(value) && value > 0);
  const sevenDayRpe = recentRpe.length ? recentRpe.reduce((sum, value) => sum + value, 0).toFixed(1) : "—";
  const monthKey = todayISO().slice(0, 7);
  const monthAtt = attendance.filter((item) => String(item.date || "").startsWith(monthKey));
  const monthAttended = monthAtt.filter((item) => ["มา", "สาย"].includes(item.status)).length;
  const monthAttRate = monthAtt.length ? `${Math.round(monthAttended / monthAtt.length * 100)}%` : "—";
  const skillRingPct = skillValue > 0 ? Math.min(100, Math.round((skillValue / skillScale) * 100)) : 0;
  return `<div class="player-profile-toolbar"><button type="button" class="button button-secondary" data-player-profile-back>← กลับ</button></div>
    <section class="panel player-profile-hero">
      <div class="player-profile-brand"><span>${escapeHTML(data.academy.name || "อคาเดมี")}</span><span>${escapeHTML(player.status || "ไม่ระบุสถานะ")}</span></div>
      <div class="player-profile-main">${renderPlayerAvatar(player, "player-profile-avatar")}
        <div class="player-profile-identity"><h2>${escapeHTML(player.nickname || player.name || "นักเตะ")}</h2><p>“${escapeHTML(player.name || "")}”</p>
          <div class="player-profile-badges">${player.group ? `<span>${escapeHTML(player.group)}</span>` : ""}${player.position ? `<span>⚽ ${escapeHTML(player.position)}</span>` : ""}${player.branch ? `<span>📍 ${escapeHTML(branchName(player.branch))}</span>` : ""}${player.age ? `<span>${escapeHTML(player.age)} ปี</span>` : ""}</div>
          <div class="player-profile-skill-row">
            <div class="player-profile-rating" style="--skill-pct:${skillRingPct}%" aria-label="ระดับทักษะ ${escapeHTML(skillLabel)} จาก ${skillScale}"><strong>${escapeHTML(skillLabel)}</strong></div>
            <div><strong>ทักษะเฉลี่ย</strong><small>เต็ม ${skillScale}</small></div>
          </div>
        </div>
      </div>
      <div class="player-hero-kpi-strip">
        <div><strong>${monthAttRate}</strong><small>เข้าซ้อมเดือนนี้</small></div>
        <div><strong>${monthAttended}/${monthAtt.length}</strong><small>ครั้งเดือนนี้</small></div>
        <div><strong>${escapeHTML(sevenDayRpe === "—" ? "0" : sevenDayRpe)}</strong><small>ภาระซ้อม (AU)</small></div>
        <div><strong>${latestWellness ? `${latestWellness.energy || "—"}/5` : "—"}</strong><small>${latestWellness ? "ความพร้อมล่าสุด" : "ยังไม่ประเมิน"}</small></div>
      </div>
    </section>
    <div class="player-profile-bottom-actions">
      <button type="button" class="button button-secondary" data-edit-id="${escapeHTML(player.id)}" data-edit-route="players">✏️ แก้ไขข้อมูล</button>
      <button type="button" class="button button-secondary" data-action="toggle-player-rest" data-player-id="${escapeHTML(player.id)}">${player.status === "พักซ้อม" ? "▶️ กลับมาฝึกซ้อม" : "⏸️ พักซ้อมชั่วคราว"}</button>
      <button type="button" class="button button-danger" data-delete-id="${escapeHTML(player.id)}" data-delete-route="players">🗑️ ลบนักเตะคนนี้</button>
    </div>
    <div class="player-profile-report-actions">
      <button type="button" class="player-profile-report-link development" data-player-profile-page="development" data-player-id="${escapeHTML(player.id)}"><span>🎯</span><strong>สรุปพัฒนาการ <em class="pill-new-tag">ใหม่</em></strong><small>ไฮไลต์ · เทียบช่วงก่อน</small></button>
      <button type="button" class="player-profile-report-link report" data-player-progress-report="${escapeHTML(player.id)}"><span>📄</span><strong>รายงานด่วน</strong><small>ส่งผู้ปกครอง</small></button>
    </div>
    <button type="button" class="player-profile-contact player-profile-parent-btn" data-action="open-parent-share-dialog" data-parent-scope="player" data-parent-value="${escapeHTML(player.id)}"><span>🔗</span><div><strong>สร้างลิงค์สำหรับผู้ปกครอง</strong><small>ให้ผู้ปกครองดูข้อมูลนักเตะได้ง่าย ๆ</small></div><span class="more-item-chevron">›</span></button>
    <section class="player-profile-contact"><span>☎</span><div><strong>ผู้ปกครอง</strong><small>${escapeHTML(player.guardian || "ยังไม่ได้ระบุ")}${player.phone ? ` · ${escapeHTML(player.phone)}` : ""}</small></div><button type="button" data-player-profile-section="details" aria-label="ดูรายละเอียดการติดต่อ">›</button></section>
    <section class="panel player-profile-recent"><div class="panel-heading"><div><h3>🕒 ล่าสุด</h3><p>เรียงตามวันที่บันทึก</p></div></div>
      ${recentActivities.length ? `<div class="player-profile-activity-list">${recentActivities.map((item) => `<article><span>${escapeHTML(item.icon)}</span><div><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.detail)}</small></div><time>${escapeHTML(formatDate(item.date, { day: "numeric", month: "short" }))}</time></article>`).join("")}</div>` : `<div class="empty-state">ยังไม่มีกิจกรรมที่บันทึกไว้</div>`}
    </section>
    <div class="player-profile-tabs" role="tablist" aria-label="หมวดข้อมูลนักเตะ">
      <button type="button" id="player-profile-tab-info" role="tab" aria-controls="player-profile-tab-content" aria-selected="${playerProfileTab === "info"}" data-player-profile-tab="info">ข้อมูล</button>
      <button type="button" id="player-profile-tab-skills" role="tab" aria-controls="player-profile-tab-content" aria-selected="${playerProfileTab === "skills"}" data-player-profile-tab="skills">ทักษะ</button>
      <button type="button" id="player-profile-tab-records" role="tab" aria-controls="player-profile-tab-content" aria-selected="${playerProfileTab === "records"}" data-player-profile-tab="records">บันทึก</button>
    </div>
    <div class="player-profile-tab-panel" id="player-profile-tab-content" role="tabpanel" aria-labelledby="player-profile-tab-${escapeHTML(playerProfileTab)}">
      ${playerProfileTab === "info" ? `<div class="player-profile-info">
        ${renderPlayerProfileAttendanceCalendar(player.id)}
        <div class="player-profile-summary" aria-label="สถิตินักเตะ">
          <article><strong>${attendance.length ? `${stats[0][1]}%` : "—"}</strong><small>อัตราเข้าเรียนทั้งหมด</small></article>
          <article><strong>${attendance.length ? `${attended}/${attendance.length}` : "—"}</strong><small>มา / สาย</small></article>
          <article><strong>${trainingCount}</strong><small>บันทึกฝึก / ทดสอบ</small></article>
          <article><strong>${escapeHTML(totalRpeLabel)}</strong><small>RPE รวม</small></article>
        </div>
        <section class="panel player-profile-body"><div class="panel-heading"><div><h3>ร่างกาย &amp; สุขภาพ</h3><p>การเติบโตจากข้อมูลล่าสุด</p></div></div>
          <div class="player-profile-health-stats"><article><small>สูง (ซม.)</small><strong>${escapeHTML(player.heightCm || "—")}</strong></article><article><small>หนัก (กก.)</small><strong>${escapeHTML(player.weightKg || "—")}</strong></article><article><small>BMI</small><strong>${player.heightCm && player.weightKg ? ((Number(player.weightKg)/((Number(player.heightCm)/100)**2)).toFixed(1)) : "—"}</strong></article></div>
          <details class="profile-measure-box"><summary>📏 บันทึกการวัดใหม่</summary>
            <form id="player-measurement-form" class="form-grid" data-player-id="${escapeHTML(player.id)}">
              <label class="field">ส่วนสูง (ซม.)<input name="heightCm" type="number" min="80" max="230" step="0.5" value="${escapeHTML(player.heightCm || "")}"></label>
              <label class="field">น้ำหนัก (กก.)<input name="weightKg" type="number" min="15" max="150" step="0.5" value="${escapeHTML(player.weightKg || "")}"></label>
              <div class="form-actions"><button type="submit" class="button button-primary button-small">บันทึกการวัด</button></div>
            </form>
          </details>
        </section>
        <section class="player-profile-contact"><span>▦</span><div><strong>ตารางฝึกซ้อม</strong><small>เปิดตารางกิจกรรมของอคาเดมี</small></div><button type="button" data-page="schedule" aria-label="เปิดตารางฝึกซ้อม">›</button></section>
        <details class="panel player-profile-basics" id="player-profile-details"><summary><span>📋 ข้อมูลพื้นฐาน · ${escapeHTML(player.nickname || player.name)} · ${escapeHTML(player.group || "ไม่ระบุรุ่น")}</span><small>${escapeHTML(player.status || "ไม่ระบุสถานะ")}</small></summary>
          ${detailItems.length ? `<dl class="player-profile-details">${detailItems.map(([label, value]) => `<div><dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value)}</dd></div>`).join("")}</dl>` : `<p class="player-profile-basics-empty">ยังไม่มีข้อมูลพื้นฐานเพิ่มเติม</p>`}
        </details>
      </div>` : ""}
      ${playerProfileTab === "skills" ? `<div class="player-profile-skills">
        <section class="panel player-profile-load"><div class="panel-heading"><div><h3>การซ้อม · RPE</h3><p>รวมคะแนน RPE ใน 7 วันล่าสุด ไม่รวมระยะเวลาซ้อม</p></div><strong>${escapeHTML(sevenDayRpe)} <small>RPE</small></strong></div>
          <p>ยังคำนวณ ACWR ไม่ได้ เพราะข้อมูลปัจจุบันไม่มีระยะเวลาซ้อม</p><button type="button" class="button button-secondary button-small" data-add-record="wellness" data-player-id="${escapeHTML(player.id)}" data-record-date="${escapeHTML(todayISO())}">บันทึก Wellness / RPE</button>
        </section>
        <section class="panel player-profile-peer"><div class="panel-heading"><div><h3>เทียบกับเพื่อนรุ่น ${escapeHTML(player.group || "")}</h3><p>คำนวณจากคะแนนทักษะที่บันทึกไว้</p></div></div>
          <div class="player-profile-peer-stats"><article><small>${escapeHTML(player.nickname || player.name || "นักเตะ")}</small><strong>${playerSkillAverage === null ? "—" : playerSkillAverage.toFixed(1)}</strong></article><article><small>ค่าเฉลี่ยเพื่อนร่วมรุ่น</small><strong>${peerSkillAverage === null ? "—" : peerSkillAverage.toFixed(1)}</strong></article></div>
          ${peerSkillAverage === null ? `<p>ยังไม่มีคะแนนของเพื่อนร่วมรุ่นสำหรับเปรียบเทียบ</p>` : `<small>คะแนนจากข้อมูลที่บันทึก · เต็ม 5</small>`}
        </section>
        <section class="panel player-profile-wellness"><div class="panel-heading"><div><h3>Wellness</h3><p>${latestWellness ? `ข้อมูลล่าสุด ${escapeHTML(formatDate(latestWellness.date))}` : "ยังไม่มีข้อมูล Wellness เพื่อประเมิน"}</p></div></div>
          <div class="player-profile-health-stats"><article><small>การนอน</small><strong>${escapeHTML(latestWellness?.sleep || "—")}</strong></article><article><small>พลังงาน</small><strong>${escapeHTML(latestWellness?.energy || "—")}</strong></article><article><small>อาการล้า</small><strong>${escapeHTML(latestWellness?.soreness || "—")}</strong></article></div>
          <button type="button" class="button button-secondary button-small" data-add-record="wellness" data-player-id="${escapeHTML(player.id)}" data-record-date="${escapeHTML(todayISO())}">เพิ่มการประเมิน</button>
        </section>
        <section class="panel player-profile-body"><div class="panel-heading"><div><h3>ร่างกาย &amp; สุขภาพ</h3><p>ข้อมูลจากการวัดที่บันทึกไว้</p></div></div>
          <div class="player-profile-health-stats"><article><small>สูง (ซม.)</small><strong>${escapeHTML(player.heightCm || "—")}</strong></article><article><small>หนัก (กก.)</small><strong>${escapeHTML(player.weightKg || "—")}</strong></article><article><small>BMI</small><strong>${player.heightCm && player.weightKg ? ((Number(player.weightKg)/((Number(player.heightCm)/100)**2)).toFixed(1)) : "—"}</strong></article></div>
          <p>${player.heightCm && player.weightKg ? "คำนวณจากส่วนสูงและน้ำหนักที่บันทึกไว้" : "ยังไม่มีข้อมูลวัดส่วนสูงหรือน้ำหนักในระบบ"}</p>
        </section>
        <div class="stats-grid player-profile-stats">${trainingStats}</div>
        <section class="player-profile-actions" aria-label="ทางลัดข้อมูลนักเตะ">
          <button type="button" class="player-profile-action score" data-add-record="scores" data-player-id="${escapeHTML(player.id)}" data-record-date="${escapeHTML(todayISO())}"><span>★</span><strong>บันทึกคะแนน</strong><small>ทักษะและความพยายาม</small></button>
          <button type="button" class="player-profile-action fitness" data-player-profile-page="fitness" data-player-id="${escapeHTML(player.id)}"><span>◎</span><strong>ผลสมรรถภาพ</strong><small>ดูผลทดสอบย้อนหลัง</small></button>
        </section>
      </div>` : ""}
      ${playerProfileTab === "records" ? `<div class="player-profile-history-grid">
        <section class="panel player-profile-match-summary">
          <div class="panel-heading"><div><h3>⚽ สถิติการแข่งขันสะสม</h3><p>คำนวณจากเหตุการณ์ที่บันทึกชื่อนักเตะคนนี้</p></div><span class="player-profile-match-count">${matches.length} แมตช์</span></div>
          <div class="player-profile-match-kpis">
            ${[["shots", "ยิงทั้งหมด", "◉"], ["goals", "ยิงเข้า / ประตู", "⚽"], ["assists", "แอสซิสต์", "↗"], ["corners", "คอร์เนอร์", "◷"], ["fouls", "ฟาวล์", "⚑"]].map(([key, label, icon]) => `<article><span aria-hidden="true">${icon}</span><strong>${hasAttributedStats ? playerMatchTotals[key] : "—"}</strong><small>${label}</small></article>`).join("")}
          </div>
          <p class="player-profile-match-note">${attributedMatches} แมตช์มีสถิติรายบุคคล${matches.length > attributedMatches ? " · แมตช์เก่าที่บันทึกเฉพาะยอดรวมไม่สามารถระบุชื่อย้อนหลังได้" : ""}</p>
        </section>
        ${playerProfileTable("ประวัติเช็คชื่อ", related("attendance"), [["วันที่", (item) => dateCell(item.date)], ["สถานะ", (item) => textCell(item.status)], ["หมายเหตุ", (item) => textCell(item.note)]])}
        ${playerProfileTable("Wellness และ RPE", wellness, [["วันที่", (item) => dateCell(item.date)], ["นอน", (item) => textCell(item.sleep)], ["พลังงาน", (item) => textCell(item.energy)], ["อาการล้า", (item) => textCell(item.soreness)], ["RPE", (item) => textCell(item.rpe)], ["ความพร้อม", (item) => textCell(item.mood)]])}
        ${playerProfileTable("คะแนนฝึกซ้อม", related("scores"), [["วันที่", (item) => dateCell(item.date)], ...TRAINING_SCORE_CATEGORIES.map(([key, label]) => [label, (item) => textCell(item[key])]), ["คะแนนเดิม (/5)", (item) => textCell([item.skill, item.effort, item.teamwork].some((value) => Number(value) > 0) ? `ทักษะ ${item.skill||"—"} · พยายาม ${item.effort||"—"} · ทีมเวิร์ก ${item.teamwork||"—"}` : "")], ["บันทึกโค้ช", (item) => textCell(item.note)]])}
        ${playerProfileTable("พัฒนาการ", related("developments"), [["วันที่", (item) => dateCell(item.date)], ["ด้านที่ประเมิน", (item) => textCell(item.category)], ["คะแนน", (item) => item.rating ? `${textCell(item.rating)}/5` : "—"], ["เป้าหมาย", (item) => textCell(item.goal)], ["ข้อสังเกต", (item) => textCell(item.note)]])}
        ${playerProfileTable("ทดสอบสมรรถภาพ", related("fitnessTests"), [["วันที่", (item) => dateCell(item.date)], ["รายการทดสอบ", (item) => textCell(item.test)], ["ผล", (item) => textCell(item.result)], ["หน่วย", (item) => textCell(item.unit)], ["หมายเหตุ", (item) => textCell(item.note)]])}
        ${playerProfileTable("บันทึกการฝึกในยิม", related("gymLogs"), [["วันที่", (item) => dateCell(item.date)], ["ท่าออกกำลังกาย", (item) => textCell(item.exercise)], ["เซ็ต", (item) => textCell(item.sets)], ["ครั้ง", (item) => textCell(item.reps)], ["น้ำหนัก", (item) => item.weight ? `${textCell(item.weight)} กก.` : "—"]])}
        ${playerProfileTable("แจ้งก่อนฝึก", related("preclass"), [["วันที่", (item) => dateCell(item.date)], ["สถานะ", (item) => textCell(item.status)], ["หมายเหตุ", (item) => textCell(item.note)]])}
        ${playerProfileTable("ค่าเรียน / การชำระ", related("payments"), [["รอบชำระ", (item) => textCell(item.month)], ["ยอด", (item) => textCell(formatMoney(item.amount))], ["กำหนดชำระ", (item) => dateCell(item.dueDate)], ["สถานะ", (item) => textCell(item.status)]])}
        ${playerProfileTable("รายการการเงินที่เกี่ยวข้อง", related("transactions"), [["วันที่", (item) => dateCell(item.date)], ["ประเภท", (item) => textCell(item.type)], ["หมวดหมู่", (item) => textCell(item.category)], ["ยอด", (item) => textCell(formatMoney(item.amount))], ["รายละเอียด", (item) => textCell(item.note)]])}
        ${playerProfileTable("แมตช์ที่ลงแข่งขัน · สถิติรายบุคคล", playerMatchStats, [["วันที่", (item) => dateCell(item.date)], ["รายการ", (item) => textCell(item.name)], ["คู่แข่งขัน", (item) => textCell(item.opponent)], ["ยิง", (item) => textCell(item.playerLiveStats.shots)], ["ประตู", (item) => textCell(item.playerLiveStats.goals)], ["แอสซิสต์", (item) => textCell(item.playerLiveStats.assists)], ["คอร์เนอร์", (item) => textCell(item.playerLiveStats.corners)], ["ฟาวล์", (item) => textCell(item.playerLiveStats.fouls)], ["สกอร์", (item) => textCell(item.homeScore !== "" && item.homeScore !== undefined && item.awayScore !== "" && item.awayScore !== undefined ? `${item.homeScore} - ${item.awayScore}` : "")], ["ผล", (item) => textCell(item.result)]])}
        ${playerProfileTable("ไลน์อัพและสถิติแมตช์", lineups, [["วันที่", (item) => dateCell(item.date)], ["รายการ", (item) => textCell(item.matchName)], ["รุ่น", (item) => textCell(item.group)], ["ฟอร์เมชัน", (item) => textCell(item.formation)], ["นาที", (item) => textCell(lineupStatForPlayer(item).minutes)], ["ประตู", (item) => textCell(lineupStatForPlayer(item).goals ?? 0)], ["แอสซิสต์", (item) => textCell(lineupStatForPlayer(item).assists ?? 0)], ["เรตติ้ง", (item) => textCell(lineupStatForPlayer(item).rating)]])}
      </div>` : ""}
    </div>`;
}

function renderPlayerProgressReport() {
  const player = data.players.find((item) => item.id === selectedPlayerProfileId);
  if (!player) {
    return `<section class="panel"><div class="empty-state"><strong>ไม่พบข้อมูลนักเตะ</strong><button type="button" class="button button-secondary" data-player-report-back>กลับหน้าโปรไฟล์</button></div></section>`;
  }
  const attendance = data.attendance.filter((item) => item.playerId === player.id && item.status !== "ยังไม่เช็ค");
  const attendancePresent = attendance.filter((item) => ["มา", "สาย"].includes(item.status)).length;
  const attendanceRate = attendance.length ? Math.round(attendancePresent / attendance.length * 100) : null;
  const scoreRecords = data.scores.filter((item) => item.playerId === player.id);
  const scoreValues = scoreRecords.flatMap(trainingScoreValues);
  const averageScore = scoreValues.length ? scoreValues.reduce((sum, value) => sum + value, 0) / scoreValues.length : null;
  const orderedScores = [...scoreRecords].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const scoreCategoryValue = (record, key) => {
    const value = Number(record?.[key]);
    return Number.isFinite(value) && value > 0 ? value : null;
  };
  const scoredDimensionRecords = orderedScores.filter((record) => TRAINING_SCORE_CATEGORIES
    .some(([key]) => scoreCategoryValue(record, key) !== null));
  const latestScore = scoredDimensionRecords[0];
  const previousScore = scoredDimensionRecords[1];
  const scoreCategoryTrends = TRAINING_SCORE_CATEGORIES.map(([key, label]) => ({
    label,
    current: scoreCategoryValue(latestScore, key),
    previous: scoreCategoryValue(previousScore, key)
  }));
  const hasDailyCategories = scoreCategoryTrends.some((item) => item.current !== null);
  const scoreHistoryRows = orderedScores.map((item) => {
    const categories = TRAINING_SCORE_CATEGORIES
      .map(([key, label]) => ({ label, value: scoreCategoryValue(item, key) }))
      .filter((entry) => entry.value !== null);
    const legacy = [["ทักษะ", item.skill], ["พยายาม", item.effort], ["ทีมเวิร์ก", item.teamwork]]
      .filter(([, value]) => Number(value) > 0)
      .map(([label, value]) => `${label} ${value}/5`);
    const chips = categories.length
      ? categories.map((entry) => `<span>${escapeHTML(entry.label)} <b>${entry.value}</b></span>`).join("")
      : legacy.map((entry) => `<span>${escapeHTML(entry)}</span>`).join("");
    const average = trainingScoreAverage(item);
    return `<article class="player-report-score-entry"><div><strong>${escapeHTML(formatDate(item.date))}</strong><b>${average === null ? "—" : `${average.toFixed(1)}/10`}</b></div><div class="player-report-score-chips">${chips || `<span>ยังไม่มีคะแนนรายด้าน</span>`}</div>${item.note ? `<small>${escapeHTML(item.note)}</small>` : ""}</article>`;
  }).join("");
  const developmentCategories = IDP_CATEGORIES;
  const developmentValues = developmentCategories.map((category) => {
    const latest = data.developments.filter((item) => item.playerId === player.id && item.category === category)
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))[0];
    const rating = Number(latest?.rating);
    return { category, rating: Number.isFinite(rating) && rating > 0 ? Math.min(5, rating) : null };
  });
  const ratedValues = developmentValues.filter((item) => item.rating !== null);
  const developmentAverage = ratedValues.length ? ratedValues.reduce((sum, item) => sum + item.rating, 0) / ratedValues.length : null;
  const today = new Date();
  const monthlyAttendance = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth() - (5 - index), 1);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const records = attendance.filter((item) => String(item.date || "").startsWith(monthKey));
    const rate = records.length ? Math.round(records.filter((item) => ["มา", "สาย"].includes(item.status)).length / records.length * 100) : null;
    return { label: new Intl.DateTimeFormat("th-TH", { month: "short" }).format(date), rate };
  });
  const radarPoint = (index, radius) => {
    const angle = (Math.PI * 2 * index / developmentCategories.length) - Math.PI / 2;
    return `${(100 + Math.cos(angle) * radius).toFixed(1)},${(94 + Math.sin(angle) * radius).toFixed(1)}`;
  };
  const radarGrid = [12, 24, 36, 48, 60].map((radius) => `<polygon points="${developmentCategories.map((_, index) => radarPoint(index, radius)).join(" ")}"></polygon>`).join("");
  const radarAxes = developmentCategories.map((_, index) => `<line x1="100" y1="94" x2="${radarPoint(index, 60).split(",")[0]}" y2="${radarPoint(index, 60).split(",")[1]}"></line>`).join("");
  const radarHasValues = ratedValues.length > 0;
  const radarValues = radarHasValues ? `<polygon class="player-report-radar-value" points="${developmentValues.map((item, index) => radarPoint(index, item.rating ? item.rating * 12 : 0)).join(" ")}"></polygon>` : "";
  const monthlyBars = monthlyAttendance.map((item) => `<div class="player-report-month"><div class="player-report-month-track"><span style="--month-rate:${item.rate || 0}%"></span></div><strong>${item.rate === null ? "—" : `${item.rate}%`}</strong><small>${escapeHTML(item.label)}</small></div>`).join("");
  const playerSkill = Number(player.skill);
  const skillLabel = Number.isFinite(playerSkill) && playerSkill > 0 ? `${playerSkill > 5 ? Math.round(playerSkill) : `${playerSkill.toFixed(1)}/5`}` : "—";
  const displayName = player.name || player.nickname || "นักเตะ";
  const academyName = data.academy?.name || "อคาเดมีของฉัน";
  const academyInitial = String(academyName).trim().charAt(0).toLocaleUpperCase() || "A";
  const academyLogoPath = String(data.academy?.profilePhotoPath || "");
  const topDevelopment = [...developmentValues].filter((item) => item.rating !== null).sort((a, b) => b.rating - a.rating)[0];
  const topSkill = [...scoreCategoryTrends].filter((item) => item.current !== null).sort((a, b) => b.current - a.current)[0];
  const executiveSummary = attendanceRate === null
    ? "ยังไม่มีข้อมูลเช็คชื่อเพียงพอสำหรับสรุปความสม่ำเสมอ"
    : attendanceRate >= 80
      ? "แสดงความสม่ำเสมอการเข้าซ้อมในระดับดี ควรรักษาแรงจูงใจและวินัยการฝึก"
      : attendanceRate >= 60
        ? "ความสม่ำเสมออยู่ในระดับพอใช้ ควรติดตามการมาซ้อมและบันทึกอุปสรรคอย่างต่อเนื่อง"
        : "ควรติดตามการเข้าเรียนเป็นพิเศษเพื่อสร้างความสม่ำเสมอในการพัฒนา";
  const reportCode = `PGR-${String(player.id || "").replace(/[^A-Za-z0-9]/g,"").slice(-6).toUpperCase() || "REPORT"}-${todayISO().replace(/-/g,"").slice(2)}`;
  const lineups = data.lineups.filter((item) => (item.playerStats || []).some((stat) => String(stat.playerId) === String(player.id)));
  const matchRows = lineups.map((lineup) => lineup.playerStats.find((stat) => String(stat.playerId) === String(player.id))).filter(Boolean);
  const matchCount = matchRows.length;
  const goalCount = matchRows.reduce((sum, stat) => sum + Number(stat.goals || 0), 0);
  const assistCount = matchRows.reduce((sum, stat) => sum + Number(stat.assists || 0), 0);
  const minuteCount = matchRows.reduce((sum, stat) => sum + Number(stat.minutes || 0), 0);
  const ratingValues = matchRows.map((stat) => Number(stat.rating)).filter((value) => Number.isFinite(value) && value > 0);
  const matchRating = ratingValues.length ? (ratingValues.reduce((sum, value) => sum + value, 0) / ratingValues.length).toFixed(1) : "—";
  const lastMatch = [...lineups].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))[0];
  const technicalRows = scoreCategoryTrends.map((item) => {
    const previous = item.previous;
    const current = item.current;
    const change = current !== null && previous !== null ? current - previous : null;
    return { label: item.label, current, previous, change };
  });
  const mindsetRows = developmentValues.map((item) => ({ label: item.category, current: item.rating }));
  const technicalAverage = averageScore === null ? "—" : averageScore.toFixed(1);
  const mindsetAverage = developmentAverage === null ? "—" : developmentAverage.toFixed(1);
  const takeaways = [
    topSkill ? `ทักษะที่โดดเด่นที่สุดคือ ${topSkill.label} (${topSkill.current}/10)` : "ยังไม่มีข้อมูลทักษะเพียงพอ",
    attendanceRate !== null ? `ความสม่ำเสมอการซ้อมอยู่ที่ ${attendanceRate}%` : "ยังไม่มีข้อมูลการเข้าซ้อม",
    topDevelopment ? `จุดพัฒนาควรเน้น ${topDevelopment.category}` : "ยังไม่มีข้อมูลการพัฒนา"
  ];
  const technicalMarkup = technicalRows.map((item) => `<div class="compact-profile-table-row"><span>${escapeHTML(item.label)}</span><strong>${item.previous === null ? "—" : item.previous}</strong><i><b style="width:${item.current === null ? 0 : item.current * 10}%"></b></i><strong>${item.current === null ? "—" : item.current}</strong><em>${item.change === null ? "—" : `${item.change > 0 ? "+" : ""}${item.change.toFixed(1)}`}</em></div>`).join("");
  const mindsetMarkup = mindsetRows.map((item) => `<div class="compact-profile-table-row"><span>${escapeHTML(item.label)}</span><strong>${item.current === null ? "—" : item.current}</strong><i><b style="width:${item.current === null ? 0 : item.current * 20}%"></b></i><strong>${item.current === null ? "—" : item.current}</strong><em>—</em></div>`).join("");
  const technicalRadarGrid = radarGrid;
  const technicalRadarAxes = radarAxes;
  const radarTechnicalValues = radarHasValues ? radarValues : "";
  const academyMark = academyLogoPath
    ? `<span class="compact-profile-academy-mark player-photo" data-player-photo-path="${escapeHTML(academyLogoPath)}" data-player-photo-initial="${escapeHTML(academyInitial)}"></span>`
    : `<span class="compact-profile-academy-mark">${escapeHTML(academyInitial)}</span>`;
  return `<div class="player-report-toolbar"><button type="button" class="button button-secondary" data-player-report-back>‹ กลับโปรไฟล์</button><div class="toolbar"><button type="button" class="button button-secondary" data-action="copy-parent-report">คัดลอกสรุป</button><button type="button" class="button button-secondary" data-action="share-parent-report-line">ส่งทาง LINE</button><button type="button" class="button button-primary" data-action="share-parent-report">ส่งผู้ปกครอง</button><button type="button" class="button button-primary" data-action="player-progress-print">พิมพ์ / บันทึก PDF</button></div></div>
    <article class="player-progress-report compact-player-profile parent-report-format-${parentReportFormat}">
      <aside class="compact-profile-sidebar">
        ${renderPlayerAvatar(player, "compact-profile-avatar")}
        <small>PLAYER PROFILE</small>
        <h2>${escapeHTML(player.nickname || displayName)}</h2>
        <dl><div><dt>รุ่น</dt><dd>${escapeHTML(player.group || "—")}</dd></div><div><dt>ตำแหน่ง</dt><dd>${escapeHTML(player.position || "—")}</dd></div></dl>
        <section><h3>PROFILE RADAR</h3><div class="compact-profile-radar"><svg viewBox="0 0 200 188" role="img" aria-label="กราฟโปรไฟล์">${technicalRadarGrid}${technicalRadarAxes}${radarTechnicalValues}</svg></div></section>
        <div class="compact-profile-averages"><div><small>SKILL AVG</small><strong>${technicalAverage}<i>/10</i></strong></div><div><small>MINDSET AVG</small><strong>${mindsetAverage}<i>/10</i></strong></div></div>
      </aside>
      <div class="compact-profile-main">
        <header class="compact-profile-header">${academyMark}<div><small>SKILLS · MINDSET · MATCH</small><h2>${escapeHTML(academyName)}</h2><p>รายงานพัฒนาการนักเตะรายบุคคล</p></div><div><small>ISSUED</small><strong>${escapeHTML(formatDate(todayISO()))}</strong></div></header>
        <section class="compact-profile-kpis">
          <div><small>MATCHES</small><strong>${matchCount}</strong></div><div><small>GOALS</small><strong>${goalCount}</strong></div><div><small>ASSISTS</small><strong>${assistCount}</strong></div><div><small>MINUTES</small><strong>${minuteCount}</strong></div><div><small>RATING</small><strong>${matchRating}</strong></div><div><small>LAST 5</small><strong>${lastMatch ? escapeHTML(formatDate(lastMatch.date,{day:"numeric",month:"short"})) : "—"}</strong></div>
        </section>
        <section class="compact-profile-section">
          <h3>TECHNICAL SKILLS</h3>
          <div class="compact-profile-table-heading"><span>ITEM</span><strong>4 ก.ย.</strong><i>SCALE 1–10</i><strong>CURRENT</strong><em>CHANGE</em></div>
          ${technicalMarkup || `<p class="compact-profile-empty">ยังไม่มีข้อมูลทักษะเทคนิค</p>`}
        </section>
        <section class="compact-profile-section">
          <h3>MINDSET &amp; SOCIAL</h3>
          <div class="compact-profile-table-heading"><span>ITEM</span><strong>4 ก.ย.</strong><i>SCALE 1–10</i><strong>CURRENT</strong><em>CHANGE</em></div>
          ${mindsetMarkup || `<p class="compact-profile-empty">ยังไม่มีข้อมูล Mindset</p>`}
        </section>
        <section class="compact-profile-takeaways"><h3>KEY TAKEAWAYS</h3><div class="compact-profile-takeaway-list">${takeaways.map((item) => `<span>• ${escapeHTML(item)}</span>`).join("")}</div><aside><small>SIGN-OFF</small><strong>Staff Coach ${escapeHTML(academyName)}</strong><span>${escapeHTML(data.academy?.manager || "ผู้ดูแลอคาเดมี")}</span></aside></section>
      </div>
    </article>`;
}

function getAttendanceTrendRanges() {
  const today=todayISO();
  if(attendanceTrendPreset==="day"){
    const yesterday=shiftISODate(today,-1);
    return [{label:"เมื่อวาน",from:yesterday,to:yesterday},{label:"วันนี้",from:today,to:today}];
  }
  if(attendanceTrendPreset==="week"){
    return [
      {label:"7 วันก่อน",from:shiftISODate(today,-13),to:shiftISODate(today,-7)},
      {label:"7 วันล่าสุด",from:shiftISODate(today,-6),to:today}
    ];
  }
  if(attendanceTrendPreset==="month"){
    const current=new Date(`${today}T00:00:00`);
    const previousStart=new Date(current.getFullYear(),current.getMonth()-1,1);
    const previousLastDay=new Date(previousStart.getFullYear(),previousStart.getMonth()+1,0).getDate();
    const previousEndDay=Math.min(current.getDate(),previousLastDay);
    const previousFrom=`${previousStart.getFullYear()}-${String(previousStart.getMonth()+1).padStart(2,"0")}-01`;
    const previousTo=`${previousStart.getFullYear()}-${String(previousStart.getMonth()+1).padStart(2,"0")}-${String(previousEndDay).padStart(2,"0")}`;
    return [
      {label:"เดือนก่อน · ถึงวันเดียวกัน",from:previousFrom,to:previousTo},
      {label:"เดือนนี้ · ถึงวันนี้",from:`${today.slice(0,7)}-01`,to:today}
    ];
  }
  const validDate=(value)=>{
    if(!/^\d{4}-\d{2}-\d{2}$/.test(value||""))return false;
    const parsed=new Date(`${value}T00:00:00`);
    return !Number.isNaN(parsed.getTime())
      &&`${parsed.getFullYear()}-${String(parsed.getMonth()+1).padStart(2,"0")}-${String(parsed.getDate()).padStart(2,"0")}`===value;
  };
  if(!validDate(attendanceTrendPreviousDate)||!validDate(attendanceTrendCurrentDate))return null;
  return [
    {label:formatDate(attendanceTrendPreviousDate),from:attendanceTrendPreviousDate,to:attendanceTrendPreviousDate},
    {label:formatDate(attendanceTrendCurrentDate),from:attendanceTrendCurrentDate,to:attendanceTrendCurrentDate}
  ];
}

function getAttendanceTrendStats(players,period) {
  const statusList=["มา","สาย","ขาด","ลา","เจ็บ"];
  const statusCounts=Object.fromEntries(statusList.map((status)=>[status,0]));
  const empty={rate:null,present:0,checked:0,playersChecked:0,statusCounts,records:[]};
  if(!period||!players.length)return empty;
  const playerIds=new Set(players.map((player)=>String(player.id)));
  const uniqueRecords=new Map();
  data.attendance.forEach((record)=>{
    if(!playerIds.has(String(record.playerId))||record.date<period.from||record.date>period.to||!statusList.includes(record.status))return;
    uniqueRecords.set(`${record.playerId}|${record.date}`,record);
  });
  const records=[...uniqueRecords.values()];
  records.forEach((record)=>{statusCounts[record.status]++;});
  const present=statusCounts["มา"]+statusCounts["สาย"];
  return {
    rate:records.length?Math.round(present/records.length*100):null,
    present,
    checked:records.length,
    playersChecked:new Set(records.map((record)=>String(record.playerId))).size,
    statusCounts,
    records
  };
}

function getAttendanceTrendViewModel() {
  if(attendanceTrendBranch&&!data.branches.some((branch)=>branch.id===attendanceTrendBranch))attendanceTrendBranch="";
  const activePlayers=data.players.filter((player)=>!["พักซ้อม","ย้ายอคาเดมี","จบหลักสูตร"].includes(player.status));
  const branchPlayers=activePlayers.filter((player)=>!attendanceTrendBranch||player.branch===attendanceTrendBranch);
  const groups=[...new Set(branchPlayers.map((player)=>player.group).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"th"));
  if(attendanceTrendGroup&&!groups.includes(attendanceTrendGroup))attendanceTrendGroup="";
  const players=branchPlayers.filter((player)=>!attendanceTrendGroup||player.group===attendanceTrendGroup);
  const periods=getAttendanceTrendRanges();
  const previous=periods?getAttendanceTrendStats(players,periods[0]):null;
  const current=periods?getAttendanceTrendStats(players,periods[1]):null;
  const chartGroups=attendanceTrendGroup?[attendanceTrendGroup]:["รวม",...groups];
  const comparisonRows=periods?chartGroups.map((group)=>{
    const groupPlayers=group==="รวม"?players:players.filter((player)=>player.group===group);
    return {label:group,previous:getAttendanceTrendStats(groupPlayers,periods[0]),current:getAttendanceTrendStats(groupPlayers,periods[1])};
  }):[];
  const trendDays=Array.from({length:7},(_,index)=>shiftISODate(todayISO(),index-6));
  const trendRows=trendDays.map((date)=>({
    label:formatDate(date,{day:"numeric",month:"short"}),
    date,
    current:getAttendanceTrendStats(players,{from:date,to:date})
  }));
  return {
    mode:attendanceTrendMode==="trend"?"trend":"compare",
    activePlayers,branchPlayers,groups,players,periods,previous,current,comparisonRows,trendRows,
    branchName:attendanceTrendBranch?branchName(attendanceTrendBranch):"ทุกสนาม",
    groupName:attendanceTrendGroup||"ทุกรุ่น"
  };
}

function renderAttendanceTrendBarChart(rows,previousLabel,currentLabel,isTrend=false) {
  const labels=isTrend?["อัตราเข้าเรียน"]:[previousLabel,currentLabel];
  const legend=labels.map((label,index)=>`<span><i class="attendance-trend-legend-dot ${index?"current":"previous"}"></i>${escapeHTML(label)}</span>`).join("");
  const columns=rows.map((row)=>`<div class="attendance-trend-column">
    <div class="attendance-trend-bars">
      ${isTrend?`<span class="attendance-trend-bar current" style="height:${Math.max(0,row.current.rate||0)}%" title="${row.current.rate===null?"ไม่มีข้อมูล":`${row.current.rate}%`}"></span>`:`
        <span class="attendance-trend-bar previous" style="height:${Math.max(0,row.previous.rate||0)}%" title="${row.previous.rate===null?"ไม่มีข้อมูล":`${row.previous.rate}%`}"></span>
        <span class="attendance-trend-bar current" style="height:${Math.max(0,row.current.rate||0)}%" title="${row.current.rate===null?"ไม่มีข้อมูล":`${row.current.rate}%`}"></span>`}
    </div>
    <span class="attendance-trend-axis-label">${escapeHTML(row.label)}</span>
    <small>${isTrend?(row.current.rate===null?"—":`${row.current.rate}%`):`${row.previous.rate===null?"—":`${row.previous.rate}%`} / ${row.current.rate===null?"—":`${row.current.rate}%`}`}</small>
  </div>`).join("");
  return `<div class="attendance-trend-legend">${legend}</div><div class="attendance-trend-chart-scroll"><div class="attendance-trend-bar-chart">
    <div class="attendance-trend-y-axis"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span></div>
    <div class="attendance-trend-plot">${columns}</div>
  </div></div>`;
}

function renderAttendanceTrendHorizontalChart(rows,previousLabel,currentLabel,isTrend=false) {
  const renderLine=(label,stats,series)=>`<div class="attendance-trend-horizontal-line"><small>${escapeHTML(label)}</small><div class="attendance-trend-horizontal-track"><i class="${series}" style="width:${Math.max(0,stats.rate||0)}%"></i></div><strong>${stats.rate===null?"—":`${stats.rate}%`}</strong></div>`;
  return `<div class="attendance-trend-horizontal-chart">${rows.map((row)=>`<article class="attendance-trend-horizontal-row">
    <strong>${escapeHTML(row.label)}</strong>
    ${isTrend?renderLine("อัตราเข้าเรียน",row.current,"current"):renderLine(previousLabel,row.previous,"previous")+renderLine(currentLabel,row.current,"current")}
  </article>`).join("")}</div>`;
}

function getAttendanceTrendDetailDay(players,date) {
  const stats=getAttendanceTrendStats(players,{from:date,to:date});
  const checkedRecords=new Map(stats.records.map((record)=>[String(record.playerId),record]));
  const playerIds=new Set(players.map((player)=>String(player.id)));
  const uncheckedPlayers=new Set(data.attendance
    .filter((record)=>record.date===date&&record.status==="ยังไม่เช็ค"&&playerIds.has(String(record.playerId)))
    .map((record)=>String(record.playerId)));
  const playerRows=players.map((player)=>{
    const playerId=String(player.id);
    const record=checkedRecords.get(playerId);
    const status=record?.status||(uncheckedPlayers.has(playerId)?"ยังไม่เช็ค":"ไม่มีข้อมูล");
    const tone=["มา","สาย"].includes(status)?"present":status==="ขาด"?"absent":status==="ลา"?"leave":status==="เจ็บ"?"injured":"unknown";
    return {player,status,tone};
  }).sort((a,b)=>String(a.player.group||"").localeCompare(String(b.player.group||""),"th")
    ||String(a.player.nickname||a.player.name||"").localeCompare(String(b.player.nickname||b.player.name||""),"th"));
  return {date,stats,missingCount:Math.max(0,players.length-stats.playersChecked),playerRows};
}

function renderAttendanceTrendDetailDay(day,label,open=false) {
  const rows=day.playerRows.map(({player,status,tone})=>`<tr>
    <td>${renderPlayerNameLink(player)}</td><td>${escapeHTML(player.group||"—")}</td>
    <td><span class="attendance-trend-status ${tone}">${escapeHTML(status)}</span></td>
  </tr>`).join("");
  return `<details class="attendance-trend-day" ${open?"open":""}>
    <summary><span><strong>${escapeHTML(label)}</strong><small>บันทึกสถานะ ${day.stats.checked} รายการ · ไม่มีข้อมูล ${day.missingCount} คน</small></span><i aria-hidden="true">›</i></summary>
    <div class="attendance-trend-day-content">${day.playerRows.length
      ?`<div class="table-wrap"><table><thead><tr><th>นักเตะ</th><th>รุ่น</th><th>สถานะ</th></tr></thead><tbody>${rows}</tbody></table></div>`
      :`<p class="attendance-trend-day-empty">ไม่มีนักเตะในตัวกรอง</p>`}
    </div>
  </details>`;
}

function renderAttendanceTrendRangeRoster(players,stats,periodLabel) {
  const countsByPlayer=new Map();
  stats.records.forEach((record)=>{
    const playerId=String(record.playerId);
    if(!countsByPlayer.has(playerId))countsByPlayer.set(playerId,{total:0,statusCounts:Object.create(null),dates:new Set()});
    const counts=countsByPlayer.get(playerId);
    counts.total++;
    counts.statusCounts[record.status]=(counts.statusCounts[record.status]||0)+1;
    counts.dates.add(record.date);
  });
  const statusOrder=["มา","สาย","ขาด","ลา","เจ็บ"];
  const rows=players.map((player)=>{
    const counts=countsByPlayer.get(String(player.id));
    if(!counts)return "";
    const summary=statusOrder.filter((status)=>counts.statusCounts[status])
      .map((status)=>`${status} ${counts.statusCounts[status]}`).join(" · ");
    return `<tr><td>${renderPlayerNameLink(player)}</td><td>${escapeHTML(player.group||"—")}</td>
      <td>${counts.dates.size} วัน</td><td>${escapeHTML(summary)}</td></tr>`;
  }).join("");
  return `<section class="attendance-trend-range-roster">
    <div class="attendance-trend-range-heading"><strong>รายชื่อในช่วง${escapeHTML(periodLabel)}</strong><small>บันทึกสถานะ ${stats.checked} รายการ · ไม่มีข้อมูล ${Math.max(0,players.length-stats.playersChecked)} คน</small></div>
    ${rows?`<div class="table-wrap"><table><thead><tr><th>นักเตะ</th><th>รุ่น</th><th>เช็คชื่อ</th><th>สถานะรวม</th></tr></thead><tbody>${rows}</tbody></table></div>`:`<p class="attendance-trend-day-empty">ไม่มีสถานะเช็คชื่อในช่วงนี้</p>`}
  </section>`;
}

function getAttendanceTrendRosterDays(players,period,preset) {
  const days=[];
  for(let date=period.from;date<=period.to;date=shiftISODate(date,1)){
    const formattedDate=formatDate(date,{day:"numeric",month:"short"});
    const label=preset==="day"?`${period.label} · ${formattedDate}`:formattedDate;
    days.push({...getAttendanceTrendDetailDay(players,date),label});
  }
  return days;
}

function renderAttendanceTrendRosterSelection(model,preset) {
  const customDates=preset==="custom"?`<div class="attendance-trend-roster-custom-dates">
    <label>วันที่เปรียบเทียบ<input id="attendance-roster-previous-date" type="date" max="${todayISO()}" value="${escapeHTML(attendanceTrendPreviousDate)}"></label>
    <label>เทียบกับวันที่<input id="attendance-roster-current-date" type="date" max="${todayISO()}" value="${escapeHTML(attendanceTrendCurrentDate)}"></label>
  </div>`:"";
  const scopeLabel=`${model.branchName} · ${model.groupName}`;
  const periodContent=(model.periods||[]).map((period)=>{
    const days=getAttendanceTrendRosterDays(model.players,period,preset);
    const summary=renderAttendanceTrendRangeRoster(model.players,getAttendanceTrendStats(model.players,period),period.label);
    return `<section class="attendance-trend-roster-period"><header><h3>${escapeHTML(period.label)}</h3><p>${escapeHTML(scopeLabel)} · ${formatDate(period.from)}${period.from===period.to?"":` – ${formatDate(period.to)}`}</p></header>
      ${summary}
      <div class="attendance-trend-roster-period-days">${days.map((day)=>renderAttendanceTrendDetailDay(day,day.label,preset==="day")).join("")}</div>
    </section>`;
  }).join("");
  return `<div class="attendance-trend-roster-selection">
    ${customDates}
    ${model.periods?periodContent:`<p class="attendance-trend-day-empty">กรุณาเลือกวันที่เปรียบเทียบทั้งสองวัน</p>`}
    <p class="attendance-trend-roster-note">เปอร์เซ็นต์คำนวณจากสถานะที่บันทึก · ผู้ที่ยังไม่เช็คถือว่าไม่มีข้อมูล</p>
  </div>`;
}

function renderAttendanceTrendComparisonBreakdown(model) {
  const rows=model.comparisonRows.filter((row)=>row.label!=="รวม");
  const controls=`<div class="attendance-trend-chart-toggle" role="group" aria-label="รูปแบบการเทียบรุ่น">
    <button type="button" class="${attendanceTrendChartType==="bar"?"active":""}" data-action="attendance-trend-chart" data-chart="bar">▥ กราฟแท่ง</button>
    <button type="button" class="${attendanceTrendChartType==="horizontal"?"active":""}" data-action="attendance-trend-chart" data-chart="horizontal">▤ แถบแนวนอน</button>
  </div>`;
  const groups=rows.map((row)=>{
    const playersInGroup=model.branchPlayers.filter((player)=>player.group===row.label).length;
    const previousLabel=model.periods?.[0]?.label||"ช่วงก่อน";
    const currentLabel=model.periods?.[1]?.label||"ช่วงนี้";
    const renderMetric=(label,stats,series,periodIndex)=>`<div class="attendance-trend-group-metric">
      <span>${escapeHTML(label)}</span><div class="attendance-trend-group-track"><i class="${series}" style="width:${Math.max(0,stats.rate||0)}%"></i></div>
      <strong>${stats.rate===null?"—":`${stats.rate}%`}</strong>
    </div>`;
    const rosterButtons=[row.previous,row.current].map((stats,periodIndex)=>`<button type="button" data-action="attendance-trend-group-roster" data-group="${escapeHTML(row.label)}" data-period-index="${periodIndex}" ${model.periods?.[periodIndex]?"": "disabled"}>▤ รายชื่อ${escapeHTML(model.periods?.[periodIndex]?.label||"ช่วงที่เลือก")}</button>`).join("");
    return `<article class="attendance-trend-group-row ${attendanceTrendChartType==="horizontal"?"is-horizontal":""}">
      <header><strong>${escapeHTML(row.label)}</strong><small>มีข้อมูล ${row.previous.playersChecked}/${row.current.playersChecked} จาก ${playersInGroup} คน</small><b>${row.current.rate===null?"—":`${row.current.rate}%`}</b></header>
      <div class="attendance-trend-group-metrics">
        ${renderMetric("ช่วงก่อน",row.previous,"previous",0)}
        ${renderMetric("ช่วงนี้",row.current,"current",1)}
      </div>
      <div class="attendance-trend-group-roster-actions">${rosterButtons}</div>
    </article>`;
  }).join("");
  return `<section class="attendance-trend-breakdown">
    <header class="attendance-trend-breakdown-heading"><div><strong>📊 แยกรุ่น</strong><small>${escapeHTML(model.periods?.[0]?.label||"ช่วงก่อน")} → ${escapeHTML(model.periods?.[1]?.label||"ช่วงนี้")}</small></div>${controls}</header>
    ${groups?`<div class="attendance-trend-group-rows">${groups}</div>`:`<div class="attendance-trend-group-empty">ไม่พบรุ่นในสนามที่เลือก</div>`}
    <p class="attendance-trend-group-hint">💡 หากมีรุ่นชื่อซ้ำกัน ให้จัดกลุ่มเป็นรุ่นเดียวกัน <button type="button" data-page="groups">จัดการรุ่น →</button></p>
  </section>`;
}

function renderAttendanceTrendCalculationDetails(model) {
  if(!model.periods)return "";
  const periods=model.periods.map((period,index)=>{
    const stats=index?model.current:model.previous;
    const days=getAttendanceTrendRosterDays(model.players,period,attendanceTrendPreset);
    return `<details class="attendance-trend-calculation-period">
      <summary><span><strong>${escapeHTML(period.label)} · ${escapeHTML(formatDate(period.from))}</strong><small>บันทึกสถานะ ${stats.checked} รายการ · ไม่มีข้อมูล ${Math.max(0,model.players.length-stats.playersChecked)} คน</small></span><i aria-hidden="true">›</i></summary>
      <div class="attendance-trend-calculation-period-content">
        ${renderAttendanceTrendRangeRoster(model.players,stats,period.label)}
        <div class="attendance-trend-roster-period-days">${days.map((day)=>renderAttendanceTrendDetailDay(day,day.label,attendanceTrendPreset==="day")).join("")}</div>
      </div>
    </details>`;
  }).join("");
  return `<details class="attendance-trend-calculation" open>
    <summary><span class="attendance-trend-calculation-icon">▤</span><span><strong>ข้อมูลที่ใช้คำนวณ / ดูรายชื่อ</strong><small>เปรียบเทียบจากสถานะ มา ขาด ลา สาย และเจ็บ ที่บันทึกไว้</small></span><i aria-hidden="true">⌄</i></summary>
    <div class="attendance-trend-calculation-content">${periods}<p>บันทึกสถานะนับรวมตามวันที่และรุ่น · รายการ “ยังไม่เช็ค” ไม่นำมาคำนวณเปอร์เซ็นต์</p></div>
  </details>`;
}

function getAttendanceTrendRosterDialogTitle(preset) {
  const titles={
    day:"รายชื่อ · เมื่อวาน ↔ วันนี้",
    week:"รายชื่อ · 7 วันล่าสุด ↔ ก่อน",
    month:"รายชื่อ · เดือนนี้ ↔ ก่อน",
    custom:"รายชื่อ · เลือกวันเอง"
  };
  return titles[preset]||"รายชื่อเช็คชื่อ";
}

function getAttendanceTrendRosterDialog() {
  let dialog=$("#attendance-trend-roster-dialog");
  if(dialog)return dialog;
  dialog=document.createElement("dialog");
  dialog.id="attendance-trend-roster-dialog";
  dialog.className="dialog attendance-trend-roster-dialog";
  dialog.setAttribute("aria-labelledby","attendance-trend-roster-dialog-title");
  dialog.innerHTML=`<header class="attendance-trend-roster-dialog-header">
      <span class="attendance-trend-roster-dialog-icon" aria-hidden="true">▤</span>
      <div><p class="eyebrow">รายงานการเข้าเรียน</p><h2 id="attendance-trend-roster-dialog-title">รายชื่อเช็คชื่อ</h2><p id="attendance-trend-roster-dialog-description"></p></div>
      <button type="button" class="icon-button dialog-close" data-action="close-dialog" aria-label="ปิด">×</button>
    </header>
    <div class="attendance-trend-roster-dialog-body" id="attendance-trend-roster-dialog-content"></div>
    <footer class="attendance-trend-roster-dialog-footer"><button type="button" data-page="attendance">▤ เปิดหน้าเช็คชื่อ</button></footer>`;
  dialog.addEventListener("click",(event)=>{if(event.target===dialog)dialog.close();});
  document.body.appendChild(dialog);
  return dialog;
}

function openAttendanceTrendRosterDialog(rosterView) {
  const model=getAttendanceTrendViewModel();
  const dialog=getAttendanceTrendRosterDialog();
  const title=$("#attendance-trend-roster-dialog-title");
  const description=$("#attendance-trend-roster-dialog-description");
  const content=$("#attendance-trend-roster-dialog-content");
  if(!title||!description||!content)throw new Error("ไม่พบส่วนแสดงรายชื่อในหน้าต่าง popup");
  title.textContent=getAttendanceTrendRosterDialogTitle(rosterView);
  description.textContent=`${model.branchName} · ${model.groupName}`;
  content.innerHTML=renderAttendanceTrendRosterSelection(model,rosterView);
  if(!dialog.open)dialog.showModal();
}

function openAttendanceTrendGroupPeriodDialog(group,periodIndex) {
  const model=getAttendanceTrendViewModel();
  const period=model.periods?.[periodIndex];
  if(!period||!model.groups.includes(group))throw new Error("ไม่พบช่วงเวลาหรือรุ่นที่เลือก");
  const dialog=getAttendanceTrendRosterDialog();
  const title=$("#attendance-trend-roster-dialog-title");
  const description=$("#attendance-trend-roster-dialog-description");
  const content=$("#attendance-trend-roster-dialog-content");
  if(!title||!description||!content)throw new Error("ไม่พบส่วนแสดงรายชื่อในหน้าต่าง popup");
  attendanceTrendRosterDialogGroup=group;
  attendanceTrendRosterDialogDate=period.to;
  renderAttendanceTrendGroupPeriodDialog();
  if(!dialog.open)dialog.showModal();
}

function renderAttendanceTrendGroupPeriodDialog() {
  const date=attendanceTrendRosterDialogDate;
  const group=attendanceTrendRosterDialogGroup;
  const title=$("#attendance-trend-roster-dialog-title");
  const description=$("#attendance-trend-roster-dialog-description");
  const content=$("#attendance-trend-roster-dialog-content");
  if(!title||!description||!content)throw new Error("ไม่พบส่วนแสดงรายชื่อในหน้าต่าง popup");
  const model=getAttendanceTrendViewModel();
  const players=model.branchPlayers.filter((player)=>player.group===group);
  const playerIds=new Set(players.map((player)=>String(player.id)));
  const recordedByPlayer=new Map();
  data.attendance.forEach((record)=>{
    if(record.date===date&&playerIds.has(String(record.playerId)))recordedByPlayer.set(String(record.playerId),record);
  });
  const buckets=[
    {key:"มา",label:"มา",icon:"✓",tone:"present"},
    {key:"ขาด",label:"ขาด",icon:"×",tone:"absent"},
    {key:"ลา",label:"ลา",icon:"↗",tone:"leave"},
    {key:"สาย",label:"สาย",icon:"◷",tone:"late"},
    {key:"เจ็บ",label:"บาดเจ็บ",icon:"•",tone:"injured"},
    {key:"ไม่ซ้อม",label:"ไม่ซ้อม",icon:"–",tone:"rest"},
    {key:"อื่นๆ",label:"อื่นๆ",icon:"•",tone:"other"}
  ];
  const namesByStatus=new Map(buckets.map((bucket)=>[bucket.key,[]]));
  const unrecorded=[];
  players.forEach((player)=>{
    const record=recordedByPlayer.get(String(player.id));
    const status=String(record?.status||"");
    if(!record||status==="ยังไม่เช็ค")unrecorded.push(player);
    else if(namesByStatus.has(status))namesByStatus.get(status).push(player);
    else namesByStatus.get("อื่นๆ").push(player);
  });
  const list=buckets.map((bucket,index)=>{
    const names=namesByStatus.get(bucket.key)||[];
    const roster=names.length
      ?`<div class="attendance-trend-status-roster">${names.map((player)=>`<span>${renderPlayerNameLink(player)}<small>${escapeHTML(player.group||"—")}</small></span>`).join("")}</div>`
      :`<p class="attendance-trend-status-empty">ไม่มีรายชื่อสถานะนี้</p>`;
    return `<details class="attendance-trend-status-card ${bucket.tone}" ${index===0?"open":""}>
      <summary><span class="attendance-trend-status-icon">${bucket.icon}</span><strong>${bucket.label}</strong><b>${names.length} คน</b><i aria-hidden="true">›</i></summary>
      <div class="attendance-trend-status-content">${roster}</div>
    </details>`;
  }).join("");
  const unrecordedRoster=unrecorded.length
    ?`<div class="attendance-trend-status-roster">${unrecorded.map((player)=>`<span>${renderPlayerNameLink(player)}<small>${escapeHTML(player.group||"—")}</small></span>`).join("")}</div>`
    :`<p class="attendance-trend-status-empty">มีข้อมูลเช็คชื่อครบทุกคนแล้ว</p>`;
  const dateLabel=date===todayISO()?"วันนี้":formatDate(date,{day:"numeric",month:"short",year:"numeric"});
  title.textContent="รายชื่อการเข้าเรียน";
  description.textContent=dateLabel;
  content.innerHTML=`<label class="attendance-trend-roster-date"><span>▦ วันที่เช็คชื่อ</span><input id="attendance-trend-roster-date" type="date" max="${todayISO()}" value="${escapeHTML(date)}"></label>
    ${unrecorded.length?`<div class="attendance-trend-roster-missing"><strong>${escapeHTML(dateLabel)}ยังไม่มีข้อมูลเช็คชื่อ</strong><small>อาจยังเช็คไม่ครบ · ผู้ที่ไม่มีบันทึกไม่ถูกนับว่าขาด</small></div>`:`<div class="attendance-trend-roster-missing is-complete"><strong>${escapeHTML(dateLabel)}บันทึกเช็คชื่อครบแล้ว</strong><small>แสดงสถานะตามรายการเช็คชื่อของรุ่น ${escapeHTML(group)}</small></div>`}
    <div class="attendance-trend-status-list">${list}
      <details class="attendance-trend-status-card unrecorded">
        <summary><span class="attendance-trend-status-icon">?</span><strong>ยังไม่มีบันทึก</strong><b>${unrecorded.length} คน</b><i aria-hidden="true">›</i></summary>
        <div class="attendance-trend-status-content">${unrecordedRoster}</div>
      </details>
    </div>`;
}

function renderAttendanceTrends() {
  const model=getAttendanceTrendViewModel();
  const branchOptions=data.branches.map((branch)=>{
    const count=model.activePlayers.filter((player)=>player.branch===branch.id).length;
    return `<option value="${escapeHTML(branch.id)}" ${branch.id===attendanceTrendBranch?"selected":""}>${escapeHTML(branch.name||branch.id)} (${count})</option>`;
  }).join("");
  const groupChips=`<button type="button" class="attendance-trend-group-chip ${!attendanceTrendGroup?"active":""}" data-action="attendance-trend-group" data-group="">ทั้งหมด <span>${model.branchPlayers.length}</span></button>${model.groups.map((group)=>`<button type="button" class="attendance-trend-group-chip ${attendanceTrendGroup===group?"active":""}" data-action="attendance-trend-group" data-group="${escapeHTML(group)}">${escapeHTML(group)} <span>${model.branchPlayers.filter((player)=>player.group===group).length}</span></button>`).join("")}`;
  const modeTabs=`<div class="attendance-trend-mode-tabs" role="tablist" aria-label="รูปแบบรายงาน">
    <button type="button" class="${model.mode==="compare"?"active":""}" data-action="attendance-trend-mode" data-mode="compare" aria-pressed="${model.mode==="compare"}">▣ เทียบช่วง</button>
    <button type="button" class="${model.mode==="trend"?"active":""}" data-action="attendance-trend-mode" data-mode="trend" aria-pressed="${model.mode==="trend"}">▥ แนวโน้มกราฟ</button>
  </div>`;
  const presetButtons=[["day","เมื่อวาน ↔ วันนี้"],["week","7 วันล่าสุด ↔ ก่อน"],["month","เดือนนี้ ↔ ก่อน"],["custom","เลือกวันเอง"]]
    .map(([preset,label])=>`<button type="button" class="attendance-trend-preset ${attendanceTrendPreset===preset?"active":""}" data-action="attendance-trend-preset" data-preset="${preset}" aria-pressed="${attendanceTrendPreset===preset}">${escapeHTML(label)}</button>`).join("");
  const customDates=attendanceTrendPreset==="custom"?`<div class="attendance-trend-custom-dates">
    <label>วันที่เปรียบเทียบ<input id="attendance-trend-previous-date" type="date" max="${todayISO()}" value="${escapeHTML(attendanceTrendPreviousDate)}"></label>
    <label>เทียบกับวันที่<input id="attendance-trend-current-date" type="date" max="${todayISO()}" value="${escapeHTML(attendanceTrendCurrentDate)}"></label>
  </div>`:"";
  const compareCards=model.periods&&model.previous&&model.current?model.periods.map((period,index)=>{
    const stats=index?model.current:model.previous;
    const rate=stats.rate===null?"—":`${stats.rate}%`;
    return `<article class="attendance-trend-summary-card"><small>${escapeHTML(period.label)}</small><strong>${rate}</strong>
      <div class="attendance-trend-progress"><i style="width:${Math.max(0,stats.rate||0)}%"></i></div>
      <span>มา/สาย ${stats.present} · เช็คแล้ว ${stats.playersChecked}/${model.players.length} คน (${stats.checked} รายการ)</span>
      <small>ขาด ${stats.statusCounts["ขาด"]} · ลา ${stats.statusCounts["ลา"]} · เจ็บ ${stats.statusCounts["เจ็บ"]}</small>
    </article>`;
  }).join(""):`<div class="notice field-span">กรุณาเลือกวันที่เปรียบเทียบทั้งสองวัน</div>`;
  const averageTrendRates=model.trendRows.map((row)=>row.current.rate).filter((rate)=>rate!==null);
  const trendAverage=averageTrendRates.length?Math.round(averageTrendRates.reduce((sum,rate)=>sum+rate,0)/averageTrendRates.length):null;
  const trendSummary=`<section class="attendance-trend-summary-card attendance-trend-summary-wide"><small>ค่าเฉลี่ย 7 วันล่าสุด</small><strong>${trendAverage===null?"—":`${trendAverage}%`}</strong><span>มีข้อมูล ${averageTrendRates.length}/7 วัน · ${model.players.length} คนในตัวกรอง</span></section>`;
  const chartRows=model.trendRows;
  const chartPreviousLabel=model.periods?.[0]?.label||"ก่อนหน้า";
  const chartCurrentLabel=model.periods?.[1]?.label||"ปัจจุบัน";
  const chartPeriodLabel=model.mode==="trend"?"7 วันล่าสุด":`${chartPreviousLabel} → ${chartCurrentLabel}`;
  const chart=model.mode==="trend"
    ?(attendanceTrendChartType==="horizontal"?renderAttendanceTrendHorizontalChart(chartRows,"","",true):renderAttendanceTrendBarChart(chartRows,"","",true))
    :null;
  const rosterButtons=[["day","เมื่อวาน ↔ วันนี้"],["week","7 วันล่าสุด ↔ ก่อน"],["month","เดือนนี้ ↔ ก่อน"],["custom","เลือกวันเอง"]]
    .map(([preset,label])=>`<button type="button" class="${attendanceTrendPreset===preset?"active":""}" data-action="attendance-trend-roster" data-roster="${preset}" aria-haspopup="dialog" aria-pressed="${attendanceTrendPreset===preset}">${escapeHTML(label)}</button>`).join("");
  return `<section class="attendance-trend-page">
    <header class="attendance-trend-hero"><span class="attendance-trend-hero-icon">▥</span><div><h2>เทียบ/แนวโน้มการเข้าซ้อม</h2><p>เทียบยอดเข้าเรียนระหว่างช่วง ดูรุ่นที่เพิ่ม/ลด และแนวโน้มย้อนหลัง</p></div><span class="attendance-trend-hero-mark" aria-hidden="true">▥</span></header>
    ${modeTabs}
    <section class="attendance-trend-filter-panel">
      <label class="attendance-trend-branch"><span>สนาม</span><select id="attendance-trend-branch"><option value="">ทุกสนาม (${model.activePlayers.length})</option>${branchOptions}</select></label>
      <div class="attendance-trend-group-picker"><strong>รุ่น</strong><div class="attendance-trend-group-chips" role="group" aria-label="กรองตามรุ่น">${groupChips}</div></div>
    </section>
    ${model.mode==="compare"?`<div class="attendance-trend-preset-row">${presetButtons}</div>${customDates}
      <section class="attendance-trend-summary-grid attendance-trend-comparison">${compareCards}</section>`:`<section class="attendance-trend-summary-grid">${trendSummary}</section>`}
    ${model.mode==="compare"?`${renderAttendanceTrendComparisonBreakdown(model)}
      <button type="button" class="attendance-trend-share-button" data-action="share-attendance-trend-image">▧ แชร์เป็นรูป (ส่ง LINE)</button>
      <p class="attendance-trend-share-hint">อุปกรณ์ที่รองรับจะแสดงเมนูแชร์ เลือก LINE ได้ · หากไม่รองรับ ระบบจะดาวน์โหลดภาพให้แนบใน LINE</p>
      ${renderAttendanceTrendCalculationDetails(model)}`:`<section class="attendance-trend-chart-panel">
      <div class="attendance-trend-chart-heading"><div><h3>${model.mode==="trend"?"แนวโน้มรายวัน":"แยกรุ่น"} <small>(${escapeHTML(chartPeriodLabel)})</small></h3><p>คำนวณอัตราจากรายการที่เช็คชื่อแล้ว · มา/สาย ÷ สถานะที่บันทึก</p></div>
        <div class="attendance-trend-chart-toggle" role="group" aria-label="รูปแบบกราฟ">
          <button type="button" class="${attendanceTrendChartType==="bar"?"active":""}" data-action="attendance-trend-chart" data-chart="bar">▥ กราฟแท่ง</button>
          <button type="button" class="${attendanceTrendChartType==="horizontal"?"active":""}" data-action="attendance-trend-chart" data-chart="horizontal">▤ แถบแนวนอน</button>
        </div>
      </div>
      ${chart}
      <p class="attendance-trend-note">💡 ไม่นับรายการ “ยังไม่เช็ค” ในเปอร์เซ็นต์ · เลือกรุ่นเพื่อดูรายละเอียดเฉพาะกลุ่ม</p>
    </section>
    <div class="attendance-trend-roster-controls" role="group" aria-label="เลือกรายชื่อเช็คชื่อ">${rosterButtons}</div>
    <button type="button" class="attendance-trend-share-button" data-action="share-attendance-trend-image">▧ แชร์เป็นรูป (ส่ง LINE)</button>
    <p class="attendance-trend-share-hint">อุปกรณ์ที่รองรับจะแสดงเมนูแชร์ เลือก LINE ได้ · หากไม่รองรับ ระบบจะดาวน์โหลดภาพให้แนบใน LINE</p>`}
  </section>`;
}

function getAttendanceTrendShareText(model) {
  const title="รายงานเทียบ/แนวโน้มการเข้าซ้อม";
  if(model.mode==="trend"){
    const rates=model.trendRows.map((row)=>row.current.rate).filter((rate)=>rate!==null);
    const average=rates.length?Math.round(rates.reduce((sum,rate)=>sum+rate,0)/rates.length):null;
    return `${title} · ${data.academy.name||"อคาเดมี"}\nแนวโน้ม 7 วันล่าสุด · ${model.branchName||"ทุกสนาม"} · ${model.groupName||"ทุกรุ่น"}\nอัตราเข้าเรียนเฉลี่ย ${average===null?"—":`${average}%`}`;
  }
  if(!model.periods)return `${title} · กรุณาเลือกวันที่เปรียบเทียบ`;
  const formatStats=(label,stats)=>`${label}: ${stats.rate===null?"—":`${stats.rate}%`} · มา/สาย ${stats.present} จาก ${stats.checked} รายการ`;
  return [
    `${title} · ${data.academy.name||"อคาเดมี"}`,
    `${model.branchName||"ทุกสนาม"} · ${model.groupName||"ทุกรุ่น"}`,
    formatStats(model.periods[0].label,model.previous),
    formatStats(model.periods[1].label,model.current)
  ].join("\n");
}

function createAttendanceTrendShareSvg(model) {
  const xml=(value)=>String(value??"").replace(/[&<>"']/g,(char)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[char]));
  const isTrend=model.mode==="trend";
  const rows=isTrend?model.trendRows:model.comparisonRows;
  const width=1200;
  const rowHeight=76;
  const height=310+Math.max(rows.length,1)*rowHeight;
  const periodA=model.periods?.[0]?.label||"ก่อนหน้า";
  const periodB=model.periods?.[1]?.label||"ปัจจุบัน";
  const bars=rows.map((row,index)=>{
    const y=275+index*rowHeight;
    const first=isTrend?null:row.previous.rate;
    const second=row.current.rate;
    const firstBar=first===null?`<text x="362" y="${y+21}" fill="#687b94" font-size="16">ไม่มีข้อมูล</text>`:`<rect x="360" y="${y}" width="${Math.round(first*5)}" height="22" rx="8" fill="#9aacc4"/><text x="875" y="${y+18}" fill="#243b58" font-size="17" font-weight="700">${first}%</text>`;
    const secondY=isTrend?y:y+31;
    const secondBar=second===null?`<text x="362" y="${secondY+20}" fill="#687b94" font-size="16">ไม่มีข้อมูล</text>`:`<rect x="360" y="${secondY}" width="${Math.round(second*5)}" height="22" rx="8" fill="#1786ee"/><text x="875" y="${secondY+18}" fill="#243b58" font-size="17" font-weight="700">${second}%</text>`;
    return `<text x="54" y="${y+23}" fill="#243b58" font-size="19" font-weight="700">${xml(row.label)}</text>${firstBar}${secondBar}<line x1="54" y1="${y+rowHeight-5}" x2="1090" y2="${y+rowHeight-5}" stroke="#e5ebf3"/>`;
  }).join("");
  const legend=isTrend
    ?`<circle cx="360" cy="226" r="7" fill="#1786ee"/><text x="378" y="232" fill="#51647c" font-size="16">อัตราเข้าเรียน</text>`
    :`<circle cx="360" cy="226" r="7" fill="#9aacc4"/><text x="378" y="232" fill="#51647c" font-size="16">${xml(periodA)}</text><circle cx="560" cy="226" r="7" fill="#1786ee"/><text x="578" y="232" fill="#51647c" font-size="16">${xml(periodB)}</text>`;
  const subtitle=isTrend?"แนวโน้ม 7 วันล่าสุด":`${periodA} เทียบกับ ${periodB}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="100%" height="100%" fill="#f3f6fb"/>
    <rect x="28" y="24" width="1144" height="150" rx="24" fill="#147ee6"/>
    <text x="64" y="78" fill="#fff" font-size="34" font-weight="800">${xml(data.academy.name||"อคาเดมี")}</text>
    <text x="64" y="125" fill="#e8f3ff" font-size="26" font-weight="700">${xml("เทียบ/แนวโน้มการเข้าซ้อม")}</text>
    <text x="64" y="155" fill="#e8f3ff" font-size="17">${xml(`${subtitle} · ${model.branchName} · ${model.groupName}`)}</text>
    <rect x="28" y="194" width="1144" height="${height-218}" rx="20" fill="#fff"/>
    ${legend}${bars}
  </svg>`;
}

async function createAttendanceTrendPng(model) {
  const svg=createAttendanceTrendShareSvg(model);
  const height=310+Math.max(model.mode==="trend"?model.trendRows.length:model.comparisonRows.length,1)*76;
  const svgUrl=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml;charset=utf-8"}));
  try{
    const image=new Image();
    await new Promise((resolve,reject)=>{
      image.onload=resolve;
      image.onerror=()=>reject(new Error("ไม่สามารถเตรียมภาพรายงานได้"));
      image.src=svgUrl;
    });
    const canvas=document.createElement("canvas");
    canvas.width=1200;
    canvas.height=height;
    const context=canvas.getContext("2d");
    if(!context)throw new Error("เบราว์เซอร์ไม่รองรับการสร้างภาพรายงาน");
    context.drawImage(image,0,0,canvas.width,canvas.height);
    return await new Promise((resolve,reject)=>canvas.toBlob((blob)=>blob?resolve(blob):reject(new Error("แปลงรายงานเป็น PNG ไม่สำเร็จ")),"image/png"));
  }finally{
    URL.revokeObjectURL(svgUrl);
  }
}

async function shareAttendanceTrendImage() {
  const model=getAttendanceTrendViewModel();
  if(model.mode==="compare"&&!model.periods){showToast("กรุณาเลือกวันที่เปรียบเทียบทั้งสองวัน");return;}
  try{
    const png=await createAttendanceTrendPng(model);
    const text=getAttendanceTrendShareText(model);
    if(typeof File==="function"&&typeof navigator.share==="function"&&typeof navigator.canShare==="function"){
      const file=new File([png],"attendance-trend.png",{type:"image/png"});
      let canShareFiles=false;
      try{canShareFiles=navigator.canShare({files:[file]});}
      catch(error){console.warn("File sharing is unavailable in this browser.",error);}
      if(canShareFiles){
        try{
          await navigator.share({files:[file],title:"รายงานการเข้าเรียน",text});
          return;
        }catch(error){
          if(error?.name==="AbortError")return;
          console.warn("Native image sharing failed; using download fallback.",error);
        }
      }
    }
    const imageUrl=URL.createObjectURL(png);
    const link=document.createElement("a");
    link.href=imageUrl;
    link.download="attendance-trend.png";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(imageUrl),1000);
    shareToLine(text);
    showToast("ดาวน์โหลดภาพแล้ว · แนบไฟล์ภาพใน LINE");
  }catch(error){
    console.error("Could not share attendance trend image.",error);
    showToast(`แชร์รายงานไม่สำเร็จ: ${error.message||"โปรดลองอีกครั้ง"}`);
  }
}

