function captureMatchDraft() {
  const form=$("#match-inline-form");
  if(!form)return;
  const values=new FormData(form);
  const draft={};
  listConfig.matches.fields.forEach(([key,,type])=>{
    draft[key]=type==="multiselect"?values.getAll(key).map(String):String(values.get(key)||"");
  });
  draft.playerSearch=String(values.get("playerSearch")||"");
  draft.pendingRecordId=form.dataset.pendingRecordId||"";
  matchDraft=draft;
}

function matchStatusLabel(match) {
  if (match.score) return match.score;
  if (["ชนะ", "เสมอ", "แพ้"].includes(match.result)) return match.result;
  if (match.finishedAt) return "จบแล้ว";
  return match.result || "รอแข่ง";
}

function renderDevelopmentSkillEditor(skills) {
  const rows=skills.length?skills:[{name:""}];
  return `<section class="development-skill-editor">
    <header><div><strong>หัวข้อประเมิน</strong><small>แต่ละหัวข้อจะมีคะแนนแยกกัน</small></div><span data-development-skill-count>${skills.length}/20 รายการ</span></header>
    <div class="development-skill-editor-list" data-development-skill-list>${rows.map((skill,index)=>`<div class="development-skill-editor-row" data-development-skill-row><span data-skill-index>${String(index+1).padStart(2,"0")}</span><input name="dimensionSkill" type="text" maxlength="80" required value="${escapeHTML(skill.name)}" placeholder="เช่น การตัดสินใจ"><button type="button" class="development-skill-remove" data-action="development-dimension-skill-remove" aria-label="ลบหัวข้อ ${index+1}" title="ลบหัวข้อนี้">×</button></div>`).join("")}</div>
    <footer><button type="button" class="development-skill-add" data-action="development-dimension-skill-add">＋ เพิ่มหัวข้อ</button><small>สูงสุด 20 หัวข้อ · ไม่เกิน 80 ตัวอักษรต่อหัวข้อ</small></footer>
  </section>`;
}

function renderDevelopmentPlanRadar(dimensions) {
  const width=300;
  const height=225;
  const centerX=150;
  const centerY=112;
  const radius=68;
  const point=(index,scale)=>{
    const angle=(Math.PI*2*index/dimensions.length)-(Math.PI/2);
    return `${(centerX+Math.cos(angle)*radius*scale).toFixed(1)},${(centerY+Math.sin(angle)*radius*scale).toFixed(1)}`;
  };
  const polygon=(scale)=>dimensions.map((_,index)=>point(index,scale)).join(" ");
  const rings=[1,2,3,4,5].map((level)=>`<polygon points="${polygon(level/5)}" />`).join("");
  const axes=dimensions.map((_,index)=>`<line x1="${centerX}" y1="${centerY}" x2="${point(index,1).split(",")[0]}" y2="${point(index,1).split(",")[1]}" />`).join("");
  const labels=dimensions.map((dimension,index)=>{
    const angle=(Math.PI*2*index/dimensions.length)-(Math.PI/2);
    const x=centerX+Math.cos(angle)*(radius+19);
    const y=centerY+Math.sin(angle)*(radius+19);
    const anchor=Math.abs(x-centerX)<8?"middle":x<centerX?"end":"start";
    const label=dimension.label.length>9?`${dimension.label.slice(0,8)}…`:dimension.label;
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}">${escapeHTML(label)}${dimension.rating?` ${dimension.rating.toFixed(1)}`:""}</text>`;
  }).join("");
  const hasScores=dimensions.some((dimension)=>dimension.rating);
  const values=dimensions.map((dimension,index)=>point(index,(dimension.rating||0)/5)).join(" ");
  const dots=dimensions.map((dimension,index)=>{
    if(!dimension.rating)return "";
    const [x,y]=point(index,dimension.rating/5).split(",");
    return `<circle cx="${x}" cy="${y}" r="3.3" />`;
  }).join("");
  return `<svg class="development-plan-radar" viewBox="0 0 ${width} ${height}" role="img" aria-label="กราฟเรดาร์คะแนนพัฒนาการรายมิติ">${rings}<g class="development-plan-radar-axes">${axes}</g>${hasScores?`<polygon class="development-plan-radar-value" points="${values}" />${dots}`:""}${labels}</svg>`;
}

function getDevelopmentFollowRounds(records, dimensions) {
  const roundsByKey=new Map();
  records.forEach((record)=>{
    const rating=Number(record.rating);
    if(!record.date||!Number.isFinite(rating)||rating<1||rating>5)return;
    const date=String(record.date);
    const roundId=String(record.roundId||"");
    const key=roundId?`id:${roundId}`:`date:${date}`;
    if(!roundsByKey.has(key))roundsByKey.set(key,{key,roundId,date,order:Number(record.roundOrder)||0,ratings:new Map()});
    roundsByKey.get(key).ratings.set(String(record.category),rating);
  });
  return [...roundsByKey.values()].map(({key,roundId,date,order,ratings})=>{
    const dimensionScores=dimensions.map((dimension)=> {
      const values=dimension.skills.map((skill)=>ratings.get(skill.name)).filter((rating)=>Number.isFinite(rating));
      return {
        key:dimension.key,
        label:dimension.label,
        icon:dimension.icon,
        rating:values.length?values.reduce((sum,value)=>sum+value,0)/values.length:0
      };
    });
    const scoredDimensions=dimensionScores.filter((dimension)=>dimension.rating>0);
    return {
      key,
      roundId,
      date,
      order,
      ratings,
      dimensions:dimensionScores,
      average:scoredDimensions.length
        ?scoredDimensions.reduce((sum,dimension)=>sum+dimension.rating,0)/scoredDimensions.length
        :0
    };
  }).sort((a,b)=>a.date.localeCompare(b.date)||a.order-b.order||a.key.localeCompare(b.key));
}

function renderDevelopmentFollowRadar(dimensions) {
  if(!dimensions.length)return `<div class="development-follow-radar-empty">ยังไม่มีมิติประเมิน</div>`;
  const width=450,height=280,centerX=225,centerY=132,radius=88;
  const point=(index,scale)=>{
    const angle=(Math.PI*2*index/dimensions.length)-(Math.PI/2);
    return `${(centerX+Math.cos(angle)*radius*scale).toFixed(1)},${(centerY+Math.sin(angle)*radius*scale).toFixed(1)}`;
  };
  const ringPolygons=[1,2,3,4,5].map((level)=>`<polygon points="${dimensions.map((_,index)=>point(index,level/5)).join(" ")}" />`).join("");
  const axes=dimensions.map((_,index)=>{
    const [x,y]=point(index,1).split(",");
    return `<line x1="${centerX}" y1="${centerY}" x2="${x}" y2="${y}" />`;
  }).join("");
  const currentPoints=dimensions.map((dimension,index)=>point(index,(dimension.rating||0)/5)).join(" ");
  const previousPoints=dimensions.map((dimension,index)=>point(index,(dimension.previousRating||0)/5)).join(" ");
  const currentDots=dimensions.map((dimension,index)=>{
    if(!dimension.rating)return "";
    const [x,y]=point(index,dimension.rating/5).split(",");
    return `<circle class="development-follow-current-dot" cx="${x}" cy="${y}" r="4" />`;
  }).join("");
  const labels=dimensions.map((dimension,index)=>{
    const angle=(Math.PI*2*index/dimensions.length)-(Math.PI/2);
    const x=centerX+Math.cos(angle)*(radius+31);
    const y=centerY+Math.sin(angle)*(radius+31);
    const anchor=Math.abs(x-centerX)<8?"middle":x<centerX?"end":"start";
    const delta=dimension.rating&&dimension.previousRating?dimension.rating-dimension.previousRating:null;
    const label=dimension.label.length>9?`${dimension.label.slice(0,8)}…`:dimension.label;
    const score=dimension.rating?dimension.rating.toFixed(1):"—";
    const change=delta===null?"":` ${delta>0?"▲":"▼"} ${delta>0?"+":""}${delta.toFixed(1)}`;
    return `<text class="development-follow-radar-label" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}"><tspan>${escapeHTML(label)}</tspan><tspan class="development-follow-radar-score" x="${x.toFixed(1)}" dy="13">${score}<tspan class="${delta===null?"":delta>0?"is-up":"is-down"}">${escapeHTML(change)}</tspan></tspan></text>`;
  }).join("");
  const hasCurrent=dimensions.some((dimension)=>dimension.rating>0);
  const hasPrevious=dimensions.some((dimension)=>dimension.previousRating>0);
  return `<svg class="development-follow-radar" viewBox="0 0 ${width} ${height}" role="img" aria-label="เปรียบเทียบคะแนนประเมินล่าสุดกับรอบก่อนหน้า">
    <g class="development-follow-radar-grid">${ringPolygons}<g>${axes}</g></g>
    ${hasPrevious?`<polygon class="development-follow-radar-previous" points="${previousPoints}" />`:""}
    ${hasCurrent?`<polygon class="development-follow-radar-current" points="${currentPoints}" />${currentDots}`:""}
    ${labels}
  </svg>`;
}

function renderDevelopmentFollowLineChart(points,label) {
  if(!points.length)return `<div class="development-follow-chart-empty">ยังไม่มีข้อมูลคะแนนสำหรับหัวข้อนี้</div>`;
  const width=760,height=360,left=44,right=744,top=18,bottom=320;
  const chartPoints=points.slice(-6).map((point,index,array)=>({
    ...point,
    x:array.length===1?(left+right)/2:left+(right-left)*index/(array.length-1),
    y:bottom-(point.rating/5)*(bottom-top)
  }));
  const linePath=chartPoints.map((point,index)=>{
    if(index===0)return `M ${point.x} ${point.y}`;
    const previous=chartPoints[index-1];
    const middle=(previous.x+point.x)/2;
    return `Q ${middle} ${previous.y} ${point.x} ${point.y}`;
  }).join(" ");
  const areaPath=`${linePath} L ${chartPoints[chartPoints.length-1].x} ${bottom} L ${chartPoints[0].x} ${bottom} Z`;
  const grid=[0,1,2,3,4,5].map((score)=>{
    const y=bottom-(score/5)*(bottom-top);
    return `<g><line x1="${left}" y1="${y}" x2="${right}" y2="${y}" /><text x="${left-10}" y="${y+4}">${score}</text></g>`;
  }).join("");
  const verticalLines=chartPoints.map((point)=>`<line x1="${point.x}" y1="${top}" x2="${point.x}" y2="${bottom}" />`).join("");
  const dateCounts=new Map();
  const dateSequences=new Map();
  chartPoints.forEach((point)=>dateCounts.set(point.date,(dateCounts.get(point.date)||0)+1));
  const dateLabel=(point)=>{
    const sequence=(dateSequences.get(point.date)||0)+1;
    dateSequences.set(point.date,sequence);
    return dateCounts.get(point.date)>1?`${formatDate(point.date)} · รอบ ${sequence}`:formatDate(point.date);
  };
  const labeledPoints=chartPoints.map((point)=>({...point,label:dateLabel(point)}));
  return `<svg class="development-follow-line-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="กราฟ${escapeHTML(label)} ${chartPoints.length} รอบล่าสุด">
    <g class="development-follow-line-grid">${grid}${verticalLines}</g>
    <path class="development-follow-line-area" d="${areaPath}" />
    <path class="development-follow-line" d="${linePath}" />
    ${labeledPoints.map((point)=>`<g><circle class="development-follow-line-point" cx="${point.x}" cy="${point.y}" r="4"><title>${escapeHTML(point.label)}: ${point.rating.toFixed(1)} / 5</title></circle><text class="development-follow-line-date" x="${point.x}" y="${bottom+18}">${escapeHTML(point.label)}</text></g>`).join("")}
  </svg>`;
}

function renderDevelopmentFollowView(player,dimensions,records,savedPlan,academyName,groupLabel) {
  const rounds=getDevelopmentFollowRounds(records,dimensions);
  const currentRound=rounds[rounds.length-1]||null;
  const previousRound=rounds[rounds.length-2]||null;
  const comparedDimensions=dimensions.map((dimension,index)=>({
    ...dimension,
    rating:currentRound?.dimensions[index]?.rating||0,
    previousRating:previousRound?.dimensions[index]?.rating||0
  }));
  const ratedDimensions=comparedDimensions.filter((dimension)=>dimension.rating>0);
  const average=currentRound?.average||0;
  const comparableDimensions=comparedDimensions.filter((dimension)=>dimension.rating>0&&dimension.previousRating>0);
  const averageChange=comparableDimensions.length
    ?comparableDimensions.reduce((sum,dimension)=>sum+dimension.rating-dimension.previousRating,0)/comparableDimensions.length
    :null;
  const strongestDimension=ratedDimensions.slice().sort((a,b)=>{
    const aChange=a.previousRating?a.rating-a.previousRating:-Infinity;
    const bChange=b.previousRating?b.rating-b.previousRating:-Infinity;
    return bChange-aChange||b.rating-a.rating;
  })[0];
  const strongestChange=strongestDimension?.previousRating
    ?strongestDimension.rating-strongestDimension.previousRating
    :null;
  const skillProgress=dimensions.flatMap((dimension)=>dimension.skills.map((skill)=>{
    const observations=rounds.filter((round)=>round.ratings.has(skill.name))
      .map((round)=>({key:round.key,date:round.date,rating:round.ratings.get(skill.name)}));
    if(!observations.length)return null;
    const latest=observations[observations.length-1];
    const previous=observations.length>1?observations[observations.length-2]:null;
    return {
      dimension,
      skill:skill.name,
      rating:latest.rating,
      date:latest.date,
      previousRating:previous?previous.rating:0,
      previousDate:previous?previous.date:"",
      previousRoundKey:previous?previous.key:""
    };
  })).filter(Boolean).sort((a,b)=>{
    const aChange=a.previousRating?a.rating-a.previousRating:-Infinity;
    const bChange=b.previousRating?b.rating-b.previousRating:-Infinity;
    return bChange-aChange||b.rating-a.rating||b.date.localeCompare(a.date);
  });
  const dimensionOptionValue=(dimension)=>`dimension:${dimension.key}`;
  const skillOptionValue=(dimension,index)=>`skill:${dimension.key}:${index}`;
  const metricParts=String(developmentFollowMetric||"overall").split(":");
  let selectedDimension=null;
  let selectedSkill=null;
  if(metricParts[0]==="dimension"){
    selectedDimension=dimensions.find((dimension)=>dimension.key===metricParts[1])||null;
  }else if(metricParts[0]==="skill"){
    selectedDimension=dimensions.find((dimension)=>dimension.key===metricParts[1])||null;
    const skillIndex=Number(metricParts[2]);
    if(selectedDimension&&Number.isInteger(skillIndex)&&skillIndex>=0&&skillIndex<selectedDimension.skills.length){
      selectedSkill=selectedDimension.skills[skillIndex];
    }
  }
  if(developmentFollowMetric!=="overall"&&(!selectedDimension||(metricParts[0]==="skill"&&!selectedSkill))){
    developmentFollowMetric="overall";
  }
  const metricLabel=developmentFollowMetric==="overall"
    ?"คะแนนเฉลี่ยรวม"
    :selectedSkill?.name||selectedDimension?.label||"คะแนนเฉลี่ยรวม";
  const metricOptions=`<option value="overall" ${developmentFollowMetric==="overall"?"selected":""}>📊 คะแนนเฉลี่ยรวม</option>
    <optgroup label="มิติประเมิน">${dimensions.map((dimension)=>`<option value="${escapeHTML(dimensionOptionValue(dimension))}" ${developmentFollowMetric===dimensionOptionValue(dimension)?"selected":""}>${escapeHTML(dimension.icon)} ${escapeHTML(dimension.label)} · เฉลี่ย</option>`).join("")}</optgroup>
    <optgroup label="ทักษะย่อย">${dimensions.map((dimension)=>dimension.skills.map((skill,index)=>{
      const value=skillOptionValue(dimension,index);
      return `<option value="${escapeHTML(value)}" ${developmentFollowMetric===value?"selected":""}>${escapeHTML(dimension.label)} · ${escapeHTML(skill.name)}</option>`;
    }).join("")).join("")}</optgroup>`;
  const chartPoints=rounds.map((round)=>{
    let rating=0;
    if(developmentFollowMetric==="overall")rating=round.average;
    else if(selectedSkill)rating=round.ratings.get(selectedSkill.name)||0;
    else if(selectedDimension){
      rating=round.dimensions.find((dimension)=>dimension.key===selectedDimension.key)?.rating||0;
    }
    return {date:round.date,rating,key:round.key};
  }).filter((point)=>point.rating>0);
  const planDimension=dimensions.find((dimension)=>dimension.key===savedPlan?.dimensionKey);
  const planMilestoneCount=Array.isArray(savedPlan?.milestones)
    ?savedPlan.milestones.filter((item)=>String(item||"").trim()).length
    :0;
  const planPanelMarkup=savedPlan
    ?`<section class="development-follow-idp"><span aria-hidden="true">🎯</span><div><strong>แผนพัฒนาที่กำลังดำเนินการ</strong><small>${escapeHTML(planDimension?.label||"แผนพัฒนารายบุคคล")} · ${escapeHTML(savedPlan.category||"ยังไม่เลือกหัวข้อ")} · ${Number(savedPlan.durationMonths)||2} เดือน</small></div><b>${planMilestoneCount} เป้าหมาย</b></section>`
    :`<section class="development-follow-idp is-empty"><span aria-hidden="true">📋</span><div><strong>ยังไม่มีแผนพัฒนาที่กำลังอยู่</strong><small>ไปที่แท็บ “แผนพัฒนา” เพื่อเริ่มต้น และบันทึกแผนการฝึกสำหรับนักเตะคนนี้</small></div></section>`;
  const scoreLabel=(value)=>Number.isInteger(value)?String(value):Number(value).toFixed(1);
  if(String(developmentFollowHistoryPlayerId)!==String(player.id)){
    developmentFollowHistoryPlayerId=String(player.id);
    developmentFollowCompareFrom="";
    developmentFollowCompareTo="";
  }
  const roundKeyExists=(key)=>rounds.some((round)=>round.key===key);
  if(!roundKeyExists(developmentFollowCompareFrom))developmentFollowCompareFrom=rounds[0]?.key||"";
  if(!roundKeyExists(developmentFollowCompareTo))developmentFollowCompareTo=rounds[Math.min(1,rounds.length-1)]?.key||"";
  const fromRound=rounds.find((round)=>round.key===developmentFollowCompareFrom)||null;
  const toRound=rounds.find((round)=>round.key===developmentFollowCompareTo)||null;
  const roundOption=(key)=>rounds.map((round,index)=>`<option value="${escapeHTML(round.key)}" ${round.key===key?"selected":""}>รอบ ${index+1} · ${escapeHTML(formatDate(round.date))}</option>`).join("");
  const comparedCategories=[...new Set([
    ...dimensions.flatMap((dimension)=>dimension.skills.map((skill)=>skill.name)),
    ...(fromRound?[...fromRound.ratings.keys()]:[]),
    ...(toRound?[...toRound.ratings.keys()]:[])
  ])];
  const comparedRows=comparedCategories.map((category)=>{
    const fromScore=fromRound?.ratings.get(category);
    const toScore=toRound?.ratings.get(category);
    if(!Number.isFinite(fromScore)||!Number.isFinite(toScore))return null;
    const change=toScore-fromScore;
    const changeClass=change>0?"is-up":change<0?"is-down":"is-steady";
    return `<tr><th scope="row">${escapeHTML(category)}</th><td>${scoreLabel(fromScore)} <i>→</i> ${scoreLabel(toScore)}</td><td class="${changeClass}">${change>0?"+":""}${scoreLabel(change)}</td></tr>`;
  }).filter(Boolean);
  const compareRoundMarkup=rounds.length?`<section class="development-round-compare">
    <header><div><h4>เปรียบเทียบ 2 รอบ</h4><p>เทียบเฉพาะ ${comparedRows.length} หัวข้อที่มีคะแนนทั้งสองรอบ</p></div></header>
    <div class="development-round-selects">
      <label>รอบเดิม<select id="development-follow-compare-from" aria-label="เลือกรอบเดิม">${roundOption(developmentFollowCompareFrom)}</select></label>
      <label>รอบใหม่<select id="development-follow-compare-to" aria-label="เลือกรอบใหม่">${roundOption(developmentFollowCompareTo)}</select></label>
    </div>
    ${comparedRows.length?`<div class="development-round-compare-table-wrap"><table class="development-round-compare-table"><thead><tr><th>หัวข้อ</th><th>เดิม → ใหม่</th><th>ผลต่าง</th></tr></thead><tbody>${comparedRows.join("")}</tbody></table></div>`:`<div class="development-follow-chart-empty">ไม่มีหัวข้อที่มีคะแนนครบทั้งสองรอบ</div>`}
  </section>`:`<div class="development-follow-empty">ยังไม่มีประวัติการประเมินให้เปรียบเทียบ</div>`;
  const roundCards=rounds.slice().reverse().map((round,index)=>{
    const number=rounds.length-index;
    const roundRatings=[...round.ratings.values()];
    const roundAverage=round.average||(
      roundRatings.length?roundRatings.reduce((sum,value)=>sum+value,0)/roundRatings.length:0
    );
    const strengths=roundRatings.filter((rating)=>rating>=4).length;
    const weaknesses=roundRatings.filter((rating)=>rating<3).length;
    return `<article class="development-round-card">
      <header><div><strong>รอบ ${number} · ${escapeHTML(formatDate(round.date))}</strong><small>จุดแข็ง ${strengths} · ควรพัฒนา ${weaknesses}</small></div><b>${roundAverage?roundAverage.toFixed(1):"—"}</b></header>
      <div class="development-round-card-actions">
        <button type="button" data-action="development-history-edit-round" data-development-player-id="${escapeHTML(player.id)}" data-development-round-key="${escapeHTML(round.key)}" ${canEditAcademy()?"":"disabled"}>✎ แก้คะแนน</button>
        <button type="button" data-action="development-history-delete-round" data-development-player-id="${escapeHTML(player.id)}" data-development-round-key="${escapeHTML(round.key)}" ${canEditAcademy()?"":"disabled"}>▤ ลบรอบนี้</button>
      </div>
    </article>`;
  }).join("");
  const trendRows=skillProgress.length?skillProgress.map((item)=>{
    const delta=item.previousRating?item.rating-item.previousRating:null;
    const changeLabel=delta===null?"เริ่มติดตาม":`${delta>0?"▲":delta<0?"▼":"●"} ${delta>0?"+":""}${delta.toFixed(1)}`;
    const changeClass=delta===null?"is-new":delta>0?"is-up":delta<0?"is-down":"is-steady";
    return `<article class="development-follow-skill">
      <span class="development-follow-skill-icon">${escapeHTML(item.dimension.icon||"•")}</span>
      <div class="development-follow-skill-copy"><strong>${escapeHTML(item.skill)}</strong><small>${escapeHTML(item.dimension.label)} · ${item.previousDate?`เทียบกับ ${escapeHTML(formatDate(item.previousDate))}`:"ยังไม่มีรอบก่อนหน้า"}</small></div>
      <div class="development-follow-skill-result"><span>${item.previousRating?scoreLabel(item.previousRating):"—"} <i>→</i> <strong>${scoreLabel(item.rating)}</strong></span><b class="${changeClass}">${changeLabel}</b></div>
      <div class="development-follow-skill-track" aria-label="คะแนน ${scoreLabel(item.rating)} จาก 5"><i style="width:${item.rating/5*100}%"></i></div>
    </article>`;
  }).join(""):`<div class="development-follow-empty">ยังไม่มีผลประเมินที่แสดงพัฒนาการได้ · เริ่มประเมินนักเตะเพื่อดูการเปลี่ยนแปลง</div>`;
  const averageChangeLabel=averageChange===null?"—":`${averageChange>0?"+":""}${averageChange.toFixed(1)}`;
  const averageChangeClass=averageChange===null?"":averageChange>0?"is-up":averageChange<0?"is-down":"is-steady";
  return `<section class="development-follow-view">
    <section class="development-follow-hero">
      <header class="development-follow-brand"><span class="development-follow-crest" aria-hidden="true">⚽</span><strong>${escapeHTML(academyName||"อคาเดมี")}</strong><small>PLAYER DEVELOPMENT PROFILE</small></header>
      <div class="development-follow-score"><strong>${average?average.toFixed(1):"—"}</strong><span>เฉลี่ย ${ratedDimensions.length} ด้าน</span><b class="${averageChangeClass}">${averageChange===null?"ยังไม่มีรอบก่อนหน้า":`${averageChange>0?"▲":averageChange<0?"▼":"●"} ${averageChangeLabel} จากรอบก่อน`}</b></div>
      <div class="development-follow-player">${renderPlayerAvatar(player,"development-follow-avatar")}<span><strong>${escapeHTML(player.nickname||player.name||"นักเตะ")}</strong><small>${escapeHTML(groupLabel(player.group))}${player.age?` · ${escapeHTML(player.age)} ปี`:""} · ประเมิน ${rounds.length} ครั้ง</small></span></div>
      <div class="development-follow-radar-wrap">${renderDevelopmentFollowRadar(comparedDimensions)}<div class="development-follow-legend"><span><i class="is-current"></i>รอบนี้${currentRound?.date?` (${escapeHTML(formatDate(currentRound.date))})`:""}</span><span><i class="is-previous"></i>${previousRound?`รอบก่อน (${escapeHTML(formatDate(previousRound.date))})`:"ยังไม่มีรอบก่อน"}</span></div></div>
      <div class="development-follow-stats">
        <article><strong class="${averageChangeClass}">${averageChangeLabel}</strong><small>คะแนนเฉลี่ยเปลี่ยนแปลง</small></article>
        <article><strong>${strongestDimension?(strongestChange===null?strongestDimension.rating.toFixed(1):`${strongestChange>0?"+":""}${strongestChange.toFixed(1)}`):"—"}</strong><small>${strongestDimension?`${strongestChange===null?"มิติเด่นปัจจุบัน":"ขยับมากสุด"} · ${escapeHTML(strongestDimension.label)}`:"ยังไม่มีมิติเด่น"}</small></article>
        <article><strong>${rounds.length||"—"}</strong><small>รอบที่ประเมิน</small></article>
        <article><strong>${savedPlan?"มีแผน":"—"}</strong><small>${savedPlan?"แผนพัฒนา IDP":"ยังไม่มีแผนพัฒนา"}</small></article>
      </div>
    </section>
    <section class="development-follow-trends">
      <header><div><h3>พัฒนาการทักษะ</h3><p>เปรียบเทียบคะแนนล่าสุดของแต่ละทักษะกับรอบก่อนหน้า</p></div><span>${skillProgress.length} ทักษะ</span></header>
      <div class="development-follow-skill-list">${trendRows}</div>
    </section>
    ${planPanelMarkup}
    <section class="development-follow-history">
      <header><div><h3>พัฒนาการ - ${escapeHTML(player.nickname||player.name||"นักเตะ")}</h3><p>${rounds.length} รอบประเมิน · เลือกหัวข้อที่ต้องการดูกราฟ</p></div><label><span>หัวข้อกราฟ</span><select id="development-follow-metric" aria-label="เลือกหัวข้อพัฒนาการ">${metricOptions}</select></label></header>
      <div class="development-follow-history-chart"><h4>${escapeHTML(metricLabel)}</h4>${renderDevelopmentFollowLineChart(chartPoints,metricLabel)}</div>
    </section>
    <section class="development-round-history">
      <h3>ประวัติแต่ละรอบ</h3>
      ${compareRoundMarkup}
      <div class="development-round-list">${roundCards||`<div class="development-follow-empty">ยังไม่มีรอบประเมิน</div>`}</div>
    </section>
  </section>`;
}

function renderMatchCreateForm(groups) {
  const draft = matchDraft || { date: todayISO(), matchType: "ลีก", players: [], homeScore: "", awayScore: "" };
  const selectedGroup = draft.group || matchGroupFilter;
  const selectedPlayers = new Set(Array.isArray(draft.players) ? draft.players.map(String) : []);
  const chipSearch = String(draft.playerSearch || "").trim().toLocaleLowerCase();
  const roster = data.players.filter((player) => (!selectedGroup || player.group === selectedGroup)
    && (!chipSearch || `${player.name || ""} ${player.nickname || ""} ${player.group || ""}`.toLocaleLowerCase().includes(chipSearch)));
  const latestSkillScores = new Map();
  [...data.scores].sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))).forEach((score) => {
    const playerId = String(score.playerId);
    const rating = trainingScoreAverage(score);
    if (!latestSkillScores.has(playerId) && rating !== null) latestSkillScores.set(playerId, rating / 2);
  });
  const groupOptions = groups.map((group) => `<option value="${escapeHTML(group)}" ${group === selectedGroup ? "selected" : ""}>${escapeHTML(group)}</option>`).join("");
  const branchOptions = data.branches.map((branch) => `<option value="${escapeHTML(branch.id)}" ${branch.id === draft.branch ? "selected" : ""}>${escapeHTML(branch.name || branch.id)}</option>`).join("");
  const types = [["ลีก", "📋"], ["ถ้วย", "🏆"], ["กระชับมิตร", "🤝"]];
  const homeVal = draft.homeScore == null ? "" : String(draft.homeScore);
  const awayVal = draft.awayScore == null ? "" : String(draft.awayScore);
  const academyShort = (data.academy.name || "ทีมเรา").trim();
  const academyInitial = ((data.academy.name || data.academy.manager || "A").trim().charAt(0) || "A").toUpperCase();
  const academyPhotoPath = typeof data.academy.profilePhotoPath === "string" ? data.academy.profilePhotoPath : "";
  const academyCrest = `<span class="scoreboard-crest player-photo"${academyPhotoPath ? ` data-player-photo-path="${escapeHTML(academyPhotoPath)}"` : ""} data-player-photo-initial="${escapeHTML(academyInitial)}" aria-hidden="true">${escapeHTML(academyInitial)}</span>`;
  return `<section class="panel match-create-panel">
    <div class="panel-heading"><div><h3>ข้อมูลการแข่งขัน</h3><p>ระบุคู่แข่ง รุ่น และรายชื่อนักเตะก่อนบันทึกผล</p></div></div>
    <form id="match-inline-form" class="form-grid match-create-form" data-route="matches" data-pending-record-id="${escapeHTML(draft.pendingRecordId || "")}">
      <input type="hidden" name="name" value="${escapeHTML(draft.name || "")}">
      <div class="field field-span match-type-field"><span>ประเภทการแข่งขัน</span><input type="hidden" name="matchType" value="${escapeHTML(draft.matchType || "ลีก")}"><div class="match-type-options" role="group" aria-label="ประเภทการแข่งขัน">${types.map(([type, icon]) => `<button type="button" class="${(draft.matchType || "ลีก") === type ? "active" : ""}" data-match-type-choice="${escapeHTML(type)}" aria-pressed="${(draft.matchType || "ลีก") === type}"><span aria-hidden="true">${icon}</span>${escapeHTML(type)}</button>`).join("")}</div></div>

      <div class="match-scoreboard-card field-span">
        <div class="scoreboard-side">
            <small class="scoreboard-kicker">ทีมของเรา</small>
            ${academyCrest}
          <strong>${escapeHTML(academyShort)}</strong>
        </div>
        <div class="scoreboard-center">
          <small class="scoreboard-kicker">ผลการแข่งขัน</small>
          <div class="scoreboard-nums">
            <div class="scoreboard-stepper">
              <button type="button" data-score-step="home|-1" aria-label="ลดประตูทีมเรา">−</button>
              <input name="homeScore" type="number" min="0" max="99" step="1" value="${escapeHTML(homeVal)}" aria-label="ประตูที่ทีมเรายิงได้">
              <button type="button" data-score-step="home|1" aria-label="เพิ่มประตูทีมเรา">+</button>
            </div>
            <span class="scoreboard-colon">:</span>
            <div class="scoreboard-stepper">
              <button type="button" data-score-step="away|-1" aria-label="ลดประตูคู่แข่ง">−</button>
              <input name="awayScore" type="number" min="0" max="99" step="1" value="${escapeHTML(awayVal)}" aria-label="ประตูที่คู่แข่งยิงได้">
              <button type="button" data-score-step="away|1" aria-label="เพิ่มประตูคู่แข่ง">+</button>
            </div>
          </div>
          <small>ใส่สกอร์เมื่อจบเกม · เว้นว่างหากยังไม่แข่ง</small>
        </div>
        <label class="scoreboard-side opponent">
          <small class="scoreboard-kicker">ทีมคู่แข่ง</small>
          <span class="scoreboard-crest shield" aria-hidden="true">🛡️</span>
          <input name="opponent" type="text" maxlength="150" required placeholder="ระบุชื่อทีมคู่แข่ง" value="${escapeHTML(draft.opponent || "")}" aria-label="ชื่อทีมคู่แข่ง">
        </label>
      </div>

      <label class="field">วันที่แข่งขัน *<input name="date" type="date" required value="${escapeHTML(draft.date || todayISO())}"></label>
      <label class="field">เวลาแข่งขัน <small>(ไม่บังคับ)</small><input name="time" type="time" value="${escapeHTML(draft.time || "")}"></label>
      <label class="field">รุ่นทีม<select name="group"><option value="">— เลือกรุ่น —</option>${groupOptions}</select></label>
      <label class="field">สาขา / สนามในระบบ<select name="branch"><option value="">ไม่ระบุสนาม</option>${branchOptions}</select></label>
      <label class="field">รายการ / ทัวร์นาเมนต์ <small>(ไม่บังคับ)</small><input name="tournament" type="text" maxlength="150" placeholder="เช่น League Cup 2026" value="${escapeHTML(draft.tournament || "")}"></label>
      <label class="field">ชื่อสนาม / สถานที่ <small>(ไม่บังคับ)</small><input name="location" type="text" maxlength="150" placeholder="เช่น สนามกีฬาเทศบาล" value="${escapeHTML(draft.location || "")}"></label>
      <label class="field field-span">📝 บันทึกเกม <small>(ไม่บังคับ)</small><textarea name="note" maxlength="1000" placeholder="ไฮไลต์, จุดที่ต้องปรับ...">${escapeHTML(draft.note || "")}</textarea></label>

      <div class="field field-span match-roster-field">
        <div class="match-roster-heading">
          <span><strong>รายชื่อนักเตะ</strong><small>เลือกแล้ว <b>${selectedPlayers.size}</b> คน · รูป ตำแหน่ง และศักยภาพจากข้อมูลนักเตะ</small></span>
          <button type="button" class="match-use-lineup-btn" data-match-use-lineup>ใช้ไลน์อัพที่บันทึกไว้</button>
        </div>
        <div class="match-chip-toolbar">
          <input id="match-player-chip-search" name="playerSearch" type="search" value="${escapeHTML(draft.playerSearch || "")}" placeholder="🔍 ค้นหาชื่อนักเตะ" aria-label="ค้นหาชื่อนักเตะ">
          <button type="button" class="button button-secondary button-small" data-action="match-select-all-group">เลือกทั้งรุ่น</button>
          <button type="button" class="button button-secondary button-small" data-action="match-clear-players">ล้างรายชื่อ</button>
        </div>
        ${roster.length ? `<div class="match-chip-grid">${roster.map((player) => {
          const checked = selectedPlayers.has(String(player.id));
          const profileSkill = Number(player.skill);
          const skill = Number.isFinite(profileSkill) && profileSkill > 0 ? profileSkill : Number(latestSkillScores.get(String(player.id)) || 0);
          const hasSkill = Number.isFinite(skill) && skill > 0;
          const skillScale = skill > 5 ? 100 : 5;
          const skillProgress = hasSkill ? Math.max(0, Math.min(100, (skill / skillScale) * 100)) : 0;
          const skillLabel = hasSkill ? `${skillScale === 100 ? String(Math.round(skill)) : skill.toFixed(1)}/${skillScale}` : "ยังไม่ประเมิน";
          return `<label class="match-player-chip ${checked ? "selected" : ""}">
            <input type="checkbox" name="players" value="${escapeHTML(player.id)}" ${checked ? "checked" : ""}>
            ${renderPlayerAvatar(player, "match-player-avatar")}
            <span class="match-player-card-copy">
              <strong>${escapeHTML(player.nickname || player.name || "นักเตะ")}</strong>
              <small>${escapeHTML([player.group || "ไม่ระบุรุ่น", player.position || "ไม่ระบุตำแหน่ง"].join(" · "))}</small>
              <span class="match-player-potential" title="ระดับทักษะจากโปรไฟล์ หรือคะแนนประเมินทักษะล่าสุด">
                <span class="match-potential-label"><small>ศักยภาพ · ทักษะ</small><strong>${escapeHTML(skillLabel)}</strong></span>
                <span class="match-potential-meter" aria-hidden="true"><i style="width:${skillProgress}%"></i></span>
              </span>
            </span>
            <span class="match-player-select-mark" aria-hidden="true">✓</span>
          </label>`;
        }).join("")}</div>` : `<div class="empty-state match-roster-empty"><strong>ไม่พบนักเตะในตัวกรองนี้</strong></div>`}
      </div>
      <div class="form-actions field-span"><button type="submit" class="match-submit-green">บันทึกผลการแข่งขัน</button></div>
    </form>
  </section>`;
}

