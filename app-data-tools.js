function renderDynamicList(route, search = "") {
  $("#page-content").innerHTML=route==="players"?renderPlayers(search):route==="branches"?renderBranchHub(search):renderCollectionPage(route,search);
  refreshPlayerPhotos();
}

function getFilteredAttendance(date, group="") {
  return data.attendance.filter((item)=>item.date===date&&(!group||data.players.find((player)=>player.id===item.playerId)?.group===group));
}

function teamMakerRosterOptions() {
  const selectedGroups=new Set(teamSelectedGroups);
  const players=data.players.filter((player)=>player.status==="กำลังฝึก")
    .filter((player)=>!teamBranchFilter||String(player.branch)===String(teamBranchFilter))
    .filter((player)=>!selectedGroups.size||selectedGroups.has(player.group));
  if(teamRosterMode!=="today")return players;
  const attendedIds=new Set(data.attendance
    .filter((item)=>item.date===todayISO()&&["มา","สาย"].includes(item.status))
    .map((item)=>String(item.playerId)));
  return players.filter((player)=>attendedIds.has(String(player.id)));
}

function teamMakerEligiblePlayers() {
  const players=teamMakerRosterOptions();
  if(teamRosterMode!=="manual")return players;
  const selectedIds=new Set(teamManualPlayerIds.map(String));
  return players.filter((player)=>selectedIds.has(String(player.id)));
}

function isGoalkeeper(player) {
  const position=String(player.position||"").toLocaleLowerCase();
  return /\b(gk|goalkeeper)\b/.test(position)||position.includes("ผู้รักษาประตู")||position==="ประตู";
}

function teamMakerSkillDetails(player) {
  const rosterSkill=Number(player.skill);
  if(Number.isFinite(rosterSkill)&&rosterSkill>0)return {rating:rosterSkill>5?rosterSkill/20:rosterSkill,hasData:true};
  const latest=[...data.scores].filter((item)=>String(item.playerId)===String(player.id))
    .sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")))[0];
  const score=latest?trainingScoreAverage(latest):null;
  return Number.isFinite(score)&&score>0?{rating:score/2,hasData:true}:{rating:3,hasData:false};
}

function teamMakerSkill(player) {
  return teamMakerSkillDetails(player).rating;
}

function teamMakerIdpDetails(player) {
  const latestByCategory=new Map();
  const categories=new Set(IDP_CATEGORIES);
  [...data.developments].filter((item)=>String(item.playerId)===String(player.id)&&categories.has(item.category))
    .sort(compareDevelopmentAssessmentRecency)
    .forEach((item)=>{
      const rating=Number(item.rating);
      if(item.category&&!latestByCategory.has(item.category)&&Number.isFinite(rating)&&rating>0){
        latestByCategory.set(item.category,rating);
      }
    });
  const values=[...latestByCategory.values()];
  return values.length
    ?{rating:values.reduce((sum,value)=>sum+value,0)/values.length,hasData:true}
    :{rating:3,hasData:false};
}

function teamMakerIdpScore(player) {
  return teamMakerIdpDetails(player).rating;
}

function teamMakerLatestFootballSkills(playerId) {
  const categories=new Set(FOOTBALL_SKILL_CATEGORIES.map(({label})=>label));
  const ratings=new Map();
  [...data.developments]
    .filter((item)=>String(item.playerId)===String(playerId)&&categories.has(item.category))
    .sort(compareDevelopmentAssessmentRecency)
    .forEach((item)=>{
      const rating=Number(item.rating);
      if(!ratings.has(item.category)&&Number.isFinite(rating)&&rating>=1&&rating<=5){
        ratings.set(item.category,rating);
      }
    });
  return ratings;
}

function teamMakerPlayerEntry(player) {
  const skill=teamMakerSkillDetails(player);
  const idp=teamMakerIdpDetails(player);
  return {
    id:player.id,
    name:player.name,
    nickname:player.nickname||player.name,
    position:player.position||"",
    skill:skill.rating,
    skillRated:skill.hasData,
    idp:idp.rating,
    idpRated:idp.hasData
  };
}

function distributeBalanced(players,count,ratingForPlayer) {
  const teams=Array.from({length:count},()=>[]);
  const totals=Array(count).fill(0);
  [...players].sort((a,b)=>ratingForPlayer(b)-ratingForPlayer(a)
    ||String(a.nickname||a.name||"").localeCompare(String(b.nickname||b.name||""),"th"))
    .forEach((player)=>{
      const index=teams.map((team,teamIndex)=>({teamIndex,total:totals[teamIndex],size:team.length}))
        .sort((a,b)=>a.total-b.total||a.size-b.size||a.teamIndex-b.teamIndex)[0].teamIndex;
      const entry=teamMakerPlayerEntry(player);
      teams[index].push(entry);
      totals[index]+=ratingForPlayer(player);
    });
  return teams;
}

function distributeByPosition(players,count) {
  const positionFor=(player)=>String(player.position||"").split(/[,،/|]/)[0].trim()||"ไม่ระบุตำแหน่ง";
  const frequency=new Map();
  players.forEach((player)=>frequency.set(positionFor(player),(frequency.get(positionFor(player))||0)+1));
  const teams=Array.from({length:count},()=>[]);
  const positions=Array.from({length:count},()=>new Map());
  [...players].sort((a,b)=>(frequency.get(positionFor(a))-frequency.get(positionFor(b)))
    ||positionFor(a).localeCompare(positionFor(b),"th")
    ||String(a.nickname||a.name||"").localeCompare(String(b.nickname||b.name||""),"th"))
    .forEach((player)=>{
      const position=positionFor(player);
      const index=teams.map((team,teamIndex)=>({teamIndex,samePosition:positions[teamIndex].get(position)||0,size:team.length}))
        .sort((a,b)=>a.samePosition-b.samePosition||a.size-b.size||a.teamIndex-b.teamIndex)[0].teamIndex;
      teams[index].push(teamMakerPlayerEntry(player));
      positions[index].set(position,(positions[index].get(position)||0)+1);
    });
  return teams;
}

function generateTeams() {
  const branch=$("#team-branch")?.value||teamBranchFilter||"";
  teamBranchFilter=branch;
  teamCount=Math.max(2,Math.min(8,Number($("#team-count")?.value)||teamCount||2));
  const selected=teamMakerEligiblePlayers();
  const rosterOptions=teamMakerRosterOptions();
  const jokerIds=new Set(teamJokerPlayerIds.map(String));
  const jokers=rosterOptions.filter((player)=>jokerIds.has(String(player.id)));
  const goalkeepers=teamExcludeGoalkeepers?selected.filter(isGoalkeeper):[];
  const excludedIds=new Set([...goalkeepers,...jokers].map((player)=>String(player.id)));
  const players=selected.filter((player)=>!excludedIds.has(String(player.id)));
  const count=teamCount;
  const method=teamBalanceMethod;
  if(players.length<2){showToast("ต้องมีนักเตะในทีมอย่างน้อย 2 คน · ตรวจสอบตัวเลือกกลุ่มหรือรายชื่อ");return;}
  if(count>players.length){showToast("จำนวนทีมต้องไม่มากกว่าจำนวนนักเตะในทีม");return;}
  let teams;
  if(method==="สุ่ม"){
    const shuffled=[...players];
    for(let index=shuffled.length-1;index>0;index--){
      const swapIndex=Math.floor(Math.random()*(index+1));
      [shuffled[index],shuffled[swapIndex]]=[shuffled[swapIndex],shuffled[index]];
    }
    teams=Array.from({length:count},()=>[]);
    shuffled.forEach((player,index)=>teams[index%count].push(teamMakerPlayerEntry(player)));
  }else if(method==="ถ่วงดุลตำแหน่ง"){
    teams=distributeByPosition(players,count);
  }else if(method==="ถ่วงดุล IDP"){
    teams=distributeBalanced(players,count,teamMakerIdpScore);
  }else{
    teams=distributeBalanced(players,count,teamMakerSkill);
  }
  const reserves=[];
  if(teamExactSize){
    const targetSize=Math.floor(players.length/count);
    teams.forEach((team)=>{
      while(team.length>targetSize)reserves.push(team.pop());
    });
  }
  const group=teamSelectedGroups.length?teamSelectedGroups.join(", "):teamRosterMode==="manual"?"เลือกเอง":"ทุกกลุ่ม";
  const plan={
    id:createId(),
    date:todayISO(),
    group,
    branch:branch||"ทุกสนาม",
    method,
    rosterMode:teamRosterMode,
    equalSize:teamExactSize,
    teams:JSON.stringify(teams),
    reserves:JSON.stringify(reserves),
    goalkeepers:JSON.stringify(goalkeepers.map(teamMakerPlayerEntry)),
    jokers:JSON.stringify(jokers.map(teamMakerPlayerEntry))
  };
  data.teamPlans.unshift(plan);
  saveData("จัดทีมและบันทึกแผนแล้ว");
  renderPage();
}

function addPlayerToBoard() {
  const select=$("#tactics-player-select");
  const id=select?.value;
  if(!id)return showToast("เลือกนักเตะก่อน");
  const positions={...(data.preferences.tacticsBoard||{})};
  const index=Object.keys(positions).length;
  const setup=data.preferences.tacticsSetup||{};
  positions[id]=tacticsDefaultPlayerPosition(index,setup.teamSize||7,setup.formation||"2-3-1");
  data.preferences.tacticsBoard=positions;
  saveData("วางนักเตะบนกระดานแล้ว");
  renderPage();
}

function loadSavedLineupToTacticsBoard(lineupId) {
  const lineup=Array.isArray(data.lineups)
    ? data.lineups.find((item)=>String(item.id)===String(lineupId))
    : null;
  if(!lineup){showToast("ไม่พบไลน์อัพที่เลือก");return;}
  const playerIds=[...new Set(lineupBuilderPlayerIds(lineup.starters))];
  if(!playerIds.length){showToast("ไลน์อัพนี้ไม่มีรายชื่อตัวจริงที่ใช้งานได้");return;}
  const existingPositions={...(data.preferences.tacticsBoard||{})};
  const existingIds=Object.keys(existingPositions).filter((id)=>
    data.players.some((player)=>String(player.id)===String(id))
  );
  const setup=data.preferences.tacticsSetup||{};
  const savedTeamSize=String(lineup.teamSize||setup.teamSize||"").match(/\d+/)?.[0];
  const requestedSize=Number(savedTeamSize||playerIds.length);
  const teamSize=Number.isInteger(requestedSize)&&requestedSize>0?requestedSize:playerIds.length;
  if(playerIds.length>teamSize){
    showToast("ไลน์อัพมีผู้เล่นมากกว่าขนาดทีมที่บันทึกไว้");
    return;
  }
  const selectedIds=new Set(playerIds.map(String));
  const changesCurrentTeam=existingIds.length!==playerIds.length
    ||existingIds.some((id)=>!selectedIds.has(String(id)));
  if(existingIds.length&&changesCurrentTeam&&!confirm("โหลดไลน์อัพนี้แทนที่ทีมบนกระดานหรือไม่? ระบบจะใช้ตำแหน่งที่บันทึกไว้ในไลน์อัพ")){
    return;
  }
  const formation=lineup.formation||setup.formation||"2-3-1";
  const positions={};
  playerIds.forEach((id,index)=>{
    const savedPosition=[
      lineup.starterPositions?.[index],
      lineup.customPositions?.[index]
    ].find((position)=>position
      &&Number.isFinite(Number(position.x))
      &&Number.isFinite(Number(position.y))
    );
    const existingPosition=existingPositions[id];
    const position=savedPosition||(
      existingPosition
      &&Number.isFinite(Number(existingPosition.x))
      &&Number.isFinite(Number(existingPosition.y))
        ?existingPosition
        :tacticsDefaultPlayerPosition(index,teamSize,formation)
    );
    positions[id]={x:Number(position.x),y:Number(position.y)};
  });
  data.preferences.tacticsBoard=positions;
  data.preferences.tacticsSetup={...setup,teamSize:String(teamSize),formation};
  tacticsGroupFilter="";
  saveData("โหลดไลน์อัพลงกระดานแล้ว");
  renderPage();
}