function renderMatchLiveStatsHistory(matches, groups) {
  const search = String(matchesHistorySearch || "").trim().toLocaleLowerCase();
  const metrics = [["shots", "ยิงทั้งหมด", "◉"], ["goals", "ยิงเข้า / ประตู", "⚽"], ["assists", "แอสซิสต์", "↗"], ["corners", "คอร์เนอร์", "◷"], ["fouls", "ฟาวล์", "⚑"]];
  const statValue = (match, key) => key === "shots"
    ? Math.max(Number(match.liveStats?.shots || 0), Number(match.liveStats?.goals || 0))
    : Number(match.liveStats?.[key] || 0);
  const hasLiveStats = (match) => metrics.some(([key]) => statValue(match, key) > 0);
  const filtered = matches.filter((match) => {
    const searchable = `${match.name || ""} ${match.opponent || ""} ${match.tournament || ""} ${match.group || ""}`.toLocaleLowerCase();
    if (search && !searchable.includes(search)) return false;
    if (matchesHistoryResultFilter === "win" && match.result !== "ชนะ") return false;
    if (matchesHistoryResultFilter === "draw" && match.result !== "เสมอ") return false;
    if (matchesHistoryResultFilter === "loss" && match.result !== "แพ้") return false;
    if (matchesHistoryResultFilter === "upcoming" && ["ชนะ", "เสมอ", "แพ้"].includes(match.result)) return false;
    return true;
  });
  const recordedMatches = filtered.filter(hasLiveStats);
  const chartMatches = [...recordedMatches].sort((a, b) => String(a.date || "").localeCompare(String(b.date || ""))).slice(-10);
  const selectedIds = (Array.isArray(matchesHistoryCompareIds) ? matchesHistoryCompareIds.map(String) : [])
    .filter((id) => data.matches.some((match) => String(match.id) === id && hasLiveStats(match))).slice(0, 2);
  matchesHistoryCompareIds = selectedIds;
  const selectedMatches = selectedIds.map((id) => data.matches.find((match) => String(match.id) === id)).filter(Boolean);
  const groupOptions = `<option value="">ทุกรุ่น</option>${groups.map((group) => `<option value="${escapeHTML(group)}" ${matchGroupFilter === group ? "selected" : ""}>${escapeHTML(group)}</option>`).join("")}`;
  const chart = chartMatches.length ? `<div class="live-history-chart-grid">${metrics.map(([key, label, icon]) => {
    const values = chartMatches.map((match) => statValue(match, key));
    const total = values.reduce((sum, value) => sum + value, 0);
    const max = Math.max(1, ...values);
    return `<article class="live-chart-card">
      <header><span><i aria-hidden="true">${icon}</i><strong>${label}</strong></span><small>รวม <b>${total}</b></small></header>
      <div class="live-chart-scroll"><div class="live-chart-columns">${chartMatches.map((match, index) => {
        const value = values[index];
        const barHeight = value ? Math.max(8, Math.round((value / max) * 100)) : 3;
        const dateLabel = String(match.date || "").slice(5) || "—";
        return `<div class="live-chart-column" title="${escapeHTML(`${match.opponent || match.name || "แมตช์"} · ${label}: ${value}`)}"><strong>${value}</strong><span style="height:${barHeight}%"></span><small>${escapeHTML(dateLabel)}</small></div>`;
      }).join("")}</div></div>
    </article>`;
  }).join("")}</div>` : `<div class="empty-state live-history-empty"><span class="live-history-empty-icon" aria-hidden="true">📊</span><strong>ยังไม่มีสถิติสดสำหรับแสดงแนวโน้ม</strong><span>เริ่มเก็บสถิติระหว่างเกม แล้วข้อมูล 10 เกมล่าสุดจะแสดงที่นี่</span></div>`;
  const compare = selectedMatches.length === 2 ? `<div class="match-compare-table-wrap"><table class="match-compare-table">
    <thead><tr><th>รายการ</th>${selectedMatches.map((match, index) => `<th>เกม ${index + 1}<small>${escapeHTML(match.opponent || match.name || "แมตช์")} · ${escapeHTML(formatDate(match.date))}</small></th>`).join("")}<th>ผลต่าง</th></tr></thead>
    <tbody>${metrics.map(([key, label, icon]) => {
      const first = statValue(selectedMatches[0], key);
      const second = statValue(selectedMatches[1], key);
      const difference = second - first;
      return `<tr><th>${icon} ${label}</th><td>${first}</td><td>${second}</td><td class="${difference > 0 ? "positive" : difference < 0 ? "negative" : ""}">${difference > 0 ? "+" : ""}${difference}</td></tr>`;
    }).join("")}</tbody>
  </table></div>` : `<p class="match-compare-hint">${selectedMatches.length ? "เลือกอีก 1 เกมเพื่อเปรียบเทียบสถิติ" : "เลือก “เทียบเกม” 2 รายการ เพื่อดูสถิติแบบเทียบกัน"}</p>`;
  const rows = filtered.length ? `<div class="live-history-match-list">${filtered.map((match) => {
    const recorded = hasLiveStats(match);
    const selected = selectedIds.includes(String(match.id));
    const resultClass = match.result === "ชนะ" ? "win" : match.result === "แพ้" ? "loss" : match.result === "เสมอ" ? "draw" : "pending";
    const eventTypes = [["shots", "ยิง"], ["goals", "ยิงเข้า / ประตู"], ["assists", "แอสซิสต์"], ["corners", "คอร์เนอร์"], ["fouls", "ฟาวล์"]];
    const events = Array.isArray(match.liveEvents) ? match.liveEvents : [];
    const attributionMarkup = eventTypes.map(([key, label]) => {
      const attributedEvents = events.filter((item) => item.type === key || (key === "shots" && item.type === "goals"));
      if (!attributedEvents.length) return "";
      const names = attributedEvents.map((item) => {
        const player = data.players.find((entry) => String(entry.id) === String(item.playerId));
        const name = player ? player.nickname || player.name : item.playerName || "ไม่พบข้อมูลนักเตะ";
        return player ? renderPlayerNameLink(player, name) : escapeHTML(name);
      });
      return `<div class="live-history-attribution"><strong>${label}</strong><span>${names.join("、 ")}</span></div>`;
    }).filter(Boolean).join("");
    const attribution = attributionMarkup || `<span class="live-history-no-attribution">ยังไม่มีการบันทึกชื่อผู้เล่นในเหตุการณ์</span>`;
    return `<article class="live-history-match">
      <time datetime="${escapeHTML(match.date || "")}"><strong>${escapeHTML(formatDate(match.date, { day: "2-digit" }))}</strong><small>${escapeHTML(formatDate(match.date, { month: "short", year: "2-digit" }))}</small></time>
      <div class="live-history-match-copy"><strong>${escapeHTML(match.opponent || match.name || "รายการแข่งขัน")}</strong><small>${escapeHTML([match.tournament || match.matchType, match.group || "ไม่ระบุรุ่น", match.location].filter(Boolean).join(" · ") || "ไม่มีรายละเอียดเพิ่มเติม")}</small></div>
      <span class="match-result ${resultClass}">${escapeHTML(matchStatusLabel(match))}</span>
      <div class="live-history-stat-pills">${metrics.map(([key, label]) => `<span title="${label}">${statValue(match, key)} <small>${label}</small></span>`).join("")}</div>
      <div class="live-history-attributions">${attribution}</div>
      <div class="live-history-actions"><label class="match-compare-checkbox"><input type="checkbox" data-match-compare="${escapeHTML(match.id)}" ${selected ? "checked" : ""} ${recorded ? "" : "disabled"}><span>เทียบเกม</span></label><button type="button" class="button button-secondary button-small" data-live-match-open="${escapeHTML(match.id)}">เปิดสถิติ</button></div>
    </article>`;
  }).join("")}</div>` : `<div class="empty-state live-history-empty"><strong>${search ? "ไม่พบแมตช์ที่ตรงกับตัวกรอง" : "ยังไม่มีประวัติการแข่งขัน"}</strong><span>${search ? "ลองเปลี่ยนคำค้นหาหรือตัวกรองผลการแข่งขัน" : "เมื่อมีการบันทึกแมตช์ รายการจะแสดงในส่วนนี้"}</span></div>`;
  return `<section class="panel live-history-panel">
    <div class="panel-heading"><div><span class="live-history-kicker">MATCH INSIGHTS</span><h3>📈 ประวัติสถิติสด</h3><p>แนวโน้มและเปรียบเทียบสถิติจากการแข่งขันที่บันทึกไว้</p></div><span class="live-history-count">${recordedMatches.length} เกมมีสถิติ</span></div>
    <div class="live-history-filters">
      <label class="live-history-search"><span aria-hidden="true">⌕</span><input id="match-history-search" type="search" value="${escapeHTML(matchesHistorySearch)}" placeholder="ค้นหาคู่แข่งหรือรายการ..." aria-label="ค้นหาประวัติสถิติสด"></label>
      <label>รุ่น<select id="match-history-group-filter">${groupOptions}</select></label>
      <label>ผลการแข่งขัน<select id="match-history-result-filter"><option value="" ${!matchesHistoryResultFilter ? "selected" : ""}>ทุกผลการแข่งขัน</option><option value="win" ${matchesHistoryResultFilter === "win" ? "selected" : ""}>ชนะ</option><option value="draw" ${matchesHistoryResultFilter === "draw" ? "selected" : ""}>เสมอ</option><option value="loss" ${matchesHistoryResultFilter === "loss" ? "selected" : ""}>แพ้</option><option value="upcoming" ${matchesHistoryResultFilter === "upcoming" ? "selected" : ""}>ยังไม่แข่ง</option></select></label>
      <button type="button" class="button button-secondary live-history-reset" data-match-history-reset>รีเซ็ต</button>
    </div>
    <section class="live-history-trends" aria-labelledby="live-history-trends-title"><div class="live-history-section-heading"><div><h4 id="live-history-trends-title">แนวโน้มสถิติ · 10 เกมล่าสุด</h4><p>แสดงเฉพาะแมตช์ที่มีการบันทึกสถิติสด</p></div></div>${chart}</section>
    <section class="live-history-comparison"><div class="live-history-section-heading"><div><h4>เปรียบเทียบ 2 เกม</h4><p>เลือกเกมที่ต้องการเปรียบเทียบจากรายการด้านล่าง</p></div>${selectedMatches.length ? `<button type="button" class="button button-secondary button-small" data-match-history-clear-compare>ล้างการเลือก</button>` : ""}</div>${compare}</section>
    <section class="live-history-results"><div class="live-history-section-heading"><div><h4>รายการแข่งขัน</h4><p>${filtered.length} รายการ · ${recordedMatches.length} เกมมีสถิติสด</p></div></div>${rows}</section>
  </section>`;
}

function renderMatches() {
  if (!["matches", "liveStats"].includes(matchesHistorySubTab)) matchesHistorySubTab = "matches";
  const groups = [...new Set([
    ...data.groups.map((item) => item.name),
    ...data.players.map((item) => item.group),
    ...data.matches.map((item) => item.group)
  ].filter(Boolean))].sort((a, b) => a.localeCompare(b, "th"));
  if (!groups.includes(matchGroupFilter)) matchGroupFilter = "";
  const matches = [...data.matches].filter((item) => !matchGroupFilter || item.group === matchGroupFilter)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const played = matches.filter((item) => ["ชนะ", "เสมอ", "แพ้"].includes(item.result));
  const wins = played.filter((item) => item.result === "ชนะ").length;
  const search = String(matchesHistorySearch || "").trim().toLocaleLowerCase();
  const historyFiltered = matches.filter((item) => !search || `${item.name || ""} ${item.opponent || ""} ${item.tournament || ""} ${item.group || ""}`.toLocaleLowerCase().includes(search));
  const selectedLiveMatch = data.matches.find((item) => String(item.id) === String(liveMatchId));
  const liveStats = selectedLiveMatch?.liveStats || { shots: 0, goals: 0, assists: 0, corners: 0, fouls: 0 };
  const liveParticipants = selectedLiveMatch ? matchEventPlayers(selectedLiveMatch) : [];
  if (liveMatchPlayerId && !liveParticipants.some((player) => String(player.id) === String(liveMatchPlayerId))) liveMatchPlayerId = "";
  const selectedLivePlayer = liveParticipants.find((player) => String(player.id) === String(liveMatchPlayerId));
  const liveEventLabels = { shots: "ยิง", goals: "ยิงเข้า / ประตู", assists: "แอสซิสต์", corners: "คอร์เนอร์", fouls: "ฟาวล์" };
  const liveEvents = Array.isArray(selectedLiveMatch?.liveEvents) ? selectedLiveMatch.liveEvents : [];
  const liveEventsMarkup = liveEvents.length ? `<ol class="live-event-log-list">${[...liveEvents].reverse().map((item) => {
    const player = data.players.find((entry) => String(entry.id) === String(item.playerId));
    const playerName = player ? renderPlayerNameLink(player, player.nickname || player.name) : escapeHTML(item.playerName || "ไม่พบข้อมูลนักเตะ");
    const timestamp = Date.parse(item.createdAt || "");
    const timeLabel = Number.isFinite(timestamp) ? new Date(timestamp).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }) : "";
    return `<li><span class="live-event-type">${escapeHTML(liveEventLabels[item.type] || "เหตุการณ์")}</span><span class="live-event-player">${playerName}</span>${timeLabel ? `<time datetime="${escapeHTML(item.createdAt)}">${escapeHTML(timeLabel)}</time>` : ""}<button type="button" data-match-event-remove="${escapeHTML(item.id)}" data-match-id="${escapeHTML(selectedLiveMatch.id)}" aria-label="ลบเหตุการณ์ ${escapeHTML(liveEventLabels[item.type] || "")} ของ ${escapeHTML(item.playerName || player?.nickname || player?.name || "นักเตะ")}">×</button></li>`;
  }).join("")}</ol>` : `<div class="live-event-log-empty">ยังไม่มีเหตุการณ์ที่ระบุชื่อนักเตะ · เลือกนักเตะแล้วบันทึกเหตุการณ์ด้านบน</div>`;
  const groupButtons = `<button type="button" class="${matchGroupFilter ? "" : "active"}" data-match-group="" aria-pressed="${!matchGroupFilter}">ทั้งหมด</button>${groups.map((group) => `<button type="button" class="${matchGroupFilter === group ? "active" : ""}" data-match-group="${escapeHTML(group)}" aria-pressed="${matchGroupFilter === group}">${escapeHTML(group)}</button>`).join("")}`;
  const matchesList = (items) => items.length ? `<div class="match-list">${items.map((item) => `<article class="match-row">
    <time class="match-date-badge" ${item.date ? `datetime="${escapeHTML(item.date)}"` : ""}><strong>${escapeHTML(String(item.date || "").slice(-2) || "—")}</strong><small>${escapeHTML(formatDate(item.date, { month: "short" }))}</small></time>
    <span class="match-copy"><strong>${escapeHTML(item.name || item.opponent || "รายการแข่งขัน")}</strong><small>${escapeHTML([item.matchType, item.group || "ไม่ระบุรุ่น", item.opponent || "ยังไม่ระบุคู่แข่ง", item.location || branchName(item.branch) || ""].filter(Boolean).join(" · "))}</small></span>
    <span class="match-result ${item.result === "ชนะ" ? "win" : item.result === "แพ้" ? "loss" : item.result === "เสมอ" ? "draw" : "pending"}">${escapeHTML(matchStatusLabel(item))}</span>
    <span class="match-row-actions"><button type="button" class="button button-secondary button-small" data-live-match-open="${escapeHTML(item.id)}">สถิติสด</button><button type="button" class="table-action" data-edit-id="${escapeHTML(item.id)}" data-edit-route="matches" aria-label="แก้ไข ${escapeHTML(item.name || item.opponent || "แมตช์")}" title="แก้ไขแมตช์">✎</button><button type="button" class="table-action delete" data-delete-id="${escapeHTML(item.id)}" data-delete-route="matches" aria-label="ลบแมตช์ ${escapeHTML(item.name || item.opponent || "แมตช์")}" title="ลบแมตช์">×</button></span>
  </article>`).join("")}</div>` : `<div class="empty-state match-history-empty"><strong>${search ? "ไม่พบรายการที่ตรงกับคำค้น" : "ยังไม่มีรายการแข่งขัน"}</strong><span>${search ? "ลองค้นหาด้วยชื่อทีม รุ่น หรือรายการแข่งขัน" : "เริ่มบันทึกแมตช์แรกของอคาเดมีได้เลย"}</span>${!search ? `<button type="button" class="button button-primary" data-matches-mode="record">＋ บันทึกผลการแข่งขัน</button>` : ""}</div>`;
  const resultCount = played.length;
  return `
    <div class="match-page-shell">
    <section class="match-hero">
      <div class="match-hero-main"><span class="match-hero-icon" aria-hidden="true">🏆</span><div><span class="match-hero-kicker">ACADEMY MATCH CENTER</span><h2>ศูนย์จัดการการแข่งขัน</h2><p>บันทึกผล วางแผนทีม และติดตามผลงานในทุกแมตช์</p></div></div>
      <div class="match-hero-side"><span class="match-total-badge"><strong>${matches.length}</strong><small>รายการแข่งขัน</small></span><span class="match-total-badge"><strong>${resultCount}</strong><small>มีผลแล้ว</small></span><button type="button" class="match-hero-action" data-page="lineups"><span aria-hidden="true">👕</span>จัดไลน์อัพ<span aria-hidden="true">→</span></button></div>
    </section>
    <button type="button" class="match-live-banner" data-matches-mode="live">
      <span class="match-live-icon" aria-hidden="true">⏱</span>
      <span class="match-live-copy"><strong>เก็บสถิติการแข่งขันสด <em class="live-badge">LIVE</em></strong><small>บันทึกผู้ยิง ผู้ทำประตู แอสซิสต์ คอร์เนอร์ และฟาวล์</small></span>
      <span class="match-live-action">เริ่มเก็บสถิติ <span aria-hidden="true">→</span></span>
    </button>
    <div class="match-mode-tabs" role="group" aria-label="มุมมองแมตช์">
      <button type="button" class="${matchesMode === "record" ? "active" : ""}" data-matches-mode="record" aria-pressed="${matchesMode === "record"}"><span aria-hidden="true">＋</span> บันทึกการแข่งขัน</button>
      <button type="button" class="${matchesMode === "history" ? "active" : ""}" data-matches-mode="history" aria-pressed="${matchesMode === "history"}"><span aria-hidden="true">▤</span> ประวัติและสถิติ</button>
    </div>
    ${matchesMode !== "history" || matchesHistorySubTab !== "liveStats" ? `<div class="match-group-filter-box">
      <div class="match-filter-heading"><span><strong>ตัวกรองรุ่น</strong><small>ใช้กับรายการและสถิติการแข่งขัน</small></span><span class="match-filter-count">${matches.length} รายการ</span></div>
      <div class="match-group-filters" role="group" aria-label="กรองแมตช์ตามรุ่น"><span class="group-prefix" aria-hidden="true">รุ่น</span>${groupButtons}</div>
    </div>` : ""}
    ${matchesMode === "record" ? `
      ${renderMatchCreateForm(groups)}
    ` : matchesMode === "history" ? `
      <div class="match-history-subtabs" role="tablist" aria-label="ประวัติแมตช์และสถิติ">
        <button type="button" role="tab" class="${matchesHistorySubTab === "matches" ? "active" : ""}" aria-selected="${matchesHistorySubTab === "matches"}" data-match-history-tab="matches">ประวัติแมตช์</button>
        <button type="button" role="tab" class="${matchesHistorySubTab === "liveStats" ? "active" : ""}" aria-selected="${matchesHistorySubTab === "liveStats"}" data-match-history-tab="liveStats">ประวัติสถิติสด</button>
      </div>
      ${matchesHistorySubTab === "liveStats" ? renderMatchLiveStatsHistory(matches, groups) : `
        <div class="stats-grid match-stats">${statCard("แข่งแล้ว", played.length, "▤", "จากตัวกรอง", "blue")}${statCard("ชนะ", wins, "✓", "ผลการแข่งขัน", "green")}${statCard("เสมอ", played.filter((item) => item.result === "เสมอ").length, "＝", "ผลการแข่งขัน", "orange")}${statCard("แพ้", played.filter((item) => item.result === "แพ้").length, "×", "ผลการแข่งขัน", "red")}</div>
        <section class="panel">
          <div class="panel-heading"><div><h3>🕒 ประวัติการแข่งขัน</h3><p>ผลที่บันทึกในอคาเดมี</p></div><button type="button" class="button button-secondary button-small" data-action="print">พิมพ์สรุป</button></div>
          <div class="toolbar"><input id="match-history-search" class="search-input" type="search" value="${escapeHTML(matchesHistorySearch)}" placeholder="🔍 ค้นหาทีมคู่แข่ง..." aria-label="ค้นหาประวัติการแข่งขัน"></div>
          ${matchesList(historyFiltered)}
        </section>
      `}
    ` : `
      <section class="panel live-match-panel">
        <div class="panel-heading"><div><h3>เก็บสถิติสด LIVE</h3><p>บันทึกเหตุการณ์ของแมตช์ที่กำลังแข่งขัน</p></div><button type="button" class="button button-secondary button-small" data-matches-mode="record">← กลับบันทึกผล</button></div>
        ${selectedLiveMatch ? `
          <div class="live-match-heading"><span><strong>${escapeHTML(selectedLiveMatch.name || "การแข่งขัน")}</strong><small>${escapeHTML(selectedLiveMatch.opponent || "ยังไม่ระบุคู่แข่ง")} · ${escapeHTML(selectedLiveMatch.group || "ไม่ระบุรุ่น")}</small></span>${liveMatchFinalize ? "" : `<button type="button" class="button button-secondary button-small" data-match-live-end>จบการแข่งขัน</button>`}</div>
          ${liveMatchFinalize ? `<section class="live-match-finish-panel" aria-labelledby="live-match-finish-title">
            <div><h4 id="live-match-finish-title">บันทึกสกอร์และผลการแข่งขัน</h4><p>กรอกประตูสุดท้ายของทั้งสองทีม แล้วเลือกผลให้ตรงกับสกอร์</p></div>
            <div class="live-match-final-score">
              <label>ทีมเรา<input id="match-final-home-score" type="number" min="0" max="99" step="1" inputmode="numeric" value="${escapeHTML(selectedLiveMatch.homeScore ?? "")}" aria-label="สกอร์สุดท้ายทีมเรา"></label>
              <span aria-hidden="true">:</span>
              <label>${escapeHTML(selectedLiveMatch.opponent || "คู่แข่ง")}<input id="match-final-away-score" type="number" min="0" max="99" step="1" inputmode="numeric" value="${escapeHTML(selectedLiveMatch.awayScore ?? "")}" aria-label="สกอร์สุดท้ายทีมคู่แข่ง"></label>
            </div>
            <div class="live-match-result-options" role="group" aria-label="ผลการแข่งขัน">
              ${[["ชนะ", "✓"], ["เสมอ", "＝"], ["แพ้", "×"]].map(([result, icon]) => `<button type="button" class="live-match-result-option ${result === "ชนะ" ? "win" : result === "เสมอ" ? "draw" : "loss"}" data-match-live-result="${result}"><span aria-hidden="true">${icon}</span>${result}</button>`).join("")}
            </div>
            <button type="button" class="button button-secondary button-small live-match-finish-cancel" data-match-live-cancel>กลับไปบันทึกสถิติต่อ</button>
          </section>` : ""}
          <section class="live-event-player-picker" aria-label="เลือกนักเตะจากรูปภาพ">
            <div class="live-event-player-picker-heading"><strong>แตะรูปนักเตะที่ทำเหตุการณ์</strong><small>${selectedLivePlayer ? `เลือกแล้ว · ${escapeHTML(selectedLivePlayer.nickname || selectedLivePlayer.name || "นักเตะ")}` : "เลือกนักเตะก่อนบันทึกสถิติ"}</small></div>
            ${liveParticipants.length ? `<div class="live-event-player-grid">${liveParticipants.map((player) => {
              const playerName = player.nickname || player.name || "นักเตะ";
              const selected = String(player.id) === String(liveMatchPlayerId);
              return `<button type="button" class="live-event-player-card ${selected ? "active" : ""}" data-live-match-player-select="${escapeHTML(player.id)}" aria-pressed="${selected}" aria-label="เลือก ${escapeHTML(playerName)}">${renderPlayerAvatar(player, "live-event-player-photo")}<span><strong>${escapeHTML(playerName)}</strong><small>${escapeHTML([player.group, player.position].filter(Boolean).join(" · ") || "นักเตะ")}</small></span></button>`;
            }).join("")}</div>` : `<div class="live-event-player-empty">ไม่พบรายชื่อนักเตะในรุ่นนี้ กรุณาตรวจสอบรายชื่อในแมตช์</div>`}
          </section>
          <div class="live-stats-grid">${[["shots", "ยิงทั้งหมด", "◉"], ["goals", "ยิงเข้า / ประตู", "⚽"], ["assists", "แอสซิสต์", "↗"], ["corners", "คอร์เนอร์", "◷"], ["fouls", "ฟาวล์", "⚑"]].map(([key, label, icon]) => `<div class="live-stat"><span>${icon}</span><small>${label}</small><strong>${Number(liveStats[key] || (key === "shots" ? liveStats.goals : 0) || 0)}</strong><button type="button" class="live-stat-record" data-match-event-add="${key}" data-match-id="${escapeHTML(selectedLiveMatch.id)}" ${liveMatchPlayerId ? "" : "disabled"}>＋ บันทึก</button></div>`).join("")}</div>
          <p class="notice">บันทึกประตูจะนับรวมในยอดยิงทั้งหมดด้วย · เลือกเหตุการณ์และระบุผู้เล่นทุกครั้ง</p>
          <section class="live-event-log"><div class="live-event-log-heading"><div><h4>เหตุการณ์ในแมตช์</h4><small>ลบรายการที่บันทึกผิดได้จากปุ่ม ×</small></div><span>${liveEvents.length} รายการ</span></div>${liveEventsMarkup}</section>
        ` : `<label class="field live-match-select">เลือกแมตช์<select id="live-match-select"><option value="">เลือกโปรแกรมการแข่งขัน</option>${data.matches.map((item) => `<option value="${escapeHTML(item.id)}">${escapeHTML(item.name || "การแข่งขัน")} · ${escapeHTML(item.opponent || "ยังไม่ระบุคู่แข่ง")} · ${formatDate(item.date)}</option>`).join("")}</select></label><div class="empty-state">${data.matches.length ? "เลือกแมตช์เพื่อเริ่มเก็บสถิติสด" : "ยังไม่มีโปรแกรมการแข่งขัน"}<button type="button" class="button button-primary" data-live-match-open="selected" ${data.matches.length ? "" : "disabled"}>เริ่มสถิติสด</button>${!data.matches.length ? `<button type="button" class="button button-secondary" data-matches-mode="record">＋ เพิ่มแมตช์</button>` : ""}</div>`}
      </section>
    `}
    </div>`;
}

function renderPreclass() {
  const sessions = [...data.schedule]
    .filter((item) => item.date >= todayISO() && (!item.type || item.type === "ซ้อม"))
    .sort((a, b) => `${a.date} ${a.time || ""}`.localeCompare(`${b.date} ${b.time || ""}`));
  const cards = sessions.map((session) => {
    const players = data.players.filter((player) => !session.group || player.group === session.group);
    const playerIds = new Set(players.map((player) => player.id));
    const responses = data.preclass.filter((item) => item.scheduleId
      ? String(item.scheduleId) === String(session.id)
      : item.date === session.date && [...playerIds].some((id) => String(id) === String(item.playerId)));
    const present = responses.filter((item) => ["มา", "มาสาย"].includes(item.status)).length;
    const absent = responses.filter((item) => item.status === "ลา").length;
    const respondedPlayerIds = new Set(responses.filter((item) => ["มา", "มาสาย", "ลา"].includes(item.status)).map((item) => String(item.playerId)));
    const pending = Math.max(0, players.length - respondedPlayerIds.size);
    const responseRows = players.map((player) => {
      const response = responses.find((item) => String(item.playerId) === String(player.id));
      return `<div class="preclass-player">${renderPlayerNameLink(player)}<select class="filter-select" data-preclass-player="${escapeHTML(player.id)}" data-preclass-date="${escapeHTML(session.date)}" data-preclass-schedule="${escapeHTML(session.id)}" aria-label="การแจ้งล่วงหน้า ${escapeHTML(player.nickname || player.name)}"><option ${!response || response.status === "ยังไม่ยืนยัน" ? "selected" : ""}>ยังไม่ยืนยัน</option>${["มา","มาสาย","ลา"].map((status) => `<option ${response?.status === status ? "selected" : ""}>${status}</option>`).join("")}</select></div>`;
    }).join("");
    return `<article class="feature-card"><div class="panel-heading"><div><h3>${escapeHTML(session.title)}</h3><p>${formatDate(session.date)} · ${escapeHTML(session.time || "เวลาไม่ระบุ")} · ${escapeHTML(session.group || "ทุกกลุ่ม")}</p></div><span class="pill">${escapeHTML(session.type || "ซ้อม")}</span></div>
      <div class="quick-grid"><div class="quick-link"><span>✓</span><span>แจ้งมา ${present}</span></div><div class="quick-link"><span>·</span><span>แจ้งลา ${absent}</span></div><div class="quick-link"><span>…</span><span>รอตอบ ${pending}</span></div></div>
      <details class="preclass-responses"><summary>จัดการการตอบรับรายคน (${players.length})</summary>${players.length ? `<div class="preclass-player-list">${responseRows}</div>` : `<div class="empty-state">ยังไม่มีนักเตะในรุ่นนี้</div>`}
      <button type="button" class="button button-secondary button-small" data-add-record="preclass" data-record-date="${escapeHTML(session.date)}" data-schedule-id="${escapeHTML(session.id)}">＋ เพิ่มการแจ้งพร้อมรายละเอียด</button></details>
      <p class="notice">สถานะจะบันทึกในระบบ · ยังไม่มีการส่งข้อความผ่าน LINE</p></article>`;
  }).join("");
  return `<div class="welcome-row"><div><h2>ลงชื่อก่อนเรียน</h2><p>จัดการการแจ้งมา ลา หรือไม่เข้าซ้อมจากรอบซ้อมที่สร้างไว้ในตาราง</p></div><button class="button button-primary" data-add-record="schedule">＋ เพิ่มตารางซ้อม</button></div>
    ${sessions.length ? `<div class="feature-grid">${cards}</div>` : `<section class="panel"><div class="empty-state"><strong>ยังไม่มีรอบซ้อมที่กำลังจะมาถึง</strong><span>เพิ่มตารางประเภท “ซ้อม” เพื่อจัดการการแจ้งก่อนเรียน</span><button class="button button-secondary" data-page="schedule">ดูตารางซ้อม</button></div></section>`}
    <section class="panel"><div class="panel-heading"><div><h3>รายการตอบรับ</h3><p>การแจ้งล่วงหน้าของนักเตะ</p></div><button class="button button-primary" data-add-record="preclass">＋ เพิ่มการแจ้ง</button></div>${renderCollectionPage("preclass")}</section>`;
}

function renderScores() {
  const start = scoresPeriod === "week" ? shiftDate(-6) : scoresPeriod === "month" ? shiftDate(-29) : "";
  const scores = data.scores.filter((item) => !start || (item.date >= start && item.date <= todayISO()));
  const averages = data.players.map((player) => {
    const entries = scores.filter((item) => item.playerId === player.id);
    const values = entries.flatMap(trainingScoreValues);
    const average = values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
    return { player, entries: entries.length, average };
  }).sort((a, b) => b.average - a.average);
  const allValues = scores.flatMap(trainingScoreValues);
  const average = allValues.length
    ? (allValues.reduce((sum, value) => sum + value, 0) / allValues.length).toFixed(1)
    : "—";
  return `<div class="welcome-row"><div><h2>คะแนนฝึกซ้อม</h2><p>บันทึกคะแนนรายนักเตะในแต่ละวัน ครบ 6 ด้าน เต็ม 10 คะแนน</p></div><button class="button button-primary" data-add-record="scores">＋ ให้คะแนนวันนี้</button></div>
    <div class="stats-grid">${statCard("คะแนนเฉลี่ย", average === "—" ? "—" : `${average}/10`, "★", `${scores.length} รายการ`)}
      ${statCard("นักเตะที่ประเมิน", averages.filter((item) => item.entries).length, "♟", "จากข้อมูลคะแนน", "blue")}
      ${statCard("หัวข้อประเมิน", String(TRAINING_SCORE_CATEGORIES.length), "▤", "ประเมินรายวัน 6 ด้าน", "orange")}
      ${statCard("ช่วงสรุป", scoresPeriod === "week" ? "7 วัน" : scoresPeriod === "month" ? "30 วัน" : "ทั้งหมด", "▦", "เลือกช่วงเวลาได้", "green")}</div>
    <section class="panel"><div class="panel-heading"><div><h3>สรุปคะแนนรายนักเตะ</h3><p>ค่าเฉลี่ยจากรายการฝึกซ้อมในช่วงที่เลือก</p></div><label class="field">ช่วงเวลา<select id="scores-period" class="filter-select"><option value="week" ${scoresPeriod === "week" ? "selected" : ""}>7 วันล่าสุด</option><option value="month" ${scoresPeriod === "month" ? "selected" : ""}>30 วันล่าสุด</option><option value="all" ${scoresPeriod === "all" ? "selected" : ""}>ทั้งหมด</option></select></label></div>
      ${averages.length ? `<div class="table-wrap"><table><thead><tr><th>นักเตะ</th><th>รุ่น</th><th>จำนวนวัน</th><th>คะแนนเฉลี่ย</th><th>ความก้าวหน้า</th></tr></thead><tbody>${averages.map(({ player, entries, average: score }) => `<tr><td>${renderPlayerNameLink(player)}</td><td>${escapeHTML(player.group || "—")}</td><td>${entries}</td><td>${score ? `${score.toFixed(1)}/10` : "—"}</td><td><div class="metric-track"><div class="metric-fill" style="width:${Math.min(100, score * 10)}%"></div></div></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty-state">ยังไม่มีข้อมูลคะแนน</div>`}
    </section>
    <section class="panel"><div class="panel-heading"><div><h3>บันทึกคะแนนล่าสุด</h3><p>ให้คะแนนรายวันและเพิ่มหมายเหตุโค้ช</p></div></div>${renderCollectionPage("scores")}</section>`;
}

function lineupBuilderDefaultCustomLines(teamSize, preferredFormation = "") {
  const size = Number(teamSize);
  const outfieldCount = size - 1;
  if (!Number.isInteger(size) || outfieldCount < 1) return [];
  const preferred = String(preferredFormation || "").split("-").map(Number);
  if (preferred.length && preferred.every((count) => Number.isInteger(count) && count > 0)
    && preferred.reduce((sum, count) => sum + count, 0) === outfieldCount) return preferred;
  const firstPreset = LINEUP_FORMATIONS_BY_SIZE[size]?.[0];
  if (firstPreset) return firstPreset.split("-").map(Number);
  return [outfieldCount];
}

function lineupBuilderPresetPositions(teamSize, formation) {
  const lines = String(formation || "").split("-").map(Number).filter((count) => Number.isInteger(count) && count > 0);
  if (lines.reduce((sum, count) => sum + count, 0) !== Number(teamSize) - 1) return [];
  const slots = [{ role: "GK", x: 50, y: 91 }];
  const rolesForLine = (count, index) => {
    if (index === 0) {
      if (count === 4) return ["LB", "CB", "CB", "RB"];
      if (count === 5) return ["LWB", "CB", "CB", "CB", "RWB"];
      if (count === 3) return ["LCB", "CB", "RCB"];
      if (count === 2) return ["LB", "RB"];
      return Array(count).fill("CB");
    }
    if (index === lines.length - 1) {
      if (count === 3) return ["LW", "ST", "RW"];
      if (count === 4) return ["LW", "ST", "ST", "RW"];
      return Array(count).fill("ST");
    }
    if (lines.length === 4 && index === 2 && count === 3) return ["LW", "AM", "RW"];
    if (count === 1) return [index === 1 ? "DM" : "AM"];
    if (count === 2) return index === 1 && lines.length > 2 ? ["DM", "DM"] : ["CM", "CM"];
    if (count === 3) return ["LM", "CM", "RM"];
    if (count === 4) return ["LM", "CM", "CM", "RM"];
    if (count === 5) return ["LM", "CM", "CM", "CM", "RM"];
    return Array(count).fill("CM");
  };
  lines.forEach((count, rowIndex) => {
    const y = lines.length === 1 ? 55 : 82 - (rowIndex * 56 / (lines.length - 1));
    for (let index = 0; index < count; index += 1) {
      slots.push({
        role: rolesForLine(count, rowIndex)[index],
        x: count === 1 ? 50 : 9 + (index * 82 / (count - 1)),
        y
      });
    }
  });
  return slots;
}

function lineupBuilderCustomPositionsForFormation(teamSize, lines, existing = []) {
  const defaults = lineupBuilderPresetPositions(teamSize, lines.join("-"));
  return defaults.map((position, index) => {
    const previous = Array.isArray(existing) ? existing[index] : null;
    const x = Number(previous?.x);
    const y = Number(previous?.y);
    return {
      role: position.role,
      x: Number.isFinite(x) ? Math.max(5, Math.min(95, x)) : position.x,
      y: Number.isFinite(y) ? Math.max(5, Math.min(95, y)) : position.y
    };
  });
}

function resetLineupBuilderCustomPositions() {
  lineupBuilderCustomPositions = lineupBuilderCustomPositionsForFormation(
    lineupBuilderTeamSize,
    lineupBuilderCustomLines
  );
}

function lineupBuilderPositions(teamSize, formation) {
  if (formation !== LINEUP_CUSTOM_FORMATION) return lineupBuilderPresetPositions(teamSize, formation);
  const defaults = lineupBuilderPresetPositions(teamSize, lineupBuilderCustomLines.join("-"));
  if (!defaults.length) return [];
  return defaults.map((position, index) => {
    const custom = lineupBuilderCustomPositions[index];
    const x = Number(custom?.x);
    const y = Number(custom?.y);
    return {
      role: position.role,
      x: Number.isFinite(x) ? Math.max(5, Math.min(95, x)) : position.x,
      y: Number.isFinite(y) ? Math.max(5, Math.min(95, y)) : position.y
    };
  });
}

function moveLineupBuilderPosition(index, x, y) {
  const slots = lineupBuilderPositions(lineupBuilderTeamSize, lineupBuilderFormation);
  const slot = Number(index);
  if (lineupBuilderFormation !== LINEUP_CUSTOM_FORMATION || !Number.isInteger(slot) || !slots[slot]) return false;
  const left = Number(x);
  const top = Number(y);
  if (!Number.isFinite(left) || !Number.isFinite(top)) return false;
  lineupBuilderCustomPositions = slots.map((position, positionIndex) => positionIndex === slot
    ? { ...position, x: Math.max(5, Math.min(95, left)), y: Math.max(5, Math.min(95, top)) }
    : position);
  return true;
}

function canAddLineupBuilderFormationLine() {
  return lineupBuilderCustomLines.length < lineupBuilderTeamSize - 1
    && lineupBuilderCustomLines.some((count) => count > 1);
}

function changeLineupBuilderFormationLine(index, delta) {
  const lineIndex = Number(index);
  const change = Number(delta);
  if (lineupBuilderFormation !== LINEUP_CUSTOM_FORMATION
    || !Number.isInteger(lineIndex) || !lineupBuilderCustomLines[lineIndex]
    || ![-1, 1].includes(change)) return false;
  const lines = [...lineupBuilderCustomLines];
  if (change < 0) {
    if (lines[lineIndex] <= 1 || lines.length < 2) return false;
    const receiver = lineIndex < lines.length - 1 ? lineIndex + 1 : lineIndex - 1;
    lines[lineIndex] -= 1;
    lines[receiver] += 1;
  } else {
    const donors = lines.map((count, donorIndex) => ({ count, donorIndex }))
      .filter(({ count, donorIndex }) => donorIndex !== lineIndex && count > 1)
      .sort((a, b) => Math.abs(a.donorIndex - lineIndex) - Math.abs(b.donorIndex - lineIndex));
    if (!donors.length) return false;
    lines[lineIndex] += 1;
    lines[donors[0].donorIndex] -= 1;
  }
  lineupBuilderCustomLines = lines;
  resetLineupBuilderCustomPositions();
  lineupBuilderMovingPositionIndex = -1;
  return true;
}

function addLineupBuilderFormationLine() {
  if (lineupBuilderFormation !== LINEUP_CUSTOM_FORMATION || !canAddLineupBuilderFormationLine()) return false;
  const lines = [...lineupBuilderCustomLines];
  let donor = -1;
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    if (lines[index] > 1) {
      donor = index;
      break;
    }
  }
  if (donor < 0) return false;
  lines[donor] -= 1;
  lines.splice(donor + 1, 0, 1);
  lineupBuilderCustomLines = lines;
  resetLineupBuilderCustomPositions();
  lineupBuilderMovingPositionIndex = -1;
  return true;
}

function removeLineupBuilderFormationLine(index) {
  const lineIndex = Number(index);
  if (lineupBuilderFormation !== LINEUP_CUSTOM_FORMATION
    || !Number.isInteger(lineIndex) || !lineupBuilderCustomLines[lineIndex]
    || lineupBuilderCustomLines.length < 2) return false;
  const lines = [...lineupBuilderCustomLines];
  const [removed] = lines.splice(lineIndex, 1);
  const receiver = lineIndex === 0 ? 0 : lineIndex - 1;
  lines[receiver] += removed;
  lineupBuilderCustomLines = lines;
  resetLineupBuilderCustomPositions();
  lineupBuilderMovingPositionIndex = -1;
  return true;
}

function lineupBuilderCustomFormationLabel() {
  return lineupBuilderFormation === LINEUP_CUSTOM_FORMATION
    ? lineupBuilderCustomLines.join("-")
    : lineupBuilderFormation;
}

function lineupBuilderCustomLineLabel(index) {
  const total = lineupBuilderCustomLines.length;
  const labels = {
    2: ["แนวรับ", "แนวรุก"],
    3: ["แนวรับ", "แดนกลาง", "แนวรุก"],
    4: ["แนวรับ", "กลางรับ", "กลางรุก", "แนวรุก"]
  };
  return labels[total]?.[index] || `แนว ${index + 1}`;
}

function loadCustomLineupFormation(formationId) {
  const savedFormations = Array.isArray(data.preferences?.customLineupFormations)
    ? data.preferences.customLineupFormations
    : [];
  const saved = savedFormations.find((item) => item && typeof item === "object" && String(item.id) === String(formationId));
  if (!saved) {
    showToast("ไม่พบรูปแบบการยืนที่บันทึกไว้");
    return false;
  }
  if (Number(saved.teamSize) !== Number(lineupBuilderTeamSize)) {
    showToast(`รูปแบบนี้ใช้กับทีม ${saved.teamSize} คน · เลือกจำนวนผู้เล่นให้ตรงก่อน`);
    return false;
  }
  const lines = Array.isArray(saved.customFormationLines) ? saved.customFormationLines.map(Number) : [];
  if (!lines.length || lines.some((count) => !Number.isInteger(count) || count < 1)
    || lines.reduce((sum, count) => sum + count, 0) !== lineupBuilderTeamSize - 1) {
    showToast("รูปแบบที่บันทึกไว้มีจำนวนผู้เล่นในแนวไม่ถูกต้อง");
    return false;
  }
  lineupBuilderFormation = LINEUP_CUSTOM_FORMATION;
  lineupBuilderCustomLines = lines;
  lineupBuilderCustomPositions = lineupBuilderCustomPositionsForFormation(
    lineupBuilderTeamSize,
    lines,
    saved.customPositions
  );
  lineupBuilderCustomFormationId = String(saved.id);
  lineupBuilderCustomFormationName = String(saved.name || "");
  lineupBuilderPlacementMode = false;
  lineupBuilderMovingPositionIndex = -1;
  lineupBuilderTargetSlot = -1;
  renderPage();
  return true;
}

async function saveCustomLineupFormation() {
  if (!canEditAcademy()) {
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return false;
  }
  if (lineupBuilderFormationSaving) return false;
  const name = String($("#lineup-custom-formation-name")?.value || lineupBuilderCustomFormationName || "").trim();
  if (!name) {
    showToast("กรอกชื่อรูปแบบการยืนก่อนบันทึก");
    return false;
  }
  const lines = [...lineupBuilderCustomLines];
  if (lineupBuilderFormation !== LINEUP_CUSTOM_FORMATION
    || lines.some((count) => !Number.isInteger(count) || count < 1)
    || lines.reduce((sum, count) => sum + count, 0) !== lineupBuilderTeamSize - 1) {
    showToast("จำนวนผู้เล่นในแต่ละแนวต้องรวมกันให้ครบก่อนบันทึก");
    return false;
  }
  const preferences = data.preferences && typeof data.preferences === "object" ? data.preferences : {};
  data.preferences = preferences;
  const previous = Array.isArray(preferences.customLineupFormations) ? preferences.customLineupFormations : [];
  const selected = previous.find((item) => item && typeof item === "object" && String(item.id) === String(lineupBuilderCustomFormationId));
  const duplicate = previous.find((item) => item && typeof item === "object" && Number(item.teamSize) === Number(lineupBuilderTeamSize)
    && String(item.name || "").trim().toLocaleLowerCase() === name.toLocaleLowerCase());
  if (duplicate && String(duplicate.id) !== String(selected?.id || "")) {
    showToast("มีรูปแบบชื่อนี้ในจำนวนผู้เล่นชุดนี้แล้ว");
    return false;
  }
  const id = selected ? String(selected.id) : String(createId());
  const record = {
    id,
    name,
    teamSize: Number(lineupBuilderTeamSize),
    customFormationLines: lines,
    customPositions: lineupBuilderPositions(lineupBuilderTeamSize, LINEUP_CUSTOM_FORMATION)
      .map(({ role, x, y }) => ({ role, x, y }))
  };
  preferences.customLineupFormations = [...previous.filter((item) => !item || String(item.id) !== id), record];
  lineupBuilderCustomFormationId = id;
  lineupBuilderCustomFormationName = name;
  lineupBuilderFormationSaving = true;
  renderPage();
  try {
    const saved = await saveData("บันทึกรูปแบบการยืนแล้ว");
    if (!saved) {
      preferences.customLineupFormations = previous;
      lineupBuilderCustomFormationId = String(selected?.id || "");
      return false;
    }
    return true;
  } catch (error) {
    preferences.customLineupFormations = previous;
    lineupBuilderCustomFormationId = String(selected?.id || "");
    console.error("Could not save the custom lineup formation.", error);
    showToast(error.message || "บันทึกรูปแบบการยืนไม่สำเร็จ");
    return false;
  } finally {
    lineupBuilderFormationSaving = false;
    renderPage();
  }
}

function lineupBuilderEntries(value) {
  return Array.isArray(value)
    ? value.map((item) => String(item).trim()).filter(Boolean)
    : String(value || "").split(/[,،\n]/).map((item) => item.trim()).filter(Boolean);
}

function lineupBuilderPlayerIds(value) {
  const entries = lineupBuilderEntries(value);
  return entries.map((entry) => {
    const player = data.players.find((item) => String(item.id) === String(entry) || item.name === entry || item.nickname === entry);
    return player ? String(player.id) : "";
  }).filter(Boolean);
}

function lineupBuilderRoster() {
  const players = data.players.filter((player) => !player.status || player.status === "กำลังฝึก");
  const groups = [...new Set(players.map((player) => player.group).filter(Boolean))].sort();
  if (lineupBuilderGroup && !groups.includes(lineupBuilderGroup)) lineupBuilderGroup = "";
  const groupPlayers = players.filter((player) => !lineupBuilderGroup || player.group === lineupBuilderGroup);
  const attendingIds = new Set(data.attendance
    .filter((record) => record.date === todayISO() && ["มา", "สาย"].includes(record.status))
    .map((record) => String(record.playerId)));
  const sourceRoster = lineupBuilderMode === "today"
    ? groupPlayers.filter((player) => attendingIds.has(String(player.id)))
    : groupPlayers;
  return { players, groups, sourceRoster };
}

function lineupBuilderAvailablePlayers() {
  const { sourceRoster } = lineupBuilderRoster();
  const assignedIds = new Set([...lineupBuilderStarters, ...lineupBuilderSubstitutes].filter(Boolean).map(String));
  return sourceRoster.filter((player) => !assignedIds.has(String(player.id)));
}

function lineupBuilderRoleCategory(role) {
  const normalized = String(role || "").trim().toUpperCase();
  if (normalized === "GK") return "goalkeeper";
  if (["LB", "RB", "CB", "LCB", "RCB", "LWB", "RWB", "SW"].includes(normalized)) return "defender";
  if (["LM", "CM", "RM", "DM", "CDM", "CAM", "AM"].includes(normalized)) return "midfielder";
  if (["LW", "RW", "ST", "CF", "SS", "LF", "RF"].includes(normalized)) return "forward";
  return "";
}

function lineupBuilderPlayerMatchesPosition(player, role) {
  const position = String(player?.position || "").trim().toLocaleLowerCase();
  if (!position) return false;
  const normalized = position.toUpperCase();
  if (normalized.split(/[,،/|]/).map((part) => part.trim()).includes(String(role || "").toUpperCase())) return true;
  const category = lineupBuilderRoleCategory(role);
  if (category === "goalkeeper") {
    return /\b(gk|goalkeeper|keeper)\b/.test(normalized) || position.includes("ผู้รักษาประตู") || position === "ประตู";
  }
  if (category === "defender") {
    return /\b(lb|rb|cb|lcb|rcb|lwb|rwb|sw|def|defender|defence|defense)\b/.test(normalized) || position.includes("กองหลัง");
  }
  if (category === "midfielder") {
    return /\b(lm|cm|rm|dm|cdm|cam|am|mf|midfielder|midfield)\b/.test(normalized) || position.includes("กองกลาง");
  }
  if (category === "forward") {
    return /\b(lw|rw|st|cf|ss|lf|rf|fw|fwd|forward|striker|winger)\b/.test(normalized) || position.includes("กองหน้า");
  }
  return false;
}

function lineupBuilderPlayerRating(player) {
  if (typeof teamMakerSkill === "function") {
    const sharedRating = Number(teamMakerSkill(player));
    if (Number.isFinite(sharedRating)) return sharedRating;
  }
  const profileRating = Number(player.skill);
  if (Number.isFinite(profileRating) && profileRating > 0) return profileRating > 5 ? profileRating / 20 : profileRating;
  const latestScore = (Array.isArray(data.scores) ? data.scores : [])
    .filter((score) => String(score.playerId) === String(player.id))
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))[0];
  if (latestScore && typeof trainingScoreAverage === "function") {
    const rating = Number(trainingScoreAverage(latestScore));
    if (Number.isFinite(rating)) return rating / 2;
  }
  return 3;
}

function confirmLineupBuilderAutoReplace() {
  return !(lineupBuilderStarters.some(Boolean) || lineupBuilderSubstitutes.length)
    || typeof confirm !== "function"
    || confirm("การจัดอัตโนมัติจะแทนที่รายชื่อตัวจริงและตัวสำรองปัจจุบัน ดำเนินการต่อหรือไม่?");
}

function lineupBuilderBuildArrangement(slots, sourceRoster) {
  const remaining = [...sourceRoster];
  const starters = Array(slots.length).fill("");
  const ratedPlayers = new Map(remaining.map((player) => [String(player.id), lineupBuilderPlayerRating(player)]));
  const sortByRating = (a, b) => {
    const ratingDifference = ratedPlayers.get(String(b.id)) - ratedPlayers.get(String(a.id));
    return ratingDifference || String(a.nickname || a.name || a.id).localeCompare(String(b.nickname || b.name || b.id));
  };
  const positionSlots = slots.map((slot, index) => ({
    ...slot,
    index,
    candidateCount: remaining.filter((player) => lineupBuilderPlayerMatchesPosition(player, slot.role)).length
  })).filter((slot) => slot.candidateCount > 0)
    .sort((a, b) => a.candidateCount - b.candidateCount || a.index - b.index);
  let positionMatches = 0;
  positionSlots.forEach((slot) => {
    const candidates = remaining.filter((player) => lineupBuilderPlayerMatchesPosition(player, slot.role))
      .sort(sortByRating);
    const selected = candidates[0];
    if (!selected) return;
    starters[slot.index] = String(selected.id);
    remaining.splice(remaining.indexOf(selected), 1);
    positionMatches += 1;
  });
  const unfilledSlots = slots.map((_, index) => index).filter((index) => !starters[index]);
  remaining.sort((a, b) => ratedPlayers.get(String(b.id)) - ratedPlayers.get(String(a.id))
    || String(a.nickname || a.name || a.id).localeCompare(String(b.nickname || b.name || b.id)));
  unfilledSlots.forEach((slotIndex) => {
    const selected = remaining.shift();
    if (selected) starters[slotIndex] = String(selected.id);
  });
  const skillTotal = starters.reduce((sum, playerId) => sum + (playerId ? ratedPlayers.get(String(playerId)) || 0 : 0), 0);
  return {
    starters,
    substitutes: remaining.map((player) => String(player.id)),
    positionMatches,
    skillTotal
  };
}

function autoArrangeLineupBuilder() {
  if (lineupBuilderSaving || !canEditAcademy()) {
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return false;
  }
  const { sourceRoster } = lineupBuilderRoster();
  if (!sourceRoster.length) {
    showToast("ไม่มีนักเตะตามตัวกรองที่เลือก");
    return false;
  }
  if (!confirmLineupBuilderAutoReplace()) return false;
  const slots = lineupBuilderPositions(lineupBuilderTeamSize, lineupBuilderFormation);
  if (!slots.length) {
    showToast("ฟอร์เมชันนี้ไม่มีตำแหน่งให้จัด");
    return false;
  }
  const arrangement = lineupBuilderBuildArrangement(slots, sourceRoster);
  const starters = arrangement.starters;
  lineupBuilderStarters = starters;
  lineupBuilderSubstitutes = arrangement.substitutes;
  lineupBuilderPickMode = "starter";
  lineupBuilderTargetSlot = -1;
  renderPage();
  const starterCount = starters.filter(Boolean).length;
  showToast(starterCount < slots.length
    ? `จัดได้ ${starterCount} จาก ${slots.length} ตำแหน่ง · เพิ่มนักเตะตามตัวกรองแล้วลองอีกครั้ง`
    : "จัดตัวจริงตามตำแหน่งและคะแนนทักษะแล้ว · รายชื่อที่เหลือเป็นตัวสำรอง");
  return true;
}

function autoSelectBestLineupPlan() {
  if (lineupBuilderSaving || !canEditAcademy()) {
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return false;
  }
  const { sourceRoster } = lineupBuilderRoster();
  if (!sourceRoster.length) {
    showToast("ไม่มีนักเตะตามตัวกรองที่เลือก");
    return false;
  }
  if (!confirmLineupBuilderAutoReplace()) return false;
  const candidates = (LINEUP_FORMATIONS_BY_SIZE[lineupBuilderTeamSize] || []).map((formation) => ({
    type: "preset",
    label: formation,
    formation,
    slots: lineupBuilderPresetPositions(lineupBuilderTeamSize, formation)
  }));
  const savedFormations = Array.isArray(data.preferences?.customLineupFormations)
    ? data.preferences.customLineupFormations
    : [];
  savedFormations.forEach((saved) => {
    if (!saved || typeof saved !== "object" || !String(saved.id || "").trim()
      || Number(saved.teamSize) !== Number(lineupBuilderTeamSize)) return;
    const lines = Array.isArray(saved.customFormationLines) ? saved.customFormationLines.map(Number) : [];
    if (!lines.length || lines.some((count) => !Number.isInteger(count) || count < 1)
      || lines.reduce((sum, count) => sum + count, 0) !== Number(lineupBuilderTeamSize) - 1) return;
    candidates.push({
      type: "custom",
      label: String(saved.name || "ฟอร์เมชันกำหนดเอง"),
      id: String(saved.id || ""),
      lines,
      positions: lineupBuilderCustomPositionsForFormation(lineupBuilderTeamSize, lines, saved.customPositions)
    });
  });
  const rankedPlans = candidates.map((candidate) => {
    const arrangement = lineupBuilderBuildArrangement(candidate.slots || candidate.positions, sourceRoster);
    const positionWeight = (Number(lineupBuilderTeamSize) * 5) + 1;
    return {
      ...candidate,
      arrangement,
      score: (arrangement.positionMatches * positionWeight) + arrangement.skillTotal
    };
  }).filter((candidate) => candidate.arrangement.starters.length);
  if (!rankedPlans.length) {
    showToast("ไม่มีแผนที่ใช้กับจำนวนผู้เล่นนี้");
    return false;
  }
  rankedPlans.sort((a, b) => b.score - a.score);
  const selected = rankedPlans[0];
  if (selected.type === "custom") {
    lineupBuilderFormation = LINEUP_CUSTOM_FORMATION;
    lineupBuilderCustomLines = [...selected.lines];
    lineupBuilderCustomPositions = [...selected.positions];
    lineupBuilderCustomFormationId = selected.id;
    lineupBuilderCustomFormationName = selected.label;
  } else {
    lineupBuilderFormation = selected.formation;
    lineupBuilderCustomFormationId = "";
    lineupBuilderCustomFormationName = "";
  }
  lineupBuilderStarters = selected.arrangement.starters;
  lineupBuilderSubstitutes = selected.arrangement.substitutes;
  lineupBuilderPickMode = "starter";
  lineupBuilderTargetSlot = -1;
  lineupBuilderPlacementMode = false;
  lineupBuilderMovingPositionIndex = -1;
  renderPage();
  const starterCount = selected.arrangement.starters.filter(Boolean).length;
  const positionSummary = selected.arrangement.positionMatches
    ? `ตรงตำแหน่งได้ ${selected.arrangement.positionMatches} ช่อง`
    : "ไม่พบตำแหน่งนักเตะที่ตรงกัน · ใช้แผนมาตรฐานเป็นค่าเริ่มต้น";
  showToast(starterCount < selected.arrangement.starters.length
    ? `เลือกแผน ${selected.label} แล้ว · จัดได้ ${starterCount} จาก ${selected.arrangement.starters.length} ตำแหน่ง · ${positionSummary}`
    : `เลือกแผน ${selected.label} และจัดทีมอัตโนมัติแล้ว · ${positionSummary} · รายชื่อที่เหลือเป็นตัวสำรอง`);
  return true;
}

function renderLineupBuilder() {
  const { players, groups, sourceRoster } = lineupBuilderRoster();
  const assignedIds = new Set([...lineupBuilderStarters, ...lineupBuilderSubstitutes].filter(Boolean).map(String));
  const searchTerm = String(lineupBuilderSearch || "").trim().toLocaleLowerCase();
  const unassigned = sourceRoster.filter((player) => !assignedIds.has(String(player.id))
    && (!searchTerm || `${player.name || ""} ${player.nickname || ""} ${player.position || ""} ${player.group || ""}`.toLocaleLowerCase().includes(searchTerm)));
  const presetFormations = LINEUP_FORMATIONS_BY_SIZE[lineupBuilderTeamSize]
    || (lineupBuilderFormation === LINEUP_CUSTOM_FORMATION ? [] : LINEUP_FORMATIONS_BY_SIZE[11]);
  if (lineupBuilderFormation !== LINEUP_CUSTOM_FORMATION && !presetFormations.includes(lineupBuilderFormation)) lineupBuilderFormation = presetFormations[0];
  if (lineupBuilderFormation === LINEUP_CUSTOM_FORMATION) {
    if (lineupBuilderCustomLines.reduce((sum, count) => sum + Number(count || 0), 0) !== lineupBuilderTeamSize - 1) {
      lineupBuilderCustomLines = lineupBuilderDefaultCustomLines(lineupBuilderTeamSize);
    }
    lineupBuilderCustomPositions = lineupBuilderCustomPositionsForFormation(
      lineupBuilderTeamSize,
      lineupBuilderCustomLines,
      lineupBuilderCustomPositions
    );
  }
  const slots = lineupBuilderPositions(lineupBuilderTeamSize, lineupBuilderFormation);
  const formations = [...presetFormations, LINEUP_CUSTOM_FORMATION];
  const savedCustomFormations = (Array.isArray(data.preferences?.customLineupFormations)
    ? data.preferences.customLineupFormations
    : []).filter((item) => {
    if (!item || typeof item !== "object" || item.id === undefined || item.id === null) return false;
    const lines = Array.isArray(item.customFormationLines) ? item.customFormationLines.map(Number) : [];
    return Number(item.teamSize) === Number(lineupBuilderTeamSize)
      && lines.length > 0
      && lines.every((count) => Number.isInteger(count) && count > 0)
      && lines.reduce((sum, count) => sum + count, 0) === Number(lineupBuilderTeamSize) - 1;
  }).sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
  const starters = Array.from({ length: slots.length }, (_, index) => lineupBuilderStarters[index] || "");
  const starterCount = starters.filter(Boolean).length;
  const canEdit = canEditAcademy();
  const modeButtons = [["group", "จากรุ่น"], ["today", "มาซ้อมวันนี้"], ["manual", "เลือกเอง"]];
  const renderPlayerButton = (player, assignment = "") => {
    const id = String(player.id);
    return `<button type="button" class="lineup-roster-player" data-action="lineup-builder-player" data-player-id="${escapeHTML(id)}" aria-label="เพิ่ม ${escapeHTML(player.nickname || player.name || "นักเตะ")} เป็น${assignment === "sub" ? "ตัวสำรอง" : "ตัวจริง"}">
      ${renderPlayerAvatar(player, "lineup-roster-avatar")}<span><strong>${escapeHTML(player.nickname || player.name || "นักเตะ")}</strong><small>${escapeHTML([player.position || "ไม่ระบุตำแหน่ง", player.group || "ไม่ระบุรุ่น"].join(" · "))}</small></span><b aria-hidden="true">＋</b>
    </button>`;
  };
  const pitchSlots = slots.map((slot, index) => {
    const playerId = starters[index];
    const player = playerId ? data.players.find((item) => String(item.id) === String(playerId)) : null;
    const isTarget = lineupBuilderTargetSlot === index;
    return `<button type="button" class="lineup-pitch-slot movable ${player ? "occupied" : "empty"} ${isTarget ? "targeted" : ""} ${lineupBuilderPlacementMode && lineupBuilderMovingPositionIndex === index ? "move-selected" : ""}" data-lineup-position-index="${index}" style="--slot-x:${slot.x}%;--slot-y:${slot.y}%" ${player
      ? `data-action="lineup-builder-remove" data-player-id="${escapeHTML(playerId)}" aria-label="นำ ${escapeHTML(player.nickname || player.name || "นักเตะ")} ออกจากตำแหน่ง ${slot.role}${lineupBuilderFormation === LINEUP_CUSTOM_FORMATION ? " · ลากเพื่อขยับ" : ""}"`
      : `data-action="lineup-builder-option" data-lineup-slot="${index}" aria-label="เลือกตำแหน่ง ${slot.role}${lineupBuilderFormation === LINEUP_CUSTOM_FORMATION ? " · ลากเพื่อขยับ" : ""}"`}>
      ${player ? renderPlayerAvatar(player, "lineup-pitch-avatar") : `<span class="lineup-slot-add" aria-hidden="true">＋</span>`}
      <strong>${slot.role}</strong>
      ${player ? `<span class="lineup-pitch-name" title="${escapeHTML(player.nickname || player.name || "นักเตะ")}">${escapeHTML(player.nickname || player.name || "นักเตะ")}</span>` : ""}
    </button>`;
  }).join("");
  const substitutePlayers = lineupBuilderSubstitutes.map((playerId) => data.players.find((player) => String(player.id) === String(playerId))).filter(Boolean);
  return `<section class="panel lineup-builder" aria-labelledby="lineup-builder-title" aria-busy="${lineupBuilderSaving}">
    <header class="lineup-builder-heading"><div><span class="lineups-section-kicker">MATCHDAY · LINEUP BUILDER</span><h2 id="lineup-builder-title">จัดตัวจริงและตัวสำรอง</h2><p>เลือกรุ่นและฟอร์เมชัน จากนั้นแตะนักเตะเพื่อวางลงสนาม</p></div><span class="lineup-builder-count">${starterCount}/${lineupBuilderTeamSize} ตัวจริง</span></header>
    <div class="lineup-print-meta"><strong>${escapeHTML(lineupBuilderName || "แผนตัวจริง")}</strong><span>${escapeHTML([lineupBuilderGroup || "ทุกกลุ่ม", `${lineupBuilderTeamSize} คน`, lineupBuilderCustomFormationLabel(), formatDate(todayISO())].join(" · "))}</span></div>
    <div class="lineup-builder-settings">
      <div class="lineup-builder-source-tabs" role="group" aria-label="แหล่งรายชื่อนักเตะ">${modeButtons.map(([mode, label]) => `<button type="button" class="${lineupBuilderMode === mode ? "active" : ""}" data-action="lineup-builder-option" data-lineup-source="${mode}" aria-pressed="${lineupBuilderMode === mode}">${label}</button>`).join("")}</div>
      <div class="lineup-builder-option-block"><strong>เลือกรุ่น <small>(ไม่เลือก = ทุกกลุ่ม)</small></strong><div class="lineup-builder-chips"><button type="button" class="${lineupBuilderGroup ? "" : "active"}" data-action="lineup-builder-option" data-lineup-group="" aria-pressed="${!lineupBuilderGroup}">ทุกกลุ่ม</button>${groups.map((group) => `<button type="button" class="${lineupBuilderGroup === group ? "active" : ""}" data-action="lineup-builder-option" data-lineup-group="${escapeHTML(group)}" aria-pressed="${lineupBuilderGroup === group}">${escapeHTML(group)}</button>`).join("") || `<span class="lineup-builder-hint">ยังไม่มีรุ่นที่มีนักเตะกำลังฝึก</span>`}</div></div>
      <div class="lineup-builder-option-block"><strong>จำนวนผู้เล่นตัวจริง</strong><div class="lineup-builder-chips lineup-size-options">${[5, 6, 7, 8, 9, 11].map((size) => `<button type="button" class="${lineupBuilderTeamSize === size ? "active" : ""}" data-action="lineup-builder-option" data-lineup-size="${size}" aria-pressed="${lineupBuilderTeamSize === size}">${size}</button>`).join("")}</div></div>
      <div class="lineup-builder-option-block"><strong>ฟอร์เมชัน (${lineupBuilderTeamSize} คน)</strong><div class="lineup-builder-chips lineup-formation-options">${formations.map((formation) => `<button type="button" class="${lineupBuilderFormation === formation ? "active" : ""}" data-action="lineup-builder-option" data-lineup-formation="${formation}" aria-pressed="${lineupBuilderFormation === formation}">${formation}</button>`).join("")}</div><div class="lineup-formation-auto"><button type="button" class="button button-secondary" data-action="lineup-builder-auto-plan" ${!canEdit || lineupBuilderSaving || !sourceRoster.length ? "disabled" : ""}>เลือกแผนและจัดทีมอัตโนมัติ</button><small>เลือกฟอร์เมชันจากตำแหน่งและคะแนนทักษะของทีม</small></div>${savedCustomFormations.length ? `<div class="lineup-saved-custom-formations"><strong>รูปแบบที่บันทึกไว้</strong><div class="lineup-builder-chips">${savedCustomFormations.map((item) => {
        const formationName = String(item.name || "ฟอร์เมชัน");
        const lineLabel = item.customFormationLines.join("-");
        const selected = String(item.id) === String(lineupBuilderCustomFormationId);
        return `<button type="button" class="lineup-custom-formation-chip ${selected ? "active" : ""}" data-action="lineup-builder-formation-load" data-formation-id="${escapeHTML(item.id)}" aria-pressed="${selected}" title="${escapeHTML(`${formationName} · ${lineLabel}`)}"><span>${escapeHTML(formationName)}</span><small>${escapeHTML(lineLabel)}</small></button>`;
      }).join("")}</div></div>` : ""}${lineupBuilderFormation === LINEUP_CUSTOM_FORMATION ? `<div class="lineup-custom-line-editor"><div class="lineup-custom-line-heading"><strong>กำหนดจำนวนผู้เล่นในแต่ละแนว</strong><small>รวม ${lineupBuilderTeamSize - 1} คน ไม่รวมผู้รักษาประตู</small></div><div class="lineup-custom-lines">${lineupBuilderCustomLines.map((count, index) => {
        const canIncrease = lineupBuilderCustomLines.some((otherCount, otherIndex) => otherIndex !== index && otherCount > 1);
        const canDecrease = count > 1 && lineupBuilderCustomLines.length > 1;
        return `<div class="lineup-custom-line"><span><strong>${lineupBuilderCustomLineLabel(index)}</strong><small>ผู้เล่นในแนวนี้</small></span><div class="lineup-custom-line-controls"><button type="button" data-action="lineup-builder-line-change" data-line-index="${index}" data-line-delta="-1" aria-label="ลดจำนวนใน${lineupBuilderCustomLineLabel(index)}" ${canDecrease ? "" : "disabled"}>−</button><b>${count}</b><button type="button" data-action="lineup-builder-line-change" data-line-index="${index}" data-line-delta="1" aria-label="เพิ่มจำนวนใน${lineupBuilderCustomLineLabel(index)}" ${canIncrease ? "" : "disabled"}>＋</button><button type="button" class="lineup-custom-line-remove" data-action="lineup-builder-line-remove" data-line-index="${index}" aria-label="ลบ${lineupBuilderCustomLineLabel(index)}" ${lineupBuilderCustomLines.length > 1 ? "" : "disabled"}>×</button></div></div>`;
      }).join("")}</div><button type="button" class="lineup-custom-line-add" data-action="lineup-builder-line-add" ${canAddLineupBuilderFormationLine() ? "" : "disabled"}>＋ เพิ่มแนว</button><p class="lineup-custom-line-summary">รูปแบบการยืน: <strong>${lineupBuilderCustomFormationLabel()}</strong> · ผู้รักษาประตู 1 คน</p><div class="lineup-custom-formation-save"><label><span>ชื่อรูปแบบ</span><input id="lineup-custom-formation-name" type="text" maxlength="60" value="${escapeHTML(lineupBuilderCustomFormationName)}" placeholder="เช่น 3-4-3 เน้นเกมรุก"></label><button type="button" class="button button-primary" data-action="lineup-builder-formation-save" ${!canEdit || lineupBuilderFormationSaving ? "disabled" : ""}>${lineupBuilderFormationSaving ? "กำลังบันทึก..." : lineupBuilderCustomFormationId ? "อัปเดตรูปแบบ" : "บันทึกรูปแบบ"}</button></div></div>` : ""}</div>
    </div>
    <div class="lineup-builder-auto-arrange"><div><strong>จัดตัวจริงและตัวสำรองอัตโนมัติ</strong><small>พิจารณาตำแหน่งประจำตัวก่อน แล้วใช้คะแนนทักษะช่วยจัดลำดับ</small></div><button type="button" class="button button-secondary" data-action="lineup-builder-auto-arrange" ${!canEdit || lineupBuilderSaving || !sourceRoster.length ? "disabled" : ""}>จัดตำแหน่งอัตโนมัติ</button></div>
    <div class="lineup-builder-selection-mode" role="group" aria-label="เลือกตำแหน่งที่จะเติม"><span>เพิ่มนักเตะเป็น</span><button type="button" class="${lineupBuilderPickMode === "starter" ? "active" : ""}" data-action="lineup-builder-option" data-lineup-pick-mode="starter" aria-pressed="${lineupBuilderPickMode === "starter"}">ตัวจริง</button><button type="button" class="${lineupBuilderPickMode === "sub" ? "active" : ""}" data-action="lineup-builder-option" data-lineup-pick-mode="sub" aria-pressed="${lineupBuilderPickMode === "sub"}">ตัวสำรอง</button></div>
    ${lineupBuilderFormation === LINEUP_CUSTOM_FORMATION ? `<div class="lineup-custom-position-tools"><button type="button" class="button ${lineupBuilderPlacementMode ? "button-primary active" : "button-secondary"}" data-action="lineup-builder-position-mode" aria-pressed="${lineupBuilderPlacementMode}">${lineupBuilderPlacementMode ? "ปิดโหมดวางตำแหน่ง" : "กำหนดตำแหน่งด้วยการแตะ"}</button><span>${lineupBuilderPlacementMode ? lineupBuilderMovingPositionIndex >= 0 ? `เลือกตำแหน่ง ${lineupBuilderMovingPositionIndex + 1} แล้วแตะจุดใหม่บนสนาม` : "แตะจุดผู้เล่นที่ต้องการย้ายก่อน" : "ลากหมุดผู้เล่น หรือใช้โหมดแตะเพื่อกำหนดจุด"}</span></div>` : ""}
    <div class="lineup-builder-pitch-wrap"><div class="lineup-builder-pitch ${lineupBuilderFormation === LINEUP_CUSTOM_FORMATION ? "custom-layout" : ""} ${lineupBuilderPlacementMode ? "position-placement" : ""}" id="lineup-builder-pitch" aria-label="สนามฟุตบอล แสดงตำแหน่งตัวจริง"><span class="lineup-pitch-marking lineup-pitch-center"></span><span class="lineup-pitch-marking lineup-pitch-goal lineup-pitch-goal-top"></span><span class="lineup-pitch-marking lineup-pitch-goal lineup-pitch-goal-bottom"></span>${pitchSlots}</div></div>    <p class="lineup-custom-instruction">${canEdit ? "จับลากหมุดบนสนามเพื่อเปลี่ยนตำแหน่ง · ฟอร์เมชันมาตรฐานจะเปลี่ยนเป็นกำหนดเองให้อัตโนมัติ" : "บัญชีนี้ดูตำแหน่งได้ แต่ไม่มีสิทธิ์ลากเปลี่ยนตำแหน่ง"}</p>
    <section class="lineup-builder-bench"><header><div><h3>ตัวสำรอง <span>${substitutePlayers.length}</span></h3><p>แตะนักเตะเพื่อเอาออกจากรายชื่อสำรอง</p></div><button type="button" class="button button-secondary button-small" data-action="lineup-builder-substitute-picker" ${!canEdit || lineupBuilderSaving ? "disabled" : ""}>＋ เลือกตัวสำรอง</button></header>
      ${substitutePlayers.length ? `<div class="lineup-bench-list">${substitutePlayers.map((player) => `<button type="button" class="lineup-bench-player" data-action="lineup-builder-remove" data-player-id="${escapeHTML(player.id)}" aria-label="นำ ${escapeHTML(player.nickname || player.name || "นักเตะ")} ออกจากตัวสำรอง">${renderPlayerAvatar(player, "lineup-bench-avatar")}<span>${escapeHTML(player.nickname || player.name || "นักเตะ")}</span><b aria-hidden="true">×</b></button>`).join("")}</div>` : `<p class="lineup-builder-empty">ยังไม่มีตัวสำรอง · กด “เลือกตัวสำรอง” เพื่อเพิ่มรายชื่อ</p>`}
    </section>
    <details class="lineup-builder-roster"><summary>รายชื่อนักเตะที่เลือกได้ <span>${unassigned.length}</span></summary><p>${lineupBuilderMode === "today" ? "แสดงเฉพาะนักเตะที่เช็คชื่อมา/สายวันนี้" : "แตะนักเตะเพื่อเพิ่มลงตำแหน่งที่เลือกหรือเป็นตัวสำรอง"}</p>
      <label class="lineup-roster-search"><span class="sr-only">ค้นหานักเตะในรายชื่อ</span><input id="lineup-player-search" type="search" value="${escapeHTML(lineupBuilderSearch)}" placeholder="ค้นหาชื่อ ตำแหน่ง หรือรุ่น" aria-label="ค้นหานักเตะในรายชื่อ"></label>
      ${unassigned.length ? `<div class="lineup-roster-list">${unassigned.map((player) => renderPlayerButton(player, lineupBuilderPickMode === "sub" ? "sub" : "starter")).join("")}</div>` : `<div class="lineup-builder-empty">${searchTerm ? "ไม่พบนักเตะที่ตรงกับคำค้นหา" : players.length ? "ไม่มีนักเตะเหลือให้เลือกตามตัวกรองนี้" : "เพิ่มรายชื่อนักเตะที่กำลังฝึกก่อนเริ่มจัดทีม"}</div>`}
    </details>
    <div class="lineup-builder-match-actions"><label class="lineup-builder-match-name"><span>ชื่อทีม / คู่แข่งขัน <small>(ไม่บังคับ)</small></span><input id="lineup-builder-match-name" maxlength="150" value="${escapeHTML(lineupBuilderName)}" placeholder="เช่น ทีมอะคาเดมี · นัดกระชับมิตร"></label>
      <div class="lineup-builder-action-grid"><button type="button" class="button button-primary" data-action="lineup-builder-save" ${!canEdit || starterCount !== lineupBuilderTeamSize || lineupBuilderSaving ? "disabled" : ""}>${lineupBuilderSaving ? "กำลังบันทึก..." : "บันทึกแผน"}</button><button type="button" class="button button-secondary" data-action="print">สร้างรายงาน / พิมพ์</button><button type="button" class="button button-dark" data-action="lineup-builder-share">ประกาศรายชื่อนักเตะ</button><button type="button" class="button button-dark lineup-matchday-button" data-page="matches">ไปหน้า Matchday</button></div>
      ${starterCount !== lineupBuilderTeamSize ? `<p class="lineup-builder-save-hint">จัดตัวจริงให้ครบ ${lineupBuilderTeamSize} คนก่อนบันทึก · ตอนนี้เลือกแล้ว ${starterCount} คน</p>` : `<p class="lineup-builder-save-hint ready">รายชื่อตัวจริงครบแล้ว · บันทึกหรือแชร์แผนได้</p>`}
    </div>
  </section>`;
}

function openLineupPlayerPicker(slotIndex) {
  if (lineupBuilderSaving) return;
  const slots = lineupBuilderPositions(lineupBuilderTeamSize, lineupBuilderFormation);
  const slot = Number(slotIndex);
  const starters = Array.from({ length: slots.length }, (_, index) => lineupBuilderStarters[index] || "");
  if (!Number.isInteger(slot) || slot < 0 || slot >= slots.length || starters[slot]) {
    showToast("ตำแหน่งนี้ไม่พร้อมให้เลือกนักเตะ");
    return;
  }
  lineupBuilderTargetSlot = slot;
  lineupBuilderPickMode = "starter";
  lineupPickerSearch = "";
  lineupPickerPositionFilter = "all";
  renderLineupPlayerPicker();
}

function openLineupSubstitutePicker() {
  if (lineupBuilderSaving) return;
  if (!canEditAcademy()) {
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return;
  }
  lineupBuilderTargetSlot = -1;
  lineupBuilderPickMode = "sub";
  lineupPickerSearch = "";
  lineupPickerPositionFilter = "all";
  renderLineupPlayerPicker();
}

function renderLineupPlayerPicker(focusSearch = true) {
  const slots = lineupBuilderPositions(lineupBuilderTeamSize, lineupBuilderFormation);
  const slot = Number(lineupBuilderTargetSlot);
  const isSubstitutePicker = lineupBuilderPickMode === "sub";
  const position = isSubstitutePicker ? null : slots[slot];
  if (!isSubstitutePicker && !position) {
    showToast("ไม่พบตำแหน่งที่ต้องการเลือก");
    return;
  }
  const searchTerm = String(lineupPickerSearch || "").trim().toLocaleLowerCase();
  const availablePlayers = lineupBuilderAvailablePlayers();
  const matchingPositionPlayers = isSubstitutePicker
    ? []
    : availablePlayers.filter((player) => lineupBuilderPlayerMatchesPosition(player, position.role));
  const positionFilteredPlayers = !isSubstitutePicker && lineupPickerPositionFilter === "matching"
    ? matchingPositionPlayers
    : availablePlayers;
  const noPositionMatches = !isSubstitutePicker && lineupPickerPositionFilter === "matching" && matchingPositionPlayers.length === 0;
  const players = positionFilteredPlayers.filter((player) =>
    !searchTerm || `${player.name || ""} ${player.nickname || ""} ${player.position || ""} ${player.group || ""}`.toLocaleLowerCase().includes(searchTerm));
  const positionFilterControls = isSubstitutePicker ? "" : `<div class="lineup-picker-position-filter" role="group" aria-label="กรองตามตำแหน่งนักเตะ"><span>ตำแหน่งนักเตะ</span><button type="button" class="${lineupPickerPositionFilter === "matching" ? "active" : ""}" data-action="lineup-builder-picker-position-filter" data-position-filter="matching" aria-pressed="${lineupPickerPositionFilter === "matching"}">ตรงกับ ${escapeHTML(position.role)} <b>${matchingPositionPlayers.length}</b></button><button type="button" class="${lineupPickerPositionFilter === "all" ? "active" : ""}" data-action="lineup-builder-picker-position-filter" data-position-filter="all" aria-pressed="${lineupPickerPositionFilter === "all"}">ทุกตำแหน่ง <b>${availablePlayers.length}</b></button></div>`;
  const form = getRecordDialogForm();
  const dialog = $("#record-dialog");
  form.id = "lineup-player-picker-form";
  form.dataset.lineupSlot = isSubstitutePicker ? "" : String(slot);
  form.dataset.lineupPickMode = isSubstitutePicker ? "sub" : "starter";
  form.dataset.saving = "";
  $("#dialog-eyebrow").textContent = isSubstitutePicker ? "เพิ่มรายชื่อตัวสำรอง" : "เลือกนักเตะลงสนาม";
  $("#dialog-title").textContent = isSubstitutePicker ? "เลือกตัวสำรอง" : `เลือกผู้เล่นตำแหน่ง ${position.role}`;
  $("#dialog-description").textContent = isSubstitutePicker
    ? `${lineupBuilderGroup || "ทุกกลุ่ม"} · เลือกเพิ่มได้หลายคน`
    : `${lineupBuilderGroup || "ทุกกลุ่ม"} · ฟอร์เมชัน ${lineupBuilderCustomFormationLabel()} · เลือกได้ 1 คน`;
  form.innerHTML = `<label class="lineup-picker-search"><span class="sr-only">ค้นหานักเตะ</span><input id="lineup-player-picker-search" type="search" value="${escapeHTML(lineupPickerSearch)}" placeholder="ค้นหาชื่อ ตำแหน่ง หรือรุ่น" aria-label="ค้นหานักเตะ"></label>${positionFilterControls}
    ${players.length ? `<div class="lineup-picker-list" role="list">${players.map((player) => `<button type="button" class="lineup-picker-player" role="listitem" data-action="lineup-builder-picker-select" data-player-id="${escapeHTML(player.id)}">
      ${renderPlayerAvatar(player, "lineup-picker-avatar")}<span><strong>${escapeHTML(player.nickname || player.name || "นักเตะ")}</strong><small>${escapeHTML([player.position || "ไม่ระบุตำแหน่ง", player.group || "ไม่ระบุรุ่น"].join(" · "))}</small></span><b aria-hidden="true">เลือก</b>
    </button>`).join("")}</div>` : `<div class="lineup-picker-empty">${searchTerm ? "ไม่พบนักเตะที่ตรงกับคำค้นหา" : noPositionMatches ? `ไม่มีนักเตะที่ระบุตำแหน่งตรงกับ ${escapeHTML(position.role)} · เลือก “ทุกตำแหน่ง” เพื่อดูรายชื่อทั้งหมด` : lineupBuilderMode === "today" ? "ไม่มีนักเตะที่มา/สายวันนี้และยังไม่ได้จัดลงแผน" : "ไม่มีนักเตะที่ยังไม่ได้จัดลงแผน"}</div>`}
    <div class="form-actions"><button type="button" class="button button-secondary" data-action="${isSubstitutePicker ? "lineup-builder-picker-done" : "close-dialog"}">${isSubstitutePicker ? "เสร็จสิ้น" : "ยกเลิก"}</button></div>`;
  dialog.classList.add("lineup-player-picker-dialog");
  if (!dialog.open) dialog.showModal();
  if (focusSearch) $("#lineup-player-picker-search")?.focus();
}

function selectLineupBuilderPlayerAtSlot(playerId) {
  if (lineupBuilderSaving) return;
  const form = $("#lineup-player-picker-form");
  const playerIdString = String(playerId || "");
  if (form?.dataset.lineupPickMode === "sub") {
    if (!lineupBuilderAvailablePlayers().some((player) => String(player.id) === playerIdString)) {
      showToast("นักเตะคนนี้ถูกเลือกแล้วหรือไม่อยู่ในตัวกรอง");
      renderLineupPlayerPicker();
      return;
    }
    lineupBuilderSubstitutes = [...lineupBuilderSubstitutes, playerIdString];
    renderPage();
    renderLineupPlayerPicker();
    return;
  }
  const slot = Number(form?.dataset.lineupSlot);
  const slots = lineupBuilderPositions(lineupBuilderTeamSize, lineupBuilderFormation);
  if (!form || !Number.isInteger(slot) || slot < 0 || slot >= slots.length) {
    showToast("ตำแหน่งนี้ไม่พร้อมให้เลือกนักเตะ");
    return;
  }
  if (!lineupBuilderAvailablePlayers().some((player) => String(player.id) === playerIdString)) {
    showToast("นักเตะคนนี้ถูกเลือกแล้วหรือไม่อยู่ในตัวกรอง");
    renderLineupPlayerPicker();
    return;
  }
  const starters = Array.from({ length: slots.length }, (_, index) => lineupBuilderStarters[index] || "");
  if (starters[slot]) {
    showToast("ตำแหน่งนี้มีนักเตะแล้ว");
    return;
  }
  starters[slot] = playerIdString;
  lineupBuilderStarters = starters;
  lineupBuilderTargetSlot = -1;
  lineupPickerSearch = "";
  $("#record-dialog").close();
  renderPage();
}

function renderLineups() {
  const lineups = [...data.lineups].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return `<div class="lineups-page">
    <header class="lineups-page-heading"><div><span class="lineups-section-kicker">MATCHDAY · ACADEMY</span><h1>จัดตัวจริง · ตัวสำรอง</h1><p>วางแผนการแข่งขันบนสนามจริงและบันทึกรายชื่อไว้ใช้ภายหลัง</p></div><button type="button" class="button button-secondary" data-page="tactics">กระดานแทคติก <span aria-hidden="true">→</span></button></header>
    ${renderLineupBuilder()}
    <section class="panel lineups-history-panel"><div class="panel-heading"><div><span class="lineups-section-kicker">SAVED LINEUPS</span><h3>ไลน์อัพที่บันทึกไว้ (${lineups.length})</h3><p>โหลดแผนกลับมาใช้ แก้ไขรายละเอียด หรือจัดการรายชื่อ</p></div></div>
      ${lineups.length ? `<div class="lineup-saved-list">${lineups.map((lineup) => {
        const starters = lineupNames(lineup.starters);
        const substitutes = lineupNames(lineup.substitutes);
        return `<article class="lineup-saved-card"><div class="lineup-saved-card-heading"><div><strong>${escapeHTML(lineup.matchName || "ไลน์อัพ")}</strong><small>${escapeHTML([lineup.formation || "ไม่ระบุฟอร์เมชัน", lineup.teamSize || "", lineup.group || "ทุกกลุ่ม", formatDate(lineup.date)].filter(Boolean).join(" · "))}</small></div><div class="lineup-saved-actions"><button type="button" class="button button-primary button-small" data-action="lineup-builder-load" data-lineup-id="${escapeHTML(lineup.id)}">โหลด</button><button type="button" class="table-action" data-edit-id="${escapeHTML(lineup.id)}" data-edit-route="lineups" aria-label="แก้ไข ${escapeHTML(lineup.matchName || "ไลน์อัพ")}">✎</button><button type="button" class="table-action delete" data-delete-id="${escapeHTML(lineup.id)}" data-delete-route="lineups" aria-label="ลบ ${escapeHTML(lineup.matchName || "ไลน์อัพ")}">×</button></div></div>
          <details class="lineup-saved-roster-details"><summary aria-label="ดูรายชื่อตัวจริงและตัวสำรอง"><span>ตัวจริง <b>${starters.length}</b></span><span>ตัวสำรอง <b>${substitutes.length}</b></span><span class="lineup-saved-roster-toggle">ดูรายชื่อ <span aria-hidden="true">⌄</span></span></summary><div class="lineup-saved-rosters"><span><strong>ตัวจริง</strong>${escapeHTML(starters.join(" · ") || "ยังไม่มีรายชื่อ")}</span><span><strong>ตัวสำรอง</strong>${escapeHTML(substitutes.join(" · ") || "ยังไม่มีรายชื่อ")}</span></div></details>
          <div class="lineup-saved-footer"><button type="button" class="button button-secondary button-small" data-action="edit-lineup-stats" data-lineup-id="${escapeHTML(lineup.id)}">บันทึกสถิติ</button><button type="button" class="button button-secondary button-small" data-action="share-lineup" data-lineup-id="${escapeHTML(lineup.id)}">แชร์รายชื่อ</button></div>
        </article>`;
      }).join("")}</div>` : `<div class="lineup-first-plan"><span class="lineup-first-plan-icon" aria-hidden="true">♟</span><h3>ยังไม่มีไลน์อัพที่บันทึก</h3><p>เลือกนักเตะและฟอร์เมชันให้ครบ แล้วบันทึกแผนไว้ใช้ก่อนการแข่งขัน</p></div>`}
    </section>
  </div>`;
}

function toggleLineupBuilderPlayer(playerId) {
  const id = String(playerId || "");
  if (!data.players.some((player) => String(player.id) === id)) {
    showToast("ไม่พบนักเตะที่เลือก");
    return;
  }
  if (lineupBuilderStarters.includes(id) || lineupBuilderSubstitutes.includes(id)) {
    showToast("นักเตะคนนี้อยู่ในแผนแล้ว · นำออกจากสนามหรือตัวสำรองก่อนเปลี่ยนตำแหน่ง");
    return;
  }
  if (lineupBuilderPickMode === "sub") {
    lineupBuilderSubstitutes.push(id);
  } else {
    const slotCount = lineupBuilderPositions(lineupBuilderTeamSize, lineupBuilderFormation).length;
    const starters = Array.from({ length: slotCount }, (_, index) => lineupBuilderStarters[index] || "");
    let slot = lineupBuilderTargetSlot;
    if (slot < 0 || slot >= slotCount || starters[slot]) slot = starters.findIndex((entry) => !entry);
    if (slot < 0) {
      showToast("ตำแหน่งตัวจริงเต็มแล้ว · เลือกตัวสำรองหรือนำผู้เล่นออกก่อน");
      return;
    }
    starters[slot] = id;
    lineupBuilderStarters = starters;
    lineupBuilderTargetSlot = -1;
  }
  renderPage();
}

function removeLineupBuilderPlayer(playerId) {
  const id = String(playerId || "");
  lineupBuilderStarters = lineupBuilderStarters.map((entry) => String(entry) === id ? "" : entry);
  lineupBuilderSubstitutes = lineupBuilderSubstitutes.filter((entry) => String(entry) !== id);
  if (lineupBuilderTargetSlot >= lineupBuilderStarters.length) lineupBuilderTargetSlot = -1;
  renderPage();
}

function loadLineupBuilder(lineupId) {
  const lineup = data.lineups.find((item) => String(item.id) === String(lineupId));
  if (!lineup) {
    showToast("ไม่พบไลน์อัพที่ต้องการโหลด");
    return;
  }
  const storedSize = Number(String(lineup.teamSize || "").match(/\d+/)?.[0] || 0);
  const formation = String(lineup.formation || "");
  const isCustomFormation = Boolean(lineup.customFormation)
    || formation === LINEUP_CUSTOM_FORMATION || formation === "custom";
  const formationSize = formation.split("-").map(Number).reduce((sum, count) => sum + (Number.isFinite(count) ? count : 0), 1);
  const requestedSize = isCustomFormation
    ? Number.isInteger(storedSize) && storedSize >= 2 && storedSize <= 30 ? storedSize : 11
    : [5, 6, 7, 8, 9, 11].includes(storedSize)
      ? storedSize
      : [5, 6, 7, 8, 9, 11].includes(formationSize) ? formationSize : 11;
  const formations = LINEUP_FORMATIONS_BY_SIZE[requestedSize] || LINEUP_FORMATIONS_BY_SIZE[11];
  lineupBuilderTeamSize = requestedSize;
  lineupBuilderFormation = isCustomFormation ? LINEUP_CUSTOM_FORMATION : formations.includes(formation) ? formation : formations[0];
  if (isCustomFormation) {
    const savedLines = Array.isArray(lineup.customFormationLines)
      ? lineup.customFormationLines.map(Number)
      : formation.split("-").map(Number);
    const hasValidSavedLines = savedLines.length > 0
      && savedLines.every((count) => Number.isInteger(count) && count > 0)
      && savedLines.reduce((sum, count) => sum + count, 0) === requestedSize - 1;
    lineupBuilderCustomLines = hasValidSavedLines
      ? savedLines
      : lineupBuilderDefaultCustomLines(requestedSize, LINEUP_FORMATIONS_BY_SIZE[requestedSize]?.[0]);
    lineupBuilderCustomPositions = lineupBuilderCustomPositionsForFormation(
      requestedSize,
      lineupBuilderCustomLines,
      lineup.customPositions
    );
  }
  const slotCount = lineupBuilderPositions(lineupBuilderTeamSize, lineupBuilderFormation).length;
  const playerIds = [...new Set(lineupBuilderPlayerIds(lineup.starters))];
  lineupBuilderStarters = Array(slotCount).fill("");
  playerIds.slice(0, slotCount).forEach((playerId, index) => { lineupBuilderStarters[index] = playerId; });
  lineupBuilderSubstitutes = [...new Set([
    ...lineupBuilderPlayerIds(lineup.substitutes),
    ...playerIds.slice(slotCount)
  ])].filter((playerId) => !lineupBuilderStarters.includes(playerId));
  lineupBuilderGroup = String(lineup.group || "");
  lineupBuilderMode = "manual";
  lineupBuilderName = String(lineup.matchName || "");
  lineupBuilderPickMode = "starter";
  lineupBuilderTargetSlot = -1;
  lineupBuilderPlacementMode = false;
  lineupBuilderMovingPositionIndex = -1;
  lineupBuilderCustomFormationId = "";
  lineupBuilderCustomFormationName = "";
  renderPage();
  $("#lineup-builder-title")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function saveLineupBuilder() {
  if (!canEditAcademy()) {
    showToast("บัญชีนี้มีสิทธิ์อ่านข้อมูลเท่านั้น");
    return false;
  }
  if (lineupBuilderSaving) return false;
  const slots = lineupBuilderPositions(lineupBuilderTeamSize, lineupBuilderFormation);
  const starters = Array.from({ length: slots.length }, (_, index) => lineupBuilderStarters[index] || "").filter(Boolean);
  if (starters.length !== lineupBuilderTeamSize) {
    showToast(`เลือกตัวจริงให้ครบ ${lineupBuilderTeamSize} คนก่อนบันทึก`);
    return false;
  }
  const substitutes = [...new Set(lineupBuilderSubstitutes.map(String))];
  const assignedIds = [...starters, ...substitutes];
  if (new Set(assignedIds).size !== assignedIds.length) {
    showToast("มีนักเตะซ้ำในตัวจริงหรือตัวสำรอง · ตรวจสอบรายชื่อก่อนบันทึก");
    return false;
  }
  const validPlayerIds = new Set(data.players.map((player) => String(player.id)));
  if (assignedIds.some((playerId) => !validPlayerIds.has(String(playerId)))) {
    showToast("มีนักเตะที่ไม่อยู่ในทะเบียนแล้ว · จัดรายชื่อใหม่ก่อนบันทึก");
    return false;
  }
  if (lineupBuilderGroup && assignedIds.some((playerId) =>
    data.players.find((player) => String(player.id) === String(playerId))?.group !== lineupBuilderGroup)) {
    showToast("รายชื่อมีนักเตะต่างรุ่น · เลือก “ทุกกลุ่ม” หากต้องการจัดทีมรวมรุ่น");
    return false;
  }
  const matchName = String($("#lineup-builder-match-name")?.value || lineupBuilderName || "").trim();
  const record = {
    id: createId(),
    date: todayISO(),
    matchName: matchName || `ไลน์อัพ ${lineupBuilderGroup || "ทุกกลุ่ม"}`,
    group: lineupBuilderGroup,
    teamSize: `${lineupBuilderTeamSize} คน`,
    formation: lineupBuilderCustomFormationLabel(),
    starters,
    starterPositions: slots.map(({ role, x, y }) => ({ role, x, y })),
    substitutes,
    ...(lineupBuilderFormation === LINEUP_CUSTOM_FORMATION
      ? {
        customFormation: true,
        customFormationLines: [...lineupBuilderCustomLines],
        customPositions: lineupBuilderPositions(lineupBuilderTeamSize, lineupBuilderFormation)
          .map(({ role, x, y }) => ({ role, x, y }))
      }
      : {})
  };
  data.lineups.unshift(record);
  lineupBuilderSaving = true;
  renderPage();
  try {
    const saved = await saveData("บันทึกแผนตัวจริงและตัวสำรองแล้ว");
    if (!saved) {
      data.lineups = data.lineups.filter((lineup) => String(lineup.id) !== String(record.id));
      return false;
    }
    lineupBuilderName = "";
    lineupBuilderSearch = "";
    lineupBuilderStarters = [];
    lineupBuilderSubstitutes = [];
    lineupBuilderTargetSlot = -1;
    lineupBuilderPickMode = "starter";
    return true;
  } catch (error) {
    data.lineups = data.lineups.filter((lineup) => String(lineup.id) !== String(record.id));
    console.error("Could not save the lineup.", error);
    showToast(error.message || "บันทึกไลน์อัพไม่สำเร็จ");
    return false;
  } finally {
    lineupBuilderSaving = false;
    renderPage();
  }
}

function shareLineupBuilder() {
  const starters = lineupBuilderStarters.filter(Boolean).map((id) => {
    const player = data.players.find((item) => String(item.id) === String(id));
    return player?.nickname || player?.name || "";
  }).filter(Boolean);
  const substitutes = lineupBuilderSubstitutes.map((id) => {
    const player = data.players.find((item) => String(item.id) === String(id));
    return player?.nickname || player?.name || "";
  }).filter(Boolean);
  if (starters.length !== lineupBuilderTeamSize) {
    showToast(`จัดตัวจริงให้ครบ ${lineupBuilderTeamSize} คนก่อนประกาศรายชื่อ`);
    return;
  }
  shareToLine([
    `${lineupBuilderName || "รายชื่อนักเตะ"} · ${data.academy.name || "อคาเดมี"}`,
    `${lineupBuilderGroup || "ทุกกลุ่ม"} · ${lineupBuilderCustomFormationLabel()} · ${formatDate(todayISO())}`,
    `ตัวจริง: ${starters.join(", ")}`,
    `ตัวสำรอง: ${substitutes.join(", ") || "—"}`
  ].join("\n"));
}

function openLineupStatsDialog(lineupId) {
  const lineup = data.lineups.find((item) => item.id === lineupId);
  if (!lineup) {
    showToast("ไม่พบไลน์อัพนี้");
    return;
  }
  const playerIds = [...new Set([...lineupBuilderPlayerIds(lineup.starters), ...lineupBuilderPlayerIds(lineup.substitutes)])];
  if (!playerIds.length) {
    showToast("เพิ่มรายชื่อนักเตะในไลน์อัพก่อนบันทึกสถิติ");
    return;
  }
  selectedLineupStatsId = lineupId;
  const statsByPlayer = new Map((lineup.playerStats || []).map((item) => [String(item.playerId), item]));
  const form = getRecordDialogForm();
  form.id = "lineup-stats-form";
  form.dataset.lineupId = lineupId;
  form.dataset.saving = "";
  $("#dialog-eyebrow").textContent = "บันทึกผลงาน";
  $("#dialog-title").textContent = "สถิติรายนักเตะ";
  $("#dialog-description").textContent = `${lineup.matchName || "แมตช์"} · กรอกเฉพาะข้อมูลที่ต้องการติดตาม`;
  form.innerHTML = `<div class="table-wrap field-span"><table><thead><tr><th>นักเตะ</th><th>นาที</th><th>ประตู</th><th>แอสซิสต์</th><th>ใบ</th><th>เรตติ้ง / 10</th></tr></thead><tbody>
    ${playerIds.map((playerId) => {
      const stats = statsByPlayer.get(playerId) || {};
      const player = data.players.find((item) => String(item.id) === playerId);
      return `<tr><td>${escapeHTML(player?.nickname || player?.name || "นักเตะ")}</td>
        <td><input name="minutes-${escapeHTML(playerId)}" type="number" min="0" max="120" step="1" value="${escapeHTML(stats.minutes ?? "")}" aria-label="นาทีลงสนาม"></td>
        <td><input name="goals-${escapeHTML(playerId)}" type="number" min="0" max="20" step="1" value="${escapeHTML(stats.goals ?? 0)}" aria-label="ประตู"></td>
        <td><input name="assists-${escapeHTML(playerId)}" type="number" min="0" max="20" step="1" value="${escapeHTML(stats.assists ?? 0)}" aria-label="แอสซิสต์"></td>
        <td><select name="cards-${escapeHTML(playerId)}" aria-label="ใบ"><option value="">—</option><option value="เหลือง" ${stats.cards==="เหลือง"?"selected":""}>เหลือง</option><option value="แดง" ${stats.cards==="แดง"?"selected":""}>แดง</option></select></td>
        <td><input name="rating-${escapeHTML(playerId)}" type="number" min="1" max="10" step="0.5" value="${escapeHTML(stats.rating ?? "")}" aria-label="เรตติ้งจาก 10"></td></tr>`;
    }).join("")}
    </tbody></table></div>
    <div class="form-actions"><button type="button" class="button button-secondary" data-close-dialog>ยกเลิก</button><button type="submit" class="button button-primary">บันทึกสถิติ</button></div>`;
  $("#record-dialog").showModal();
}

async function submitLineupStats(form) {
  if (form.dataset.saving === "true") return;
  const lineup = data.lineups.find((item) => item.id === form.dataset.lineupId);
  if (!lineup) {
    showToast("ไม่พบไลน์อัพนี้");
    return;
  }
  const values = new FormData(form);
  const playerIds = [...new Set([...lineupBuilderPlayerIds(lineup.starters), ...lineupBuilderPlayerIds(lineup.substitutes)])];
  const previousStats = lineup.playerStats;
  const nextStats = playerIds.map((playerId) => {
    const value = (key) => String(values.get(`${key}-${playerId}`) || "").trim();
    return {
      playerId,
      minutes: value("minutes") === "" ? "" : Number(value("minutes")),
      goals: Number(value("goals") || 0),
      assists: Number(value("assists") || 0),
      cards: value("cards"),
      rating: value("rating") === "" ? "" : Number(value("rating"))
    };
  });
  const submitButton = form.querySelector('button[type="submit"]');
  form.dataset.saving = "true";
  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "กำลังบันทึก...";
  }
  lineup.playerStats = nextStats;
  try {
    const saved = await saveData("บันทึกสถิติรายนักเตะแล้ว");
    if (!saved) {
      lineup.playerStats = previousStats;
      form.dataset.saving = "";
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "บันทึกสถิติ";
      }
      return;
    }
    form.dataset.saving = "";
    $("#record-dialog").close();
    renderPage();
  } catch (error) {
    lineup.playerStats = previousStats;
    form.dataset.saving = "";
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "บันทึกสถิติ";
    }
    console.error("Could not save lineup player stats.", error);
    showToast(error.message || "บันทึกสถิติรายนักเตะไม่สำเร็จ");
  }
}

function lineupShareText(lineup) {
  const statsByPlayer = new Map((lineup.playerStats || []).map((item) => [String(item.playerId), item]));
  const list = (value) => lineupBuilderEntries(value).map((id) => {
    const player = data.players.find((item) => String(item.id) === String(id) || item.name === id || item.nickname === id);
    const stats = player ? statsByPlayer.get(String(player.id)) : null;
    const details = stats
      ? ` · ${stats.minutes || 0} นาที · ${stats.goals || 0} ประตู · ${stats.assists || 0} แอสซิสต์`
      : "";
    return `${player?.nickname || player?.name || id}${details}`;
  });
  return [
    `${data.academy.name || "อคาเดมี"} · ${lineup.matchName || "ไลน์อัพ"}`,
    `${formatDate(lineup.date)} · ${lineup.group || "ไม่ระบุรุ่น"} · ${lineup.formation || "ไม่ระบุฟอร์เมชัน"}`,
    `ตัวจริง: ${list(lineup.starters).join(", ") || "—"}`,
    `ตัวสำรอง: ${list(lineup.substitutes).join(", ") || "—"}`
  ].join("\n");
}

function shareToLine(text) {
  const url = `https://line.me/R/share?text=${encodeURIComponent(text)}`;
  const popup = window.open(url, "_blank");
  if(popup)popup.opener=null;
  if (!popup && navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(
      () => showToast("เปิด LINE ไม่ได้ · คัดลอกข้อความเพื่อส่งต่อแล้ว"),
      (error) => {
        console.error("Could not share to LINE.", error);
        showToast("เปิด LINE หรือคัดลอกข้อความไม่สำเร็จ");
      }
    );
  }
}

function shareLineup(lineupId) {
  const lineup = data.lineups.find((item) => item.id === lineupId);
  if (!lineup) {
    showToast("ไม่พบไลน์อัพนี้");
    return;
  }
  shareToLine(lineupShareText(lineup));
}

function fitnessBulkEntryData() {
  const branches = Array.isArray(data.branches) ? data.branches : [];
  if (fitnessBranchFilter && !branches.some((branch) => String(branch.id) === String(fitnessBranchFilter))) {
    fitnessBranchFilter = "";
  }
  const branchPlayers = data.players.filter((player) => !fitnessBranchFilter
    || String(player.branch || player.branch_id || "") === String(fitnessBranchFilter));
  const groups = [...new Set(branchPlayers.map((player) => String(player.group || "").trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "th"));
  if (fitnessGroupFilter && !groups.includes(fitnessGroupFilter)) fitnessGroupFilter = "";
  const players = branchPlayers.filter((player) => !fitnessGroupFilter || String(player.group || "").trim() === fitnessGroupFilter)
    .sort((a, b) => String(a.nickname || a.name || "").localeCompare(String(b.nickname || b.name || ""), "th"));
  return { branches, branchPlayers, groups, players };
}

function fitnessBulkGroupButtons(groups, branchPlayers) {
  const allCount = branchPlayers.length;
  return [`<button type="button" class="fitness-bulk-group-chip ${fitnessGroupFilter ? "" : "active"}" data-action="fitness-bulk-group-filter" data-group="" aria-pressed="${!fitnessGroupFilter}">ทั้งหมด <b>${allCount}</b></button>`,
    ...groups.map((group) => {
      const count = branchPlayers.filter((player) => String(player.group || "").trim() === group).length;
      return `<button type="button" class="fitness-bulk-group-chip ${fitnessGroupFilter === group ? "active" : ""}" data-action="fitness-bulk-group-filter" data-group="${escapeHTML(group)}" aria-pressed="${fitnessGroupFilter === group}">${escapeHTML(group)} <b>${count}</b></button>`;
    })].join("");
}

function fitnessBulkPlayerCards(players) {
  if (!players.length) {
    return `<div class="fitness-bulk-empty"><span aria-hidden="true">♟</span><strong>${data.players.length ? "ไม่พบนักเตะในตัวกรองนี้" : "ยังไม่มีนักเตะ"}</strong><small>${data.players.length ? "ลองเปลี่ยนสนามหรือรุ่นที่เลือก" : "เพิ่มรายชื่อนักเตะก่อนเริ่มกรอกผล"}</small></div>`;
  }
  const testName = fitnessBulkTestValue;
  const selectedCatalogItem = data.preferences.fitnessTestCatalog.find((item) => item.name === testName);
  const unit = selectedCatalogItem?.unit || "";
  return players.map((player) => {
    const playerId = String(player.id);
    const existing = testName
      ? data.fitnessTests.find((item) => String(item.playerId) === playerId
        && item.date === fitnessBulkDateValue && item.test === testName)
      : null;
    const hasDraftResult = Object.prototype.hasOwnProperty.call(fitnessBulkResults, playerId);
    const result = hasDraftResult ? fitnessBulkResults[playerId] : existing?.result ?? "";
    const status = existing
      ? `มีผลเดิม ${existing.result}${existing.unit ? ` ${existing.unit}` : ""} · กรอกใหม่เพื่อแก้ไข`
      : testName ? "ยังไม่มีผลรอบนี้ที่เลือก" : "เลือกรายการทดสอบเพื่อเริ่มกรอก";
    const timer = fitnessBulkTimers.get(playerId);
    const timerLabel = timer ? `■ หยุด · ${((performance.now() - timer.startedAt) / 1000).toFixed(1)} วิ` : "◴ เริ่มจับเวลา";
    return `<article class="fitness-bulk-player-card" data-fitness-bulk-player="${escapeHTML(playerId)}">
      ${renderPlayerAvatar(player, "fitness-bulk-avatar")}
      <div class="fitness-bulk-player-copy"><strong>${escapeHTML(player.nickname || player.name || "ไม่ระบุชื่อ")}</strong><small>${escapeHTML(player.group || "ไม่ระบุรุ่น")}</small><span>${escapeHTML(status)}</span></div>
      <label class="fitness-bulk-result-control"><span>ผลใหม่ <small data-fitness-bulk-unit-label>${escapeHTML(unit || "ผล")}</small></span><input class="fitness-bulk-result" name="results" type="number" min="0" step="any" inputmode="decimal" placeholder="—" value="${escapeHTML(result)}" data-fitness-bulk-result="${escapeHTML(playerId)}" aria-label="ผลทดสอบของ ${escapeHTML(player.nickname || player.name || "นักเตะ")}"><input name="playerIds" type="hidden" value="${escapeHTML(playerId)}"><button type="button" class="fitness-bulk-timer-button ${fitnessBulkStopwatchEnabled || timer ? "" : "is-hidden"}" data-action="fitness-bulk-timer" data-player-id="${escapeHTML(playerId)}" aria-pressed="${Boolean(timer)}">${timerLabel}</button></label>
    </article>`;
  }).join("");
}

function fitnessBulkTestSetPlayerCards(players, testSet) {
  if (!players.length) return fitnessBulkPlayerCards(players);
  return players.map((player) => {
    const playerId = String(player.id);
    const resultFields = testSet.tests.map((test) => {
      const catalogItem = data.preferences.fitnessTestCatalog.find((item) => item.name === test);
      const existing = data.fitnessTests.find((item) => String(item.playerId) === playerId
        && item.date === fitnessBulkDateValue && item.test === test);
      const draft = fitnessBulkSetResults[playerId]?.[test];
      const result = draft !== undefined ? draft : existing?.result ?? "";
      const unit = catalogItem?.unit || existing?.unit || "";
      return `<label class="fitness-bulk-set-result"><span>${escapeHTML(test)} <small>${escapeHTML(unit || "ผล")}</small></span><input class="fitness-bulk-result" name="setResults" type="number" min="0" step="any" inputmode="decimal" placeholder="—" value="${escapeHTML(result)}" data-fitness-bulk-set-result data-player-id="${escapeHTML(playerId)}" data-test-name="${escapeHTML(test)}" aria-label="${escapeHTML(test)} ของ ${escapeHTML(player.nickname || player.name || "นักเตะ")}"></label>`;
    }).join("");
    return `<article class="fitness-bulk-player-card fitness-bulk-set-player-card" data-fitness-bulk-player="${escapeHTML(playerId)}">
      ${renderPlayerAvatar(player, "fitness-bulk-avatar")}
      <div class="fitness-bulk-player-copy"><strong>${escapeHTML(player.nickname || player.name || "ไม่ระบุชื่อ")}</strong><small>${escapeHTML(player.group || "ไม่ระบุรุ่น")}</small><span>${testSet.tests.length} รายการในชุด · กรอกเฉพาะผลที่ทำได้</span></div>
      <div class="fitness-bulk-set-results">${resultFields}</div>
      <input name="playerIds" type="hidden" value="${escapeHTML(playerId)}">
    </article>`;
  }).join("");
}

function updateFitnessBulkEntryProgress() {
  const inputs = [...document.querySelectorAll(".fitness-bulk-result")];
  const filled = inputs.filter((input) => String(input.value || "").trim() !== "").length;
  const count = $("#fitness-bulk-filled-count");
  if (count) count.textContent = String(filled);
  const total = $("#fitness-bulk-result-total");
  if (total) total.textContent = String(inputs.length);
  const bar = $("#fitness-bulk-progress-fill");
  if (bar) bar.style.width = `${inputs.length ? Math.round((filled / inputs.length) * 100) : 0}%`;
}

function refreshFitnessBulkEntryRoster() {
  const { branchPlayers, groups, players } = fitnessBulkEntryData();
  const groupButtons = $("#fitness-bulk-group-filters");
  if (groupButtons) groupButtons.innerHTML = fitnessBulkGroupButtons(groups, branchPlayers);
  const roster = $("#fitness-bulk-roster");
  if (roster) roster.innerHTML = fitnessBulkPlayerCards(players);
  const count = $("#fitness-bulk-roster-count");
  if (count) count.textContent = `${players.length} คน`;
  updateFitnessBulkEntryProgress();
}

function fitnessCategoryManagerMarkup(categories = getFitnessTestCategories()) {
  if (fitnessCategoryEditing && !categories.includes(fitnessCategoryEditing)) fitnessCategoryEditing = "";
  const entries = categories.map((category) => fitnessCategoryEditing === category
    && category !== FITNESS_TEST_FALLBACK_CATEGORY && canEditAcademy()
    ? `<li><div id="fitness-test-category-edit-form" class="fitness-category-edit-form" data-original-category="${escapeHTML(category)}"><label>แก้ไขชื่อหมวดหมู่<input name="category" type="text" required maxlength="40" value="${escapeHTML(category)}"></label><button type="button" class="button button-primary fitness-category-submit" data-action="fitness-category-edit-save">บันทึก</button><button type="button" class="button button-secondary" data-action="fitness-category-edit-cancel">ยกเลิก</button></div></li>`
    : `<li><span>${escapeHTML(category)}${category === FITNESS_TEST_FALLBACK_CATEGORY ? "<small>หมวดหมู่สำรอง</small>" : ""}</span>${canEditAcademy() && category !== FITNESS_TEST_FALLBACK_CATEGORY ? `<button type="button" class="fitness-category-edit" data-action="fitness-edit-category" data-category="${escapeHTML(category)}" aria-label="แก้ไขหมวดหมู่ ${escapeHTML(category)}">แก้ไข</button>` : ""}</li>`
  ).join("");
  return `<div class="fitness-category-manager"><h4>หมวดหมู่ที่ใช้ได้</h4><ul class="fitness-category-list">${entries}</ul></div>`;
}

function fitnessCategoryFormMarkup() {
  return canEditAcademy()
    ? `<div id="fitness-test-category-form" class="fitness-category-form"><label>เพิ่มหมวดหมู่<input name="category" type="text" required maxlength="40" placeholder="เช่น การทรงตัว"></label><button type="button" class="button button-secondary fitness-category-submit" data-action="fitness-category-add-save">＋ เพิ่มหมวดหมู่</button></div>`
    : "";
}

function fitnessTestSetsMarkup(testCatalog) {
  const sets = Array.isArray(data.preferences.fitnessTestSets) ? data.preferences.fitnessTestSets : [];
  if (fitnessTestSetEditing && !sets.some((item) => String(item.id) === String(fitnessTestSetEditing))) {
    fitnessTestSetEditing = "";
  }
  const editing = sets.find((item) => String(item.id) === String(fitnessTestSetEditing));
  const selectedTests = new Set(editing?.tests || []);
  const catalogNames = new Set(testCatalog.map((item) => item.name.toLocaleLowerCase()));
  const unavailableOptions = (editing?.tests || [])
    .filter((name) => !catalogNames.has(name.toLocaleLowerCase()))
    .map((name) => `<label class="fitness-test-set-option unavailable"><input type="checkbox" name="tests" value="${escapeHTML(name)}" checked><span><strong>${escapeHTML(name)}</strong><small>ไม่มีในรายการทดสอบปัจจุบัน · เก็บไว้ในชุดนี้</small></span></label>`)
    .join("");
  const testOptions = testCatalog.map((item) => `<label class="fitness-test-set-option"><input type="checkbox" name="tests" value="${escapeHTML(item.name)}" ${selectedTests.has(item.name) ? "checked" : ""}><span><strong>${escapeHTML(item.name)}</strong><small>${escapeHTML(item.category || "อื่นๆ")}${item.unit ? ` · ${escapeHTML(item.unit)}` : ""}</small></span></label>`).join("");
  const form = canEditAcademy() && testCatalog.length
    ? `<form id="fitness-test-set-form" class="fitness-test-set-form" method="post">
        <input type="hidden" name="id" value="${escapeHTML(editing?.id || "")}">
        <label class="field">ชื่อชุดทดสอบ<input name="name" type="text" maxlength="60" required value="${escapeHTML(editing?.name || "")}" placeholder="เช่น ทดสอบประจำเดือน"></label>
        <label class="field">ทดสอบซ้ำทุกกี่วัน<input name="intervalDays" type="number" min="1" max="3650" step="1" required value="${escapeHTML(editing?.intervalDays || 30)}"><small>ระบุจำนวนวันระหว่างรอบทดสอบ</small></label>
        <fieldset class="fitness-test-set-options"><legend>เลือกรายการทดสอบในชุด <small>เลือกได้มากกว่า 1 รายการ</small></legend><div>${unavailableOptions}${testOptions}</div></fieldset>
        <div class="fitness-test-set-form-actions"><button type="button" class="button button-primary" data-action="fitness-test-set-save">${editing ? "บันทึกการแก้ไข" : "＋ บันทึกชุดทดสอบ"}</button>${editing ? `<button type="button" class="button button-secondary" data-action="fitness-test-set-cancel">ยกเลิก</button>` : ""}</div>
      </form>`
    : canEditAcademy()
      ? `<p class="fitness-test-set-empty">เพิ่มรายการทดสอบประจำก่อนสร้างชุดทดสอบ</p>`
      : `<p class="fitness-test-set-empty">บัญชีนี้ดูชุดทดสอบได้ แต่ไม่มีสิทธิ์จัดการ</p>`;
  const cards = sets.length
    ? `<div class="fitness-test-set-list">${sets.map((item) => {
      const baseDate = item.lastUsedDate || item.createdDate;
      const dueDate = baseDate ? shiftISODate(baseDate, item.intervalDays) : "";
      const dueLabel = dueDate
        ? `${dueDate <= todayISO() ? "ถึงกำหนดทดสอบ" : "รอบถัดไป"} ${formatDate(dueDate)}`
        : "ยังไม่มีวันที่เริ่มรอบ";
      const lastUsedLabel = item.lastUsedDate ? `ใช้ล่าสุด ${formatDate(item.lastUsedDate)}` : "ยังไม่เคยบันทึกผล";
      return `<article class="fitness-test-set-card"><div class="fitness-test-set-copy"><strong>${escapeHTML(item.name)}</strong><small>${item.tests.map(escapeHTML).join(" · ")}</small><span>ทดสอบซ้ำทุก ${item.intervalDays} วัน · ${escapeHTML(lastUsedLabel)} · ${escapeHTML(dueLabel)}</span></div>${canEditAcademy() ? `<div class="fitness-test-set-actions"><button type="button" class="button button-secondary button-small" data-action="fitness-test-set-use" data-test-set-id="${escapeHTML(item.id)}">ใช้ชุดนี้</button><button type="button" class="button button-secondary button-small" data-action="fitness-test-set-edit" data-test-set-id="${escapeHTML(item.id)}">แก้ไข</button><button type="button" class="button button-secondary button-small" data-action="fitness-test-set-delete" data-test-set-id="${escapeHTML(item.id)}">ลบ</button></div>` : ""}</article>`;
    }).join("")}</div>`
    : `<p class="fitness-test-set-empty">ยังไม่มีชุดทดสอบประจำที่บันทึกไว้</p>`;
  return `<section class="fitness-test-sets">
    <details class="fitness-test-sets-manager" ${fitnessTestSetManagerOpen || editing || !sets.length ? "open" : ""}>
      <summary><span>ชุดทดสอบประจำ</span><small>ตั้งรอบและแสดงวันครบกำหนด · กดใช้ชุดนี้เมื่อเริ่มทดสอบ</small><b>${sets.length} ชุด</b></summary>
      <div class="fitness-test-sets-body">${form}</div>
    </details>
    ${cards}
  </section>`;
}

function renderFitnessBulkEntry() {
  const { branches, branchPlayers, groups, players } = fitnessBulkEntryData();
  if (!fitnessBulkDateValue) fitnessBulkDateValue = todayISO();
  const testCatalog = Array.isArray(data.preferences.fitnessTestCatalog) ? data.preferences.fitnessTestCatalog : [];
  const testSets = Array.isArray(data.preferences.fitnessTestSets) ? data.preferences.fitnessTestSets : [];
  if (!testSets.some((item) => String(item.id) === String(fitnessBulkTestSetId))) fitnessBulkTestSetId = "";
  const selectedTestSet = testSets.find((item) => String(item.id) === String(fitnessBulkTestSetId));
  const fitnessCategories = getFitnessTestCategories();
  if (!testCatalog.some((item) => item.name === fitnessBulkTestValue)) fitnessBulkTestValue = "";
  const selectedTest = fitnessBulkTestValue;
  const branchOptions = branches.map((branch) => `<option value="${escapeHTML(branch.id)}" ${String(branch.id) === String(fitnessBranchFilter) ? "selected" : ""}>${escapeHTML(branch.name || branch.id)}</option>`).join("");
  const testOptions = fitnessCategories.map((category) => {
    const categoryItems = testCatalog.filter((item) => (item.category || "อื่นๆ") === category);
    return categoryItems.length
      ? `<optgroup label="${escapeHTML(category)}">${categoryItems.map((item) => `<option value="${escapeHTML(item.name)}" ${item.name === selectedTest ? "selected" : ""}>${escapeHTML(item.name)}${item.unit ? ` · ${escapeHTML(item.unit)}` : ""}</option>`).join("")}</optgroup>`
      : "";
  }).join("");
  const testSetOptions = testSets.map((item) => `<option value="${escapeHTML(item.id)}" ${String(item.id) === String(selectedTestSet?.id || "") ? "selected" : ""}>${escapeHTML(item.name)} · ${item.tests.length} รายการ</option>`).join("");
  const fitnessCategoryOptions = fitnessCategories
    .map((category) => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join("");
  const categoryManagerPanel = canEditAcademy()
    ? `<section class="fitness-bulk-add-test-panel ${fitnessCategoryManagerOpen ? "" : "is-hidden"}" id="fitness-bulk-category-panel" aria-label="จัดการหมวดหมู่"><div class="fitness-bulk-category-heading"><strong>จัดการหมวดหมู่</strong><button type="button" class="fitness-bulk-add-test-toggle" data-action="fitness-category-manager-toggle" aria-expanded="${fitnessCategoryManagerOpen}">ปิด</button></div>${fitnessCategoryFormMarkup()}${fitnessCategoryManagerMarkup(fitnessCategories)}<p class="fitness-catalog-note">“อื่นๆ” เป็นหมวดหมู่สำรองสำหรับรายการที่ยังไม่จัดหมวด</p></section>`
    : "";
  const filledCount = selectedTestSet
    ? players.reduce((count, player) => count + selectedTestSet.tests.filter((test) => {
      const playerId = String(player.id);
      const draft = fitnessBulkSetResults[playerId]?.[test];
      const existing = data.fitnessTests.find((item) => String(item.playerId) === playerId
        && item.date === fitnessBulkDateValue && item.test === test);
      return String(draft !== undefined ? draft : existing?.result ?? "").trim() !== "";
    }).length, 0)
    : players.filter((player) => {
      const playerId = String(player.id);
      return String(Object.prototype.hasOwnProperty.call(fitnessBulkResults, playerId)
        ? fitnessBulkResults[playerId]
        : data.fitnessTests.find((item) => String(item.playerId) === playerId
          && item.date === fitnessBulkDateValue && item.test === selectedTest)?.result ?? "").trim() !== "";
    }).length;
  const resultTotal = selectedTestSet ? players.length * selectedTestSet.tests.length : players.length;
  return `<div class="fitness-bulk-entry">
    <button type="button" class="fitness-bulk-back" data-action="fitness-bulk-entry-back">← กลับ</button>
    <header class="fitness-bulk-banner"><span class="fitness-bulk-banner-icon" aria-hidden="true">♟</span><span><strong>${selectedTestSet ? "กรอกชุดทดสอบให้หลายคน" : "กรอกทั้งรุ่นด้วยตนเอง"}</strong><small>${selectedTestSet ? "กรอกผลแต่ละรายการแยกตามการ์ดนักเตะ แล้วบันทึกพร้อมกัน" : "เลือกรายการทดสอบ แล้วกรอกผลเฉพาะนักเตะที่มีผล"}</small></span></header>
    <form id="bulk-fitness-form" class="fitness-bulk-form">
      <section class="fitness-bulk-settings">
        <label class="fitness-bulk-field">ชุดทดสอบประจำ<select id="fitness-bulk-test-set" name="testSetId"><option value="">ไม่ใช้ชุด · เลือกรายการทดสอบเดี่ยว</option>${testSetOptions}</select></label>
        <div class="fitness-bulk-field ${selectedTestSet ? "is-hidden" : ""}">
          <div class="fitness-bulk-test-heading"><label for="fitness-bulk-test">รายการทดสอบ</label><span class="fitness-bulk-test-actions"><button type="button" class="fitness-bulk-add-test-toggle" data-action="fitness-bulk-add-test-toggle" aria-controls="fitness-bulk-add-test-panel" aria-expanded="false">＋ เพิ่มรายการทดสอบ</button>${canEditAcademy() ? `<button type="button" class="fitness-bulk-add-test-toggle" data-action="fitness-category-manager-toggle" aria-controls="fitness-bulk-category-panel" aria-expanded="${fitnessCategoryManagerOpen}">＋ จัดการหมวดหมู่</button>` : ""}</span></div>
          <select id="fitness-bulk-test" name="test" ${selectedTestSet ? "" : "required"}><option value="">เลือกรายการทดสอบ</option>${testOptions}</select>
        </div>
        <section class="fitness-bulk-add-test-panel is-hidden" id="fitness-bulk-add-test-panel" aria-label="เพิ่มรายการทดสอบใหม่">
          <div class="fitness-bulk-add-test-fields"><label class="fitness-bulk-field">ชื่อรายการ<input name="newTestName" id="fitness-bulk-new-test-name" type="text" maxlength="80" placeholder="เช่น กระโดดไกล"></label><label class="fitness-bulk-field">หมวดหมู่<select name="newTestCategory" id="fitness-bulk-new-test-category" required><option value="">เลือกหมวดหมู่</option>${fitnessCategoryOptions}</select></label><label class="fitness-bulk-field">หน่วย (ถ้ามี)<input name="newTestUnit" id="fitness-bulk-new-test-unit" type="text" maxlength="40" placeholder="เช่น เซนติเมตร"></label></div>
          <button type="button" class="fitness-bulk-add-test-save" data-action="fitness-bulk-add-test-save">บันทึกเข้ารายการประจำ</button>
          <small>รายการที่บันทึกจะถูกเก็บใน Supabase และเลือกใช้ได้ในครั้งถัดไป</small>
        </section>
        ${categoryManagerPanel}
        <label class="fitness-bulk-field">วันที่ทดสอบ<input id="fitness-bulk-date" name="date" type="date" value="${escapeHTML(fitnessBulkDateValue)}" required></label>
      </section>
      <section class="fitness-bulk-filters"><label class="fitness-bulk-branch"><span aria-hidden="true">⌖</span><span>สนาม</span><select id="fitness-bulk-branch-filter" aria-label="กรองตามสนาม"><option value="">ทุกสนาม</option>${branchOptions}</select></label><div class="fitness-bulk-group-row"><span aria-hidden="true">♟</span><div class="fitness-bulk-group-filters" id="fitness-bulk-group-filters" role="group" aria-label="กรองตามรุ่น">${fitnessBulkGroupButtons(groups, branchPlayers)}</div></div></section>
      <label class="fitness-bulk-stopwatch"><span class="fitness-bulk-stopwatch-icon" aria-hidden="true">◴</span><span><strong>โหมดจับเวลา</strong><small>เปิดเพื่อจับเวลาแยกรายคน · กดปุ่มจับเวลาในบัตรนักเตะ</small></span><input id="fitness-bulk-stopwatch" type="checkbox" ${fitnessBulkStopwatchEnabled ? "checked" : ""}><span class="fitness-bulk-switch" aria-hidden="true"></span></label>
      <p class="fitness-bulk-guidance">${selectedTestSet ? "เว้นผลที่ยังไม่ได้ทดสอบไว้ได้ · บันทึกเฉพาะช่องที่มีผล" : "กรอกผลเฉพาะคนที่ทดสอบ · เว้นว่างได้สำหรับคนที่ไม่ได้เข้าร่วม"}</p>
      <section class="fitness-bulk-roster-section"><div class="fitness-bulk-roster-heading"><span><strong>รายชื่อนักเตะ</strong><small>${selectedTestSet ? "แต่ละการ์ดมีช่องกรอกตามรายการในชุด" : "กรอกผลใหม่หรือแก้ไขผลเดิมของรอบนี้"}</small></span><b id="fitness-bulk-roster-count">${players.length} คน</b></div><div class="fitness-bulk-roster" id="fitness-bulk-roster">${selectedTestSet ? fitnessBulkTestSetPlayerCards(players, selectedTestSet) : fitnessBulkPlayerCards(players)}</div></section>
      <footer class="fitness-bulk-savebar"><div class="fitness-bulk-save-summary"><strong>กรอกแล้ว <span id="fitness-bulk-filled-count">${filledCount}</span>/<span id="fitness-bulk-result-total">${resultTotal}</span> ${selectedTestSet ? "ผลทดสอบ" : "คน"}</strong><small>เฉพาะผลที่กรอกจะถูกบันทึก</small><span class="fitness-bulk-progress-track"><span id="fitness-bulk-progress-fill" style="width:${resultTotal ? Math.round((filledCount / resultTotal) * 100) : 0}%"></span></span></div><button type="submit" class="fitness-bulk-save-button">บันทึกผล</button></footer>
    </form>
  </div>`;
}

function fitnessRankingSortDirection(testName, players) {
  const catalog = Array.isArray(data.preferences?.fitnessTestCatalog) ? data.preferences.fitnessTestCatalog : [];
  const catalogUnit = catalog.find((item) => item.name === testName)?.unit || "";
  const playerIds = new Set(players.map((player) => String(player.id)));
  const latestUnit = data.fitnessTests
    .filter((item) => item.test === testName && playerIds.has(String(item.playerId)))
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))[0]?.unit || "";
  const unit = String(catalogUnit || latestUnit).trim();
  return fitnessTestValueDirection(testName, unit);
}

function fitnessTestValueDirection(testName, unit) {
  const normalizedUnit = String(unit || "").trim();
  if (/(วินาที|นาที|second|minute|^s$|^sec$|^min$)/i.test(normalizedUnit)) return "asc";
  if (!normalizedUnit && /(เวลา|วิ่ง|sprint|speed|run)/i.test(testName)) return "asc";
  return "desc";
}

function fitnessPlayerTrendMarkup(history, latest) {
  const sameTest = history
    .filter((item) => item !== latest && item.test === latest.test)
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  if (!sameTest.length) {
    return `<small class="fitness-player-trend is-pending">ยังไม่มีผลก่อนหน้าเพื่อเทียบ</small>`;
  }
  const previous = sameTest.find((item) => (
    String(item.result ?? "").trim() !== "" && Number.isFinite(Number(item.result))
  ));
  const latestResult = Number(latest.result);
  if (!previous || String(latest.result ?? "").trim() === "" || !Number.isFinite(latestResult)) {
    return `<small class="fitness-player-trend is-pending">ต้องมีผลตัวเลข 2 ครั้งเพื่อเทียบ</small>`;
  }
  const catalogUnit = data.preferences.fitnessTestCatalog
    .find((item) => item.name === latest.test)?.unit || "";
  const latestUnit = String(latest.unit || catalogUnit).trim();
  const previousUnit = String(previous.unit || catalogUnit).trim();
  if (latestUnit && previousUnit && latestUnit !== previousUnit) {
    return `<small class="fitness-player-trend is-pending">หน่วยไม่ตรงกัน · เปรียบเทียบไม่ได้</small>`;
  }
  const unit = latestUnit || previousUnit;
  const difference = latestResult - Number(previous.result);
  if (difference === 0) {
    return `<small class="fitness-player-trend is-same">คงเดิม · ก่อนหน้า ${escapeHTML(previous.result)}${unit ? ` ${escapeHTML(unit)}` : ""}</small>`;
  }
  const isBetter = fitnessTestValueDirection(latest.test, unit) === "asc"
    ? difference < 0
    : difference > 0;
  const change = Number(Math.abs(difference).toFixed(2)).toLocaleString("th-TH");
  return `<small class="fitness-player-trend ${isBetter ? "is-better" : "is-worse"}">${isBetter ? "ดีขึ้น" : "แย่ลง"} ${change}${unit ? ` ${escapeHTML(unit)}` : ""} · ก่อนหน้า ${escapeHTML(previous.result)}${unit ? ` ${escapeHTML(unit)}` : ""}</small>`;
}

function fitnessRankingEntries(players, testName) {
  const direction = fitnessRankingSortDirection(testName, players);
  const groups = [...new Set(players.map((player) => String(player.group || "").trim()))]
    .sort((a, b) => a.localeCompare(b, "th"));
  const entries = [];
  groups.forEach((group) => {
    const groupPlayers = players.filter((player) => String(player.group || "").trim() === group);
    const playerIds = new Set(groupPlayers.map((player) => String(player.id)));
    const latestResults = new Map();
    data.fitnessTests
      .filter((item) => item.test === testName && playerIds.has(String(item.playerId)))
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
      .forEach((item) => {
        const playerId = String(item.playerId);
        if (!latestResults.has(playerId)) latestResults.set(playerId, item);
      });
    const rankedPlayers = groupPlayers
      .map((player) => ({ player, result: latestResults.get(String(player.id)) }))
      .filter(({ result }) => result && Number.isFinite(Number(result.result)))
      .sort((a, b) => {
        const difference = Number(a.result.result) - Number(b.result.result);
        if (difference) return direction === "asc" ? difference : -difference;
        return String(a.player.nickname || a.player.name || "")
          .localeCompare(String(b.player.nickname || b.player.name || ""), "th");
      });
    let previousResult;
    let rank = 0;
    const bestResult = rankedPlayers.length ? Number(rankedPlayers[0].result.result) : 0;
    rankedPlayers.forEach(({ player, result }, index) => {
      const numericResult = Number(result.result);
      if (previousResult === undefined || numericResult !== previousResult) rank = index + 1;
      previousResult = numericResult;
      const relativeValue = direction === "asc"
        ? (numericResult === 0 ? 100 : bestResult / numericResult * 100)
        : (bestResult === 0 ? 100 : numericResult / bestResult * 100);
      entries.push({
        player,
        result,
        rank,
        group,
        progress: Math.max(0, Math.min(100, Math.round(relativeValue)))
      });
    });
  });
  return entries;
}

function renderFitnessRankingPage() {
  const branches = Array.isArray(data.branches) ? data.branches : [];
  const roster = data.players.filter((player) => {
    const branchId = player.branch || player.branch_id || "";
    return !fitnessBranchFilter || String(branchId) === String(fitnessBranchFilter);
  });
  const groups = [...new Set(roster.map((player) => String(player.group || "").trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "th"));
  if (fitnessGroupFilter && !groups.includes(fitnessGroupFilter)) fitnessGroupFilter = "";
  const rosterByGroup = fitnessGroupFilter ? roster.filter((player) => String(player.group || "").trim() === fitnessGroupFilter) : roster;
  const playerIds = new Set(roster.map((player) => String(player.id)));
  const testNames = [...new Set([
    ...data.fitnessTests.filter((item) => playerIds.has(String(item.playerId)) && item.test)
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
      .map((item) => item.test),
    ...(Array.isArray(data.preferences.fitnessTestCatalog) ? data.preferences.fitnessTestCatalog.map((item) => item.name) : [])
  ])];
  if (!testNames.includes(fitnessRankingTest)) fitnessRankingTest = testNames[0] || "";
  const catalog = Array.isArray(data.preferences.fitnessTestCatalog) ? data.preferences.fitnessTestCatalog : [];
  const fitnessCategories = getFitnessTestCategories();
  const testOptions = fitnessCategories.map((category) => {
    const categoryNames = testNames.filter((name) => {
      const item = catalog.find((catalogItem) => catalogItem.name === name);
      return (fitnessCategories.includes(item?.category) ? item.category : "อื่นๆ") === category;
    });
    if (!categoryNames.length) return "";
    const options = categoryNames.map((name) => {
      const unit = catalog.find((item) => item.name === name)?.unit
        || data.fitnessTests.find((item) => item.test === name && item.unit)?.unit
        || "";
      return `<option value="${escapeHTML(name)}" ${name === fitnessRankingTest ? "selected" : ""}>${escapeHTML(name)}${unit ? ` (${escapeHTML(unit)})` : ""}</option>`;
    }).join("");
    return `<optgroup label="${escapeHTML(category)}">${options}</optgroup>`;
  }).join("");
  const entries = fitnessRankingTest ? fitnessRankingEntries(rosterByGroup, fitnessRankingTest) : [];
  const unit = entries[0]?.result.unit
    || catalog.find((item) => item.name === fitnessRankingTest)?.unit
    || data.fitnessTests.find((item) => item.test === fitnessRankingTest && item.unit)?.unit
    || "";
  const average = entries.length
    ? Number((entries.reduce((sum, entry) => sum + Number(entry.result.result), 0) / entries.length).toFixed(2))
    : null;
  const subtitle = average === null
    ? "เลือกรายการทดสอบเพื่อดูอันดับ"
    : `${fitnessRankingTest} · เฉลี่ย ${average} ${unit}`.trim();
  const branchOptions = branches.map((branch) => `<option value="${escapeHTML(branch.id)}" ${String(branch.id) === String(fitnessBranchFilter) ? "selected" : ""}>${escapeHTML(branch.name || branch.id)}</option>`).join("");
  const groupButtons = [`<button type="button" class="fitness-group-chip ${fitnessGroupFilter ? "" : "active"}" data-action="fitness-group-filter" data-group="" aria-pressed="${!fitnessGroupFilter}">ทั้งหมด <b>${roster.length}</b></button>`,
    ...groups.map((group) => {
      const count = roster.filter((player) => String(player.group || "").trim() === group).length;
      return `<button type="button" class="fitness-group-chip ${fitnessGroupFilter === group ? "active" : ""}" data-action="fitness-group-filter" data-group="${escapeHTML(group)}" aria-pressed="${fitnessGroupFilter === group}">${escapeHTML(group)} <b>${count}</b></button>`;
    })].join("");
  const rankingRows = entries.length
    ? entries.map(({ player, result, rank, group, progress }) => {
      const medal = rank <= 3 ? ["🥇", "🥈", "🥉"][rank - 1] : String(rank);
      return `<li class="fitness-ranking-row"><span class="fitness-ranking-place place-${rank <= 3 ? rank : "other"}" aria-label="อันดับ ${rank}">${medal}</span>${renderPlayerAvatar(player, "fitness-ranking-avatar")}<span class="fitness-ranking-player"><strong>${escapeHTML(player.nickname || player.name || "ไม่ระบุชื่อ")}</strong><small>${escapeHTML(group || "ไม่ระบุรุ่น")}</small><span class="fitness-ranking-progress"><span style="width:${progress}%"></span></span></span><strong class="fitness-ranking-result">${escapeHTML(result.result)}<small>${escapeHTML(result.unit || unit)}</small></strong></li>`;
    }).join("")
    : `<li class="fitness-ranking-empty">${fitnessRankingTest ? "ยังไม่มีผลทดสอบสำหรับรายการและตัวกรองนี้" : "ยังไม่มีรายการทดสอบที่บันทึกไว้"}</li>`;
  return `<div class="fitness-ranking-page">
    <button type="button" class="fitness-ranking-back" data-action="fitness-ranking-back">← กลับ</button>
    <header class="fitness-ranking-banner"><span aria-hidden="true">🏆</span><div><strong>อันดับในรุ่น</strong><small>${escapeHTML(subtitle)}</small></div></header>
    <section class="fitness-ranking-test-card"><label for="fitness-ranking-test">รายการทดสอบ</label><select id="fitness-ranking-test" ${testNames.length ? "" : "disabled"}>${testOptions||'<option value="">ยังไม่มีรายการทดสอบ</option>'}</select></section>
    <section class="fitness-ranking-filters"><label class="fitness-ranking-branch"><span aria-hidden="true">⌖</span><span>สนาม:</span><select id="fitness-branch-filter" aria-label="กรองตามสนาม"><option value="">ทุกสนาม</option>${branchOptions}</select></label><div class="fitness-ranking-group-row"><span aria-hidden="true">♟</span><span class="fitness-ranking-group-label">รุ่น</span><div class="fitness-ranking-group-chips" role="group" aria-label="กรองอันดับตามรุ่น">${groupButtons}</div></div></section>
    <ol class="fitness-ranking-list">${rankingRows}</ol>
  </div>`;
}

function fitnessTeamReportPlayers() {
  const searchTerm = String(fitnessSearch || "").trim().toLocaleLowerCase();
  return data.players.filter((player) => {
    const branchId = player.branch || player.branch_id || "";
    if (fitnessBranchFilter && String(branchId) !== String(fitnessBranchFilter)) return false;
    if (fitnessPlayerFilter && String(player.id) !== String(fitnessPlayerFilter)) return false;
    if (fitnessGroupFilter && String(player.group || "").trim() !== fitnessGroupFilter) return false;
    if (!searchTerm) return true;
    const branchName = displayNameFor("branches", branchId);
    return [player.nickname, player.name, player.group, branchName]
      .some((value) => String(value || "").toLocaleLowerCase().includes(searchTerm));
  });
}

function fitnessTestLatestResults(testName, players) {
  const playerIds = new Set(players.map((player) => String(player.id)));
  const latestResults = new Map();
  data.fitnessTests
    .filter((item) => item.test === testName && playerIds.has(String(item.playerId))
      && String(item.result ?? "").trim() !== "" && Number.isFinite(Number(item.result)))
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
    .forEach((item) => {
      const playerId = String(item.playerId);
      if (!latestResults.has(playerId)) latestResults.set(playerId, item);
    });
  return [...latestResults.values()];
}

function fitnessTestAverage(results) {
  return results.length
    ? Number((results.reduce((sum, item) => sum + Number(item.result), 0) / results.length).toFixed(2))
    : null;
}

function renderFitnessPlayerReportList(players) {
  const rows = [...players]
    .sort((a, b) => String(a.nickname || a.name || "").localeCompare(String(b.nickname || b.name || ""), "th"))
    .map((player) => {
      const results = data.fitnessTests
        .filter((item) => String(item.playerId) === String(player.id))
        .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
      const latest = results[0];
      const latestSummary = latest
        ? `ล่าสุด ${latest.test || "ทดสอบ"} · ${latest.result ?? "—"} ${latest.unit || ""} · ${formatDate(latest.date)}`
        : "ยังไม่มีผลทดสอบ";
      return `<button type="button" class="fitness-player-report-row" data-action="fitness-player-report-detail" data-player-id="${escapeHTML(player.id)}">${renderPlayerAvatar(player, "fitness-player-report-avatar")}<span><strong>${escapeHTML(player.nickname || player.name || "ไม่ระบุชื่อ")}</strong><small>${escapeHTML(player.group || "ไม่ระบุรุ่น")} · ${results.length} ผล</small><small>${escapeHTML(latestSummary)}</small></span><b aria-hidden="true">›</b></button>`;
    }).join("");
  return rows
    ? `<div class="fitness-player-report-list">${rows}</div>`
    : `<div class="empty-state">ไม่พบนักเตะในตัวกรองนี้</div>`;
}

function renderFitnessPlayerDetailPage(playerId) {
  const player = data.players.find((item) => String(item.id) === String(playerId));
  const backButton = `<button type="button" class="fitness-player-detail-back" data-action="fitness-player-detail-back">← กลับ</button>`;
  if (!player) return `<div class="fitness-player-detail-page">${backButton}<div class="empty-state">ไม่พบนักเตะที่เลือก</div></div>`;
  const results = data.fitnessTests
    .filter((item) => String(item.playerId) === String(player.id))
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const catalog = Array.isArray(data.preferences.fitnessTestCatalog) ? data.preferences.fitnessTestCatalog : [];
  const rows = results.map((item) => {
    const catalogItem = catalog.find((test) => test.name === item.test);
    const category = getFitnessTestCategories().includes(catalogItem?.category)
      ? catalogItem.category
      : "อื่นๆ";
    return `<li class="fitness-player-detail-result"><span><strong>${escapeHTML(item.test || "ทดสอบ")}</strong><small>${escapeHTML(category)} · ${escapeHTML(formatDate(item.date))}</small></span><strong>${escapeHTML(item.result ?? "—")}<small>${escapeHTML(item.unit || "")}</small></strong></li>`;
  }).join("");
  const playerSubtitle = [
    player.name && player.name !== player.nickname ? player.name : "",
    player.group || "ไม่ระบุรุ่น"
  ].filter(Boolean).join(" · ");
  const history = results.length
    ? `<ol class="fitness-player-detail-results">${rows}</ol>`
    : `<section class="fitness-player-detail-empty"><span aria-hidden="true">⏱️</span><strong>ยังไม่มีผลทดสอบ</strong><small>กด “บันทึกผลทดสอบใหม่” เพื่อเริ่ม</small></section>`;
  return `<div class="fitness-player-detail-page">${backButton}<header class="fitness-player-detail-header">${renderPlayerAvatar(player, "fitness-player-detail-avatar")}<span><strong>${escapeHTML(player.nickname || player.name || "ไม่ระบุชื่อ")}</strong><small>${escapeHTML(playerSubtitle)}</small></span></header><button type="button" class="fitness-player-detail-add" data-add-record="fitness" data-player-id="${escapeHTML(player.id)}">＋ บันทึกผลทดสอบใหม่</button>${results.length ? `<section class="fitness-player-detail-history"><h2>ประวัติผลทดสอบ</h2>${history}</section>` : history}</div>`;
}

function renderFitnessTeamTestDetail(testName) {
  const players = fitnessTeamReportPlayers();
  const playerById = new Map(players.map((player) => [String(player.id), player]));
  const results = fitnessTestLatestResults(testName, players);
  const direction = fitnessRankingSortDirection(testName, players);
  results.sort((a, b) => {
    const difference = Number(a.result) - Number(b.result);
    if (difference) return direction === "asc" ? difference : -difference;
    const playerA = playerById.get(String(a.playerId));
    const playerB = playerById.get(String(b.playerId));
    return String(playerA?.nickname || playerA?.name || "")
      .localeCompare(String(playerB?.nickname || playerB?.name || ""), "th");
  });
  let previousResult;
  let rank = 0;
  const rows = results.map((item, index) => {
    const value = Number(item.result);
    if (previousResult === undefined || value !== previousResult) rank = index + 1;
    previousResult = value;
    const player = playerById.get(String(item.playerId));
    if (!player) return "";
    return `<li class="fitness-team-report-detail-row"><span class="fitness-team-report-detail-rank">${rank}</span>${renderPlayerAvatar(player, "fitness-team-report-detail-avatar")}<span class="fitness-team-report-detail-player"><strong>${escapeHTML(player.nickname || player.name || "ไม่ระบุชื่อ")}</strong><small>${escapeHTML(player.group || "ไม่ระบุรุ่น")} · ${escapeHTML(formatDate(item.date))}</small></span><strong class="fitness-team-report-detail-result">${escapeHTML(item.result)}<small>${escapeHTML(item.unit || "")}</small></strong></li>`;
  }).join("");
  const average = fitnessTestAverage(results);
  const catalogItem = data.preferences.fitnessTestCatalog.find((item) => item.name === testName);
  const unit = results[0]?.unit || catalogItem?.unit || "";
  const category = getFitnessTestCategories().includes(catalogItem?.category) ? catalogItem.category : "อื่นๆ";
  const averageLabel = average === null ? "—" : `${average} ${unit}`.trim();
  return `<div class="fitness-team-report-detail"><button type="button" class="fitness-team-report-back" data-action="fitness-team-report-overview">← กลับสรุปรายงาน</button><div class="fitness-team-report-detail-summary"><span><small>รายการทดสอบ · ${escapeHTML(category)}</small><strong>${escapeHTML(testName)}</strong></span><span><small>ผู้เข้าทดสอบ</small><strong>${results.length} คน</strong></span><span><small>ค่าเฉลี่ย</small><strong>${escapeHTML(averageLabel)}</strong></span></div>${results.length ? `<ol class="fitness-team-report-detail-list">${rows}</ol>` : '<div class="empty-state">ยังไม่มีผลทดสอบของรายการนี้</div>'}</div>`;
}

function renderFitness() {
  if (fitnessPlayerDetailId) return renderFitnessPlayerDetailPage(fitnessPlayerDetailId);
  if (fitnessBulkEntryOpen) return renderFitnessBulkEntry();
  if (fitnessRankingOpen) return renderFitnessRankingPage();
  const testCatalog=Array.isArray(data.preferences?.fitnessTestCatalog)?data.preferences.fitnessTestCatalog:[];
  const fitnessCategories=getFitnessTestCategories();
  if (!data.players.some((player) => player.id === fitnessPlayerFilter)) fitnessPlayerFilter = "";
  const branches = Array.isArray(data.branches) ? data.branches : [];
  if (fitnessBranchFilter && !branches.some((branch) => String(branch.id) === String(fitnessBranchFilter))) fitnessBranchFilter = "";
  const branchPlayers = data.players.filter((player) => {
    const branchId = player.branch || player.branch_id || "";
    return (!fitnessBranchFilter || String(branchId) === String(fitnessBranchFilter))
      && (!fitnessPlayerFilter || String(player.id) === String(fitnessPlayerFilter));
  });
  const groups = [...new Set(branchPlayers.map((player) => String(player.group || "").trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "th"));
  if (fitnessGroupFilter && !groups.includes(fitnessGroupFilter)) fitnessGroupFilter = "";
  const scopedPlayers = branchPlayers.filter((player) => !fitnessGroupFilter || String(player.group || "") === fitnessGroupFilter);
  const searchTerm = String(fitnessSearch || "").trim().toLocaleLowerCase();
  const visiblePlayers = scopedPlayers.filter((player) => {
    const branchName = displayNameFor("branches", player.branch || player.branch_id || "");
    return !searchTerm || [player.nickname, player.name, player.group, branchName]
      .some((value) => String(value || "").toLocaleLowerCase().includes(searchTerm));
  }).sort((a, b) => {
    if (fitnessSort === "age") return (Number(a.age) || 0) - (Number(b.age) || 0) || String(a.nickname || a.name || "").localeCompare(String(b.nickname || b.name || ""), "th");
    if (fitnessSort === "name") return String(a.name || a.nickname || "").localeCompare(String(b.name || b.nickname || ""), "th");
    return String(a.nickname || a.name || "").localeCompare(String(b.nickname || b.name || ""), "th");
  });
  const visiblePlayerIds = new Set(visiblePlayers.map((player) => String(player.id)));
  const tests = data.fitnessTests.filter((item) => visiblePlayerIds.has(String(item.playerId)))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const uniqueTests = [...new Set(tests.map((item) => item.test))];
  const testedPlayers = new Set(tests.map((item) => String(item.playerId)));
  const branchOptions = branches.map((branch) => `<option value="${escapeHTML(branch.id)}" ${String(branch.id) === String(fitnessBranchFilter) ? "selected" : ""}>${escapeHTML(branch.name || branch.id)}</option>`).join("");
  const groupButtons = [`<button type="button" class="fitness-group-chip ${fitnessGroupFilter ? "" : "active"}" data-action="fitness-group-filter" data-group="" aria-pressed="${!fitnessGroupFilter}">ทั้งหมด <b>${branchPlayers.length}</b></button>`,
    ...groups.map((group) => {
      const count = branchPlayers.filter((player) => String(player.group || "") === group).length;
      return `<button type="button" class="fitness-group-chip ${fitnessGroupFilter === group ? "active" : ""}" data-action="fitness-group-filter" data-group="${escapeHTML(group)}" aria-pressed="${fitnessGroupFilter === group}">${escapeHTML(group)} <b>${count}</b></button>`;
    })].join("");
  const latestByPlayer = new Map();
  data.fitnessTests.forEach((item) => {
    const id = String(item.playerId);
    if (!latestByPlayer.has(id)) latestByPlayer.set(id, []);
    latestByPlayer.get(id).push(item);
  });
  latestByPlayer.forEach((items) => items.sort((a, b) => String(b.date).localeCompare(String(a.date))));
  const playerCards = visiblePlayers.map((player) => {
    const history = latestByPlayer.get(String(player.id)) || [];
    const last = history[0];
    const testSummary = last
      ? `${history.length} ครั้ง · ล่าสุด ${formatDate(last.date)}`
      : "ยังไม่มีผลทดสอบ";
    const lastResult = last
      ? `${last.test || "ทดสอบ"} · ${last.result ?? "—"} ${last.unit || ""}`.trim()
      : "เพิ่มผลทดสอบเพื่อเริ่มติดตาม";
    const trend = last ? fitnessPlayerTrendMarkup(history, last) : "";
    return `<button type="button" class="fitness-player-card" data-player-profile-page="fitness" data-player-id="${escapeHTML(player.id)}">
      ${renderPlayerAvatar(player, "fitness-player-avatar")}
      <span class="fitness-player-copy"><strong>${escapeHTML(player.nickname || player.name || "ไม่ระบุชื่อ")}</strong><small>${escapeHTML(player.name && player.name !== player.nickname ? player.name : player.group || "ไม่ระบุรุ่น")}${player.group && player.nickname ? ` · ${escapeHTML(player.group)}` : ""}</small><span class="fitness-player-last">${escapeHTML(lastResult)}</span>${trend}<small class="fitness-player-meta">${escapeHTML(testSummary)}</small></span>
      <span class="fitness-player-chevron" aria-hidden="true">›</span>
    </button>`;
  }).join("");
  const catalogEntries=testCatalog.length
    ?`<ul class="fitness-catalog-list">${testCatalog.map((item)=>`<li><span><strong>${escapeHTML(item.name)}</strong><small>${escapeHTML(fitnessCategories.includes(item.category) ? item.category : "อื่นๆ")} · ${escapeHTML(item.unit||"ไม่ระบุหน่วย")}</small></span>${canEditAcademy()?`<button type="button" class="fitness-catalog-remove" data-action="fitness-delete-test-type" data-test-type-id="${escapeHTML(item.id)}" aria-label="ลบรายการ ${escapeHTML(item.name)}">ลบ</button>`:""}</li>`).join("")}</ul>`
    :`<p class="fitness-catalog-empty">ยังไม่มีรายการที่บันทึกไว้ · เพิ่มรายการด้านบนเพื่อใช้ซ้ำในแบบฟอร์มผลทดสอบ</p>`;
  const fitnessCategoryOptions = fitnessCategories
    .map((category) => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join("");
  const fitnessCategoryManager = fitnessCategoryManagerMarkup(fitnessCategories);
  const fitnessCategoryForm=canEditAcademy()
    ?fitnessCategoryFormMarkup()
    :"";
  const catalogForm=canEditAcademy()
    ?`<form id="fitness-test-catalog-form" class="fitness-catalog-form"><label>ชื่อรายการ<input name="name" type="text" required maxlength="80" placeholder="เช่น วิ่ง 20 เมตร"></label><label>หมวดหมู่<select name="category" required><option value="">เลือกหมวดหมู่</option>${fitnessCategoryOptions}</select></label><label>หน่วย (ถ้ามี)<input name="unit" type="text" maxlength="40" placeholder="วินาที / เมตร / ครั้ง"></label><button type="submit" class="button button-primary">บันทึกรายการ</button></form>`
    :`<p class="fitness-catalog-readonly">บัญชีนี้ดูรายการได้ แต่ไม่มีสิทธิ์เพิ่มหรือลบรายการ</p>`;
  const testSummaries = uniqueTests.map((test) => {
    const results = fitnessTestLatestResults(test, visiblePlayers);
    const average = fitnessTestAverage(results);
    const catalogItem = testCatalog.find((item) => item.name === test);
    const unit = catalogItem?.unit || results[0]?.unit || "";
    const category = fitnessCategories.includes(catalogItem?.category) ? catalogItem.category : "อื่นๆ";
    return { test, results, average, unit, category };
  });
  const teamReportHistory = testSummaries.length
    ? `<div class="table-wrap"><table class="fitness-team-report-table"><thead><tr><th>รายการทดสอบ</th><th>ผู้เข้าทดสอบ</th><th>ค่าเฉลี่ย / เวลาเฉลี่ย</th><th>รอบล่าสุด</th><th>รายละเอียด</th></tr></thead><tbody>${testSummaries.map(({ test, results, average, unit, category }) => `<tr><td><strong>${escapeHTML(test)}</strong><small>${escapeHTML(category)}${unit ? ` · ${escapeHTML(unit)}` : ""}</small></td><td>${results.length} / ${visiblePlayers.length} คน</td><td>${average === null ? "—" : `${escapeHTML(average)} ${escapeHTML(unit)}`}</td><td>${results[0]?.date ? escapeHTML(formatDate(results[0].date)) : "—"}</td><td><button type="button" class="fitness-team-report-detail-button" data-action="fitness-team-report-detail" data-test-name="${escapeHTML(test)}">ดูรายละเอียด <span aria-hidden="true">›</span></button></td></tr>`).join("")}</tbody></table></div>`
    : `<div class="empty-state">ยังไม่มีผลทดสอบสำหรับสรุปรายงานทีม</div>`;
  const teamReportSubtitle = `ภาพรวมผลทดสอบ ${fitnessGroupFilter ? `รุ่น ${fitnessGroupFilter}` : "ทุกกลุ่ม"}${fitnessBranchFilter ? ` · ${displayNameFor("branches", fitnessBranchFilter)}` : ""}`;
  const playerReportSubtitle = `${visiblePlayers.length} คน · เลือกนักเตะเพื่อดูประวัติผลทดสอบ`;
  const teamReportContent = `<div class="fitness-stats-grid">
      ${statCard("รายการทดสอบ", uniqueTests.length, "↗", "ชนิดการทดสอบ")}
      ${statCard("ผลที่บันทึก", tests.length, "▤", "ผลประเมินทั้งหมด", "blue")}
      ${statCard("นักเตะที่ประเมิน", testedPlayers.size, "♟", "ผู้เล่นที่มีผลทดสอบ", "green")}
      ${statCard("รอบล่าสุด", tests.length ? formatDate(tests[0].date) : "—", "▦", "วันที่ทดสอบ", "orange")}</div><section class="fitness-team-report-history"><h3>สรุปผลแยกตามรายการทดสอบ</h3>${teamReportHistory}</section><div class="fitness-team-report-actions"><button type="button" class="button button-secondary" data-close-dialog>ปิดรายงาน</button></div>`;
  const fitnessTestSets = fitnessTestSetsMarkup(testCatalog);
  return `<div class="fitness-dashboard">
    <header class="fitness-hero"><span class="fitness-hero-icon" aria-hidden="true">⚡</span><div><p class="fitness-eyebrow">PLAYER PERFORMANCE</p><h2>ทดสอบสมรรถภาพ</h2><p>ติดตามความแข็งแรง ความเร็ว และพัฒนาการของนักเตะ</p></div><button type="button" class="fitness-hero-add" data-add-record="fitness">＋ บันทึกผล</button></header>
    <details class="fitness-test-catalog"><summary class="fitness-test-callout"><span class="fitness-callout-icon" aria-hidden="true">▣</span><span><strong>รายการทดสอบที่บันทึกไว้</strong><small>เพิ่มรายการประจำ ${testCatalog.length} รายการ · ใช้ซ้ำเมื่อลงผล</small></span><span class="fitness-callout-arrow" aria-hidden="true">›</span></summary><div class="fitness-catalog-panel">${fitnessCategoryForm}${fitnessCategoryManager}${catalogForm}${catalogEntries}<p class="fitness-catalog-note">หมวดหมู่และรายการทดสอบจะบันทึกไว้ใน Supabase · “อื่นๆ” เป็นหมวดหมู่สำรองสำหรับรายการที่ยังไม่จัดหมวด · การลบรายการจะไม่ลบประวัติผลทดสอบเดิม</p></div></details>
    ${fitnessTestSets}
    <div class="fitness-view-actions"><button type="button" class="fitness-view-primary" data-action="bulk-fitness-open">＋ กรอกทั้งรุ่น</button><button type="button" class="fitness-view-secondary" data-action="fitness-open-ranking">🏆 อันดับในรุ่น</button></div>
    <div class="fitness-filter-bar"><label class="fitness-branch-filter"><span aria-hidden="true">⌖</span><span>สนาม</span><select id="fitness-branch-filter" aria-label="กรองตามสนาม"><option value="">ทุกสนาม</option>${branchOptions}</select></label><div class="fitness-group-filters" role="group" aria-label="กรองตามรุ่น"><span class="fitness-filter-label">รุ่น</span>${groupButtons}</div></div>
    <details class="fitness-team-summary" id="fitness-team-summary"><summary><span>▸ สรุปสมรรถภาพทีม</span><b>${visiblePlayers.length} คน</b></summary><div class="fitness-stats-grid">
      ${statCard("รายการทดสอบ", uniqueTests.length, "↗", "ชนิดการทดสอบ")}
      ${statCard("ผลที่บันทึก", tests.length, "▤", "ผลประเมินทั้งหมด", "blue")}
      ${statCard("นักเตะที่ประเมิน", testedPlayers.size, "♟", "ผู้เล่นที่มีผลทดสอบ", "green")}
      ${statCard("รอบล่าสุด", tests.length ? formatDate(tests[0].date) : "—", "▦", "วันที่ทดสอบ", "orange")}</div><section class="fitness-team-report-history"><h3>ผลแยกตามรายการทดสอบ</h3>${teamReportHistory}</section></details>
    <div class="fitness-report-cards"><button type="button" class="fitness-report-card team" data-action="fitness-team-report-open"><span class="fitness-report-icon" aria-hidden="true">▥</span><span><strong>รายงานทีม</strong><small>ภาพรวมผลทดสอบทั้งหมด</small></span><b aria-hidden="true">›</b></button><button type="button" class="fitness-report-card player" data-action="fitness-player-report-open"><span class="fitness-report-icon" aria-hidden="true">♙</span><span><strong>รายงานรายคน</strong><small>ติดตามผลแยกตามนักเตะ</small></span><b aria-hidden="true">›</b></button></div>
    <dialog class="fitness-team-report-dialog" id="fitness-team-report-dialog" aria-labelledby="fitness-team-report-title" data-overview-subtitle="${escapeHTML(teamReportSubtitle)}"><header><span class="fitness-report-icon" aria-hidden="true">▥</span><div><h2 id="fitness-team-report-title">รายงานทีม</h2><p id="fitness-team-report-subtitle">${escapeHTML(teamReportSubtitle)}</p></div><button type="button" data-close-dialog aria-label="ปิดรายงาน">×</button></header><div class="fitness-team-report-body" id="fitness-team-report-content">${teamReportContent}</div></dialog>
    <dialog class="fitness-team-report-dialog fitness-player-report-dialog" id="fitness-player-report-dialog" aria-labelledby="fitness-player-report-title" data-overview-subtitle="${escapeHTML(playerReportSubtitle)}"><header><span class="fitness-report-icon" aria-hidden="true">♙</span><div><h2 id="fitness-player-report-title">รายงานรายคน</h2><p id="fitness-player-report-subtitle">${escapeHTML(playerReportSubtitle)}</p></div><button type="button" data-close-dialog aria-label="ปิดรายงานรายคน">×</button></header><div class="fitness-team-report-body" id="fitness-player-report-content">${renderFitnessPlayerReportList(visiblePlayers)}</div></dialog>
    <section class="fitness-roster-section" id="fitness-roster"><div class="fitness-roster-heading"><div><h3>นักเตะในรุ่น</h3><p>เลือกนักเตะเพื่อดูประวัติผลทดสอบ</p></div><span class="fitness-visible-count" id="fitness-visible-count">แสดง ${visiblePlayers.length} จาก ${scopedPlayers.length} คน</span></div>
      <div class="fitness-roster-toolbar"><label class="fitness-search"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="fitness-player-search" type="search" value="${escapeHTML(fitnessSearch)}" placeholder="ค้นหานักเตะ" aria-label="ค้นหานักเตะ"></label><div class="fitness-sort" role="group" aria-label="เรียงรายชื่อนักเตะ"><span>เรียง:</span>${[["nickname","ชื่อเล่น"],["name","ชื่อจริง"],["age","รุ่น"]].map(([key,label])=>`<button type="button" data-action="fitness-sort-player" data-sort="${key}" aria-pressed="${fitnessSort===key}" class="${fitnessSort===key?"active":""}">${label}</button>`).join("")}</div></div>
      <div class="fitness-player-grid">${playerCards||`<div class="fitness-empty">${searchTerm?"ไม่พบนักเตะที่ตรงกับคำค้นหา":"ยังไม่มีนักเตะในตัวกรองนี้"}<button type="button" class="button button-secondary" data-action="fitness-group-filter" data-group="">ล้างตัวกรอง</button></div>`}</div>
    </section>
  </div>`;
}

function getGymExerciseCatalog() {
  const saved = Array.isArray(data.preferences?.gymExerciseCatalog)
    ? data.preferences.gymExerciseCatalog
    : null;
  const defaults = ["Squat", "Bench Press", "Deadlift", "Overhead Press", "Lunge"];
  const logged = data.gymLogs.map((item) => item.exercise);
  const source = saved || [...defaults, ...logged];
  return [...new Set(source.map((item) => String(item || "").trim()).filter(Boolean))];
}

function getGymExistingLog(playerId, date = gymBulkDateValue, exercise = gymBulkExercise) {
  return data.gymLogs.find((item) => String(item.playerId) === String(playerId)
    && item.date === date && item.exercise === exercise);
}

function gymPlayerEntryValues(playerId, existing = getGymExistingLog(playerId)) {
  const draft = gymBulkResults[String(playerId)] || {};
  return {
    weight: Object.prototype.hasOwnProperty.call(draft, "weight") ? draft.weight : existing?.weight ?? "",
    reps: Object.prototype.hasOwnProperty.call(draft, "reps") ? draft.reps : existing?.reps ?? "",
    sets: Object.prototype.hasOwnProperty.call(draft, "sets") ? draft.sets : existing?.sets ?? ""
  };
}

function gymPlayerHasEntry(playerId, existing = getGymExistingLog(playerId)) {
  return Object.values(gymPlayerEntryValues(playerId, existing))
    .some((value) => String(value ?? "").trim() !== "");
}

function gymBulkEntryData() {
  const branches = Array.isArray(data.branches) ? data.branches : [];
  if (gymBulkBranchFilter && !branches.some((branch) => String(branch.id) === String(gymBulkBranchFilter))) {
    gymBulkBranchFilter = "";
  }
  const branchPlayers = data.players.filter((player) => !gymBulkBranchFilter
    || String(player.branch || player.branch_id || "") === String(gymBulkBranchFilter));
  const groups = [...new Set(branchPlayers.map((player) => String(player.group || "").trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "th"));
  if (gymBulkGroupFilter && !groups.includes(gymBulkGroupFilter)) gymBulkGroupFilter = "";
  let players = branchPlayers.filter((player) => !gymBulkGroupFilter
    || String(player.group || "").trim() === gymBulkGroupFilter);
  const search = gymBulkSearch.trim().toLocaleLowerCase();
  if (search) {
    players = players.filter((player) => `${player.nickname || ""} ${player.name || ""} ${player.group || ""}`
      .toLocaleLowerCase().includes(search));
  }
  if (gymBulkAttendanceOnly) {
    players = players.filter((player) => isAttendanceRpeEligible(player.id, gymBulkDateValue));
  }
  if (gymBulkStatusFilter === "unrecorded") {
    players = players.filter((player) => !gymPlayerHasEntry(player.id));
  } else if (gymBulkStatusFilter === "recorded") {
    players = players.filter((player) => gymPlayerHasEntry(player.id));
  }
  players.sort((a, b) => String(a.nickname || a.name || "").localeCompare(String(b.nickname || b.name || ""), "th"));
  return { branches, branchPlayers, groups, players };
}

function gymBulkGroupButtons(groups, branchPlayers) {
  return [`<button type="button" class="gym-group-chip ${gymBulkGroupFilter ? "" : "active"}" data-action="gym-group-filter" data-group="" aria-pressed="${!gymBulkGroupFilter}">ทั้งหมด <b>${branchPlayers.length}</b></button>`,
    ...groups.map((group) => {
      const count = branchPlayers.filter((player) => String(player.group || "").trim() === group).length;
      return `<button type="button" class="gym-group-chip ${gymBulkGroupFilter === group ? "active" : ""}" data-action="gym-group-filter" data-group="${escapeHTML(group)}" aria-pressed="${gymBulkGroupFilter === group}">${escapeHTML(group)} <b>${count}</b></button>`;
    })].join("");
}

function gymBulkPlayerCards(players) {
  if (!players.length) {
    return `<div class="gym-empty"><span aria-hidden="true">♟</span><strong>${data.players.length ? "ไม่พบนักเตะในตัวกรองนี้" : "ยังไม่มีรายชื่อนักเตะ"}</strong><small>${data.players.length ? "ลองเปลี่ยนตัวกรองหรือวันที่เลือก" : "เพิ่มรายชื่อนักเตะก่อนเริ่มบันทึก"}</small></div>`;
  }
  return players.map((player) => {
    const playerId = String(player.id);
    const existing = getGymExistingLog(playerId);
    const values = gymPlayerEntryValues(playerId, existing);
    const hasInput = gymPlayerHasEntry(playerId, existing);
    const status = gymBulkResults[playerId] ? "มีรายการแก้ไข" : existing ? "บันทึกแล้ว" : "ยังไม่กรอก";
    return `<article class="gym-player-card ${hasInput ? "has-entry" : ""}" data-gym-player-card="${escapeHTML(playerId)}">
      <div class="gym-player-heading">${renderPlayerAvatar(player, "gym-player-avatar")}<span><strong>${escapeHTML(player.nickname || player.name || "ไม่ระบุชื่อ")}</strong><small>${escapeHTML(player.group || "ไม่ระบุรุ่น")}</small></span><small class="gym-player-status">${status}</small></div>
      <div class="gym-player-fields">
        <label><span>น้ำหนัก <small>(${escapeHTML(gymBulkUnit)})</small></span><input type="number" min="0" step="any" inputmode="decimal" placeholder="kg" value="${escapeHTML(values.weight)}" data-gym-bulk-value data-player-id="${escapeHTML(playerId)}" data-field="weight" aria-label="น้ำหนักของ ${escapeHTML(player.nickname || player.name || "นักเตะ")}" ${canEditAcademy() ? "" : "disabled"}></label>
        <label><span>ครั้ง (reps)</span><input type="number" min="0" step="1" inputmode="numeric" placeholder="reps" value="${escapeHTML(values.reps)}" data-gym-bulk-value data-player-id="${escapeHTML(playerId)}" data-field="reps" aria-label="จำนวนครั้งของ ${escapeHTML(player.nickname || player.name || "นักเตะ")}" ${canEditAcademy() ? "" : "disabled"}></label>
        <label><span>เซ็ต (sets)</span><input type="number" min="0" step="1" inputmode="numeric" placeholder="sets" value="${escapeHTML(values.sets)}" data-gym-bulk-value data-player-id="${escapeHTML(playerId)}" data-field="sets" aria-label="จำนวนเซ็ตของ ${escapeHTML(player.nickname || player.name || "นักเตะ")}" ${canEditAcademy() ? "" : "disabled"}></label>
      </div>
    </article>`;
  }).join("");
}

function gymExerciseManagerMarkup(exercises) {
  if (!gymExerciseManagerOpen) return "";
  return `<section class="gym-exercise-manager" aria-label="จัดการท่าฝึก">
    <div class="gym-exercise-manager-add"><label for="gym-exercise-new-name">เพิ่มท่าฝึก</label><input id="gym-exercise-new-name" type="text" maxlength="80" placeholder="เช่น Romanian Deadlift"><button type="button" data-action="gym-exercise-add" ${canEditAcademy() ? "" : "disabled"}>เพิ่มท่า</button></div>
    <div class="gym-exercise-manager-list">${exercises.map((exercise) => `<span>${escapeHTML(exercise)}<button type="button" data-action="gym-exercise-delete" data-exercise="${escapeHTML(exercise)}" aria-label="ลบท่า ${escapeHTML(exercise)}" ${canEditAcademy() ? "" : "disabled"}>×</button></span>`).join("") || "<small>ยังไม่มีรายการท่าฝึก</small>"}</div>
  </section>`;
}

function renderGymBulkEntry() {
  const exercises = getGymExerciseCatalog();
  if (!exercises.includes(gymBulkExercise)) gymBulkExercise = exercises[0] || "";
  const { branches, branchPlayers, groups, players } = gymBulkEntryData();
  const branchesOptions = branches.map((branch) => `<option value="${escapeHTML(branch.id)}" ${String(branch.id) === String(gymBulkBranchFilter) ? "selected" : ""}>${escapeHTML(branch.name || branch.id)}</option>`).join("");
  const exerciseOptions = exercises.map((exercise) => `<option value="${escapeHTML(exercise)}" ${exercise === gymBulkExercise ? "selected" : ""}>${escapeHTML(exercise)}</option>`).join("");
  const filledCount = Object.values(gymBulkResults).filter((draft) => Object.values(draft || {})
    .some((value) => String(value ?? "").trim() !== "")).length;
  const attendedCount = branchPlayers.filter((player) => isAttendanceRpeEligible(player.id, gymBulkDateValue)).length;
  const existingPlayerCount = new Set(data.gymLogs.filter((item) => item.date === gymBulkDateValue
    && item.exercise === gymBulkExercise).map((item) => String(item.playerId))).size;
  return `<form id="gym-bulk-form" class="gym-entry-form">
    <section class="gym-entry-settings">
      <label>ท่า<select id="gym-bulk-exercise" name="exercise" required>${exerciseOptions || '<option value="">เพิ่มท่าฝึกก่อน</option>'}</select></label>
      <label>อุปกรณ์<select id="gym-bulk-equipment" name="equipment"><option ${gymBulkEquipment === "Barbell" ? "selected" : ""}>Barbell</option><option ${gymBulkEquipment === "Dumbbell" ? "selected" : ""}>Dumbbell</option><option ${gymBulkEquipment === "Machine" ? "selected" : ""}>Machine</option><option ${gymBulkEquipment === "Cable" ? "selected" : ""}>Cable</option><option ${gymBulkEquipment === "Resistance band" ? "selected" : ""}>Resistance band</option><option ${gymBulkEquipment === "Bodyweight" ? "selected" : ""}>Bodyweight</option><option ${gymBulkEquipment === "Other" ? "selected" : ""}>Other</option></select></label>
      <label>หน่วยน้ำหนัก<select id="gym-bulk-unit" name="unit"><option ${gymBulkUnit === "kg" ? "selected" : ""}>kg</option><option ${gymBulkUnit === "lb" ? "selected" : ""}>lb</option></select></label>
      <label>วันที่<input id="gym-bulk-date" name="date" type="date" value="${escapeHTML(gymBulkDateValue)}" required></label>
    </section>
    <div class="gym-entry-toolbar"><button type="button" class="gym-manage-exercises" data-action="gym-exercise-manager-toggle" aria-expanded="${gymExerciseManagerOpen}">＋ จัดการท่าฝึก (เพิ่ม/ลบ)</button></div>
    ${gymExerciseManagerMarkup(exercises)}
    <section class="gym-entry-filters">
      <label class="gym-branch-filter"><span>สนาม:</span><select id="gym-bulk-branch-filter" aria-label="กรองตามสนาม"><option value="">ทุกสนาม</option>${branchesOptions}</select></label>
      <span class="gym-group-icon" aria-hidden="true">♟</span><div class="gym-group-filters" role="group" aria-label="กรองตามรุ่น">${gymBulkGroupButtons(groups, branchPlayers)}</div>
    </section>
    <div class="gym-entry-quick-filters" role="group" aria-label="กรองสถานะการบันทึก">${[["all","ทั้งหมด"],["unrecorded","ยังไม่กรอก"],["recorded","กรอกแล้ว"]].map(([value,label]) => `<button type="button" class="${gymBulkStatusFilter === value ? "active" : ""}" data-action="gym-status-filter" data-status="${value}" aria-pressed="${gymBulkStatusFilter === value}">${label}</button>`).join("")}</div>
    <p class="gym-entry-guidance">กรอกเฉพาะนักเตะที่ฝึกในวันนี้ · เว้นช่องว่างได้สำหรับคนที่ไม่ได้เข้าร่วม</p>
    <section class="gym-roster-section">
      <div class="gym-roster-tools"><label class="gym-player-search">ค้นหานักเตะ<input id="gym-player-search" type="search" value="${escapeHTML(gymBulkSearch)}" placeholder="ชื่อ / ชื่อเล่น" aria-label="ค้นหานักเตะ"></label><label class="gym-attendance-filter"><input id="gym-attendance-only" type="checkbox" ${gymBulkAttendanceOnly ? "checked" : ""}> เฉพาะคนที่มา <b>${attendedCount}</b> ราย (${escapeHTML(formatDate(gymBulkDateValue))})</label></div>
      <div class="gym-roster-heading"><strong>รายชื่อนักเตะ</strong><span>${players.length} คน</span></div>
      <div class="gym-player-grid">${gymBulkPlayerCards(players)}</div>
    </section>
    <footer class="gym-savebar"><div><strong>กรอกแล้ว <span id="gym-bulk-filled-count">${filledCount}</span> คน · มีข้อมูลบันทึกแล้ว ${existingPlayerCount} คน</strong><small>ข้อมูลจะถูกแยกบันทึกตามนักเตะ</small></div><button type="submit" ${canEditAcademy() ? "" : "disabled"}>บันทึกค่าที่กรอก (${filledCount} คน)</button></footer>
  </form>`;
}

function updateGymBulkEntryProgress() {
  const filledCount = Object.values(gymBulkResults).filter((draft) => Object.values(draft || {})
    .some((value) => String(value ?? "").trim() !== "")).length;
  const counter = $("#gym-bulk-filled-count");
  if (counter) counter.textContent = String(filledCount);
  const button = $("#gym-bulk-form button[type='submit']");
  if (button) button.textContent = `บันทึกค่าที่กรอก (${filledCount} คน)`;
  document.querySelectorAll("[data-gym-player-card]").forEach((card) => {
    const values = [...card.querySelectorAll("[data-gym-bulk-value]")];
    const hasInput = values.some((input) => String(input.value || "").trim() !== "");
    const hasSavedEntry = Boolean(getGymExistingLog(card.dataset.gymPlayerCard));
    card.classList.toggle("has-entry", hasInput);
    const status = card.querySelector(".gym-player-status");
    if (status) status.textContent = hasInput ? "มีรายการแก้ไข" : hasSavedEntry ? "บันทึกแล้ว" : "ยังไม่กรอก";
  });
}

function renderGymRankings() {
  const exercises = getGymExerciseCatalog();
  if (!exercises.includes(gymRankingExercise)) gymRankingExercise = exercises[0] || "";
  const { branches, branchPlayers, groups } = gymBulkEntryData();
  const exerciseLogs = data.gymLogs.filter((item) => item.exercise === gymRankingExercise
    && String(item.weight ?? "").trim() !== "" && Number.isFinite(Number(item.weight)));
  const equipmentOptions = [...new Set(exerciseLogs.map((item) => String(item.equipment || "ไม่ระบุอุปกรณ์")))];
  if (!equipmentOptions.includes(gymRankingEquipment)) gymRankingEquipment = equipmentOptions[0] || "";
  const rankedPlayers = branchPlayers.filter((player) => !gymBulkGroupFilter
    || String(player.group || "").trim() === gymBulkGroupFilter)
    .map((player) => {
      const best = exerciseLogs.filter((item) => String(item.playerId) === String(player.id)
        && String(item.equipment || "ไม่ระบุอุปกรณ์") === gymRankingEquipment)
        .map((item) => ({
          ...item,
          equivalentKg: Number(item.weight) * (String(item.unit || "kg").toLocaleLowerCase() === "lb" ? 0.45359237 : 1)
        }))
        .sort((a, b) => b.equivalentKg - a.equivalentKg)[0];
      return best ? { player, best } : null;
    }).filter(Boolean)
    .sort((a, b) => b.best.equivalentKg - a.best.equivalentKg);
  return `<section class="gym-ranking-panel">
    <div class="gym-ranking-heading"><div><h3>อันดับน้ำหนักสูงสุด</h3><p>ท่าและอุปกรณ์เดียวกัน · เทียบน้ำหนักเป็น kg</p></div><label>ท่าฝึก<select id="gym-ranking-exercise">${exercises.map((exercise) => `<option value="${escapeHTML(exercise)}" ${exercise === gymRankingExercise ? "selected" : ""}>${escapeHTML(exercise)}</option>`).join("")}</select></label><label>อุปกรณ์<select id="gym-ranking-equipment">${equipmentOptions.map((equipment) => `<option value="${escapeHTML(equipment)}" ${equipment === gymRankingEquipment ? "selected" : ""}>${escapeHTML(equipment)}</option>`).join("")}</select></label></div>
    <div class="gym-entry-filters"><label class="gym-branch-filter"><span>สนาม:</span><select id="gym-bulk-branch-filter" aria-label="กรองตามสนาม"><option value="">ทุกสนาม</option>${branches.map((branch) => `<option value="${escapeHTML(branch.id)}" ${String(branch.id) === String(gymBulkBranchFilter) ? "selected" : ""}>${escapeHTML(branch.name || branch.id)}</option>`).join("")}</select></label><span class="gym-group-icon" aria-hidden="true">♟</span><div class="gym-group-filters" role="group" aria-label="กรองตามรุ่น">${gymBulkGroupButtons(groups, branchPlayers)}</div></div>
    <div class="gym-ranking-list">${rankedPlayers.map(({ player, best }, index) => `<article class="gym-ranking-row"><b>${index + 1}</b>${renderPlayerAvatar(player, "gym-ranking-avatar")}<span><strong>${escapeHTML(player.nickname || player.name || "ไม่ระบุชื่อ")}</strong><small>${escapeHTML(player.group || "ไม่ระบุรุ่น")} · ${escapeHTML(formatDate(best.date))} · ${escapeHTML(best.equipment || "ไม่ระบุอุปกรณ์")}</small></span><strong>${escapeHTML(Number(best.equivalentKg.toFixed(1)).toLocaleString("th-TH"))} kg</strong></article>`).join("") || `<div class="gym-empty"><strong>ยังไม่มีผลสำหรับท่านี้และอุปกรณ์นี้</strong><small>บันทึกการฝึกเพื่อเริ่มจัดอันดับ</small></div>`}</div>
  </section>`;
}

function renderGym() {
  const logs = data.gymLogs;
  const exercises = [...new Set(logs.map((item) => item.exercise))];
  const totalSets = logs.reduce((sum, item) => sum + Number(item.sets || 0), 0);
  return `<div class="gym-workspace">
    <header class="gym-banner"><span aria-hidden="true">🏋️</span><div><strong>บันทึกการฝึกในยิม</strong><small>เลือกท่า + อุปกรณ์ แล้วกรอกน้ำหนักเป็นรายคน</small></div></header>
    <nav class="gym-tabs" role="tablist" aria-label="หน้าบันทึกการฝึกในยิม"><button type="button" data-action="gym-tab" data-tab="ranking" class="${gymActiveTab === "ranking" ? "active" : ""}" role="tab" aria-selected="${gymActiveTab === "ranking"}">🏆 อันดับ</button><button type="button" data-action="gym-tab" data-tab="entry" class="${gymActiveTab === "entry" ? "active" : ""}" role="tab" aria-selected="${gymActiveTab === "entry"}">▤ กรอกท่า</button></nav>
    ${gymActiveTab === "ranking" ? renderGymRankings() : renderGymBulkEntry()}
    ${gymActiveTab === "entry" ? `<details class="gym-history"><summary>ประวัติการฝึกและรายการทั้งหมด</summary><div class="stats-grid">${statCard("ท่าฝึก", exercises.length, "▤", "รายการที่บันทึก")}${statCard("จำนวนเซ็ต", totalSets, "↗", "รวมจากบันทึก", "blue")}${statCard("นักเตะ", new Set(logs.map((item) => item.playerId)).size, "♟", "ผู้เข้าร่วมฝึก", "green")}${statCard("กิจกรรมล่าสุด", logs.length ? formatDate(logs[0].date) : "—", "▦", "วันที่บันทึก", "orange")}</div><section class="panel"><div class="panel-heading"><div><h3>รายการฝึก</h3><p>จัดการบันทึกที่เคยบันทึกไว้</p></div><button class="button button-secondary button-small" data-action="bulk-gym-open">กรอกทั้งกลุ่ม</button></div>${renderCollectionPage("gym")}</section></details>` : ""}
  </div>`;
}

function renderDevelopmentRoundHistory(records) {
  const roundsByKey=new Map();
  records.filter((item)=>item.date&&Number(item.rating)>0&&Number(item.rating)<=5).forEach((item)=>{
    const date=String(item.date);
    const roundId=String(item.roundId||"");
    const key=roundId?`id:${roundId}`:`date:${date}`;
    if(!roundsByKey.has(key))roundsByKey.set(key,{date,order:Number(item.roundOrder)||0,key,ratings:[]});
    roundsByKey.get(key).ratings.push(Number(item.rating));
  });
  const rounds=[...roundsByKey.values()]
    .map((round)=>({...round,average:round.ratings.reduce((sum,value)=>sum+value,0)/round.ratings.length}))
    .sort((a,b)=>a.date.localeCompare(b.date)||a.order-b.order||a.key.localeCompare(b.key))
    .slice(-6);
  if(!rounds.length)return `<div class="development-history-empty">ยังไม่มีผลประเมินที่มีคะแนนสำหรับแสดงกราฟ</div>`;
  const width=600,height=230,left=48,right=580,top=18,bottom=176;
  const points=rounds.map((round,index)=>{
    const x=rounds.length===1?(left+right)/2:left+(right-left)*index/(rounds.length-1);
    const y=bottom-(round.average-1)/4*(bottom-top);
    return {...round,x,y};
  });
  const grid=[1,2,3,4,5].map((score)=>{
    const y=bottom-(score-1)/4*(bottom-top);
    return `<line x1="${left}" y1="${y}" x2="${right}" y2="${y}" /><text x="30" y="${y+4}">${score}</text>`;
  }).join("");
  return `<svg class="development-history-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="กราฟคะแนนเฉลี่ย ${rounds.length} รอบล่าสุด">
    <g class="development-history-grid">${grid}</g>
    <polyline points="${points.map((point)=>`${point.x},${point.y}`).join(" ")}" />
    ${points.map((point,index)=>`<g><circle cx="${point.x}" cy="${point.y}" r="5"><title>รอบ ${index+1} · ${escapeHTML(formatDate(point.date))}: ${point.average.toFixed(1)} / 5</title></circle><text class="development-history-score" x="${point.x}" y="${point.y-12}">${point.average.toFixed(1)}</text><text class="development-history-date" x="${point.x}" y="${bottom+23}">${escapeHTML(formatDate(point.date))}</text></g>`).join("")}
  </svg>`;
}

function renderDevelopment() {
  if (!data.players.some((player) => player.id === developmentPlayerFilter)) developmentPlayerFilter = data.players[0]?.id || "";
  const player = data.players.find((item) => item.id === developmentPlayerFilter);
  const developmentBranches=Array.isArray(data.branches)?data.branches:[];
  if(developmentBranchFilter&&!developmentBranches.some((branch)=>String(branch.id)===String(developmentBranchFilter)))developmentBranchFilter="";
  const activePlayers=data.players.filter((item)=>!["ย้ายอคาเดมี","จบหลักสูตร"].includes(item.status));
  const playerBranchId=(item)=>String(item.branch||item.branch_id||item.branchId||"");
  const selectedBranch=developmentBranches.find((branch)=>String(branch.id)===String(developmentBranchFilter));
  const belongsToBranch=(item,branch)=>playerBranchId(item)===String(branch.id)
    ||Boolean(branch.name)&&playerBranchId(item)===String(branch.name);
  const branchPlayers=activePlayers.filter((item)=>!developmentBranchFilter||belongsToBranch(item,selectedBranch||{}));
  const groups=[...new Set(branchPlayers.map((item)=>String(item.group||"").trim()).filter(Boolean))]
    .sort((a,b)=>a.localeCompare(b,"th"));
  if(developmentGroupFilter&&!groups.includes(developmentGroupFilter))developmentGroupFilter="";
  const assessmentCutoff=new Date(`${todayISO()}T00:00:00`);
  const cutoffDay=assessmentCutoff.getDate();
  assessmentCutoff.setDate(1);
  assessmentCutoff.setMonth(assessmentCutoff.getMonth()-3);
  const cutoffMonthEnd=new Date(assessmentCutoff.getFullYear(),assessmentCutoff.getMonth()+1,0).getDate();
  assessmentCutoff.setDate(Math.min(cutoffDay,cutoffMonthEnd));
  const assessmentCutoffDate=`${assessmentCutoff.getFullYear()}-${String(assessmentCutoff.getMonth()+1).padStart(2,"0")}-${String(assessmentCutoff.getDate()).padStart(2,"0")}`;
  const latestAssessmentByPlayer=new Map();
  data.developments.forEach((record)=>{
    const playerId=String(record.playerId||"");
    if(!playerId)return;
    const latest=latestAssessmentByPlayer.get(playerId);
    if(!latest||compareDevelopmentAssessmentRecency(record,latest)<0)latestAssessmentByPlayer.set(playerId,record);
  });
  const assessmentDateFor=(item)=>String(latestAssessmentByPlayer.get(String(item.id))?.date||"").slice(0,10);
  const needsAssessment=(item)=>{
    const date=assessmentDateFor(item);
    return !/^\d{4}-\d{2}-\d{2}$/.test(date)||date<=assessmentCutoffDate;
  };
  const search=developmentSearchText.toLocaleLowerCase();
  const visiblePlayers=branchPlayers.filter((item)=>{
    if(developmentGroupFilter&&item.group!==developmentGroupFilter)return false;
    const due=needsAssessment(item);
    if(developmentStatusFilter==="assessed"&&due)return false;
    if(developmentStatusFilter==="unassessed"&&!due)return false;
    if(search&&!`${item.nickname||""} ${item.name||""} ${item.group||""} ${item.age||""}`.toLocaleLowerCase().includes(search))return false;
    return true;
  }).sort((a,b)=>{
    if(developmentPrioritySort){
      const aDue=needsAssessment(a);
      const bDue=needsAssessment(b);
      if(aDue!==bDue)return aDue?-1:1;
      const dateOrder=assessmentDateFor(a).localeCompare(assessmentDateFor(b));
      if(dateOrder)return dateOrder;
    }
    return String(a.nickname||a.name||"").localeCompare(String(b.nickname||b.name||""),"th");
  });
  const dueAssessmentCount=branchPlayers.filter((item)=>!developmentGroupFilter||item.group===developmentGroupFilter)
    .filter(needsAssessment).length;
  const groupLabel=(group)=>{
    const match=String(group||"").match(/\bU\s*[-–]?\s*(\d{1,2})\b/i);
    return match?`U-${Number(match[1])}`:(group||"ไม่ระบุรุ่น");
  };
  const cards=visiblePlayers.map((item)=>{
    const due=needsAssessment(item);
    const selected=String(item.id)===String(developmentPlayerFilter);
    const age=item.age?`${escapeHTML(item.age)} ปี`:"";
    return `<button type="button" class="development-player-card ${selected?"is-selected":""}" data-player-profile-page="development" data-player-id="${escapeHTML(item.id)}">
      ${renderPlayerAvatar(item,"development-player-avatar")}
      <span class="development-player-copy"><strong>${escapeHTML(item.nickname||item.name||"นักเตะ")}</strong><small>${escapeHTML(groupLabel(item.group))}${age?` · ล่าสุด ${age}`:""}${item.birthDate?` · ว.ด.ป. ${escapeHTML(formatDate(item.birthDate))}`:""}</small></span>
      <span class="development-player-status ${due?"is-unassessed":"is-assessed"}">${due?"⏰ ถึงเวลาประเมิน":"🟢 ประเมินแล้ว"}</span>
    </button>`;
  }).join("");
  const categories = IDP_CATEGORIES;
  const scores = categories.map((category) => {
    const latest = data.developments.find((item) => item.playerId === player?.id && item.category === category);
    return { category, rating: Number(latest?.rating || 0), goal: latest?.goal || "ตั้งเป้าหมายการฝึก" };
  });
  const skillAssessments = FOOTBALL_SKILL_CATEGORIES.map(({group,label}) => {
    const latest = data.developments.filter((item) => String(item.playerId) === String(player?.id) && item.category === label)
      .sort(compareDevelopmentAssessmentRecency)[0];
    const rating = Number(latest?.rating);
    return {group,label,rating:Number.isFinite(rating)&&rating>=1&&rating<=5?rating:null,date:latest?.date||""};
  });
  const skillGroups = [...new Set(FOOTBALL_SKILL_CATEGORIES.map(({group}) => group))];
  const rated = scores.filter((item) => item.rating > 0);
  const average = rated.length ? (rated.reduce((sum, item) => sum + item.rating, 0) / rated.length).toFixed(1) : "—";
  const playerOptions=data.players.map((item)=>`<option value="${escapeHTML(item.id)}" ${item.id===developmentPlayerFilter?"selected":""}>${escapeHTML(item.nickname||item.name)}</option>`).join("");
  if(developmentOverviewOpen){
    const overviewPlayers=activePlayers.filter((item)=>!developmentGroupFilter||item.group===developmentGroupFilter);
    const overviewPlayerIds=new Set(overviewPlayers.map((item)=>String(item.id)));
    const overviewDetails=[
      ["ทักษะฟุตบอล","การควบคุมบอล (Ball Mastery)","เทคนิค"],
      ["สมรรถภาพ","สมาธิ (Concentration)","สมรรถภาพ"],
      ["ความเข้าใจเกม","การควบคุมอารมณ์ (Emotional Control)","จิตใจ"],
      ["วินัย","การทำงานเป็นทีม (Teamwork)","สังคม"],
      ["ทีมเวิร์ก","การประสานงานร่างกาย (Coordination)","ร่างกาย"],
      ["เป้าหมายส่วนบุคคล","น้ำใจนักกีฬา (Sportsmanship)","อุปนิสัย"]
    ];
    const overviewCategoryRows=overviewDetails.map(([category,detailLabel,iconLabel])=>{
      const records=data.developments.filter((item)=>overviewPlayerIds.has(String(item.playerId))&&item.category===category);
      const values=records.map((item)=>Number(item.rating)).filter((value)=>value>=1&&value<=5);
      const value=values.length?(values.reduce((sum,value)=>sum+value,0)/values.length):0;
      return {category,detailLabel,iconLabel,value,players:values.length};
    });
    const overallValue=overviewCategoryRows.filter((item)=>item.value>0).length
      ?overviewCategoryRows.filter((item)=>item.value>0).reduce((sum,item)=>sum+item.value,0)/overviewCategoryRows.filter((item)=>item.value>0).length
      :0;
    const selectedGroupLabel=developmentGroupFilter?groupLabel(developmentGroupFilter):"ทุกรุ่น";
    const categoryIcons=["⚽","💪","🧠","🎯","🤝","♟"];
    const categoryRows=overviewCategoryRows.map((item,index)=>{
      const pct=item.value?item.value/5*100:0;
      return `<div class="development-overview-category-row">
        <span class="development-overview-category-name"><i>${categoryIcons[index]}</i><span><strong>${escapeHTML(item.category)}</strong><small>${escapeHTML(item.detailLabel)}</small></span></span>
        <span class="development-overview-category-track"><b style="width:${pct}%"></b></span>
        <strong class="development-overview-category-value">${item.value?item.value.toFixed(item.value%1?1:0):"—"}</strong>
      </div>`;
    }).join("");
    const detailRows=overviewCategoryRows.map((item,index)=>{
      const pct=item.value?item.value/5*100:0;
      return `<div class="development-overview-detail-row">
        <span><strong>${escapeHTML(item.detailLabel)}</strong><small>${escapeHTML(item.category)} · จาก ${item.players} คน</small></span>
        <span class="development-overview-detail-track"><b style="width:${pct}%"></b></span>
        <strong>${item.value?item.value.toFixed(item.value%1?1:0):"—"}</strong>
      </div>`;
    }).join("");
    return `<div class="development-overview">
      <button type="button" class="development-overview-back" data-action="close-development-overview">‹ กลับไปเลือกนักเตะ</button>
      <header class="development-header"><span class="development-header-icon" aria-hidden="true">♟</span><span><strong>ศูนย์พัฒนาผู้เล่น</strong><small>ประเมิน 6 มิติ → วิเคราะห์ข้อมูลเป้าหมาย · สร้างแผนพัฒนา IDP</small></span></header>
      <section class="development-overview-banner">
        <span aria-hidden="true">▣</span>
        <div><strong>ภาพรวม IDP · ${escapeHTML(selectedGroupLabel)}</strong><small>ประเมินแล้ว ${overviewPlayers.filter((item)=>overviewCategoryRows.some((category)=>data.developments.some((record)=>String(record.playerId)===String(item.id)&&record.category===category.category))).length}/${overviewPlayers.length} คน · ใช้คะแนนเฉลี่ยแต่ละด้าน</small></div>
      </section>
      <section class="development-overview-card">
        <header><div><h2>เฉลี่ยรายมิติ (เต็ม 5)</h2><p>เรียงจากมิติที่ต้องการประเมินอันดับมากที่สุด</p></div><strong class="development-overview-total">${overallValue?overallValue.toFixed(1):"—"}</strong></header>
        <div class="development-overview-categories">${categoryRows}</div>
      </section>
      <section class="development-overview-card">
        <header><div><h2>หัวข้อที่ควรเน้นแผนพัฒนา</h2><p>ตัวอย่างพัฒนาต่ำสุดของรุ่นในข้อมูล 2 คนขึ้นไป</p></div></header>
        <div class="development-overview-details">${detailRows}</div>
      </section>
    </div>`;
  }
  if(developmentDetailOpen&&player){
    const tabs=[
      ["assess","ประเมิน","▦"],
      ["plan","แผนพัฒนา","↗"],
      ["follow","ติดตาม","◎"],
      ["report","รายงาน","▧"]
    ];
    const assessmentTabs=getDevelopmentDimensions();
    const playerRecords=data.developments.filter((item)=>String(item.playerId)===String(player.id));
    const tabMarkup=tabs.map(([key,label,icon])=>`<button type="button" class="${developmentDetailTab===key?"active":""}" data-development-detail-tab="${key}" aria-pressed="${developmentDetailTab===key}"><span aria-hidden="true">${icon}</span>${label}</button>`).join("");
    if(!assessmentTabs.some((dimension)=>dimension.key===developmentMetricFilter)){
      developmentMetricFilter=assessmentTabs[0]?.key||"";
      developmentMetricLabel=assessmentTabs[0]?.skills[0]?.name||"";
    }
    const activeDimension=assessmentTabs.find((dimension)=>dimension.key===developmentMetricFilter);
    const activeAssessmentMetrics=activeDimension?.skills||[];
    const completedAssessmentMetrics=activeAssessmentMetrics.filter((metric)=>playerRecords.some((item)=>item.category===metric.name&&Number(item.rating)>0)).length;
    const planSkillStats=assessmentTabs.flatMap((dimension)=>dimension.skills.map((skill)=>{
      const latest=playerRecords.filter((item)=>item.category===skill.name)
        .sort(compareDevelopmentAssessmentRecency)[0];
      const score=Number(latest?.rating||0);
      return {dimensionKey:dimension.key,dimensionLabel:dimension.label,skill:skill.name,rating:score>0&&score<=5?score:0,goal:String(latest?.goal||"").trim(),date:latest?.date||""};
    }));
    const planDimensionStats=assessmentTabs.map((dimension)=>{
      const values=planSkillStats.filter((item)=>item.dimensionKey===dimension.key&&item.rating>0).map((item)=>item.rating);
      return {...dimension,rating:values.length?values.reduce((sum,value)=>sum+value,0)/values.length:0};
    });
    const planScoredDimensions=planDimensionStats.filter((item)=>item.rating>0);
    const planAverage=planScoredDimensions.length
      ?planScoredDimensions.reduce((sum,item)=>sum+item.rating,0)/planScoredDimensions.length
      :0;
    const planRatedSkills=planSkillStats.filter((item)=>item.rating>0);
    const planGoalMap=new Map();
    playerRecords.filter((item)=>String(item.goal||"").trim())
      .sort(compareDevelopmentAssessmentRecency)
      .forEach((item)=>{if(!planGoalMap.has(item.category))planGoalMap.set(item.category,item);});
    const planGoals=[...planGoalMap.values()];
    const latestPlanAssessment=playerRecords.filter((item)=>Number(item.rating)>0)
      .sort(compareDevelopmentAssessmentRecency)[0];
    const savedDevelopmentPlan=(Array.isArray(data.preferences.developmentPlans)?data.preferences.developmentPlans:[])
      .find((item)=>String(item.playerId)===String(player.id));
    if(!developmentPlanDraft||String(developmentPlanDraft.playerId)!==String(player.id)){
      developmentPlanDraft={
        playerId:String(player.id),
        dimensionKey:String(savedDevelopmentPlan?.dimensionKey||""),
        category:String(savedDevelopmentPlan?.category||""),
        durationMonths:[2,6,12].includes(Number(savedDevelopmentPlan?.durationMonths))?Number(savedDevelopmentPlan.durationMonths):2,
        milestones:Array.isArray(savedDevelopmentPlan?.milestones)?[...savedDevelopmentPlan.milestones]:[""],
        drills:String(savedDevelopmentPlan?.drills||""),
        updatedAt:String(savedDevelopmentPlan?.updatedAt||"")
      };
    }
    const planDraft=developmentPlanDraft;
    const planGoalCount=savedDevelopmentPlan
      ?(Array.isArray(savedDevelopmentPlan.milestones)?savedDevelopmentPlan.milestones.filter((item)=>String(item||"").trim()).length:0)
      :planGoals.length;
    const planStrengths=planRatedSkills.filter((item)=>item.rating>=4);
    const planWeaknesses=planRatedSkills.filter((item)=>item.rating<3
      ||(item.skill===planDraft.category&&item.dimensionKey===planDraft.dimensionKey));
    const planFocus=planSkillStats.find((item)=>item.dimensionKey===planDraft.dimensionKey&&item.skill===planDraft.category);
    const planDurationOptions=[[2,"สั้น","1–2 เดือน"],[6,"กลาง","3–6 เดือน"],[12,"ยาว","6–12 เดือน"]];
    const planWeaknessMarkup=planWeaknesses.length
      ?`<div class="development-legacy-weakness-list">${planWeaknesses.map((item)=> {
        const selected=item.skill===planDraft.category&&item.dimensionKey===planDraft.dimensionKey;
        const starMarkup=[1,2,3,4,5].map((value)=>`<i class="${item.rating>=value?"active":""}">★</i>`).join("");
        return `<article class="development-legacy-weakness ${selected?"is-selected":""}">
          <button type="button" class="development-legacy-focus" data-action="development-plan-focus" data-development-plan-category="${escapeHTML(item.skill)}" data-development-plan-dimension="${escapeHTML(item.dimensionKey)}">
            <span><strong>${escapeHTML(item.skill)}</strong><small>${escapeHTML(item.dimensionLabel)}</small></span><span class="development-legacy-rating">${starMarkup}<b>${item.rating.toFixed(item.rating%1?1:0)}</b></span>
          </button>
          ${selected?`<div class="development-legacy-duration" aria-label="ระยะเวลาเป้าหมาย">${planDurationOptions.map(([months,label,range])=>`<button type="button" class="${Number(planDraft.durationMonths)===months?"active":""}" data-action="development-plan-duration" data-development-plan-months="${months}"><strong>${label}</strong><small>${range}</small></button>`).join("")}</div>`:""}
        </article>`;
      }).join("")}</div>`
      :`<div class="development-legacy-empty">ยังไม่มีหัวข้อคะแนนต่ำกว่า 3.0 ให้เลือก · ประเมินทักษะเพิ่มเติมเพื่อวางแผน</div>`;
    const planMilestones=Array.isArray(planDraft.milestones)&&planDraft.milestones.length?planDraft.milestones:[""];
    const planMilestoneCount=planMilestones.filter((item)=>String(item||"").trim()).length;
    const planGoalDescription=planFocus
      ?`พัฒนา “${planFocus.skill}” · ${Number(planDraft.durationMonths)} เดือน`
      :"ยังไม่ได้กำหนดเป้าหมาย — เลือกหัวข้อ “ควรพัฒนา” ด้านบน";
    const legacyPlayerSummary=`<section class="development-legacy-player">
      ${renderPlayerAvatar(player,"development-legacy-avatar")}
      <div><strong>${escapeHTML(player.nickname||player.name||"นักเตะ")}</strong><small>${escapeHTML(player.nickname&&player.name&&player.nickname!==player.name?`“${player.nickname}” · `:"")}ประเมินล่าสุด ${latestPlanAssessment?.date?escapeHTML(formatDate(latestPlanAssessment.date)):"—"}</small></div>
      <span><strong>${planAverage?planAverage.toFixed(1):"—"}</strong><small>เฉลี่ย</small></span>
    </section>`;
    const planHeroMarkup=`<section class="development-plan-hero">
      <header><span><strong>⚽ ${escapeHTML(data.academy?.name||"อคาเดมี")}</strong><small>PLAYER DEVELOPMENT PROFILE</small></span><span class="development-plan-score"><strong>${planAverage?planAverage.toFixed(1):"—"}</strong><small>คะแนนเฉลี่ย / 5</small></span></header>
      <div class="development-plan-hero-body">
        <div class="development-plan-player">${renderPlayerAvatar(player,"development-plan-avatar")}<strong>${escapeHTML(player.nickname||player.name||"นักเตะ")}</strong><span>${escapeHTML(groupLabel(player.group))}</span>${player.position?`<small>${escapeHTML(player.position)}</small>`:""}</div>
        <div class="development-plan-radar-wrap">${renderDevelopmentPlanRadar(planDimensionStats)}<small>ภาพรวมคะแนนประเมินรายมิติ</small></div>
        <div class="development-plan-progress"><small>มิติที่มีผลประเมิน</small><strong>${planScoredDimensions.length}<i>/${assessmentTabs.length}</i></strong><span>คะแนนจากหัวข้อที่ประเมินแล้ว</span><b><i style="width:${assessmentTabs.length?planScoredDimensions.length/assessmentTabs.length*100:0}%"></i></b></div>
      </div>
      <div class="development-plan-stats">
        <div><strong>${planRatedSkills.length}</strong><small>หัวข้อที่ประเมินแล้ว</small></div>
        <div><strong>${planScoredDimensions.length}</strong><small>มิติที่มีคะแนน</small></div>
        <div><strong>${planGoalCount}</strong><small>เป้าหมายที่บันทึก</small></div>
        <div><strong>${latestPlanAssessment?.date?escapeHTML(formatDate(latestPlanAssessment.date)):"—"}</strong><small>ประเมินล่าสุด</small></div>
      </div>
    </section>`;
    const weakestPlanSkills=planRatedSkills.slice().sort((a,b)=>a.rating-b.rating).slice(0,3);
    const planRecommendationsMarkup=weakestPlanSkills.length
      ?`<div class="development-plan-focus-list">${weakestPlanSkills.map((item,index)=>`<div><span>${String(index+1).padStart(2,"0")}</span><strong>${escapeHTML(item.skill)}</strong><small>${escapeHTML(item.dimensionLabel)}</small><b>${item.rating.toFixed(1)} / 5</b></div>`).join("")}</div>`
      :`<div class="development-plan-empty">ประเมินทักษะก่อน แล้วระบบจะแนะนำหัวข้อที่ควรพัฒนาให้</div>`;
    const dimensionManagerMarkup=canEditAcademy()?`<section class="development-dimension-manager ${developmentDimensionManagerOpen?"is-open":""}">
      <header><div><strong>ตั้งค่ามิติการประเมิน</strong><small>จัดการหัวข้อที่ใช้ประเมินนักเตะแต่ละด้าน</small></div><button type="button" class="button button-secondary button-small" data-action="development-dimension-manager-toggle">${developmentDimensionManagerOpen?"ปิดการตั้งค่า":"จัดการมิติ"}</button></header>
      ${developmentDimensionManagerOpen?`<div class="development-dimension-list">
        ${developmentDimensionEditingKey==="__new__"?`<form id="development-dimension-form" class="development-dimension-form" data-dimension-key="__new__"><label>ชื่อมิติ<input name="dimensionName" type="text" maxlength="40" required placeholder="เช่น ทักษะเฉพาะตำแหน่ง"></label>${renderDevelopmentSkillEditor([])}<div class="development-dimension-form-actions"><button type="button" class="button button-secondary button-small" data-action="development-dimension-cancel">ยกเลิก</button><button type="button" class="button button-primary button-small" data-action="development-dimension-save">บันทึกมิติ</button></div></form>`:""}
        ${assessmentTabs.map((dimension)=>developmentDimensionEditingKey===dimension.key
          ?`<form id="development-dimension-form" class="development-dimension-form" data-dimension-key="${escapeHTML(dimension.key)}"><label>ชื่อมิติ<input name="dimensionName" type="text" maxlength="40" required value="${escapeHTML(dimension.label)}"></label>${renderDevelopmentSkillEditor(dimension.skills)}<div class="development-dimension-form-actions"><button type="button" class="button button-secondary button-small" data-action="development-dimension-cancel">ยกเลิก</button><button type="button" class="button button-primary button-small" data-action="development-dimension-save">บันทึกการเปลี่ยนแปลง</button></div></form>`
          :`<div class="development-dimension-manager-row"><span class="development-dimension-manager-icon">${escapeHTML(dimension.icon)}</span><div><strong>${escapeHTML(dimension.label)}</strong><small>${dimension.skills.length} หัวข้อประเมิน</small></div><button type="button" class="button button-secondary button-small" data-action="development-dimension-edit" data-development-dimension-key="${escapeHTML(dimension.key)}">แก้ไข</button><button type="button" class="button button-danger button-small" data-action="development-dimension-delete" data-development-dimension-key="${escapeHTML(dimension.key)}">ลบ</button></div>`
        ).join("")}
        ${developmentDimensionEditingKey!=="__new__"?`<button type="button" class="development-dimension-add" data-action="development-dimension-add">＋ เพิ่มมิติประเมิน</button>`:""}
      </div>`:""}
    </section>`:"";
    const activeDevelopmentAssessmentRound=String(developmentAssessmentRoundPlayerId)===String(player.id)&&Boolean(developmentAssessmentRoundId);
    const developmentAssessmentRoundControl=`<section class="development-assessment-round-control ${activeDevelopmentAssessmentRound?"is-active":""}">
      <span><strong>${activeDevelopmentAssessmentRound?"กำลังประเมินรอบใหม่":"เก็บประวัติเป็นรอบใหม่"}</strong><small>${activeDevelopmentAssessmentRound?`วันที่ ${escapeHTML(formatDate(developmentAssessmentRoundDate))} · คะแนนที่เลือกจะถูกบันทึกแยกจากรอบก่อน`:"เริ่มรอบใหม่ก่อนให้คะแนน เพื่อเก็บผลประเมินย้อนหลังได้ แม้ประเมินวันเดียวกัน"}</small></span>
      ${activeDevelopmentAssessmentRound
        ?`<button type="button" data-action="development-assessment-round-cancel">เสร็จสิ้นรอบ</button>`
        :`<button type="button" data-action="development-assessment-round-start" ${canEditAcademy()?"":"disabled"}>＋ เริ่มรอบประเมินใหม่</button>`}
    </section>`;
    const detailContent=developmentDetailTab==="assess"
      ?`<section class="development-detail-assess">
          <div class="development-detail-notice"><span aria-hidden="true">📋</span><strong>เลือกมิติที่ต้องการประเมิน แล้วให้คะแนนตามทักษะย่อย</strong></div>
          ${developmentAssessmentRoundControl}
          <div class="development-detail-assess-heading"><h3>เลือกมิติที่จะประเมิน</h3><small>ประเมินแล้ว ${completedAssessmentMetrics}/${activeAssessmentMetrics.length} หัวข้อในมิติที่เลือก</small></div>
          ${dimensionManagerMarkup}
          <div class="development-assessment-tabs">${assessmentTabs.map((dimension)=>`<button type="button" data-assessment-metric="${escapeHTML(dimension.key)}" class="${developmentMetricFilter===dimension.key?"active":""}"><span aria-hidden="true">${escapeHTML(dimension.icon)}</span>${escapeHTML(dimension.label)}</button>`).join("")}</div>
          ${activeDimension?`<div class="development-assessment-list">
            <header><span aria-hidden="true">${escapeHTML(activeDimension.icon)}</span><strong>${escapeHTML(activeDimension.label)}</strong></header>
            ${activeAssessmentMetrics.map((metric)=> {
            const record=playerRecords.filter((item)=>item.category===metric.name)
              .sort(compareDevelopmentAssessmentRecency)[0];
            const rating=Math.max(0,Math.min(5,Number(record?.rating||0)));
            const previousText=record?.date
              ?`ล่าสุด ${formatDate(record.date)} · คะแนน ${rating||"—"}/5`
              :metric.description;
            return `<article class="development-assessment-item">
              <span class="development-assessment-item-copy"><strong>${escapeHTML(metric.name)}</strong><small>${escapeHTML(previousText)}</small></span>
              <span class="development-assessment-item-controls">
                <span class="development-item-stars">${[1,2,3,4,5].map((value)=>`<button type="button" class="${rating>=value?"active":""}" data-assessment-rating="${value}" data-assessment-category="${escapeHTML(metric.name)}" aria-label="${escapeHTML(metric.name)} ${value} ดาว">${rating>=value?"★":"☆"}</button>`).join("")}</span>
                <span class="development-item-stepper"><button type="button" data-assessment-rating="${Math.max(0,rating-1)}" data-assessment-category="${escapeHTML(metric.name)}" aria-label="ลดคะแนน ${escapeHTML(metric.name)}">−</button><strong>${rating?`${rating}/5`:"—/5"}</strong><button type="button" data-assessment-rating="${Math.min(5,rating+1)}" data-assessment-category="${escapeHTML(metric.name)}" aria-label="เพิ่มคะแนน ${escapeHTML(metric.name)}">＋</button></span>
              </span>
            </article>`;
          }).join("")}</div>`:`<div class="development-empty-dimensions">ยังไม่มีมิติประเมิน · กด “จัดการมิติ” เพื่อเพิ่มรายการ</div>`}
          <textarea class="development-assessment-note" data-development-assessment-note rows="2" placeholder="ข้อสังเกตเพิ่มเติมสำหรับมิตินี้ (ไม่บังคับ)">${escapeHTML(developmentAssessmentNote)}</textarea>
        </section>`
      :developmentDetailTab==="follow"
        ?renderDevelopmentFollowView(player,assessmentTabs,playerRecords,savedDevelopmentPlan,data.academy?.name,groupLabel)
      :developmentDetailTab==="plan"
        ?developmentPlanMode==="legacy"
          ?`<section class="development-legacy-view">
            <div class="development-plan-modes" role="tablist" aria-label="รูปแบบแผนพัฒนา">
              <button type="button" class="active" data-action="development-plan-mode" data-development-plan-mode="legacy" aria-selected="true"><strong>แบบเดิม</strong><small>สรุปผลและตั้งเป้าหมาย</small></button>
              <button type="button" data-action="development-plan-mode" data-development-plan-mode="new" aria-selected="false"><strong>แบบใหม่ <em>ใหม่</em></strong><small>ดูภาพรวมและคำแนะนำ</small></button>
            </div>
            ${legacyPlayerSummary}
            <section class="development-legacy-panel development-legacy-strengths">
              <h3><span>✓</span> จุดแข็ง (${planStrengths.length} หัวข้อ)</h3>
              ${planStrengths.length?`<div>${planStrengths.map((item)=>`<article><strong>${escapeHTML(item.skill)}</strong><span>${[1,2,3,4,5].map((value)=>`<i class="${item.rating>=value?"active":""}">★</i>`).join("")}<b>${item.rating.toFixed(item.rating%1?1:0)}</b></span></article>`).join("")}</div>`:`<p class="development-legacy-empty">ยังไม่มีหัวข้อคะแนน 4.0 ขึ้นไป</p>`}
            </section>
            <section class="development-legacy-panel development-legacy-weaknesses">
              <header><div><h3><span>⚠</span> ควรพัฒนา (ต่ำกว่า 3.0)</h3><p>แตะหัวข้อที่ต้องการพัฒนา แล้วเลือกระยะเวลาเป้าหมาย</p></div></header>
              ${planWeaknessMarkup}
            </section>
            <form id="development-legacy-plan-form" class="development-legacy-panel development-legacy-plan-form" data-player-id="${escapeHTML(player.id)}" data-dimension-key="${escapeHTML(planDraft.dimensionKey)}" data-category="${escapeHTML(planDraft.category)}" data-duration-months="${Number(planDraft.durationMonths)}">
              <header><h3>▤ แผนพัฒนา (IDP)</h3><p class="${planFocus?"is-selected":""}">${escapeHTML(planGoalDescription)}</p></header>
              <section class="development-legacy-milestones">
                <div class="development-legacy-field-heading"><strong>🎯 เป้าหมายย่อย (Milestones)</strong><small>${planMilestoneCount} รายการ</small></div>
                <div class="development-legacy-milestone-list">${planMilestones.map((milestone,index)=>`<div><input type="text" maxlength="120" data-development-plan-milestone="${index}" value="${escapeHTML(milestone)}" placeholder="เพิ่มเป้าหมายย่อย เช่น เตะบอลได้ 50 ครั้ง"><button type="button" data-action="development-plan-milestone-remove" data-development-plan-milestone-index="${index}" aria-label="ลบเป้าหมายย่อย">×</button></div>`).join("")}</div>
                <button type="button" class="development-legacy-add-milestone" data-action="development-plan-milestone-add">＋ เพิ่มเป้าหมายย่อย</button>
              </section>
              <label class="development-legacy-drills"><strong>📝 แผนการฝึกซ้อม / Drills</strong><textarea rows="4" maxlength="2000" data-development-plan-drills placeholder="เช่น Rondo 4v1, ฝึกเตะบอลเข้ากรวยวันละ 100 ครั้ง, ซ้อมยิงหลังเลี้ยงบอล 15 นาที">${escapeHTML(planDraft.drills)}</textarea></label>
              <footer><small>${planDraft.updatedAt?`บันทึกล่าสุด ${escapeHTML(formatDate(planDraft.updatedAt))}`:"แผนนี้จะบันทึกไว้ในข้อมูลนักเตะ"}</small></footer>
            </form>
            <section class="development-legacy-actions" aria-label="การจัดการแผนและผลประเมิน">
              <button type="button" class="development-legacy-action development-legacy-action-parent" data-player-progress-report="${escapeHTML(player.id)}">สร้างรายงานส่งผู้ปกครอง</button>
              <button type="button" class="development-legacy-action development-legacy-action-reports" data-action="report-center-open">ศูนย์รวมรายงานทั้งหมด</button>
              <button type="button" class="development-legacy-action development-legacy-action-save development-plan-save" data-action="development-plan-save" ${developmentPlanSavePending||!canEditAcademy()?"disabled":""}>บันทึกแผนพัฒนา</button>
              <button type="button" class="development-legacy-action development-legacy-action-history" data-action="development-plan-history-toggle" aria-expanded="${developmentPlanChartOpen}">${developmentPlanChartOpen?"ซ่อนกราฟพัฒนาการ":"ดูกราฟพัฒนาการ (6 รอบ)"}</button>
              <button type="button" class="development-legacy-action development-legacy-action-edit" data-edit-route="development" data-edit-id="${escapeHTML(latestPlanAssessment?.id||"")}" ${!latestPlanAssessment||!canEditAcademy()?"disabled":""}>แก้ไขแบบประเมินล่าสุด</button>
              <button type="button" class="development-legacy-action development-legacy-action-new" data-add-record="development" data-player-id="${escapeHTML(player.id)}" data-record-date="${escapeHTML(todayISO())}" ${!canEditAcademy()?"disabled":""}>ประเมินรอบใหม่</button>
              <button type="button" class="development-legacy-action development-legacy-action-delete" data-action="development-plan-delete-latest" data-development-player-id="${escapeHTML(player.id)}" ${!latestPlanAssessment||!canEditAcademy()?"disabled":""}>ลบแบบประเมินล่าสุด</button>
            </section>
            ${developmentPlanChartOpen?`<section class="development-legacy-panel development-history-panel"><header><h3>กราฟพัฒนาการ · 6 รอบล่าสุด</h3><p>คะแนนเฉลี่ยจากหัวข้อที่ประเมินในแต่ละรอบ</p></header>${renderDevelopmentRoundHistory(playerRecords)}</section>`:""}
            <button type="button" class="development-overview-back" data-action="close-development-detail">‹ เลือกนักเตะคนอื่น</button>
          </section>`
          :`<section class="development-plan-view">
            ${planHeroMarkup}
            <div class="development-plan-modes" role="tablist" aria-label="รูปแบบแผนพัฒนา">
              <button type="button" data-action="development-plan-mode" data-development-plan-mode="legacy" aria-selected="false"><strong>แบบเดิม</strong><small>เป้าหมายต่อเนื่อง</small></button>
              <button type="button" class="active" data-action="development-plan-mode" data-development-plan-mode="new" aria-selected="true"><strong>แบบใหม่ <em>ใหม่</em></strong><small>เริ่มแผนพัฒนารอบใหม่</small></button>
            </div>
            <p class="development-plan-mode-note">ใช้ผลประเมินล่าสุดเพื่อค้นหาจุดแข็งและหัวข้อที่ควรพัฒนาต่อ</p>
            <section class="development-plan-panel"><header><div><h3>จุดที่ควรพัฒนา</h3><p>แนะนำจากคะแนนทักษะล่าสุดที่ต่ำที่สุด</p></div><span>TOP 3</span></header>${planRecommendationsMarkup}</section>
            <button type="button" class="development-plan-create" data-action="development-plan-create"><span>🎯</span><strong>วางแผนพัฒนารายบุคคลใหม่</strong><i>›</i></button>
            <small class="development-plan-create-hint">ระบบจะพาไปยังหัวข้อคะแนนต่ำสุด เพื่อประเมินและบันทึกข้อสังเกตเพิ่มเติมได้ทันที</small>
            <button type="button" class="development-overview-back" data-action="close-development-detail">‹ เลือกนักเตะคนอื่น</button>
          </section>`
        :`<section class="development-detail-empty"><strong>${escapeHTML(tabs.find(([key])=>key===developmentDetailTab)?.[1]||"ข้อมูล")}</strong><p>ยังไม่มีข้อมูลในส่วนนี้</p></section>`;
    const detailSummaryMarkup=developmentDetailTab==="plan"||developmentDetailTab==="follow"
      ?`<section class="development-detail-summary development-detail-summary-plan"><nav class="development-detail-tabs" aria-label="ส่วนข้อมูลนักเตะ">${tabMarkup}</nav></section>`
      :`<section class="development-detail-summary">
        <nav class="development-detail-tabs" aria-label="ส่วนข้อมูลนักเตะ">${tabMarkup}</nav>
        <div class="development-detail-player"><span class="development-detail-avatar">${renderPlayerAvatar(player,"development-detail-avatar")}</span><span><strong>${escapeHTML(player.nickname||player.name||"นักเตะ")}</strong><small>${escapeHTML(player.nickname&&player.name&&player.nickname!==player.name?`“${player.nickname}” · ${player.name}`:groupLabel(player.group))}</small></span></div>
      </section>`;
    return `<div class="development-player-detail">
      <button type="button" class="development-overview-back" data-action="close-development-detail">‹ เลือกนักเตะกลับหน้าแรก</button>
      <header class="development-header"><span class="development-header-icon" aria-hidden="true">♟</span><span><strong>ศูนย์พัฒนาผู้เล่น</strong><small>ประเมิน 6 มิติ → วิเคราะห์ข้อมูลเป้าหมาย · สร้างแผนพัฒนา IDP</small></span></header>
      ${detailSummaryMarkup}
      ${detailContent}
    </div>`;
  }
  return `<div class="development-page">
    <header class="development-header">
      <span class="development-header-icon" aria-hidden="true">♟</span>
      <span><strong>ศูนย์พัฒนาผู้เล่น</strong><small>ประเมิน 6 มิติ → วิเคราะห์ข้อมูลเป้าหมาย · สร้างแผนพัฒนา IDP</small></span>
    </header>
    <section class="development-selection" aria-label="เลือกนักเตะพัฒนา">
      <div class="development-search-row">
        <div class="development-search-wrap"><span aria-hidden="true">⌕</span><input id="development-search" type="search" value="${escapeHTML(developmentSearchText)}" placeholder="ค้นหานักเตะ" aria-label="ค้นหานักเตะ"><button type="button" class="${developmentStatusFilter?"active":""}" data-development-status="${developmentStatusFilter?"":"assessed"}" aria-label="กรองสถานะประเมิน">🔧</button></div>
      </div>
      <div class="development-group-toolbar">
        <select id="development-branch-filter" class="development-group-tab development-branch-select" aria-label="เลือกสนาม">
          <option value="" ${!developmentBranchFilter?"selected":""}>สนาม: ทุกสนาม</option>
          ${developmentBranches.map((branch)=>{
            const count=activePlayers.filter((item)=>belongsToBranch(item,branch)).length;
            return `<option value="${escapeHTML(branch.id)}" ${String(branch.id)===String(developmentBranchFilter)?"selected":""}>สนาม: ${escapeHTML(branch.name||branch.id)} (${count})</option>`;
          }).join("")}
        </select>
        <button type="button" class="development-group-tab ${!developmentGroupFilter?"active":""}" data-development-group="" aria-pressed="${!developmentGroupFilter}">รุ่น <strong>${branchPlayers.length}</strong></button>
        ${groups.map((group)=>`<button type="button" class="development-group-tab ${developmentGroupFilter===group?"active":""}" data-development-group="${escapeHTML(group)}" aria-pressed="${developmentGroupFilter===group}">${escapeHTML(groupLabel(group))} <strong>${branchPlayers.filter((item)=>item.group===group).length}</strong></button>`).join("")}
      </div>
      <div class="development-count-banner"><span aria-hidden="true">⏰</span><strong>ถึงเวลาประเมินรอบใหม่! ${dueAssessmentCount} คน</strong><small>(เกิน 3 เดือน หรือยังไม่เคยประเมิน)</small></div>
      <div class="development-action-row">
        <button type="button" class="development-action development-action-red ${developmentPrioritySort?"is-active":""}" data-action="development-priority-sort" aria-pressed="${developmentPrioritySort}" title="เรียงคนที่ยังไม่เคยประเมินก่อน แล้วตามด้วยวันที่ประเมินเก่าสุด"><span aria-hidden="true">⏳</span><strong>ค้างนานสุดก่อน</strong></button>
        <button type="button" class="development-action development-action-blue" data-action="open-development-overview"><span aria-hidden="true">⬇</span><strong>ภาพรวมทั้งรุ่น</strong></button>
      </div>
      <div class="development-filter-row">
        <select id="development-status-filter" class="development-status-select" aria-label="กรองสถานะประเมิน">
          <option value="" ${!developmentStatusFilter?"selected":""}>ทั้ง</option>
          <option value="assessed" ${developmentStatusFilter==="assessed"?"selected":""}>ประเมินแล้ว</option>
          <option value="unassessed" ${developmentStatusFilter==="unassessed"?"selected":""}>ถึงเวลาประเมิน</option>
        </select>
        <select id="development-player" class="development-player-select" aria-label="เลือกนักเตะ">
          <option value="">ทั้งหมด</option>${playerOptions}
        </select>
      </div>
      <div class="development-player-grid">${cards||`<div class="empty-state">ไม่พบนักเตะในตัวกรองนี้</div>`}</div>
    </section>
  </div>
  <div class="development-detail">
  </div>`;
}

function renderCoachHub() {
  const payable = data.payroll.filter((item) => item.status !== "จ่ายแล้ว").reduce((sum, item) => sum + Number(item.amount || 0), 0);
  return `<div class="welcome-row"><div><h2>ทีมงาน / โค้ช</h2><p>รายชื่อทีมงาน เวลาทำงาน ค่าตอบแทน และสลิปเงินเดือน</p></div><button class="button button-primary" data-add-record="coaches">＋ เพิ่มทีมงาน</button></div>
    <div class="stats-grid">${statCard("ทีมงาน", data.coaches.length, "♙", "รายชื่อในระบบ")}
      ${statCard("เวลาทำงาน", data.coachHours.length, "◷", "บันทึกเวลาทำงาน", "blue")}
      ${statCard("รอจ่าย", formatMoney(payable), "฿", "ค่าตอบแทนทีมงาน", "orange")}
      ${statCard("สลิปเงินเดือน", data.payroll.length, "▤", "รายการค่าตอบแทน", "green")}</div>
    <div class="toolbar"><button class="button button-secondary" data-page="coachHours">เช็คชื่อ / เวลาทำงาน</button><button class="button button-secondary" data-page="payroll">ค่าตอบแทนและสลิป</button><button class="button button-secondary" data-page="teamReport">สรุปภาพรวมทีม</button></div>
    <section class="panel"><div class="panel-heading"><div><h3>รายชื่อทีมงาน</h3><p>ข้อมูลติดต่อและสาขาที่ดูแล</p></div></div>${renderCollectionPage("coaches")}</section>`;
}

function payrollRecordMatchesMonth(item, monthKey) {
  const monthStart=`${monthKey}-01`;
  const nextMonth=new Date(`${monthStart}T12:00:00`);
  nextMonth.setMonth(nextMonth.getMonth()+1);
  const monthEnd=`${nextMonth.getFullYear()}-${String(nextMonth.getMonth()+1).padStart(2,"0")}-01`;
  const paid=item.status==="จ่ายแล้ว";
  if(paid){
    const paidDate=String(item.date||item.month||"");
    if(paidDate.startsWith(monthKey))return true;
    if(item.date)return false;
  }
  const legacyPeriod=String(item.period||item.month||"");
  const start=String(item.periodStart||(/^\d{4}-\d{2}$/.test(legacyPeriod)?`${legacyPeriod}-01`:""));
  const end=String(item.periodEnd||start);
  return Boolean(start&&start<monthEnd&&end>=monthStart);
}

function payrollRecordMatchesYear(item, year){
  const yearStart=`${year}-01-01`;
  const yearEnd=`${Number(year)+1}-01-01`;
  const legacyPeriod=String(item.period||item.month||"");
  const start=String(item.periodStart||(/^\d{4}-\d{2}$/.test(legacyPeriod)?`${legacyPeriod}-01`:""));
  const end=String(item.periodEnd||start);
  return Boolean(start&&start<yearEnd&&end>=yearStart);
}

function renderCoachHours() {
  if(!data.branches.some((branch)=>branch.id===coachHoursBranchFilter)&&coachHoursBranchFilter)coachHoursBranchFilter="";
  const selectedDate=coachHoursSelectedDate||todayISO();
  const attendance=data.preferences.coachAttendance?.[selectedDate]||{};
  const pool=data.coaches.filter((coach)=>!coachHoursBranchFilter||String(coach.branch||"")===String(coachHoursBranchFilter));
  const statusOptions=["มา","ขาด","ลา","ไม่พร้อม"];
  const statusFor=(coachId)=>attendance[String(coachId)]||"มา";
  const teamTabs=[{id:"",name:"ทีมงานทั้งหมด",count:data.coaches.length,initial:"T"},...data.branches.map((branch)=>({id:String(branch.id),name:branch.name||"ไม่มีชื่อ",count:data.coaches.filter((coach)=>String(coach.branch||"")==String(branch.id)).length,initial:String(branch.name||"ส").trim().charAt(0).toLocaleUpperCase()}))];
  const sessions=data.schedule.filter((item)=>String(item.date||"")===selectedDate);
  const filteredSessions=sessions.filter((item)=>!coachHoursBranchFilter||String(item.branch||"")==String(coachHoursBranchFilter));
  const records=data.coachHours.filter((item)=>String(item.date||"")===selectedDate);
  const presentCount=pool.filter((coach)=>statusFor(coach.id)==="มา").length;
  const allPresent=pool.length>0&&presentCount===pool.length;
  const dateLabel=formatDate(selectedDate);
  const monthKey=selectedDate.slice(0,7);
  const monthDate=new Date(`${monthKey}-01T12:00:00`);
  const monthLabel=new Intl.DateTimeFormat("th-TH",{month:"short",year:"numeric"}).format(monthDate);
  const monthRecords=(data.payroll||[]).filter((item)=>payrollRecordMatchesMonth(item,monthKey));
  const paidRecords=monthRecords.filter((item)=>item.status==="จ่ายแล้ว");
  const waitingRecords=monthRecords.filter((item)=>item.status!=="จ่ายแล้ว");
  const paidAmount=paidRecords.reduce((sum,item)=>sum+Number(item.amount||0),0);
  const waitingAmount=waitingRecords.reduce((sum,item)=>sum+Number(item.amount||0),0);
  const totalAmount=monthRecords.reduce((sum,item)=>sum+Number(item.amount||0),0);
  const selectedYear=selectedDate.slice(0,4);
  const selectedDayPaid=(data.payroll||[]).filter((item)=>item.status==="จ่ายแล้ว"&&String(item.date||"")===selectedDate);
  const yearPaid=(data.payroll||[]).filter((item)=>item.status==="จ่ายแล้ว"&&String(item.date||"").startsWith(selectedYear));
  const yearWaiting=(data.payroll||[]).filter((item)=>item.status!=="จ่ายแล้ว"&&payrollRecordMatchesYear(item,selectedYear));
  const paymentDays=new Map();
  paidRecords.forEach((item)=>{
    const date=String(item.date||"ไม่ระบุวันที่");
    paymentDays.set(date,(paymentDays.get(date)||0)+Number(item.amount||0));
  });
  const periodChips=[];
  for(let offset=-5;offset<=0;offset++){
    const chipDate=new Date(monthDate);
    chipDate.setMonth(chipDate.getMonth()+offset);
    const key=`${chipDate.getFullYear()}-${String(chipDate.getMonth()+1).padStart(2,"0")}`;
    const label=new Intl.DateTimeFormat("th-TH",{month:"short",year:"2-digit"}).format(chipDate);
    periodChips.push({key,label});
  }
  return `<section class="coach-hours-dashboard" aria-labelledby="coach-hours-title">
    <header class="coach-hours-hero"><div><span class="coach-hours-eyebrow">STAFF MANAGEMENT</span><h2 id="coach-hours-title">ทีมงาน / โค้ช</h2><p>เช็คชื่อ ควบคุมตารางการทำงาน และสรุปเวลาของทีมงานรายวัน</p></div><button type="button" class="coach-hours-add" data-add-record="coaches"><span aria-hidden="true">＋</span><strong>เพิ่มทีมงาน</strong></button></header>
    <nav class="coach-hours-tabs" aria-label="เมนูทีมงาน">
      <button type="button" class="${coachHoursView==="attendance"?"active":""}" data-action="coach-hours-view" data-coach-hours-view="attendance"><span aria-hidden="true">✓</span><strong>เช็คชื่อ</strong></button>
      <button type="button" class="${coachHoursView==="finance"?"active":""}" data-action="coach-hours-view" data-coach-hours-view="finance"><span aria-hidden="true">฿</span><strong>การเงิน</strong></button>
      <button type="button" class="${coachHoursView==="summary"?"active":""}" data-action="coach-hours-view" data-coach-hours-view="summary"><span aria-hidden="true">▦</span><strong>สรุปยอด</strong></button>
    </nav>
    ${coachHoursView==="attendance"?`
      <section class="coach-hours-team-strip" aria-label="เลือกทีมหรือสนาม">
        ${teamTabs.map((team)=>`<button type="button" class="coach-hours-team-tab ${String(coachHoursBranchFilter)==team.id?"active":""}" data-action="coach-hours-branch" data-coach-hours-branch="${escapeHTML(team.id)}" aria-pressed="${String(coachHoursBranchFilter)==team.id}"><span class="coach-hours-team-avatar">${escapeHTML(team.initial)}</span><strong>${escapeHTML(team.name)}</strong>${team.id?`<small>${team.count}</small>`:""}</button>`).join("")}
      </section>
      <div class="coach-hours-date-bar">
        <button type="button" data-action="coach-hours-date-step" data-coach-hours-step="-1" aria-label="วันก่อนหน้า">‹</button>
        <label><strong>${escapeHTML(dateLabel)}</strong><input type="date" value="${escapeHTML(selectedDate)}" data-coach-hours-date></label>
        <button type="button" data-action="coach-hours-date-step" data-coach-hours-step="1" aria-label="วันถัดไป">›</button>
        <button type="button" class="coach-hours-settings" data-action="coach-hours-settings" aria-label="ตั้งค่า">⚙</button>
      </div>
      ${filteredSessions.length?`<div class="coach-hours-session-card">${filteredSessions.map((session)=>`<article><div><strong>${escapeHTML(session.title||session.name||"กิจกรรมทีมงาน")}</strong><small>${escapeHTML(session.time||"เวลาไม่ระบุ")} · ${escapeHTML(session.location||branchName(session.branch)||"ไม่ระบุสถานที่")}</small></div></article>`).join("")}</div>`:""}
      <button type="button" class="coach-hours-all-present ${allPresent?"active":""}" data-action="coach-hours-all-present" aria-pressed="${allPresent}"><span aria-hidden="true">${allPresent?"✓":""}</span><strong>${allPresent?"เช็คชื่อครบทุกคนแล้ว":"เช็คทุกคนว่ามา"}</strong></button>
      <div class="coach-hours-roster">${pool.length?pool.map((coach)=>{
        const status=statusFor(coach.id);
        const hours=records.find((item)=>String(item.coachId)==String(coach.id));
        return `<article class="coach-hours-card">
          ${renderPlayerAvatar({nickname:coach.name||"ทีมงาน",name:coach.name||"ทีมงาน"}, "coach-hours-avatar")}
          <div class="coach-hours-copy"><strong>${escapeHTML(coach.name||"ทีมงาน")}</strong><small>${escapeHTML(coach.role||"ทีมงาน")} · ${hours?(escapeHTML(hours.start||"--")+"-"+escapeHTML(hours.end||"--")):"ยังไม่มีเวลา"}</small></div>
          <div class="coach-hours-statuses">${statusOptions.map((option)=>`<button type="button" class="${status===option?"active "+(option==="มา"?"present":option==="ขาด"?"absent":option==="ลา"?"leave":"unavailable"):""}" data-action="coach-hours-status" data-coach-id="${escapeHTML(coach.id)}" data-coach-status="${escapeHTML(option)}" aria-pressed="${status===option}"><span aria-hidden="true">${option==="มา"?"✓":option==="ขาด"?"×":option==="ลา"?"♨":"–"}</span>${escapeHTML(option)}</button>`).join("")}</div>
          <button type="button" class="coach-hours-edit" data-action="coach-hours-edit" data-coach-id="${escapeHTML(coach.id)}">⚙ แก้ไข/บันทึกเวลา</button>
        </article>`;
      }).join(""):`<div class="empty-state">ยังไม่มีทีมงานในทีมที่เลือก</div>`}</div>
    `:coachHoursView==="finance"?`
      <section class="coach-finance-dashboard">
        <div class="coach-finance-period">
          <div><span aria-hidden="true">◷</span><strong>ช่วงค่าตอบแทนทีมงาน</strong></div>
          <div class="coach-finance-period-chips">${periodChips.map((period)=>`<button type="button" class="${period.key===monthKey?"active":""}" data-action="coach-hours-month" data-coach-hours-month="${period.key}" aria-pressed="${period.key===monthKey}">${escapeHTML(period.label)}</button>`).join("")}</div>
          <label class="coach-finance-date"><span>วันที่สรุป</span><input type="date" value="${escapeHTML(selectedDate)}" data-coach-hours-date></label>
        </div>
        <div class="coach-finance-summary">
          <header><small>ยอดค่าตอบแทน</small><strong>${formatMoney(totalAmount)}</strong></header>
          <div class="coach-finance-summary-metrics">
            <div><span class="coach-finance-dot waiting"></span><small>รอจ่าย</small><strong>${formatMoney(waitingAmount)}</strong></div>
            <div><span class="coach-finance-dot paid"></span><small>จ่ายแล้ว</small><strong>${formatMoney(paidAmount)}</strong></div>
          </div>
        </div>
        <nav class="coach-finance-subtabs" aria-label="โหมดการเงิน">
          <button type="button" class="${coachHoursFinanceSubview==="month"?"active":""}" data-action="coach-hours-finance-view" data-coach-finance-view="month"><span aria-hidden="true">▦</span><strong>รายงานเดือนนี้</strong></button>
          <button type="button" class="${coachHoursFinanceSubview==="summary"?"active":""}" data-action="coach-hours-finance-view" data-coach-finance-view="summary"><span aria-hidden="true">▥</span><strong>สรุปยอด</strong></button>
        </nav>
        <div class="coach-finance-toolbar">
          <label><span aria-hidden="true">⌕</span><input type="search" placeholder="ค้นหารายชื่อทีมงาน" data-coach-finance-search></label>
          <button type="button" class="button button-secondary" data-action="coach-hours-finance-export">ส่งออก</button>
          <button type="button" class="button button-primary" data-add-record="payroll">＋ รายการจ่าย</button>
        </div>
        ${coachHoursFinanceSubview==="summary"?`
          <section class="coach-finance-dated-summary">
            <div class="coach-finance-date-cards">
              <article><small>จ่ายวันที่ ${escapeHTML(formatDate(selectedDate))}</small><strong>${formatMoney(selectedDayPaid.reduce((sum,item)=>sum+Number(item.amount||0),0))}</strong></article>
              <article><small>จ่ายสะสมเดือน ${escapeHTML(monthLabel)}</small><strong>${formatMoney(paidAmount)}</strong></article>
              <article><small>ค้างจ่ายในรอบเดือน</small><strong>${formatMoney(waitingAmount)}</strong></article>
              <article><small>จ่ายสะสมปี ${escapeHTML(selectedYear)}</small><strong>${formatMoney(yearPaid.reduce((sum,item)=>sum+Number(item.amount||0),0))}</strong></article>
              <article><small>ค้างจ่ายในรอบปี ${escapeHTML(selectedYear)}</small><strong>${formatMoney(yearWaiting.reduce((sum,item)=>sum+Number(item.amount||0),0))}</strong></article>
            </div>
            <div class="table-wrap"><table><thead><tr><th>วันจ่ายจริง</th><th>จำนวนรายการ</th><th>ยอดที่จ่าย</th></tr></thead><tbody>
              ${[...paymentDays.entries()].sort(([a],[b])=>b.localeCompare(a)).map(([date,amount])=>`<tr><td>${date==="ไม่ระบุวันที่"?"ไม่ระบุวันที่":escapeHTML(formatDate(date))}</td><td>${paidRecords.filter((item)=>String(item.date||"ไม่ระบุวันที่")===date).length}</td><td>${formatMoney(amount)}</td></tr>`).join("")||`<tr><td colspan="3">ยังไม่มีรายการจ่ายในเดือนนี้</td></tr>`}
            </tbody></table></div>
          </section>`:`<div class="coach-finance-list">
          ${pool.length?pool.map((coach)=>{
            const payroll=monthRecords.filter((item)=>String(item.coachId||"")===String(coach.id));
            return `<article class="coach-finance-row" data-coach-finance-name="${escapeHTML(`${coach.name||""} ${coach.role||""}`.toLocaleLowerCase())}">
              ${renderPlayerAvatar({nickname:coach.name||"ทีมงาน",name:coach.name||"ทีมงาน"},"coach-finance-avatar")}
              <div><strong>${escapeHTML(coach.name||"ทีมงาน")}</strong><small>${escapeHTML(coach.role||"ทีมงาน")}</small></div>
              <div class="coach-finance-records">${payroll.length?payroll.map((item)=>`<div class="coach-finance-record ${item.status==="จ่ายแล้ว"?"paid":"waiting"}"><span><strong>${escapeHTML(item.payCycle||"รอบเดิม")}</strong><small>${escapeHTML(item.periodStart||item.period||item.month||"ไม่ระบุรอบ")} – ${escapeHTML(item.periodEnd||item.periodStart||item.period||item.month||"")}${item.status==="จ่ายแล้ว"?` · จ่าย ${escapeHTML(item.date||"ไม่ระบุวันที่")}`:""}</small></span><b>${formatMoney(item.amount)}</b><button type="button" class="coach-finance-edit" data-action="coach-hours-finance-edit" data-payroll-id="${escapeHTML(item.id)}">แก้ไข</button>${item.slipPath?`<button type="button" class="coach-finance-slip" data-action="payroll-slip-open" data-slip-path="${escapeHTML(item.slipPath)}">ดูสลิป</button>`:""}</div>`).join(""):`<div class="coach-finance-status empty"><small>ยังไม่มีรายการในช่วงนี้</small></div>`}</div>
              <button type="button" class="coach-finance-edit" data-action="coach-hours-finance-edit" data-coach-id="${escapeHTML(coach.id)}" data-payroll-new="true">＋ เพิ่มรอบ</button>
            </article>`;
          }).join(""):`<div class="empty-state">ยังไม่มีทีมงานในช่วงที่เลือก</div>`}
        </div>`}
      </section>`:
    coachHoursView==="summary"?`
      <section class="panel"><div class="panel-heading"><div><h3>สรุปงานทีมงาน</h3><p>เดือน ${escapeHTML(selectedDate.slice(0,7))}</p></div></div>${pool.length?`<div class="table-wrap"><table><thead><tr><th>ทีมงาน</th><th>วันทำงาน</th><th>ชั่วโมงรวม</th></tr></thead><tbody>${pool.map((coach)=>{
        const monthRecords=data.coachHours.filter((item)=>String(item.coachId)==String(coach.id)&&String(item.date||"").startsWith(selectedDate.slice(0,7)));
        const minutes=monthRecords.reduce((sum,item)=>{const parse=(value)=>{const m=/^([01]\\d|2[0-3]):([0-5]\\d)$/.exec(value||"");return m?Number(m[1])*60+Number(m[2]):0};let diff=parse(item.end)-parse(item.start);if(diff<0)diff+=1440;return sum+diff},0);
        return `<tr><td>${escapeHTML(coach.name||"ทีมงาน")}</td><td>${monthRecords.length}</td><td>${Math.floor(minutes/60)} ชม. ${minutes%60} นาที</td></tr>`;
      }).join("")}</tbody></table></div>`:`<div class="empty-state">ยังไม่มีข้อมูลสรุป</div>`}</section>`:
      `<section class="panel"><div class="panel-heading"><div><h3>การแจ้งของทีมงาน</h3><p>ลางานหรือขอเปลี่ยนเวลาของทีมงาน</p></div></div><div class="empty-state">ยังไม่มีการแจ้งในวันที่เลือก</div></section>`}
  </section>`;
}

function renderPayroll() {
  const paid = data.payroll.filter((item) => item.status === "จ่ายแล้ว").reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const due = data.payroll.filter((item) => item.status !== "จ่ายแล้ว").reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const latest = data.payroll[0];
  const latestPeriod=latest?.periodStart&&latest?.periodEnd?`${latest.periodStart} – ${latest.periodEnd}`:latest?.period||latest?.month||"—";
  return `<div class="welcome-row"><div><h2>ค่าตอบแทนทีมงาน</h2><p>สรุปยอด รอบจ่าย และรายการสำหรับพิมพ์เป็นสลิป</p></div><button class="button button-primary" data-add-record="payroll">＋ เพิ่มค่าตอบแทน</button></div>
    <div class="stats-grid">${statCard("จ่ายแล้ว", formatMoney(paid), "✓", "ยอดที่จ่ายแล้ว", "green")}
      ${statCard("รอจ่าย", formatMoney(due), "฿", "ยอดคงค้าง", "orange")}
      ${statCard("รายการจ่าย", data.payroll.length, "▤", "ประวัติค่าตอบแทน", "blue")}
      ${statCard("รอบล่าสุด", latestPeriod, "▦", latest?.payCycle||"รอบค่าตอบแทน", "green")}</div>
    ${latest ? `<section class="panel"><div class="panel-heading"><div><h3>รายการค่าตอบแทนล่าสุด</h3><p>${escapeHTML(displayNameFor("coaches", latest.coachId))} · ${escapeHTML(latest.payCycle||"รอบเดิม")} · ${escapeHTML(latestPeriod)}</p></div><button class="button button-secondary" data-action="print">พิมพ์ / PDF</button></div>
      <div class="metric-row"><span>ยอดค่าตอบแทน</span><strong>${formatMoney(latest.amount)}</strong></div><div class="metric-row"><span>สถานะ</span><strong>${escapeHTML(latest.status||"รอจ่าย")}</strong></div>${latest.date?`<div class="metric-row"><span>วันที่จ่ายจริง</span><strong>${escapeHTML(latest.date)}</strong></div>`:""}${latest.slipNumber?`<div class="metric-row"><span>เลขอ้างอิงสลิป</span><strong>${escapeHTML(latest.slipNumber)}</strong></div>`:""}${latest.slipPath?`<button type="button" class="button button-secondary" data-action="payroll-slip-open" data-slip-path="${escapeHTML(latest.slipPath)}">ดูสลิป</button>`:""}<p class="notice">รายการนี้เป็นบันทึกการจ่าย ไม่ได้สั่งโอนเงิน</p></section>` : ""}
    <section class="panel"><div class="panel-heading"><div><h3>ประวัติค่าตอบแทน</h3><p>แก้ไขหรือตรวจสอบสถานะการจ่าย</p></div></div>${renderCollectionPage("payroll")}</section>`;
}

function renderFinance() {
  return `<div class="welcome-row"><div><h2>การเงิน</h2><p>ภาพรวมค่าเรียน บิล/ใบเสร็จ และรายรับรายจ่าย</p></div><button class="button button-secondary" data-action="export-csv">ส่งออก CSV</button></div>
    ${financeSummary()}
    <section class="panel"><div class="panel-heading"><div><h3>รายรับและรายจ่าย</h3><p>ติดตามรายการการเงินของอคาเดมี</p></div><button class="button button-primary" data-add-record="finance">＋ เพิ่มรายการ</button></div>${renderCollectionPage("finance")}</section>`;
}

function renderInventory() {
  const categories=[...new Set(data.equipment.map((item)=>item.category).filter(Boolean))];
  const quantity=data.equipment.reduce((sum,item)=>sum+Number(item.quantity||0),0);
  const damaged=data.equipment.filter((item)=>item.condition==="ชำรุด").length;
  const ready=data.equipment.filter((item)=>item.condition==="พร้อมใช้").length;
  return `<div class="welcome-row"><div><h2>คลังอุปกรณ์</h2><p>ติดตามจำนวน สภาพ และสนามที่จัดเก็บ</p></div><button class="button button-primary" data-add-record="inventory">＋ เพิ่มอุปกรณ์</button></div>
    <div class="stats-grid">${statCard("รายการอุปกรณ์",data.equipment.length,"▣","รายการในคลัง")}
      ${statCard("จำนวนรวม",quantity,"▤","รวมทุกหน่วย","blue")}
      ${statCard("พร้อมใช้",ready,"✓","รายการที่ระบุสภาพ","green")}
      ${statCard("ชำรุด",damaged,"!","ควรตรวจสอบ","orange")}</div>
    <section class="panel"><div class="panel-heading"><div><h3>อุปกรณ์แยกตามหมวด</h3><p>${categories.length} หมวดที่บันทึกไว้</p></div></div>
      ${categories.length?`<div class="feature-grid">${categories.map((category)=>{const items=data.equipment.filter((item)=>item.category===category);const byUnit=new Map();items.forEach((item)=>{const unit=item.unit||"หน่วย";byUnit.set(unit,(byUnit.get(unit)||0)+Number(item.quantity||0));});const totals=[...byUnit.entries()].map(([unit,total])=>`${total} ${unit}`).join(" · ");return `<article class="feature-card"><h3>${escapeHTML(category)}</h3><p>${escapeHTML(totals)} · ${items.length} รายการ</p></article>`;}).join("")}</div>`:`<div class="empty-state">เพิ่มอุปกรณ์เพื่อเริ่มติดตามสต็อก</div>`}
    </section><section class="panel"><div class="panel-heading"><div><h3>รายการอุปกรณ์ทั้งหมด</h3><p>แก้ไขจำนวนและสถานะได้จากรายการ</p></div></div>${renderCollectionPage("inventory")}</section>`;
}

function renderPayments() {
  const resolvedStatus = (item) => item.status !== "ชำระแล้ว" && item.dueDate && item.dueDate < todayISO() ? "เกินกำหนด" : item.status || "รอชำระ";
  const paid = data.payments.filter((item) => item.status === "ชำระแล้ว").reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const overdue = data.payments.filter((item) => resolvedStatus(item) === "เกินกำหนด").reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const pending = data.payments.filter((item) => item.status !== "ชำระแล้ว").reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const months=[...new Set(data.payments.map((item)=>item.month).filter(Boolean))].sort().reverse();
  const visiblePayments=paymentMonthFilter?data.payments.filter((item)=>item.month===paymentMonthFilter):data.payments;
  return `<div class="welcome-row"><div><h2>ค่าเรียน / ใบเสร็จ</h2><p>ติดตามรอบชำระ ค่าเรียน และสถานะของสมาชิก</p></div><button type="button" class="button button-primary" data-add-record="payments">＋ เพิ่มบิล</button></div>
    <div class="stats-grid">${statCard("รับชำระแล้ว", formatMoney(paid), "✓", "ยอดจากรายการที่บันทึก", "green")}${statCard("ค้างชำระ", formatMoney(pending), "◷", "รวมรายการที่ยังไม่ชำระ", "orange")}${statCard("เกินกำหนด", formatMoney(overdue), "!", "ตรวจสอบและติดตาม", "red")}${statCard("จำนวนบิล", data.payments.length, "▤", "รายการทั้งหมด", "blue")}</div>
    <section class="panel"><div class="panel-heading"><div><h3>สร้างบิลค่าเรียนประจำเดือน</h3><p>สร้างเฉพาะนักเตะที่มีค่าเรียนและยังไม่มีบิลในรอบนี้</p></div></div>
      <div class="toolbar"><label class="field">รอบชำระ<input id="payment-billing-month" type="month" value="${escapeHTML(paymentBillingMonth)}"></label><label class="field">กำหนดชำระ<input id="payment-due-date" type="date" value="${escapeHTML(paymentDueDate)}"></label><button type="button" class="button button-primary" data-action="generate-monthly-payments">สร้างบิลจากค่าเรียนของนักเตะ</button></div>
      <p class="notice">ตรวจสอบค่าเรียนรายเดือนในข้อมูลนักเตะก่อนสร้างบิล ระบบจะไม่สร้างบิลซ้ำให้คนเดิมในรอบเดียวกัน</p></section>
    <section class="panel"><div class="panel-heading"><div><h3>รายการค่าเรียน</h3><p>อัปเดตสถานะการชำระได้จากรายการ</p></div><button type="button" class="button button-secondary button-small" data-action="export-csv">ส่งออก CSV</button></div>
      <label class="field">กรองรอบชำระ<select id="payment-month-filter" class="filter-select"><option value="">ทุกรอบ</option>${months.map((month)=>`<option value="${escapeHTML(month)}" ${month===paymentMonthFilter?"selected":""}>${escapeHTML(month)}</option>`).join("")}</select></label>
      ${visiblePayments.length ? `<div class="table-wrap"><table><thead><tr><th>นักเตะ</th><th>รอบชำระ</th><th>ยอด</th><th>กำหนดชำระ</th><th>สถานะ</th><th>จัดการ</th></tr></thead><tbody>${visiblePayments.map((item) => `<tr><td>${renderPlayerNameLink(data.players.find((player) => player.id === item.playerId), displayNameFor("players", item.playerId))}</td><td>${escapeHTML(item.month || "—")}</td><td>${formatMoney(item.amount)}</td><td>${formatDate(item.dueDate)}</td><td><select class="filter-select" data-payment-status="${escapeHTML(item.id)}" aria-label="สถานะการชำระ ${escapeHTML(item.month || "")}">${["รอชำระ", "ชำระแล้ว", "เกินกำหนด"].map((status) => `<option ${resolvedStatus(item) === status ? "selected" : ""}>${status}</option>`).join("")}</select></td><td><button type="button" class="table-action" data-payment-print="${escapeHTML(item.id)}" aria-label="พิมพ์ใบเสร็จ">▤</button><button type="button" class="table-action" data-edit-id="${escapeHTML(item.id)}" data-edit-route="payments" aria-label="แก้ไขบิล">✎</button><button type="button" class="table-action delete" data-delete-id="${escapeHTML(item.id)}" data-delete-route="payments" aria-label="ลบบิล">×</button></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty-state"><strong>${data.payments.length?"ไม่พบบิลในรอบนี้":"ยังไม่มีรายการค่าเรียน"}</strong>${data.payments.length?"เลือกอีกรอบเพื่อดูรายการ":"เพิ่มบิลเพื่อเริ่มติดตามสถานะการชำระ"}<button type="button" class="button button-secondary" data-add-record="payments">＋ เพิ่มบิล</button></div>`}
    </section>`;
}

function getColumnLabel(config, key) {
  const field = config.fields.find((item) => item[0] === key);
  return field ? field[1] : key === "score" ? "สกอร์" : key === "legacyScores" ? "คะแนนเดิม (/5)" : key;
}

function renderCell(config, record, key) {
  if (config.collection === "scores" && key === "legacyScores") {
    const values = [["ทักษะ", record.skill], ["ความพยายาม", record.effort], ["ทีมเวิร์ก", record.teamwork]]
      .filter(([, value]) => Number(value) > 0)
      .map(([label, value]) => `${label} ${escapeHTML(value)}/5`);
    return values.length ? values.join(" · ") : "—";
  }
  if(config.collection==="payroll"){
    if(key==="payCycle")return escapeHTML(record.payCycle||"รอบเดิม");
    if(key==="periodStart")return escapeHTML(record.periodStart||record.period||record.month||"—");
    if(key==="periodEnd")return escapeHTML(record.periodEnd||record.periodStart||record.period||record.month||"—");
  }
  let value = record[key];
  if (config.collection === "players" && key === "name") {
    return `<div class="person-cell">${renderPlayerAvatar(record, "person-avatar")}<span><strong>${renderPlayerNameLink(record, record.name || "—")}</strong></span></div>`;
  }
  if (config.collection === "players" && key === "nickname") return renderPlayerNameLink(record, value || record.name || "—");
  if (key === "playerId") {
    const player = data.players.find((item) => item.id === value);
    return player ? renderPlayerNameLink(player) : escapeHTML(displayNameFor("players", value));
  }
  if (["players", "starters", "substitutes"].includes(key)) return renderPlayerListLinks(value);
  if (Array.isArray(value)) value = key === "starters" || key === "substitutes" ? lineupNames(value).join(", ")
    : key === "players" ? value.map((id) => displayNameFor("players", id)).join(", ") : value.join(", ");
  if (key === "coachId") value = displayNameFor("coaches", value);
  else if (key === "branch" && record.branch && data.branches.some((item) => item.id === record.branch)) value = displayNameFor("branches", record.branch);
  else if (["date", "dueDate", "paidDate"].includes(key)) value = formatDate(value);
  else if (key === "amount") value = formatMoney(value);
  if (key === "status" || key === "result" || key === "condition") {
    const color = ["มา", "ชำระแล้ว", "จ่ายแล้ว", "เปิดใช้งาน", "ชนะ"].includes(value) ? "green"
      : ["เจ็บ", "ขาด", "เกินกำหนด", "ชำรุด", "แพ้"].includes(value) ? "red" : "orange";
    return `<span class="pill ${color}">${escapeHTML(value || "—")}</span>`;
  }
  return escapeHTML(value || "—");
}

function wellnessSummary() {
  const today = data.wellness.filter((item) => item.date === todayISO());
  const average = (key) => {
    const values=today.map((item)=>Number(item[key])).filter((value)=>Number.isFinite(value)&&value>0);
    return values.length?(values.reduce((sum,value)=>sum+value,0)/values.length).toFixed(1):"—";
  };
  return `<div class="stats-grid">${statCard("ประเมินวันนี้", today.length, "♡", "รายการ Wellness")}
    ${statCard("พลังงานเฉลี่ย", average("energy"), "⚡", "จากคะแนน 1–5", "orange")}
    ${statCard("อาการล้าเฉลี่ย", average("soreness"), "◷", "จากคะแนน 1–5", "blue")}
    ${statCard("RPE เฉลี่ย", average("rpe"), "★", "จากคะแนน 1–10", "red")}</div>`;
}

function financeSummary() {
  const income = data.transactions.filter((item) => item.type === "รายรับ").reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const expense = data.transactions.filter((item) => item.type === "รายจ่าย").reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const due = data.payments.filter((item) => item.status !== "ชำระแล้ว").reduce((sum, item) => sum + Number(item.amount || 0), 0);
  return `<div class="stats-grid">${statCard("รายรับ", formatMoney(income), "↗", "รายการที่บันทึกแล้ว")}
    ${statCard("รายจ่าย", formatMoney(expense), "↘", "รายการที่บันทึกแล้ว", "red")}
    ${statCard("ยอดคงเหลือ", formatMoney(income - expense), "฿", "รายรับลบรายจ่าย", "blue")}
    ${statCard("ค้างชำระ", formatMoney(due), "◷", "ค่าสมาชิก", "orange")}</div>
    <section class="panel"><div class="panel-heading"><div><h3>ค่าสมาชิก</h3><p>ติดตามสถานะการชำระของนักเตะ</p></div><button class="button button-secondary button-small" data-add-record="payments">＋ เพิ่มค่าสมาชิก</button></div>
    ${data.payments.length ? `<div class="table-wrap"><table><thead><tr><th>นักเตะ</th><th>รอบชำระ</th><th>ยอด</th><th>กำหนดชำระ</th><th>สถานะ</th><th>จัดการ</th></tr></thead><tbody>${data.payments.map((item) => `<tr><td>${renderPlayerNameLink(data.players.find((player) => player.id === item.playerId), displayNameFor("players",item.playerId))}</td><td>${escapeHTML(item.month)}</td><td>${formatMoney(item.amount)}</td><td>${formatDate(item.dueDate)}</td><td><select class="filter-select" data-payment-status="${escapeHTML(item.id)}">${["รอชำระ","ชำระแล้ว","เกินกำหนด"].map((status)=>`<option ${item.status===status?"selected":""}>${status}</option>`).join("")}</select></td><td><button class="table-action" data-edit-id="${escapeHTML(item.id)}" data-edit-route="payments">✎</button><button class="table-action delete" data-delete-id="${escapeHTML(item.id)}" data-delete-route="payments">×</button></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty-state">ยังไม่มีรายการค่าสมาชิก</div>`}</section>`;
}