async function loadSavedTacticsPlan(planId) {
  const plan=Array.isArray(data.tactics)
    ?data.tactics.find((item)=>String(item.id)===String(planId))
    :null;
  if(!plan){showToast("ไม่พบแผนแทคติกที่เลือก");return;}
  const boardState=plan.boardState;
  if(!boardState||!boardState.positions||typeof boardState.positions!=="object"||Array.isArray(boardState.positions)||!Array.isArray(boardState.drawings)){
    showToast("แผนนี้บันทึกไว้ก่อนมีระบบเก็บตำแหน่งและเส้นบนกระดาน · กรุณาบันทึกแผนใหม่");
    return;
  }
  const currentPositions=data.preferences.tacticsBoard||{};
  const currentDrawings=Array.isArray(data.preferences.tacticsDrawings)?data.preferences.tacticsDrawings:[];
  if((Object.keys(currentPositions).length||currentDrawings.length)
    &&!confirm(`โหลดแผน “${plan.title||"แทคติก"}” แทนที่ผู้เล่นและเส้นปัจจุบันบนกระดานหรือไม่?`)){
    return;
  }
  const previous={
    positions:data.preferences.tacticsBoard,
    drawings:data.preferences.tacticsDrawings,
    setup:data.preferences.tacticsSetup,
    groupFilter:tacticsGroupFilter,
    selectedDrawingId:tacticsSelectedDrawingId,
    tool:tacticsTool
  };
  if(tacticsAnimationState)stopTacticsAnimation();
  const positions={};
  Object.entries(boardState.positions).forEach(([playerId,position])=>{
    if(position&&Number.isFinite(Number(position.x))&&Number.isFinite(Number(position.y))){
      positions[playerId]={
        x:Math.max(5,Math.min(95,Number(position.x))),
        y:Math.max(5,Math.min(95,Number(position.y)))
      };
    }
  });
  data.preferences.tacticsBoard=positions;
  data.preferences.tacticsDrawings=JSON.parse(JSON.stringify(boardState.drawings));
  data.preferences.tacticsSetup={
    ...(data.preferences.tacticsSetup||{}),
    ...(boardState.setup&&typeof boardState.setup==="object"&&!Array.isArray(boardState.setup)?boardState.setup:{}),
    formation:boardState.setup?.formation||plan.formation||data.preferences.tacticsSetup?.formation||"2-3-1"
  };
  const requestedGroup=String(boardState.groupFilter||"");
  tacticsGroupFilter=requestedGroup&&data.players.some((player)=>String(player.group)===requestedGroup)?requestedGroup:"";
  tacticsSelectedDrawingId="";
  tacticsTool="move";
  const saved=await saveData("โหลดแผนแทคติกลงกระดานแล้ว");
  if(!saved){
    data.preferences.tacticsBoard=previous.positions;
    data.preferences.tacticsDrawings=previous.drawings;
    data.preferences.tacticsSetup=previous.setup;
    tacticsGroupFilter=previous.groupFilter;
    tacticsSelectedDrawingId=previous.selectedDrawingId;
    tacticsTool=previous.tool;
  }
  renderPage();
}

function renderSavedTacticsPlanPreview(plan) {
  const boardState=plan.boardState;
  const hasBoardState=boardState&&boardState.positions&&typeof boardState.positions==="object"
    &&!Array.isArray(boardState.positions)&&Array.isArray(boardState.drawings);
  const setup=hasBoardState&&boardState.setup&&typeof boardState.setup==="object"?boardState.setup:{};
  const teamSize=String(setup.teamSize||"7");
  const formation=String(setup.formation||plan.formation||"2-3-1");
  const groupFilter=String(boardState?.groupFilter||"");
  const validGroupFilter=groupFilter&&data.players.some((player)=>String(player.group)===groupFilter)?groupFilter:"";
  let stepNumber=0;
  const drawings=hasBoardState?boardState.drawings.map((drawing)=>{
    const step=["run","pass","shot","dribble","pen"].includes(drawing.type)?++stepNumber:null;
    return renderTacticsDrawing(drawing,false,false,step,true);
  }).join(""):"";
  const canPlay=hasBoardState&&boardState.drawings.some((drawing)=>["run","pass","shot","dribble","pen"].includes(drawing.type));
  const boardPlayers=hasBoardState?Object.entries(boardState.positions).filter(([id])=>{
    const player=data.players.find((item)=>String(item.id)===String(id));
    return player&&(!validGroupFilter||String(player.group)===validGroupFilter);
  }).map(([id,position],index)=>{
    const player=data.players.find((item)=>String(item.id)===String(id));
    const name=player?.nickname||player?.name||"นักเตะ";
    const number=player?.jerseyNumber!==undefined&&player?.jerseyNumber!==null&&String(player.jerseyNumber).trim()!==""?player.jerseyNumber:index+1;
    return {id,position,player,name,number,photoPath:getPlayerPhotoStoragePath(player)};
  }):[];
  const players=boardPlayers.map(({id,position,player,name,number})=>{
    const positionLabel=String(player.position||"ไม่ระบุตำแหน่ง");
    const playerAge=player.age?`${player.age} ปี`:"";
    return `<span class="tactics-preview-player" data-preview-player-id="${escapeHTML(id)}" style="left:${tacticsPoint(position?.x)}%;top:${tacticsPoint(position?.y)}%" aria-label="${escapeHTML(name)} เบอร์ ${escapeHTML(number)}">${renderTacticsPreviewAvatar(player,"tactics-preview-avatar")}<b class="tactics-preview-jersey">${escapeHTML(number)}</b><small>${escapeHTML(name)}</small><span class="tactics-preview-player-position">${escapeHTML(positionLabel)}${playerAge?` · ${escapeHTML(playerAge)}`:""}</span></span>`;
  }).join("");
  const roster=boardPlayers.length?`<section class="tactics-preview-roster"><h3>รายชื่อนักเตะในแผน <span>${boardPlayers.length} คน</span></h3><div class="tactics-preview-roster-list">${boardPlayers.map(({player,name,number,photoPath,id})=>{
    const fullName=player.name&&player.name!==name?player.name:"";
    const potential=tacticsPlayerPotential(player.id);
    const potentialLabel=potential.average===null?"ยังไม่มีคะแนนประเมินทักษะ":`${potential.average.toFixed(1)}/5 · ${potential.count}/${potential.total} ด้าน`;
    const potentialPercent=potential.average===null?0:Math.round(potential.average/5*100);
    const strengths=potential.strengths.length?`จุดเด่น: ${potential.strengths.map((item)=>item.label).join(" · ")}`:"";
    const details=[player.position||"ไม่ระบุตำแหน่ง",player.group||"ไม่ระบุกลุ่ม",player.age?`${player.age} ปี`:""].filter(Boolean).join(" · ");
    const addPhoto=photoPath?"":`<small class="tactics-preview-no-photo-label">ยังไม่มีรูป${typeof canEditAcademy==="function"&&canEditAcademy()?` · <button type="button" data-action="tactics-preview-edit-player" data-player-id="${escapeHTML(id)}">เพิ่มรูป</button>`:""}</small>`;
    return `<article class="tactics-preview-roster-player">${renderTacticsPreviewAvatar(player,"tactics-preview-roster-avatar")}<div><strong>#${escapeHTML(number)} · ${escapeHTML(name)}</strong>${fullName?`<small>${escapeHTML(fullName)}</small>`:""}<small>${escapeHTML(details)}</small><span class="tactics-preview-potential"><b>ศักยภาพจากคะแนนล่าสุด</b> ${escapeHTML(potentialLabel)}</span><span class="tactics-preview-potential-track" aria-hidden="true"><i style="width:${potentialPercent}%"></i></span>${strengths?`<small>${escapeHTML(strengths)}</small>`:""}${addPhoto}</div></article>`;
  }).join("")}</div></section>`:"";
  const date=plan.date?escapeHTML(formatDate(plan.date)):"ไม่ระบุวันที่";
  const note=String(plan.note||"").trim();
  return `<header class="tactics-preview-header"><div><p class="eyebrow">TACTICS PLAN · PREVIEW</p><h2 id="tactics-preview-title">${escapeHTML(plan.title||"แผนแทคติก")}</h2><p>ดูตัวอย่างแผนได้โดยไม่เปลี่ยนแปลงกระดานปัจจุบัน</p></div><button class="icon-button dialog-close" type="button" data-action="close-dialog" aria-label="ปิด">×</button></header>
    <div class="tactics-preview-body">
      <div class="tactics-preview-main">
        ${hasBoardState?`<div class="tactics-preview-pitch" aria-label="ตัวอย่างกระดานแทคติก">
          <span class="tactics-preview-halfway"></span><span class="tactics-preview-center-circle"></span><span class="tactics-preview-box tactics-preview-box-top"></span><span class="tactics-preview-box tactics-preview-box-bottom"></span>
          <svg class="tactics-preview-drawings" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="tactics-preview-arrowhead" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z"></path></marker></defs>${drawings}</svg>
          ${players||`<span class="tactics-preview-empty">ยังไม่มีผู้เล่นบนกระดาน</span>`}
        </div>`:`<div class="tactics-preview-legacy"><strong>แผนนี้ยังไม่มีข้อมูลตำแหน่งผู้เล่นและเส้น</strong><span>แผนถูกบันทึกก่อนเพิ่มระบบดูตัวอย่างกระดาน จึงไม่สามารถแสดงรูปแบบเดิมได้</span></div>`}
        <aside class="tactics-preview-sidebar">
          <div class="tactics-preview-summary"><dl class="tactics-preview-details"><div><dt>รุ่น</dt><dd>${escapeHTML(plan.group||validGroupFilter||"ไม่ระบุ")}</dd></div><div><dt>ฟอร์เมชัน</dt><dd>${escapeHTML(formation)}</dd></div><div><dt>ผู้เล่นต่อทีม</dt><dd>${escapeHTML(teamSize)} คน</dd></div><div><dt>วันที่บันทึก</dt><dd>${date}</dd></div><div><dt>ผู้เล่นบนกระดาน</dt><dd>${boardPlayers.length} คน</dd></div><div><dt>ขั้นตอนการเล่น</dt><dd>${stepNumber} ขั้น</dd></div></dl>${note?`<p class="tactics-preview-note">${escapeHTML(note)}</p>`:""}</div>
          ${roster}
          ${hasBoardState?`<p class="tactics-preview-privacy-note">คะแนนศักยภาพสรุปจากผลประเมินทักษะฟุตบอลล่าสุดที่มี ไม่ใช่การทำนาย · รูปและข้อมูลนักเตะเป็นข้อมูลส่วนตัว</p>`:""}
        </aside>
      </div>
    </div>
    <footer class="tactics-preview-footer">${hasBoardState?`<button type="button" class="button button-primary tactics-preview-play-button" data-action="tactics-preview-play" ${canPlay?"":"disabled"}>${canPlay?"▶ เล่นแผน":"ไม่มีเส้นให้เล่น"}</button><label class="tactics-export-potential-option"><input id="tactics-export-potential" type="checkbox" checked><span>แสดงศักยภาพในภาพ</span></label><button type="button" class="button button-secondary" data-action="tactics-preview-download">↓ ดาวน์โหลด PNG</button><button type="button" class="button button-secondary" data-action="tactics-preview-print">⎙ พิมพ์</button><button type="button" class="button button-secondary" data-action="tactics-preview-share">↗ แชร์</button>`:""}<button type="button" class="button button-secondary" data-action="close-dialog">ปิด</button></footer>`;
}

function openSavedTacticsPlanPreview(planId) {
  const plan=Array.isArray(data.tactics)?data.tactics.find((item)=>String(item.id)===String(planId)):null;
  if(!plan){showToast("ไม่พบแผนแทคติกที่เลือก");return;}
  if(typeof stopTacticsPreviewAnimation==="function")stopTacticsPreviewAnimation();
  let dialog=$("#tactics-preview-dialog");
  if(!dialog){
    dialog=document.createElement("dialog");
    dialog.id="tactics-preview-dialog";
    dialog.className="dialog tactics-preview-dialog";
    dialog.setAttribute("aria-labelledby","tactics-preview-title");
    dialog.addEventListener("click",(event)=>{if(event.target===dialog)dialog.close();});
    dialog.addEventListener("close",()=>{
      document.body.classList.remove("tactics-preview-open");
      stopTacticsPreviewAnimation();
    });
    document.body.appendChild(dialog);
  }
  dialog.dataset.tacticsPlanId=String(plan.id);
  dialog.innerHTML=renderSavedTacticsPlanPreview(plan);
  if(!dialog.open)dialog.showModal();
  document.body.classList.add("tactics-preview-open");
  refreshPlayerPhotos(dialog);
}

function tacticsPlayerPotential(playerId) {
  const categories=typeof FOOTBALL_SKILL_CATEGORIES!=="undefined"&&Array.isArray(FOOTBALL_SKILL_CATEGORIES)?FOOTBALL_SKILL_CATEGORIES:[];
  const latest=typeof teamMakerLatestFootballSkills==="function"?teamMakerLatestFootballSkills(playerId):new Map();
  const ratings=categories.map(({label},index)=>({label,index,rating:latest.get(label)}))
    .filter((item)=>Number.isFinite(item.rating)&&item.rating>=1&&item.rating<=5);
  const average=ratings.length?ratings.reduce((sum,item)=>sum+item.rating,0)/ratings.length:null;
  const strengths=[...ratings].sort((a,b)=>b.rating-a.rating||a.index-b.index).slice(0,2);
  return {average,count:ratings.length,total:categories.length,strengths};
}

function renderTacticsPreviewAvatar(player,className) {
  const photoPath=getPlayerPhotoStoragePath(player);
  if(photoPath)return renderPlayerAvatar({...player,photoPath},className);
  return `<span class="${escapeHTML(className)} player-photo tactics-preview-no-photo" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><circle cx="12" cy="8" r="4"></circle><path d="M4 21c.6-4.1 3.4-6.2 8-6.2s7.4 2.1 8 6.2"></path></svg></span>`;
}

function tacticsPlanSvgEscape(value) {
  return String(value??"")
    .replace(/&/g,"&amp;")
    .replace(/</g,"&lt;")
    .replace(/>/g,"&gt;")
    .replace(/"/g,"&quot;")
    .replace(/'/g,"&apos;");
}

function createSavedTacticsPlanSvg(plan,photoData,academyPhoto="",includePotential=true) {
  const boardState=plan.boardState;
  const groupFilter=String(boardState.groupFilter||"");
  const activeGroup=groupFilter&&data.players.some((player)=>String(player.group)===groupFilter)?groupFilter:"";
  const players=Object.entries(boardState.positions||{}).map(([id,position],index)=>{
    const player=data.players.find((item)=>String(item.id)===String(id));
    if(!player||(activeGroup&&String(player.group)!==activeGroup))return null;
    return {
      id:String(id),
      position,
      player,
      number:player.jerseyNumber!==undefined&&player.jerseyNumber!==null&&String(player.jerseyNumber).trim()!==""?player.jerseyNumber:index+1,
      name:player.nickname||player.name||"นักเตะ"
    };
  }).filter(Boolean);
  const width=1600;
  const height=Math.max(1440,390+players.length*96);
  const field={x:56,y:270,width:500,height:740};
  const xAt=(value)=>field.x+(tacticsPoint(value)/100)*field.width;
  const yAt=(value)=>field.y+(tacticsPoint(value)/100)*field.height;
  let step=0;
  const drawingMarkup=(boardState.drawings||[]).map((drawing)=>{
    const type=["run","pass","shot","dribble","area","pen","marker","equipment"].includes(drawing.type)?drawing.type:"pen";
    const x1=Number(drawing.x1);
    const y1=Number(drawing.y1);
    const x2=Number(drawing.x2??drawing.x1);
    const y2=Number(drawing.y2??drawing.y1);
    if(type==="area"){
      const left=xAt(Math.min(x1,x2));
      const top=yAt(Math.min(y1,y2));
      const rectWidth=Math.abs(xAt(x2)-xAt(x1));
      const rectHeight=Math.abs(yAt(y2)-yAt(y1));
      return `<rect x="${left}" y="${top}" width="${rectWidth}" height="${rectHeight}" rx="14" fill="#ffd45e" fill-opacity=".16" stroke="#ffd45e" stroke-width="3" stroke-dasharray="9 7"/>`;
    }
    if(type==="marker"||type==="equipment"){
      const cx=xAt(x1);
      const cy=yAt(y1);
      return `<g><circle cx="${cx}" cy="${cy}" r="13" fill="${type==="equipment"?"#ffbf3f":"#f5f7fb"}" stroke="#17304a" stroke-width="3"/>${type==="equipment"?`<text x="${cx}" y="${cy+6}" text-anchor="middle" font-size="16">⚽</text>`:""}</g>`;
    }
    const rawPoints=type==="pen"&&Array.isArray(drawing.points)&&drawing.points.length
      ?drawing.points
      :[{x:x1,y:y1},{x:x2,y:y2}];
    const points=rawPoints
      .filter((point)=>Number.isFinite(Number(point.x))&&Number.isFinite(Number(point.y)))
      .map((point)=>({x:xAt(point.x),y:yAt(point.y)}));
    if(!points.length)return "";
    const color={run:"#f4f8ff",pass:"#f9d66b",shot:"#ff7468",dribble:"#73d99a",pen:"#f8f6ea"}[type]||"#f8f6ea";
    const dash={run:'stroke-dasharray="10 7"',dribble:'stroke-dasharray="6 5"'}[type]||"";
    const pathPoints=points.map((point)=>`${point.x},${point.y}`).join(" ");
    const arrow=type==="pen"?"":'marker-end="url(#tactics-plan-arrow)"';
    const routeStep=["run","pass","shot","dribble","pen"].includes(type)?++step:null;
    let numberMarkup="";
    if(routeStep){
      const validRoutePoints=rawPoints
        .filter((point)=>Number.isFinite(Number(point.x))&&Number.isFinite(Number(point.y)))
        .map((point)=>({x:tacticsPoint(point.x),y:tacticsPoint(point.y)}));
      const middle=tacticsAnimationPointAt(validRoutePoints,.5);
      numberMarkup=`<g transform="translate(${xAt(middle.x)} ${yAt(middle.y)})"><circle r="14" fill="#f3b331" stroke="#fff" stroke-width="2"/><text y="6" text-anchor="middle" fill="#17212b" font-size="15" font-weight="900">${routeStep}</text></g>`;
    }
    return `<g><polyline points="${pathPoints}" fill="none" stroke="${color}" stroke-width="${type==="shot"?5:3.5}" stroke-linecap="round" stroke-linejoin="round" ${dash} ${arrow}/>${numberMarkup}</g>`;
  }).join("");
  const playerDefs=[];
  const playerMarkup=players.map(({id,position,player,number,name},index)=>{
    const cx=xAt(position?.x);
    const cy=yAt(position?.y);
    const clipId=`tactics-player-photo-${index}`;
    const photo=photoData[id];
    const initial=String(name||"?").trim().charAt(0).toLocaleUpperCase()||"?";
    if(photo){
      playerDefs.push(`<clipPath id="${clipId}" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath>`);
    }
    const avatar=photo
      ?`<image href="${tacticsPlanSvgEscape(photo)}" x="${cx-22}" y="${cy-22}" width="44" height="44" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clipId})"/>`
      :`<circle cx="${cx}" cy="${cy}" r="22" fill="#1d5d9b"/><text x="${cx}" y="${cy+7}" text-anchor="middle" fill="#fff" font-size="19" font-weight="800">${tacticsPlanSvgEscape(initial)}</text>`;
    const fieldNumber=String(number).slice(0,3);
    const potential=tacticsPlayerPotential(id);
    const strengths=potential.strengths.length?`จุดเด่น: ${potential.strengths.map((item)=>item.label).join(" · ")}`:"";
    const positionLabel=player.position||"ไม่ระบุตำแหน่ง";
    const details=[player.group?`รุ่น: ${player.group}`:"รุ่น: ไม่ระบุกลุ่ม",player.age?`${player.age} ปี`:""].filter(Boolean).join(" · ");
    const rosterY=320+index*96;
    const fullName=player.name&&player.name!==name?` · ${player.name}`:"";
    const potentialPercent=potential.average===null?0:Math.round(potential.average/5*100);
    const potentialMarkup=includePotential?`
      <text x="1160" y="${rosterY-4}" fill="#65768a" font-size="12" font-weight="700">ศักยภาพเฉลี่ย</text>
      <text x="1515" y="${rosterY-4}" text-anchor="end" fill="#16734b" font-size="17" font-weight="850">${potential.average===null?"—":`${potential.average.toFixed(1)}/5`}</text>
      <rect x="1160" y="${rosterY+7}" width="355" height="8" rx="4" fill="#e5ecf2"/>
      <rect x="1160" y="${rosterY+7}" width="${355*potentialPercent/100}" height="8" rx="4" fill="#1b9a67"/>
      <text x="1160" y="${rosterY+35}" fill="#52667c" font-size="12">${potential.count}/${potential.total} ด้านที่ประเมิน</text>
      <text x="1160" y="${rosterY+53}" fill="#718196" font-size="11">${tacticsPlanSvgEscape(strengths||"ยังไม่มีจุดเด่นจากผลประเมิน")}</text>`:"";
    return `<g class="tactics-field-player" data-player-id="${tacticsPlanSvgEscape(id)}" data-jersey-number="${tacticsPlanSvgEscape(fieldNumber)}">
      <circle cx="${cx}" cy="${cy}" r="26" fill="#fff" stroke="#0d5035" stroke-width="2"/>
      ${avatar}
      <circle cx="${cx+19}" cy="${cy+19}" r="11" fill="#f3b331" stroke="#fff" stroke-width="2"/>
      <text x="${cx+19}" y="${cy+23}" text-anchor="middle" fill="#142234" font-size="11" font-weight="900">${tacticsPlanSvgEscape(fieldNumber)}</text>
    </g><g>
      <rect x="610" y="${rosterY-28}" width="934" height="88" rx="16" fill="#fff" stroke="#dfe7f0" stroke-width="1.5"/>
      <circle cx="660" cy="${rosterY+16}" r="25" fill="#eef4fa" stroke="#d9e3ed" stroke-width="2"/>
      ${photo?`<image href="${tacticsPlanSvgEscape(photo)}" x="637" y="${rosterY-7}" width="46" height="46" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clipId})"/>`:`<text x="660" y="${rosterY+23}" text-anchor="middle" fill="#1d5d9b" font-size="20" font-weight="800">${tacticsPlanSvgEscape(initial)}</text>`}
      <rect x="680" y="${rosterY+27}" width="20" height="20" rx="10" fill="#f3b331" stroke="#fff" stroke-width="2"/>
      <text x="690" y="${rosterY+41}" text-anchor="middle" fill="#142234" font-size="11" font-weight="900">${tacticsPlanSvgEscape(number)}</text>
      <text x="704" y="${rosterY-4}" fill="#17304a" font-size="20" font-weight="800">#${tacticsPlanSvgEscape(number)} · ${tacticsPlanSvgEscape(name)}${tacticsPlanSvgEscape(fullName)}</text>
      <rect x="704" y="${rosterY+8}" width="190" height="24" rx="12" fill="#e6f5ed"/>
      <text x="799" y="${rosterY+25}" text-anchor="middle" fill="#16734b" font-size="13" font-weight="800">ตำแหน่ง: ${tacticsPlanSvgEscape(positionLabel)}</text>
      <text x="704" y="${rosterY+49}" fill="#65768a" font-size="13">${tacticsPlanSvgEscape(details)}</text>
      ${potentialMarkup}
    </g>`;
  }).join("");
  const setup=boardState.setup&&typeof boardState.setup==="object"?boardState.setup:{};
  const formation=setup.formation||plan.formation||"2-3-1";
  const teamSize=setup.teamSize||"7";
  const date=plan.date?formatDate(plan.date):"ไม่ระบุวันที่";
  const title=tacticsPlanSvgEscape(plan.title||"แผนแทคติก");
  const academyName=String(data.academy?.name||"อคาเดมี");
  const academyManager=String(data.academy?.manager||"");
  const academyInitial=academyName.trim().charAt(0).toLocaleUpperCase()||"A";
  const academyLogo=academyPhoto
    ?`<circle cx="1500" cy="105" r="42" fill="#fff"/><image href="${tacticsPlanSvgEscape(academyPhoto)}" x="1460" y="65" width="80" height="80" preserveAspectRatio="xMidYMid slice" clip-path="url(#tactics-academy-logo-clip)"/>`
    :`<circle cx="1500" cy="105" r="40" fill="#1d5d9b" stroke="#fff" stroke-width="3"/><text x="1500" y="115" text-anchor="middle" fill="#fff" font-size="34" font-weight="850">${tacticsPlanSvgEscape(academyInitial)}</text>`;
  const note=String(plan.note||"").replace(/\s+/g," ").trim().slice(0,180);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs><linearGradient id="tactics-plan-bg" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#f5f8fc"/><stop offset="1" stop-color="#eaf0f6"/></linearGradient><linearGradient id="tactics-plan-header" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#102b45"/><stop offset="1" stop-color="#193e5d"/></linearGradient><marker id="tactics-plan-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker><clipPath id="tactics-academy-logo-clip" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath>${playerDefs.join("")}</defs>
    <rect width="100%" height="100%" fill="url(#tactics-plan-bg)"/>
    <rect x="32" y="24" width="1536" height="178" rx="26" fill="url(#tactics-plan-header)"/>
    <rect x="32" y="52" width="7" height="122" rx="3.5" fill="#55d08a"/>
    <text x="70" y="62" fill="#8ce0b1" font-size="15" font-weight="850" letter-spacing="2">TACTICS PLAN</text>
    <text x="70" y="112" fill="#fff" font-size="36" font-weight="850">${title}</text>
    <text x="70" y="153" fill="#d2dfeb" font-size="16">${tacticsPlanSvgEscape(academyName)}${academyManager?` · ${tacticsPlanSvgEscape(academyManager)}`:""}</text>
    <text x="1410" y="73" text-anchor="end" fill="#aebfd0" font-size="12" font-weight="700">วันที่บันทึก</text>
    <text x="1410" y="100" text-anchor="end" fill="#fff" font-size="18" font-weight="800">${tacticsPlanSvgEscape(date)}</text>
    <text x="1410" y="131" text-anchor="end" fill="#d2dfeb" font-size="14">${tacticsPlanSvgEscape(plan.group||activeGroup||"ไม่ระบุกลุ่ม")} · ${tacticsPlanSvgEscape(formation)} · ${tacticsPlanSvgEscape(teamSize)} คน</text>
    ${academyLogo}
    <text x="56" y="246" fill="#17304a" font-size="17" font-weight="850" letter-spacing=".5">TACTICAL BOARD</text>
    <text x="610" y="238" fill="#17304a" font-size="23" font-weight="850">รายชื่อนักเตะในแผน · ${players.length} คน</text>
    <text x="610" y="261" fill="#728196" font-size="13">ตำแหน่งในสนาม · รายละเอียดผู้เล่น${includePotential?" · ผลประเมินทักษะล่าสุด":""}</text>
    <rect x="${field.x}" y="${field.y}" width="${field.width}" height="${field.height}" rx="16" fill="#176c43" stroke="#fff" stroke-width="4"/>
    ${Array.from({length:8},(_,index)=>`<rect x="${field.x+2}" y="${field.y+2+index*field.height/8}" width="${field.width-4}" height="${field.height/8}" fill="${index%2?"#1d794c":"#176c43"}"/>`).join("")}
    <rect x="${field.x}" y="${field.y}" width="${field.width}" height="${field.height}" rx="16" fill="none" stroke="#fff" stroke-width="4"/>
    <line x1="${field.x}" y1="${field.y+field.height/2}" x2="${field.x+field.width}" y2="${field.y+field.height/2}" stroke="#e8f4ec" stroke-width="2"/>
    <circle cx="${field.x+field.width/2}" cy="${field.y+field.height/2}" r="82" fill="none" stroke="#e8f4ec" stroke-width="2"/>
    <rect x="${field.x+field.width*.26}" y="${field.y}" width="${field.width*.48}" height="${field.height*.13}" fill="none" stroke="#e8f4ec" stroke-width="2"/>
    <rect x="${field.x+field.width*.26}" y="${field.y+field.height*.87}" width="${field.width*.48}" height="${field.height*.13}" fill="none" stroke="#e8f4ec" stroke-width="2"/>
    <rect x="${field.x+field.width*.38}" y="${field.y}" width="${field.width*.24}" height="12" fill="none" stroke="#e8f4ec" stroke-width="2"/>
    <rect x="${field.x+field.width*.38}" y="${field.y+field.height-12}" width="${field.width*.24}" height="12" fill="none" stroke="#e8f4ec" stroke-width="2"/>
    <g>${drawingMarkup}</g><g>${playerMarkup}</g>
    ${players.length?"":`<text x="610" y="320" fill="#617286" font-size="17">ยังไม่มีผู้เล่นบนกระดาน</text>`}
    ${note?`<rect x="56" y="1030" width="500" height="92" rx="18" fill="#fff" stroke="#dfe7f0"/><text x="78" y="1062" fill="#17304a" font-size="15" font-weight="800">หมายเหตุแผน</text><text x="78" y="1092" fill="#617286" font-size="14">${tacticsPlanSvgEscape(note)}</text>`:""}
    <line x1="56" y1="${height-58}" x2="1544" y2="${height-58}" stroke="#d7e0e9" stroke-width="2"/>
    <text x="56" y="${height-30}" fill="#687b94" font-size="13">TACTICS PLAN · ${title} · ${players.length} นักเตะ · ${step} ขั้นตอน</text>
    ${includePotential?`<text x="1544" y="${height-30}" text-anchor="end" fill="#8291a3" font-size="12">สรุปศักยภาพจากผลประเมินล่าสุด · ไม่ใช่การทำนาย</text>`:""}
  </svg>`;
}

async function tacticsPreviewPhotoDataUrl(player) {
  const path=getPlayerPhotoStoragePath(player);
  if(!path)return "";
  let cached=playerPhotoUrlCache.get(path);
  if(!cached||cached.expiresAt<=Date.now()){
    const storage=supabaseClient?.storage?.from(PLAYER_PHOTO_BUCKET);
    if(!storage?.createSignedUrl)throw new Error("Supabase Storage ใช้งานไม่ได้ จึงโหลดโลโก้หรือรูปนักเตะไม่ได้");
    const {data:signedData,error}=await storage.createSignedUrl(path,3600);
    if(error)throw error;
    if(!signedData?.signedUrl)throw new Error("ไม่สามารถสร้างลิงก์ส่วนตัวสำหรับรูปได้");
    cached={url:signedData.signedUrl,expiresAt:Date.now()+55*60*1000};
    playerPhotoUrlCache.set(path,cached);
  }
  const response=await fetch(cached.url);
  if(!response.ok)throw new Error(`ไม่สามารถดาวน์โหลดรูป ${player.nickname||player.name||player.id} เพื่อแนบในภาพได้`);
  const blob=await response.blob();
  return await new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result||""));
    reader.onerror=()=>reject(reader.error||new Error("อ่านไฟล์รูปนักเตะไม่สำเร็จ"));
    reader.readAsDataURL(blob);
  });
}

async function createSavedTacticsPlanPng(svg) {
  const svgUrl=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml;charset=utf-8"}));
  try{
    const image=new Image();
    await new Promise((resolve,reject)=>{
      image.onload=resolve;
      image.onerror=()=>reject(new Error("ไม่สามารถเตรียมภาพแผนแทคติกได้"));
      image.src=svgUrl;
    });
    const canvas=document.createElement("canvas");
    canvas.width=image.naturalWidth;
    canvas.height=image.naturalHeight;
    const context=canvas.getContext("2d");
    if(!context)throw new Error("เบราว์เซอร์ไม่รองรับการสร้างภาพ PNG");
    context.drawImage(image,0,0);
    return await new Promise((resolve,reject)=>canvas.toBlob((blob)=>blob?resolve(blob):reject(new Error("แปลงแผนเป็น PNG ไม่สำเร็จ")),"image/png"));
  }finally{
    URL.revokeObjectURL(svgUrl);
  }
}

async function exportSavedTacticsPlanPreview(action) {
  const dialog=$("#tactics-preview-dialog");
  const plan=Array.isArray(data.tactics)?data.tactics.find((item)=>String(item.id)===String(dialog?.dataset.tacticsPlanId)):null;
  if(!dialog||!plan?.boardState){showToast("แผนนี้ยังไม่มีข้อมูลกระดานสำหรับส่งออก");return;}
  const controls=[...dialog.querySelectorAll(".tactics-preview-footer button")];
  controls.forEach((button)=>{button.dataset.wasDisabled=String(button.disabled);button.disabled=true;});
  let missingPhotos=0;
  try{
    await refreshPlayerPhotos(dialog);
    const savedGroup=String(plan.boardState.groupFilter||"");
    const activeGroup=savedGroup&&data.players.some((player)=>String(player.group)===savedGroup)?savedGroup:"";
    const players=Object.entries(plan.boardState.positions||{})
      .map(([id])=>data.players.find((player)=>String(player.id)===String(id)))
      .filter((player)=>player&&(!activeGroup||String(player.group)===activeGroup));
    const photoData=Object.create(null);
    await Promise.all(players.map(async(player)=>{
      if(!player.photoPath)return;
      try{
        const dataUrl=await tacticsPreviewPhotoDataUrl(player);
        if(dataUrl)photoData[String(player.id)]=dataUrl;
      }catch(error){
        missingPhotos+=1;
        console.error("Could not embed a private player photo in the tactics export.",error);
      }
    }));
    let academyPhoto="";
    const academyPhotoPath=getPlayerPhotoStoragePath({photoPath:data.academy?.profilePhotoPath});
    if(academyPhotoPath){
      try{
        academyPhoto=await tacticsPreviewPhotoDataUrl({photoPath:academyPhotoPath,name:data.academy?.name||"อคาเดมี"});
      }catch(error){
        missingPhotos+=1;
        console.error("Could not embed the academy owner's profile photo in the tactics export.",error);
      }
    }
    const includePotential=$("#tactics-export-potential")?.checked!==false;
    const png=await createSavedTacticsPlanPng(createSavedTacticsPlanSvg(plan,photoData,academyPhoto,includePotential));
    const filename=`tactics-${String(plan.title||"plan").replace(/[<>:"/\\|?*\x00-\x1F]/g,"-").trim().slice(0,60)||"plan"}.png`;
    if(action==="tactics-preview-download"){
      downloadFile(filename,png,"image/png");
      showToast("ดาวน์โหลดภาพแผนแทคติกแล้ว");
    }else{
      const text=[plan.title||"แผนแทคติก",`รุ่น ${plan.group||"ไม่ระบุ"} · ${plan.formation||plan.boardState.setup?.formation||"ไม่ระบุฟอร์เมชัน"}`,plan.note||""].filter(Boolean).join("\n");
      const file=typeof File==="function"?new File([png],filename,{type:"image/png"}):null;
      let canShareImage=false;
      if(file&&typeof navigator.share==="function"&&typeof navigator.canShare==="function"){
        try{canShareImage=navigator.canShare({files:[file]});}
        catch(error){console.warn("Image sharing is unavailable in this browser.",error);}
      }
      if(canShareImage){
        try{
          await navigator.share({files:[file],title:plan.title||"แผนแทคติก",text});
        }catch(error){
          if(error?.name==="AbortError")return;
          console.error("Could not share the tactics image.",error);
          downloadFile(filename,png,"image/png");
          showToast("แชร์ภาพไม่สำเร็จ · ดาวน์โหลด PNG ไว้ให้แล้ว");
        }
      }else{
        downloadFile(filename,png,"image/png");
        if(typeof navigator.share==="function"){
          try{
            await navigator.share({title:plan.title||"แผนแทคติก",text});
            showToast("แชร์รายละเอียดแล้ว · แนบไฟล์ PNG ที่ดาวน์โหลด");
          }catch(error){
            if(error?.name==="AbortError")return;
            console.error("Could not share the tactics plan details.",error);
            showToast("ดาวน์โหลด PNG แล้ว · แชร์ไฟล์ภาพจากอุปกรณ์ได้เลย");
          }
        }else if(navigator.clipboard?.writeText){
          try{
            await navigator.clipboard.writeText(text);
            showToast("ดาวน์โหลด PNG และคัดลอกรายละเอียดแล้ว");
          }catch(error){
            console.error("Could not copy tactics plan details.",error);
            showToast("ดาวน์โหลด PNG แล้ว · คัดลอกรายละเอียดไม่สำเร็จ");
          }
        }else showToast("ดาวน์โหลด PNG แล้ว · แนบไฟล์ภาพเพื่อแชร์");
      }
    }
    if(missingPhotos)showToast(`ส่งออกสำเร็จ แต่แนบรูปไม่ได้ ${missingPhotos} รูป`);
  }catch(error){
    console.error("Could not export the saved tactics plan.",error);
    showToast(`ส่งออกแผนไม่สำเร็จ: ${error.message||"โปรดลองอีกครั้ง"}`);
  }finally{
    controls.forEach((button)=>{button.disabled=button.dataset.wasDisabled==="true";delete button.dataset.wasDisabled;});
  }
}

async function printSavedTacticsPlanPreview() {
  const dialog=$("#tactics-preview-dialog");
  if(!dialog?.open){showToast("กรุณาเปิดดูแผนก่อนพิมพ์");return;}
  if(tacticsPreviewAnimationState)stopTacticsPreviewAnimation();
  await refreshPlayerPhotos(dialog);
  const photoLoads=[...dialog.querySelectorAll(".player-photo-image")].map((image)=>image.complete
    ?Promise.resolve()
    :new Promise((resolve)=>{image.addEventListener("load",resolve,{once:true});image.addEventListener("error",resolve,{once:true});}));
  await Promise.all(photoLoads);
  window.print();
}

function updateBoardPosition(id,x,y) {
  const positions={...(data.preferences.tacticsBoard||{})};
  positions[id]={x:Math.max(5,Math.min(95,x)),y:Math.max(5,Math.min(95,y))};
  data.preferences.tacticsBoard=positions;
  saveData();
}

function exportPlayerEvaluations(){
  const rows=[["ชื่อนักเตะ","ชื่อเล่น","รุ่น","สนาม","คะแนนฝึกซ้อมเฉลี่ย(/10)","พัฒนาการเฉลี่ย","รายการทดสอบ","RPEเฉลี่ย","อัตราเข้าเรียน"]];
  data.players.forEach((player)=>{
    const scoreValues=data.scores.filter((item)=>item.playerId===player.id).flatMap(trainingScoreValues);
    const devValues=data.developments.filter((item)=>item.playerId===player.id).map((item)=>Number(item.rating)).filter((value)=>value>0);
    const rpeValues=data.wellness.filter((item)=>item.playerId===player.id).map((item)=>Number(item.rpe)).filter((value)=>value>0);
    const attendance=data.attendance.filter((item)=>item.playerId===player.id&&item.status!=="ยังไม่เช็ค");
    const present=attendance.filter((item)=>["มา","สาย"].includes(item.status)).length;
    rows.push([player.name||"",player.nickname||"",player.group||"",branchName(player.branch),scoreValues.length?(scoreValues.reduce((a,b)=>a+b,0)/scoreValues.length).toFixed(1):"—",devValues.length?(devValues.reduce((a,b)=>a+b,0)/devValues.length).toFixed(1):"—",data.fitnessTests.filter((item)=>item.playerId===player.id).length,rpeValues.length?(rpeValues.reduce((a,b)=>a+b,0)/rpeValues.length).toFixed(1):"—",attendance.length?`${Math.round(present/attendance.length*100)}%`:"—"]);
  });
  downloadFile("player-evaluations.csv","\uFEFF"+rows.map((row)=>row.map((cell)=>`"${String(cell).replace(/"/g,'""')}"`).join(",")).join("\r\n"),"text/csv;charset=utf-8");
  showToast("ส่งออกรายงานประเมินนักเตะแล้ว");
}

function parseRosterCsv(text){
  const delimiter=text.includes("\t")?"\t":",";
  const rows=[];let row=[],field="",quoted=false;
  for(let i=0;i<text.length;i++){
    const char=text[i];
    if(char==="\"" ){if(quoted&&text[i+1]==="\""){field+="\"";i++;}else quoted=!quoted;}
    else if(char===delimiter&&!quoted){row.push(field.trim());field="";}
    else if((char==="\n"||char==="\r")&&!quoted){if(char==="\r"&&text[i+1]==="\n")i++;row.push(field.trim());if(row.some(Boolean))rows.push(row);row=[];field="";}
    else field+=char;
  }
  row.push(field.trim());if(row.some(Boolean))rows.push(row);return rows;
}

function normalizeRosterHeader(value){
  return String(value??"").replace(/^\uFEFF/,"").trim().toLowerCase().replace(/[\s_-]+/g,"").replace(/[./:：()（）\[\]{}]/g,"");
}

function rosterImportValue(record,...aliases){
  const entries=Object.entries(record).filter(([,value])=>String(value??"").trim()!=="");
  const keys=aliases.map(normalizeRosterHeader).filter(Boolean).sort((a,b)=>b.length-a.length);
  const exact=entries.find(([key])=>keys.includes(normalizeRosterHeader(key)));
  if(exact)return exact[1];
  for(const key of keys){
    if(key.length<6)continue;
    const partial=entries.find(([header])=>normalizeRosterHeader(header).startsWith(key));
    if(partial)return partial[1];
  }
  return "";
}

function rosterImportText(value){
  return value===null||value===undefined?"":String(value).trim();
}

function rosterImportDate(value){
  if(value instanceof Date){
    if(!Number.isFinite(value.getTime()))return null;
    const year=value.getFullYear()>2400?value.getFullYear()-543:value.getFullYear();
    return `${year}-${String(value.getMonth()+1).padStart(2,"0")}-${String(value.getDate()).padStart(2,"0")}`;
  }
  const text=rosterImportText(value);
  if(!text)return "";
  const makeDate=(year,month,day)=>{
    year=Number(year);month=Number(month);day=Number(day);
    if(year>2400)year-=543;
    const date=new Date(year,month-1,day);
    if(date.getFullYear()!==year||date.getMonth()!==month-1||date.getDate()!==day)return null;
    return `${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
  };
  let match=text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if(match)return makeDate(match[1],match[2],match[3]);
  match=text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if(match)return makeDate(match[3],match[2],match[1]);
  return null;
}

function rosterImportAge(birthDate){
  if(!birthDate)return "";
  const [year,month,day]=birthDate.split("-").map(Number);
  const now=new Date();
  let age=now.getFullYear()-year;
  if(now.getMonth()+1<month||(now.getMonth()+1===month&&now.getDate()<day))age--;
  return age>=0&&age<=100?age:"";
}

function rosterImportFields(record){
  const get=(...aliases)=>rosterImportText(rosterImportValue(record,...aliases));
  const name=get("name","full name","full_name","fullName","ชื่อ-นามสกุลของนักเรียน","ชื่อ-นามสกุล","ชื่อ-สกุล","ชื่อนักเตะ","ชื่อ");
  if(!name)return {values:{},invalidBirthDate:false};
  const rawBirthDate=rosterImportValue(record,"birthDate","birth date","date of birth","วันเกิด");
  const birthDate=rosterImportDate(rawBirthDate);
  const values={name};
  const textFields={
    nickname:get("nickname","ชื่อเล่น"),
    group:get("group","รุ่น / กลุ่ม","รุ่น")||playerGroupFilter||"",
    school:get("school","โรงเรียน"),
    gender:get("gender","เพศ"),
    position:get("position","ตำแหน่ง"),
    guardian:get("guardian","guardian name","ชื่อผู้ปกครอง","ผู้ปกครอง"),
    guardianRelationship:get("guardianRelationship","relationship","ความสัมพันธ์ผู้ปกครอง","ความสัมพันธ์"),
    phone:get("phone","guardian phone","เบอร์โทรผู้ปกครอง","เบอร์โทร"),
    lineContact:get("lineContact","line id หรือลิงก์เพิ่มเพื่อน","line id หรือ ลิงก์เพิ่มเพื่อน","line id","line","ไลน์","ลิงก์เพิ่มเพื่อน"),
    facebook:get("facebook","ลิงก์ facebook ผู้ปกครอง","facebook ผู้ปกครอง","facebook"),
    medical:get("medical","health notes","โรคประจำตัว / แพ้ยา","โรคประจำตัว","แพ้ยา","สุขภาพ / ข้อควรระวัง"),
    guardianConsent:get("guardianConsent","guardian consent","ยินยอม pdpa","ความยินยอม"),
    status:get("status","สถานะ"),
    branchValue:get("branch","สนาม / สาขา","สนาม"),
    height:get("heightCm","height","ส่วนสูง (ซม.)","ส่วนสูง"),
    weight:get("weightKg","weight","น้ำหนัก (กก.)","น้ำหนัก"),
    monthlyFee:get("monthlyFee","monthly fee","ค่าเรียนต่อเดือน","ค่าเรียน"),
    age:get("age","อายุ")
  };
  Object.entries(textFields).forEach(([key,value])=>{if(value)values[key]=value;});
  if(birthDate)values.birthDate=birthDate;
  const ageValue=Number(textFields.age);
  if(textFields.age&&Number.isFinite(ageValue)&&ageValue>=0)values.age=ageValue;
  else if(birthDate)values.age=rosterImportAge(birthDate);
  if(textFields.height&&Number.isFinite(Number(textFields.height)))values.heightCm=Number(textFields.height);
  if(textFields.weight&&Number.isFinite(Number(textFields.weight)))values.weightKg=Number(textFields.weight);
  if(textFields.monthlyFee&&Number.isFinite(Number(textFields.monthlyFee)))values.monthlyFee=Number(textFields.monthlyFee);
  if(textFields.branchValue){
    values.branch=data.branches.find((item)=>item.name===textFields.branchValue||item.id===textFields.branchValue)?.id||"";
    delete values.branchValue;
  }
  return {values,invalidBirthDate:Boolean(rosterImportText(rawBirthDate)&&!birthDate)};
}

function rosterImportBlank(value){
  return value===null||value===undefined||String(value).trim()==="";
}

function buildRosterImportPlan(records,fileName){
  const byName=new Map();
  let skippedCount=0,ambiguousCount=0,invalidDateCount=0;
  records.forEach((record)=>{
    const parsed=rosterImportFields(record);
    if(parsed.invalidBirthDate)invalidDateCount++;
    const {values}=parsed;
    if(!values.name){skippedCount++;return;}
    const key=values.name.toLocaleLowerCase().replace(/\s+/g," ").trim();
    const staged=byName.get(key);
    if(staged){
      Object.entries(values).forEach(([field,value])=>{if(rosterImportBlank(staged.values[field])&&!rosterImportBlank(value))staged.values[field]=value;});
      return;
    }
    const matches=data.players.filter((player)=>
      String(player.name||"").toLocaleLowerCase().replace(/\s+/g," ").trim()===key
    );
    if(matches.length>1){skippedCount++;ambiguousCount++;return;}
    byName.set(key,{values,existingId:matches.length===1?matches[0].id:null});
  });
  const candidates=[...byName.values()];
  let newCount=0,updateCount=0,unchangedCount=0;
  candidates.forEach((candidate)=>{
    const existing=candidate.existingId
      ?data.players.find((player)=>String(player.id)===String(candidate.existingId))
      :null;
    const fillCount=existing
      ?Object.entries(candidate.values).filter(([field,value])=>rosterImportBlank(existing[field])&&!rosterImportBlank(value)).length
      :0;
    if(!candidate.existingId){
      candidate.previewType="new";
      candidate.previewLabel="เพิ่มใหม่";
      newCount++;
    }else if(fillCount){
      candidate.previewType="update";
      candidate.previewLabel=`เติมข้อมูล ${fillCount} ช่อง`;
      updateCount++;
    }else{
      candidate.previewType="same";
      candidate.previewLabel="ข้อมูลครบแล้ว";
      unchangedCount++;
    }
  });
  return {
    fileName,newCount,updateCount,unchangedCount,skippedCount,ambiguousCount,invalidDateCount,
    importCount:newCount+updateCount,candidates
  };
}

let pendingRosterImport=null;

async function importRosterFile(event){
  const file=event.target.files?.[0];
  if(!file)return;
  try{
    if(!/\.(xlsx|xls|csv|tsv|txt)$/i.test(file.name))throw new Error("รองรับไฟล์ .xlsx, .xls, .csv, .tsv หรือ .txt เท่านั้น");
    let records=[];
    if(/\.(xlsx|xls)$/i.test(file.name)){
      if(!window.XLSX){
        await new Promise((resolve,reject)=>{const script=document.createElement("script");script.src="https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js";script.onload=resolve;script.onerror=()=>reject(new Error("ไม่สามารถโหลดตัวอ่าน Excel"));document.head.appendChild(script);});
      }
      const buffer=await file.arrayBuffer();
      const workbook=window.XLSX.read(buffer,{type:"array",cellDates:true});
      const sheet=workbook.Sheets[workbook.SheetNames[0]];
      if(!sheet)throw new Error("ไม่พบแผ่นงานในไฟล์ Excel");
      records=window.XLSX.utils.sheet_to_json(sheet,{defval:"",raw:false,dateNF:"yyyy-mm-dd"});
    }else{
      const rows=parseRosterCsv(await file.text());
      if(!rows.length)throw new Error("ไฟล์ไม่มีข้อมูล");
      const headers=rows.shift().map(normalizeRosterHeader);
      records=rows.map((row)=>Object.fromEntries(headers.map((header,index)=>[header,row[index]||""])));
    }
    const plan=buildRosterImportPlan(records,file.name);
    if(!plan.candidates.length){showToast("ไม่พบแถวนักเตะที่มีชื่อ-นามสกุลในไฟล์");return;}
    pendingRosterImport=plan;
    openRosterImportPreview(plan);
  }catch(error){console.error("Could not import roster file.",error);showToast(error.message||"นำเข้าไฟล์นักเตะไม่สำเร็จ");}
  finally{event.target.value="";}
}

function downloadRosterTemplate(){
  const headers=[
    "ชื่อ-นามสกุลของนักเรียน","ชื่อเล่น","รุ่น","วันเกิด","โรงเรียน","ชื่อผู้ปกครอง",
    "ความสัมพันธ์","เบอร์โทรผู้ปกครอง","LINE ID หรือลิงก์เพิ่มเพื่อน","ลิงก์ Facebook ผู้ปกครอง",
    "โรคประจำตัว / แพ้ยา"
  ];
  const csv="\uFEFF"+headers.map((value)=>`"${value.replace(/"/g,'""')}"`).join(",")+"\r\n";
  downloadFile("football-academy-player-template.csv",csv,"text/csv;charset=utf-8");
  showToast("ดาวน์โหลดไฟล์ตัวอย่างแล้ว");
}

async function confirmRosterImport(){
  const plan=pendingRosterImport;
  if(!plan){showToast("ไม่พบข้อมูลนำเข้าที่รอการยืนยัน");return;}
  pendingRosterImport=null;
  $("#record-dialog")?.close();
  let added=0,updated=0,missingExisting=0;
  plan.candidates.forEach((candidate)=>{
    if(candidate.existingId){
      const player=data.players.find((item)=>String(item.id)===String(candidate.existingId));
      if(!player){missingExisting++;return;}
      let changed=false;
      Object.entries(candidate.values).forEach(([field,value])=>{
        if(rosterImportBlank(player[field])&&!rosterImportBlank(value)){player[field]=value;changed=true;}
      });
      if(changed)updated++;
      return;
    }
    const values=candidate.values;
    data.players.unshift({
      ...values,
      id:createId(),
      nickname:values.nickname||values.name.split(/\s+/)[0]||values.name,
      guardianConsent:values.guardianConsent||"รอยืนยัน",
      status:values.status||"กำลังฝึก"
    });
    added++;
  });
  if(!added&&!updated){
    showToast(missingExisting?"รายชื่อนักเตะเปลี่ยนระหว่างตรวจสอบ กรุณานำเข้าอีกครั้ง":"ไม่มีข้อมูลใหม่ให้บันทึก");
    return;
  }
  const message=`นำเข้า ${added} คนใหม่ · เติมข้อมูล ${updated} คนแล้ว`;
  await saveData(message);
  renderPage();
  if(missingExisting)showToast(`ข้าม ${missingExisting} รายการที่เปลี่ยนระหว่างตรวจสอบ`);
}

function exportCsv(collectionKeys = arrayKeys) {
  const rows=[["ประเภท","วันที่","ชื่อ / รายละเอียด","ข้อมูล"]];
  collectionKeys.forEach((key)=>{
    (data[key]||[]).forEach((record)=>{
      const title=record.name||record.title||record.subject||record.exercise||record.category||displayNameFor("players",record.playerId);
      rows.push([key,record.date||record.dueDate||"",title,Object.entries(record).filter(([field])=>field!=="id").map(([field,value])=>`${field}: ${value??""}`).join(" | ")]);
    });
  });
  downloadFile("academy-report.csv","\uFEFF"+rows.map((row)=>row.map((cell)=>`"${String(cell).replace(/"/g,'""')}"`).join(",")).join("\r\n"),"text/csv;charset=utf-8");
}

function exportAttendance() {
  const rows=[["วันที่","นักเตะ","รุ่น","สถานะ","หมายเหตุ"]];
  data.attendance.forEach((item)=>{
    const player=data.players.find((record)=>record.id===item.playerId);
    rows.push([item.date,player?.nickname||player?.name||"ไม่พบข้อมูล",player?.group||"",item.status,item.note||""]);
  });
  downloadFile("academy-attendance.csv","\uFEFF"+rows.map((row)=>row.map((cell)=>`"${String(cell).replace(/"/g,'""')}"`).join(",")).join("\r\n"),"text/csv;charset=utf-8");
}

function buildParentProgressText() {
  const player=data.players.find((item)=>item.id===selectedPlayerProfileId);
  if(!player)return "";
  const attendance=data.attendance.filter((item)=>item.playerId===player.id&&item.status!=="ยังไม่เช็ค");
  const present=attendance.filter((item)=>["มา","สาย"].includes(item.status)).length;
  const rate=attendance.length?Math.round(present/attendance.length*100):null;
  const lines=[
    `${data.academy.name||"อคาเดมี"} · สรุปพัฒนาการนักเตะ`,
    `นักเตะ: ${player.nickname||player.name||"—"} (${player.name||"—"})`,
    `รุ่น: ${player.group||"—"} · ตำแหน่ง: ${player.position||"—"}`,
    `ช่วงรายงาน: ${parentReportPeriod==="month"?"เดือนนี้":parentReportPeriod==="3months"?"3 เดือนล่าสุด":parentReportPeriod==="6months"?"6 เดือนล่าสุด":"ทั้งหมด"}`
  ];
  if(parentReportSections.has("attendance"))lines.push(`การเข้าซ้อม: ${rate===null?"—":`${rate}%`} (${present}/${attendance.length} ครั้ง)`);
  if(parentReportSections.has("wellness")){
    const latest=[...data.wellness].filter((item)=>item.playerId===player.id).sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")))[0];
    lines.push(`Wellness ล่าสุด: ${latest?`${latest.sleep??"—"} การนอน · ${latest.energy??"—"} พลังงาน · ${latest.soreness??"—"} อาการล้า`:"ยังไม่มีข้อมูล"}`);
  }
  if(parentReportSections.has("rpe")){
    const rpe=[...data.wellness].filter((item)=>item.playerId===player.id&&Number(item.rpe)>0).sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))).slice(0,7).map((item)=>Number(item.rpe));
    lines.push(`RPE ล่าสุด: ${rpe.length?rpe.join(", "):"—"}`);
  }
  if(parentReportSections.has("development")){
    const count=data.developments.filter((item)=>item.playerId===player.id&&Number(item.rating)>0).length;
    lines.push(`บันทึกพัฒนาการ: ${count} รายการ`);
  }
  if(parentReportSections.has("scores")){
    const count=data.scores.filter((item)=>item.playerId===player.id).length;
    lines.push(`บันทึกคะแนนฝึกซ้อม: ${count} รายการ`);
  }
  if(parentReportSections.has("match")){
    const latestLineup=[...data.lineups]
      .filter((item)=>[...(Array.isArray(item.starters)?item.starters:[]),...(Array.isArray(item.substitutes)?item.substitutes:[])]
        .map(String).includes(String(player.id)))
      .sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")))[0];
    const stats=latestLineup?.playerStats?.find((item)=>String(item.playerId)===String(player.id));
    lines.push(latestLineup
      ? `แมตช์ล่าสุด ${latestLineup.matchName||"การแข่งขัน"} (${formatDate(latestLineup.date)}): ${stats?.minutes||0} นาที · ${stats?.goals||0} ประตู · ${stats?.assists||0} แอสซิสต์${stats?.rating?` · เรตติ้ง ${stats.rating}/10`:""}`
      : "ยังไม่มีสถิติแมตช์รายบุคคล");
  }
  lines.push("ข้อมูลนี้สร้างจาก Supabase ของอคาเดมีที่เข้าสู่ระบบ");
  return lines.join("\n");
}

async function copyParentProgressReport(){
  const text=buildParentProgressText();
  try{
    await navigator.clipboard.writeText(text);
    showToast("คัดลอกรายงานสรุปแล้ว");
  }catch(error){
    console.error("Could not copy parent report.",error);
    showToast("ไม่สามารถคัดลอกข้อความได้");
  }
}

async function shareParentProgressReport(){
  const text=buildParentProgressText();
  if(navigator.share){
    try{await navigator.share({title:"รายงานพัฒนาการนักเตะ",text});return;}
    catch(error){if(error?.name==="AbortError")return;}
  }
  await copyParentProgressReport();
  showToast("คัดลอกสรุปแล้ว กรุณาส่งในแชตผู้ปกครอง");
}

function downloadFile(filename,content,type) {
  const url=URL.createObjectURL(new Blob([content],{type}));
  const link=document.createElement("a");
  link.href=url;link.download=filename;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function shareSchedule() {
  const text=[...data.schedule].sort((a,b)=>`${a.date} ${a.time||""}`.localeCompare(`${b.date} ${b.time||""}`))
    .map((item)=>`${formatDate(item.date)} ${item.time||""} · ${item.title||item.name} · ${item.group||"ทุกกลุ่ม"} · ${item.branch||item.location||""}`)
    .join("\n");
  const message=text||"ยังไม่มีรายการในตารางฝึกซ้อม";
  if(navigator.share){
    navigator.share({title:"ตารางฝึกซ้อมอคาเดมี",text:message}).catch((error)=>{
      if(error.name!=="AbortError"){console.error("Could not share schedule.",error);showToast("ส่งต่อไม่สำเร็จ");}
    });
  }else if(navigator.clipboard?.writeText){
    navigator.clipboard.writeText(message).then(()=>showToast("คัดลอกตารางแล้ว นำไปส่งต่อผู้ปกครองได้"))
      .catch((error)=>{console.error("Could not copy schedule.",error);downloadFile("academy-schedule.txt",message,"text/plain;charset=utf-8");});
  }else{
    downloadFile("academy-schedule.txt",message,"text/plain;charset=utf-8");
    showToast("ดาวน์โหลดตารางสำหรับส่งต่อแล้ว");
  }
}

function exportJson() {
  downloadFile("academy-backup.json",JSON.stringify(data,null,2),"application/json;charset=utf-8");
  showToast("ดาวน์โหลดไฟล์สำรองแล้ว");
}

function printPaymentReceipt(id) {
  const payment=data.payments.find((item)=>item.id===id);
  if(!payment){showToast("ไม่พบบิลนี้");return;}
  const receipt=window.open("","_blank");
  if(!receipt){showToast("เบราว์เซอร์บล็อกหน้าต่างใบเสร็จ · อนุญาตป๊อปอัปแล้วลองอีกครั้ง");return;}
  const player=displayNameFor("players",payment.playerId);
  receipt.document.open();
  receipt.document.write(`<!doctype html><html lang="th"><meta charset="utf-8"><title>ใบเสร็จค่าเรียน</title>
    <style>body{font-family:Segoe UI,Tahoma,sans-serif;max-width:680px;margin:40px auto;padding:24px;color:#21384a}header{display:flex;justify-content:space-between;border-bottom:2px solid #173b63;padding-bottom:18px}h1{font-size:24px;margin:0}p{color:#65798b}table{width:100%;border-collapse:collapse;margin:28px 0}td{padding:12px;border-bottom:1px solid #e4ebef}td:last-child{text-align:right;font-weight:700}.total{font-size:22px;color:#173b63}.foot{margin-top:42px;text-align:center}@media print{body{margin:0}}</style>
    <body><header><div><h1>ใบเสร็จรับเงิน</h1><p>${escapeHTML(data.academy.name || "อคาเดมีของฉัน")}</p></div><div>เลขที่ ${escapeHTML(payment.receiptNumber || payment.id)}</div></header>
    <table><tr><td>นักเตะ</td><td>${escapeHTML(player)}</td></tr><tr><td>รอบชำระ</td><td>${escapeHTML(payment.month || "—")}</td></tr>
    <tr><td>วันครบกำหนด</td><td>${escapeHTML(formatDate(payment.dueDate))}</td></tr><tr><td>วันที่รับชำระ</td><td>${escapeHTML(formatDate(payment.paidDate || (payment.status === "ชำระแล้ว" ? todayISO() : "")) )}</td></tr>
    <tr><td>สถานะ</td><td>${escapeHTML(payment.status || "รอชำระ")}</td></tr><tr class="total"><td>ยอดรวม</td><td>${escapeHTML(formatMoney(payment.amount))}</td></tr></table>
    <p class="foot">เอกสารนี้เป็นหลักฐานภายในอคาเดมี · ไม่ใช่ใบกำกับภาษี</p><script>window.onload=()=>window.print();</script></body></html>`);
  receipt.document.close();
}

function generateMonthlyPayments() {
  const month=$("#payment-billing-month")?.value||paymentBillingMonth;
  const dueDate=$("#payment-due-date")?.value||paymentDueDate;
  if(!/^\d{4}-\d{2}$/.test(month)||!dueDate){showToast("เลือกรอบชำระและวันครบกำหนดก่อน");return;}
  const existing=new Set(data.payments.filter((item)=>item.month===month).map((item)=>item.playerId));
  const eligible=data.players.filter((player)=>!["พักซ้อม","ย้ายอคาเดมี","จบหลักสูตร"].includes(player.status)
    &&Number(player.monthlyFee)>0&&!existing.has(player.id));
  if(!eligible.length){showToast("ไม่พบนักเตะที่มีค่าเรียนและยังไม่มีบิลในรอบนี้");return;}
  const total=eligible.reduce((sum,player)=>sum+Number(player.monthlyFee),0);
  if(!confirm(`สร้างบิล ${eligible.length} รายการ รวม ${formatMoney(total)} สำหรับรอบ ${month} ใช่หรือไม่?`))return;
  data.payments.unshift(...eligible.map((player)=>({
    id:createId(),playerId:player.id,month,amount:Number(player.monthlyFee),dueDate,status:"รอชำระ"
  })));
  saveData("สร้างบิลค่าเรียนแล้ว");renderPage();
}

async function hashPin(pin) {
  if(!crypto.subtle)throw new Error("เบราว์เซอร์นี้ไม่รองรับการเข้ารหัส PIN");
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(pin));
  return Array.from(new Uint8Array(digest)).map((byte)=>byte.toString(16).padStart(2,"0")).join("");
}

function renderLockedState() {
  const dialog=$("#pin-dialog");
  if(data.preferences.pinHash&&!sessionStorage.getItem("academy-unlocked")&&!dialog.open){
    $("#pin-message").textContent="";
    dialog.showModal();
  }
}

function timerStart() {
  if(timerInterval)clearInterval(timerInterval);
  const selected=$("#timer-preset")?.value;
  const preset=data.timers.find((item)=>item.id===selected);
  timerCycle={work:Number(preset?.work)||45,rest:Number(preset?.rest)||15,rounds:Number(preset?.rounds)||8,round:1,phase:"work"};
  timerRemaining=timerCycle.work;
  $("#timer-state").textContent=`รอบที่ 1/${timerCycle.rounds} · ฝึก`;
  $("#timer-clock").textContent=formatClock(timerRemaining);
  timerInterval=setInterval(()=>{
    timerRemaining-=1;
    if(timerRemaining<=0){
      if(timerCycle.phase==="work"&&timerCycle.rest>0){
        timerCycle.phase="rest";timerRemaining=timerCycle.rest;
      }else if(timerCycle.round<timerCycle.rounds){
        timerCycle.round+=1;timerCycle.phase="work";timerRemaining=timerCycle.work;
      }else{
        clearInterval(timerInterval);timerInterval=null;timerCycle=null;
        if($("#timer-clock"))$("#timer-clock").textContent="00:00";
        if($("#timer-state"))$("#timer-state").textContent="ครบทุกเซ็ตแล้ว";
        showToast("จบโปรแกรมฝึกแล้ว");return;
      }
    }
    const clock=$("#timer-clock");
    if(clock){
      clock.textContent=formatClock(timerRemaining);
      $("#timer-state").textContent=`รอบที่ ${timerCycle.round}/${timerCycle.rounds} · ${timerCycle.phase==="work"?"ฝึก":"พัก"}`;
    }
  },1000);
}

function formatClock(seconds) {
  return `${String(Math.floor(seconds/60)).padStart(2,"0")}:${String(seconds%60).padStart(2,"0")}`;
}

async function hashShareToken(token) {
  if(!crypto.subtle)throw new Error("เบราว์เซอร์นี้ไม่รองรับการสร้างลิงก์ที่ปลอดภัย");
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest)).map((byte)=>byte.toString(16).padStart(2,"0")).join("");
}

function setGlobalParentShareSections(sections) {
  const selectedSections=[...sections];
  data.preferences.parentShareDefaults={
    ...(data.preferences.parentShareDefaults||{}),
    sections:selectedSections
  };
  data.preferences.parentLinks.forEach((link)=>{
    if(link.mode==="all"){
      link.allSections=[...selectedSections];
      link.sections=[...selectedSections];
    }
  });
}

async function createParentLink(scope, value, sections = null, shareOptions = {}, onCreated = null) {
  try{
    if(scope==="all"){
      showToast("ลิงก์ต้องระบุนักเตะหรือรุ่น เพื่อจำกัดข้อมูลที่ผู้ปกครองเห็น");
      return false;
    }
    const bytes=new Uint8Array(32);
    crypto.getRandomValues(bytes);
    const token=Array.from(bytes).map((byte)=>byte.toString(16).padStart(2,"0")).join("");
    const mode=scope==="player"&&shareOptions.mode==="all"?"all":"custom";
    const finalScope=scope;
    const defaultSections=[
      "schedule","attendance","skills","scores","fitness","gym","development","coachNotes",
      "latestMatch","annualMatchSummary","courseRemaining","tuition","personal",
      "heightWeight","readiness","injury","health","pdpa"
    ];
    const selectedSections=Array.isArray(sections)?sections:defaultSections;
    const link = {
      id:createId(),
      tokenHash:await hashShareToken(token),
      scope:finalScope,
      createdAt:todayISO(),
      mode,
      allSections:Array.isArray(shareOptions.allSections)?shareOptions.allSections:(mode==="all"?selectedSections:defaultSections),
      customSections:Array.isArray(shareOptions.customSections)?shareOptions.customSections:(mode==="custom"?selectedSections:[]),
      sections:selectedSections
    };
    if (scope === "group" && value) link.group = value;
    else if (scope === "player" && data.players.some((player) => player.id === value)) link.playerId = value;
    else {
      showToast("ไม่พบรุ่นหรือนักเตะสำหรับสร้างลิงก์");
      return;
    }
    const previousSharedSections=data.preferences.parentShareDefaults;
    const previousAllLinkSections=data.preferences.parentLinks
      .filter((item)=>item.mode==="all")
      .map((item)=>({link:item,sections:item.sections,allSections:item.allSections}));
    data.preferences.parentLinks.unshift(link);
    if(mode==="all"){
      setGlobalParentShareSections(
        Array.isArray(shareOptions.allSections)?shareOptions.allSections:selectedSections
      );
    }
    if(!await saveData("สร้างลิงก์แล้ว")){
      data.preferences.parentLinks=data.preferences.parentLinks.filter((item)=>item.id!==link.id);
      if(mode==="all"){
        data.preferences.parentShareDefaults=previousSharedSections;
        previousAllLinkSections.forEach(({link:existing,sections:previousSections,allSections})=>{
          existing.sections=previousSections;
          existing.allSections=allSections;
        });
      }
      return false;
    }
    newParentShare={id:link.id,url:parentLinkUrl(token)};
    renderPage();
    if(onCreated)onCreated(link);
    return true;
  }catch(error){
    console.error("Could not create parent share.",error);
    showToast(error.message||"สร้างลิงก์ไม่สำเร็จ");
  }
}

async function copyParentLink(linkId) {
  const link = data.preferences.parentLinks.find((item) => (item.id||item.tokenHash||item.token) === linkId);
  if (!link) {
    showToast("ไม่พบลิงก์นี้");
    return;
  }
  const url=newParentShare?.id===linkId?newParentShare.url:link.token?parentLinkUrl(link.token):"";
  if(!url){showToast("ลิงก์เดิมไม่สามารถเรียกคืนได้ · เพิกถอนแล้วสร้างลิงก์ใหม่");return;}
  try {
    await navigator.clipboard.writeText(url);
    showToast("คัดลอกลิงก์แล้ว");
  } catch (error) {
    console.error("Could not copy parent share link.", error);
    showToast("คัดลอกไม่ได้ โปรดตรวจสิทธิ์คลิปบอร์ดของเบราว์เซอร์");
  }
}

function getAttendanceFilteredPool(branchOverride) {
  const isActive=(player)=>attendanceShowResting?!["ย้ายอคาเดมี","จบหลักสูตร"].includes(player.status):!["พักซ้อม","ย้ายอคาเดมี","จบหลักสูตร"].includes(player.status);
  const branch=branchOverride!==undefined?branchOverride:($("#attendance-branch")?.value??attendanceBranchFilter);
  const group=attendanceGroupFilter||"";
  return data.players.filter((player)=>isActive(player)&&(!branch||player.branch===branch)&&(!group||player.group===group));
}

function isAttendanceRpeEligible(playerId,date) {
  const record=data.attendance.find((item)=>item.date===date&&String(item.playerId)===String(playerId));
  return ["มา","สาย"].includes(record?.status);
}

function getAttendanceRpeEligiblePlayers(date,players=getAttendanceFilteredPool()) {
  return players.filter((player)=>isAttendanceRpeEligible(player.id,date));
}

function openMoveAttendanceDialog() {
  const fromDate=$("#attendance-date")?.value||attendanceSelectedDate||todayISO();
  const pool=getAttendanceFilteredPool();
  const count=data.attendance.filter((item)=>item.date===fromDate&&pool.some((p)=>p.id===item.playerId)).length;
  const form=getRecordDialogForm();
  form.id="move-attendance-form";
  $("#dialog-eyebrow").textContent="ย้ายวันที่เช็คชื่อ";
  $("#dialog-title").textContent="เช็คผิดวัน? ย้ายข้อมูลไปอีกวัน";
  $("#dialog-description").textContent=`พบข้อมูล ${count} รายการในวันที่เลือก ระบบจะย้ายไปยังวันใหม่ให้`;
  form.innerHTML=`
    <label class="field">จากวันที่<input name="fromDate" type="date" value="${escapeHTML(fromDate)}" required></label>
    <label class="field">ย้ายไปวันที่<input name="toDate" type="date" value="${escapeHTML(shiftISODate(fromDate,-1))}" required></label>
    <label class="field field-span"><input name="overwrite" type="checkbox" checked> เขียนทับข้อมูลปลายทางถ้ามีรายการซ้ำในวันนั้น</label>
    <div class="form-actions field-span"><button type="button" class="button button-secondary" data-action="close-dialog">ยกเลิก</button><button type="submit" class="button button-primary">ย้ายข้อมูลเช็คชื่อ</button></div>
  `;
  $("#record-dialog").showModal();
}

function openAttendanceExtraDialog(playerId, date) {
  const player=data.players.find((item)=>item.id===playerId);
  if(!player)return;
  const record=data.attendance.find((item)=>item.date===date&&item.playerId===playerId);
  const currentStatus=record?.status||"มา";
  const form=getRecordDialogForm();
  form.id="attendance-extra-form";
  form.dataset.playerId=playerId;
  form.dataset.recordDate=date;
  $("#dialog-eyebrow").textContent=formatDate(date);
  $("#dialog-title").textContent=`ตัวเลือกเพิ่มเติม · ${player.nickname||player.name}`;
  $("#dialog-description").textContent="ตั้งสถานะมาสายหรือระบุหมายเหตุเพิ่มเติม";
  form.innerHTML=`
    <label class="field">สถานะ
      <select name="status">
        ${["มา","สาย","ขาด","ลา","เจ็บ","ยังไม่เช็ค"].map((s)=>`<option value="${s}" ${currentStatus===s?"selected":""}>${s==="สาย"?"⏰ มาสาย":s}</option>`).join("")}
      </select>
    </label>
    <label class="field">หมายเหตุ<input name="note" type="text" maxlength="200" placeholder="เช่น มาช้า 15 นาที / ปวดข้อเท้า" value="${escapeHTML(record?.note||"")}"></label>
    <div class="form-actions field-span"><button type="button" class="button button-secondary" data-action="close-dialog">ยกเลิก</button><button type="submit" class="button button-primary">บันทึก</button></div>
  `;
  $("#record-dialog").showModal();
}

function openSetAllRpeDialog(date) {
  const form=getRecordDialogForm();
  form.id="rpe-set-all-form";
  form.dataset.recordDate=date;
  $("#dialog-eyebrow").textContent=formatDate(date);
  $("#dialog-title").textContent="ใส่ RPE เท่ากันทั้งทีม";
  $("#dialog-description").textContent="กำหนดค่า RPE 1–10 และเวลาซ้อมให้นักเตะที่มาซ้อมทุกคนในตัวกรองปัจจุบัน";
  form.innerHTML=`
    <label class="field">ระดับความเหนื่อย (RPE 1–10)<input name="rpe" type="number" min="1" max="10" step="1" value="6" required></label>
    <label class="field">เวลาซ้อม (นาที)<input name="duration" type="number" min="1" max="300" step="1" value="${escapeHTML(rpeTeamMinutes||"60")}"></label>
    <div class="form-actions field-span"><button type="button" class="button button-secondary" data-action="close-dialog">ยกเลิก</button><button type="submit" class="button button-primary">ตั้งค่าทั้งทีม</button></div>
  `;
  $("#record-dialog").showModal();
}

function openPlayerRpeDurationDialog(playerId, date) {
  const player=data.players.find((item)=>item.id===playerId);
  if(!player)return;
  const record=data.wellness.find((item)=>item.date===date&&item.playerId===playerId);
  const form=getRecordDialogForm();
  form.id="player-rpe-duration-form";
  form.dataset.playerId=playerId;
  form.dataset.recordDate=date;
  $("#dialog-eyebrow").textContent=formatDate(date);
  $("#dialog-title").textContent=`เวลาซ้อม · ${player.nickname||player.name}`;
  $("#dialog-description").textContent="กำหนดเวลาซ้อมรายบุคคล (ใช้คำนวณ Training Load AU = RPE × นาที)";
  form.innerHTML=`
    <label class="field">เวลาซ้อม (นาที)<input name="duration" type="number" min="1" max="300" step="1" value="${escapeHTML(record?.duration||rpeTeamMinutes||"60")}" required></label>
    <div class="form-actions field-span"><button type="button" class="button button-secondary" data-action="close-dialog">ยกเลิก</button><button type="submit" class="button button-primary">บันทึก</button></div>
  `;
  $("#record-dialog").showModal();
}

function shareAttendanceToday() {
  const date=$("#attendance-date")?.value||attendanceSelectedDate||todayISO();
  const pool=getAttendanceFilteredPool();
  const ids=new Set(pool.map((p)=>p.id));
  const recs=data.attendance.filter((item)=>item.date===date&&ids.has(item.playerId));
  const by=(s)=>recs.filter((r)=>r.status===s).length;
  const label=attendanceGroupFilter||branchName(attendanceBranchFilter)||"ทั้งทีม";
  const text=[
    `📋 สรุปเช็คชื่อ ${data.academy.name||"อคาเดมี"} (${label})`,
    `วันที่ ${formatDate(date)}`,
    `มาซ้อม: ${by("มา")+by("สาย")} คน · ขาด: ${by("ขาด")} · ลา: ${by("ลา")} · เจ็บ: ${by("เจ็บ")}`,
    `เช็คแล้ว ${recs.filter((r)=>r.status&&r.status!=="ยังไม่เช็ค").length}/${pool.length} คน`
  ].join("\n");
  shareToLine(text);
}

function shareParentAttendanceDailyReport() {
  const date=$("#parent-report-date")?.value||parentAttendanceReportDate||todayISO();
  const pool=getParentAttendanceReportPlayers();
  const selectedPlayer=parentAttendanceReportPlayerId
    ?pool.find((player)=>String(player.id)===String(parentAttendanceReportPlayerId))
    :null;
  if(parentAttendanceReportPlayerId&&!selectedPlayer){
    showToast("นักเตะที่เลือกไม่อยู่ในตัวกรอง กรุณาเลือกใหม่");
    return;
  }
  const scopePlayers=selectedPlayer?[selectedPlayer]:pool;
  let players=scopePlayers;
  const attendanceFor=(player)=>data.attendance.find((item)=>item.date===date&&String(item.playerId)===String(player.id));
  if(parentAttendanceReportPresentOnly)players=players.filter((player)=>["มา","สาย"].includes(attendanceFor(player)?.status));
  if(!players.length){
    showToast(parentAttendanceReportPresentOnly?"วันนี้ยังไม่มีผู้ที่มาซ้อมในตัวกรองนี้":"ไม่มีนักเตะในตัวกรองที่เลือก");
    return;
  }
  const sortBy={
    nickname:(a,b)=>String(a.nickname||a.name||"").localeCompare(String(b.nickname||b.name||""),"th"),
    name:(a,b)=>String(a.name||a.nickname||"").localeCompare(String(b.name||b.nickname||""),"th"),
    group:(a,b)=>String(a.group||"").localeCompare(String(b.group||""),"th")||String(a.nickname||a.name||"").localeCompare(String(b.nickname||b.name||""),"th")
  }[parentAttendanceReportSort]||((a,b)=>String(a.nickname||a.name||"").localeCompare(String(b.nickname||b.name||""),"th"));
  players=[...players].sort(sortBy);
  const includesAttendance=["attendance","both"].includes(parentAttendanceReportMode);
  const includesRpe=["rpe","both"].includes(parentAttendanceReportMode);
  const attendanceStatuses=["มา","สาย","ขาด","ลา","เจ็บ"];
  const statusCounts=Object.fromEntries(attendanceStatuses.map((status)=>[status,scopePlayers.filter((player)=>attendanceFor(player)?.status===status).length]));
  const checkedCount=scopePlayers.filter((player)=>{
    const status=attendanceFor(player)?.status;
    return status&&status!=="ยังไม่เช็ค";
  }).length;
  const attendancePresent=statusCounts["มา"]+statusCounts["สาย"];
  const attendanceRate=checkedCount?Math.round(attendancePresent/checkedCount*100):null;
  const rpeRecords=players.map((player)=>data.wellness.find((item)=>item.date===date&&String(item.playerId)===String(player.id))).filter((record)=>Number(record?.rpe)>0);
  const rpeAverage=rpeRecords.length?(rpeRecords.reduce((sum,record)=>sum+Number(record.rpe),0)/rpeRecords.length).toFixed(1):"—";
  const scopeLabel=selectedPlayer
    ?`${selectedPlayer.nickname||selectedPlayer.name||"นักเตะ"} · ${selectedPlayer.group||"ไม่ระบุรุ่น"}`
    :`${parentAttendanceReportGroup||"ทุกรุ่น"}${parentAttendanceReportBranch?` · ${branchName(parentAttendanceReportBranch)}`:" · ทุกสนาม"}`;
  const lines=[
    `📋 รายงานส่งผู้ปกครอง · ${data.academy.name||"อคาเดมี"}`,
    `วันที่ ${formatDate(date)} · ${scopeLabel}`,
    `แสดงข้อมูล: ${includesAttendance&&includesRpe?"เช็คชื่อและ RPE":includesAttendance?"เช็คชื่อ":"RPE"}${parentAttendanceReportPresentOnly?" · เฉพาะผู้มาซ้อม (รวมสาย)":""}`
  ];
  if(includesAttendance){
    lines.push(`สรุป: มา ${statusCounts["มา"]} · สาย ${statusCounts["สาย"]} · ขาด ${statusCounts["ขาด"]} · ลา ${statusCounts["ลา"]} · เจ็บ ${statusCounts["เจ็บ"]}`);
    lines.push(`อัตราเข้าเรียน ${attendanceRate===null?"—":`${attendanceRate}%`} (${attendancePresent}/${checkedCount} คนที่เช็คชื่อ)`);
  }
  if(includesRpe)lines.push(`บันทึก RPE ${rpeRecords.length}/${players.length} คน · เฉลี่ย ${rpeAverage}`);
  lines.push("",`รายชื่อ (${players.length} คน)`);
  players.forEach((player)=>{
    const details=[];
    if(includesAttendance)details.push(`เช็คชื่อ ${attendanceFor(player)?.status||"ยังไม่เช็ค"}`);
    if(includesRpe){
      const record=data.wellness.find((item)=>item.date===date&&String(item.playerId)===String(player.id));
      const rpe=Number(record?.rpe);
      const duration=Number(record?.duration);
      details.push(rpe>0?`RPE ${rpe}/10${duration>0?` · ${duration} นาที · ${rpe*duration} AU`:""}`:"RPE —");
    }
    lines.push(`• ${player.nickname||player.name||"นักเตะ"}${player.name&&player.nickname&&player.name!==player.nickname?` (${player.name})`:""} · ${player.group||"ไม่ระบุรุ่น"} — ${details.join(" · ")}`);
  });
  lines.push("",`จัดทำโดย ${data.academy.name||"อคาเดมี"} จากข้อมูลที่บันทึกไว้`);
  shareToLine(lines.join("\n"));
}

function shareParentAttendancePeriodReport(period) {
  const isWeekly=period==="week";
  if(!isWeekly&&period!=="month"){
    showToast("ประเภทรายงานไม่ถูกต้อง");
    return;
  }
  const selectedPlayer=parentAttendanceReportPlayerId
    ?getParentAttendanceReportPlayers().find((player)=>String(player.id)===String(parentAttendanceReportPlayerId))
    :null;
  if(parentAttendanceReportPlayerId&&!selectedPlayer){
    showToast("นักเตะที่เลือกไม่อยู่ในตัวกรอง กรุณาเลือกใหม่");
    return;
  }
  const players=selectedPlayer?[selectedPlayer]:getParentAttendanceReportPlayers();
  if(!players.length){
    showToast("ไม่มีนักเตะในตัวกรองที่เลือก");
    return;
  }
  let from;
  let to;
  if(isWeekly){
    const anchorInput=$("#parent-report-week-date");
    const anchor=anchorInput?anchorInput.value:parentAttendanceReportWeekDate;
    const date=new Date(`${anchor}T00:00:00`);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(anchor)||Number.isNaN(date.getTime())
      ||`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`!==anchor){
      showToast("กรุณาเลือกวันที่สำหรับรายงานรายสัปดาห์");
      return;
    }
    to=anchor;
    from=shiftISODate(anchor,-6);
  }else{
    const monthInput=$("#parent-report-month");
    const month=monthInput?monthInput.value:parentAttendanceReportMonth;
    const match=String(month).match(/^(\d{4})-(\d{2})$/);
    if(!match||Number(match[2])<1||Number(match[2])>12){
      showToast("กรุณาเลือกเดือนสำหรับรายงานรายเดือน");
      return;
    }
    const year=Number(match[1]);
    const monthNumber=Number(match[2]);
    from=`${month}-01`;
    to=`${month}-${String(new Date(year,monthNumber,0).getDate()).padStart(2,"0")}`;
  }
  const statuses=["มา","สาย","ขาด","ลา","เจ็บ"];
  const recordsByPlayer=new Map(players.map((player)=>[String(player.id),new Map()]));
  data.attendance.forEach((record)=>{
    const statusMap=recordsByPlayer.get(String(record.playerId));
    if(statusMap&&record.date>=from&&record.date<=to&&statuses.includes(record.status)){
      statusMap.set(record.date,record.status);
    }
  });
  const metrics=players.map((player)=>{
    const statusesByDate=recordsByPlayer.get(String(player.id));
    const statusCounts=Object.fromEntries(statuses.map((status)=>[status,0]));
    statusesByDate.forEach((status)=>{statusCounts[status]++;});
    const checked=statusesByDate.size;
    const attended=statusCounts["มา"]+statusCounts["สาย"];
    return {player,checked,attended,rate:checked?Math.round(attended/checked*100):null,statusCounts};
  });
  const ranked=metrics.filter((item)=>item.checked>0).sort((a,b)=>
    (b.rate-a.rate)||(b.attended-a.attended)
      ||String(a.player.nickname||a.player.name||"").localeCompare(String(b.player.nickname||b.player.name||""),"th")
  );
  const totalChecked=metrics.reduce((sum,item)=>sum+item.checked,0);
  if(!totalChecked){
    showToast(isWeekly?"ช่วง 7 วันที่เลือกยังไม่มีข้อมูลเช็คชื่อ":"เดือนที่เลือกยังไม่มีข้อมูลเช็คชื่อ");
    return;
  }
  const totalAttended=metrics.reduce((sum,item)=>sum+item.attended,0);
  const averageRate=Math.round(totalAttended/totalChecked*100);
  const totalFor=(status)=>metrics.reduce((sum,item)=>sum+item.statusCounts[status],0);
  const scopeLabel=selectedPlayer
    ?`${selectedPlayer.nickname||selectedPlayer.name||"นักเตะ"} · ${selectedPlayer.group||"ไม่ระบุรุ่น"}`
    :`${parentAttendanceReportGroup||"ทุกรุ่น"}${parentAttendanceReportBranch?` · ${branchName(parentAttendanceReportBranch)}`:" · ทุกสนาม"}`;
  const periodLabel=isWeekly
    ?`${formatDate(from)} – ${formatDate(to)} (7 วัน)`
    :`${formatDate(from,{month:"long",year:"numeric"})}`;
  const reportTitle=isWeekly?"สรุปรายสัปดาห์":"สรุปรายเดือน";
  const lines=[
    `📊 ${reportTitle} · ${data.academy.name||"อคาเดมี"}`,
    `${periodLabel} · ${scopeLabel}`,
    `อัตราเข้าอคาเดมี ${averageRate}% · มา/สาย ${totalAttended}/${totalChecked} รายการเช็คชื่อ`,
    `มีข้อมูล ${ranked.length}/${players.length} คน · ขาด ${totalFor("ขาด")} · ลา ${totalFor("ลา")} · เจ็บ ${totalFor("เจ็บ")}`
  ];
  if(ranked.length>1){
    lines.push("",`🏆 อันดับเข้าอคาเดมี${selectedPlayer?"":" (Top 5)"}`);
    ranked.slice(0,selectedPlayer?1:5).forEach((item,index)=>{
      lines.push(`${index+1}. ${item.player.nickname||item.player.name||"นักเตะ"} · ${item.rate}% (${item.attended}/${item.checked} วัน)`);
    });
  }else if(ranked.length===1){
    const item=ranked[0];
    lines.push(`ผลรายบุคคล: ${item.player.nickname||item.player.name||"นักเตะ"} · ${item.rate}% (${item.attended}/${item.checked} วัน)`);
  }
  lines.push("",`จัดทำจากข้อมูลเช็คชื่อที่บันทึกไว้ · ${data.academy.name||"อคาเดมี"}`);
  shareToLine(lines.join("\n"));
}

function shareWellnessReport() {
  const date=$("#wellness-date")?.value||wellnessSelectedDate||todayISO();
  const isActive=(p)=>!["พักซ้อม","ย้ายอคาเดมี","จบหลักสูตร"].includes(p.status);
  const players=data.players.filter((p)=>isActive(p)&&(!wellnessBranchFilter||p.branch===wellnessBranchFilter)&&(!wellnessGroupFilter||p.group===wellnessGroupFilter));
  const ids=new Set(players.map((p)=>p.id));
  const recs=data.wellness.filter((w)=>w.date===date&&ids.has(w.playerId));
  const score100=(r)=>{const vals=[r?.sleep,r?.energy,r?.soreness,r?.stress,r?.readiness].map(Number).filter((v)=>v>0);return vals.length?Math.round((vals.reduce((a,b)=>a+b,0)/vals.length)*20):null;};
  const scores=recs.map(score100).filter((v)=>v!==null);
  const avg=scores.length?Math.round(scores.reduce((a,b)=>a+b,0)/scores.length):0;
  const alerts=recs.filter((r)=>{const s=score100(r);return s!==null&&s<60;}).length;
  const text=[
    `💚 รายงาน Wellness · ${data.academy.name||"อคาเดมี"}`,
    `วันที่ ${formatDate(date)}${wellnessGroupFilter?` (${wellnessGroupFilter})`:""}`,
    `ประเมินแล้ว ${scores.length}/${players.length} คน · คะแนนเฉลี่ยทีม ${avg}/100`,
    alerts?`⚠️ ต้องเฝ้าระวัง (<60): ${alerts} คน`:"✅ ทุกคนอยู่ในเกณฑ์ปกติ"
  ].join("\n");
  shareToLine(text);
}

