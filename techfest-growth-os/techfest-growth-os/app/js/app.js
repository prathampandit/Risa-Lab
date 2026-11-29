let CAMPAIGNS=[], TASKS=[], TARGETS=null, DATA=null, STRATEGIES=SEED_STRATEGIES;
let charts={}, activeEvent=SEED_EVENT, chatHistory=[], lastCampaignRef=null;

const money=n=>"₹"+Math.round(n||0).toLocaleString("en-IN");
const num=n=>Math.round(n||0).toLocaleString("en-IN");
const pct=n=>n==null?"—":Math.round(n*1000)/10+"%";
const esc=s=>String(s??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));

async function boot(){
 Chart.defaults.color="#a7b0bc";
 Chart.defaults.borderColor="#2b3139";
 await Store.init();
 const existingCampaigns=await Store.listCampaigns();
 if(existingCampaigns.some(c=>["camp_ambassadors","camp_paid_social","camp_creator_partners"].includes(c.id))){
  await Store.resetToSeed(SEED_CAMPAIGNS,SEED_TASKS,SEED_TARGETS);
 }
 await Store.seedIfEmpty(SEED_CAMPAIGNS,SEED_TASKS,SEED_TARGETS);
 const mode=Store.getMode();
 document.getElementById("dataStatus").textContent=mode==="db"?"Synced · data persists":"Local demo · this browser";
 try{
  const status=await fetch("/api/status").then(r=>r.ok?r.json():null);
  document.getElementById("analystModeNote").textContent=status?.configured
   ?`Google Gemini live · ${status.model} · live app data`
   :"Deterministic engine · backend key not configured";
 }catch{
  document.getElementById("analystModeNote").textContent="Deterministic engine · live app data";
 }
 wireNavigation();
 wireModals();
 wireChat();
 wireCampaignControls();
 wireTaskControls();
 wireSimulator();
 await refreshAll();
 renderChatIntro();
}

async function refreshAll(){
 CAMPAIGNS=await Store.listCampaigns(); TASKS=await Store.listTasks(); TARGETS=await Store.getTargets();
 if(!TARGETS) TARGETS=SEED_TARGETS;
 DATA=Analyst.buildDashboard(CAMPAIGNS,TARGETS,new Date());
 populateTaskFilters();
 if(!document.getElementById("view-dashboard").classList.contains("hidden"))renderDashboard();
 renderCampaigns(); renderTasks();
 if(!document.getElementById("view-strategy").classList.contains("hidden"))renderStrategy();
 renderAnalystContext();
}

function wireNavigation(){
 document.querySelectorAll(".nav-item").forEach(btn=>btn.addEventListener("click",()=>{
  document.querySelectorAll(".nav-item").forEach(b=>b.classList.remove("active"));btn.classList.add("active");
  document.querySelectorAll(".view").forEach(v=>v.classList.add("hidden"));
  document.getElementById("view-"+btn.dataset.view).classList.remove("hidden");
  window.scrollTo(0,0);
  document.getElementById("viewTitle").textContent=({dashboard:activeEvent.name,campaigns:"Growth initiatives",strategy:"Techfest growth strategy",simulator:"What-if simulator",tasks:"Execution workspace",analyst:"Techfest growth analyst"})[btn.dataset.view];
  document.getElementById("viewEyebrow").textContent=({dashboard:"PROPOSED PLAN OVERVIEW",campaigns:"INITIATIVE MANAGEMENT",strategy:"RESOURCE ALLOCATION",simulator:"SCENARIO PLANNING",tasks:"EXECUTION MANAGEMENT",analyst:"DECISION SUPPORT"})[btn.dataset.view];
  if(btn.dataset.view==="dashboard")requestAnimationFrame(renderDashboard);
  if(btn.dataset.view==="strategy")requestAnimationFrame(renderStrategy);
 }));
 document.getElementById("resetDataBtn").addEventListener("click",async()=>{
  if(!confirm("Reset all campaigns and tasks to demo data?"))return;
  await Store.resetToSeed(SEED_CAMPAIGNS,SEED_TASKS,SEED_TARGETS);await refreshAll();
 });
 document.getElementById("openSimulatorBtn").addEventListener("click",()=>{
  document.querySelector('[data-view="simulator"]').click();
 });
}

function renderDashboard(){
 if(!DATA)return;
 renderHero();
 const base=TARGETS.base_case_target,stretch=TARGETS.stretch_case_target;
 const reference=TARGETS.historical_reference_actual_attendees,capacity=TARGETS.capacity;
 const cards=[
  {label:"Base-case attendance",value:num(base),target:`${num(capacity)} venue capacity`,progress:base/capacity,context:"Proposed unique-attendee target",change:`+${num(base-reference)} vs reference`,up:true,icon:"◎"},
  {label:"Stretch attendance",value:num(stretch),target:`${num(capacity)} venue capacity`,progress:stretch/capacity,context:"Proposed unique-attendee target",change:`+${num(stretch-reference)} vs reference`,up:true,icon:"↗"},
  {label:"Historical reference",value:num(reference),target:"CampusFest 2025 · different event",progress:reference/capacity,context:"Not Techfest historical performance",change:"Reference only",up:false,icon:"◷"},
  {label:"Stretch capacity use",value:pct(stretch/capacity),target:`${num(capacity)} venue capacity`,progress:stretch/capacity,context:`${num(capacity-stretch)} seats remain`,change:"Within capacity",up:true,icon:"▦"},
  {label:"Base-case budget",value:money(TARGETS.base_case_budget),target:`${num(base)} proposed attendees`,progress:TARGETS.base_case_budget/TARGETS.stretch_case_budget,context:`${money(TARGETS.base_case_cac)} per attendee`,change:"Proposed",up:true,icon:"₹"},
  {label:"Stretch-case budget",value:money(TARGETS.stretch_case_budget),target:`${num(stretch)} proposed attendees`,progress:1,context:`${money(TARGETS.stretch_case_cac)} per attendee`,change:"Proposed",up:true,icon:"₹"},
  {label:"Fully loaded stretch",value:money(TARGETS.fully_loaded_stretch_budget),target:"Includes ₹20,000 conversion tooling",progress:1,context:"Stretch budget plus enabling cost",change:"Proposed",up:true,icon:"＋"},
  {label:"Five-strategy allocation",value:money(STRATEGIES.reduce((sum,s)=>sum+s.budget,0)),target:"Includes non-additive conversion initiative",progress:STRATEGIES.reduce((sum,s)=>sum+s.budget,0)/TARGETS.stretch_case_budget,context:"Initiative-level budgets only",change:"Proposed",up:true,icon:"◫"}
 ];
 document.getElementById("kpiGrid").innerHTML=cards.map((c,index)=>`
  <article class="kpi-card" style="--index:${index}"><div class="kpi-top"><span class="kpi-label">${esc(c.label)}</span><span class="kpi-icon">${esc(c.icon)}</span></div>
  <div class="kpi-value">${esc(c.value)}</div><div class="kpi-target">Target: ${esc(c.target)}</div>
  <div class="kpi-progress"><span data-progress="${Math.max(4,Math.min((c.progress||0)*100,100))}%"></span></div>
  <div class="kpi-context"><span>${esc(c.context)}</span><span class="kpi-change ${c.up?"up":"down"}">${esc(c.change)}</span></div></article>`).join("");
 const kpiGrid=document.getElementById("kpiGrid");
 requestAnimationFrame(()=>kpiGrid.querySelectorAll("[data-progress]").forEach(bar=>{bar.style.width=bar.dataset.progress;}));
 renderFunnel(); renderTrend(); renderRankedCampaigns(); renderInsights();
 document.getElementById("snapshotTime").textContent=`Planning model · ${esc(TARGETS.window||activeEvent.window)}`;
}

function renderHero(){
 document.getElementById("eventHero").innerHTML=`
 <div class="hero"><img src="${activeEvent.image}" alt="Illustrative technology festival audience"><div class="hero-content">
 <div class="hero-kicker">TECHFEST GROWTH OS · PROPOSED MODEL</div><h2>${esc(activeEvent.name)}</h2>
 <div class="hero-meta"><span><b>${esc(activeEvent.city)}</b></span><span>${esc(activeEvent.venue)}</span><span>${esc(activeEvent.window)}</span><span>Capacity <b>${num(activeEvent.capacity)}</b></span></div>
 <div class="hero-summary">Planning exercise only; targets and budgets are not approved or actual Techfest results.</div></div>
 <span class="hero-status">${esc(activeEvent.status)}</span></div>`;
}

function renderFunnel(){
 const stages=TARGETS.base_case_funnel;
 const max=stages[0].value||1;
 const funnel=document.getElementById("funnelChart");
 funnel.innerHTML=`<div class="funnel-list">${stages.map((s,i)=>`<div class="funnel-stage"><div class="funnel-name">${esc(s.name)}</div><div class="funnel-track"><div class="funnel-fill" data-progress="${Math.max(12,s.value/max*100)}%">${num(s.value)}</div></div><div class="funnel-meta">${i?`Conversion ${pct(s.conversion)}`:"Unique people"}</div></div>`).join("")}</div>`;
 requestAnimationFrame(()=>funnel.querySelectorAll("[data-progress]").forEach(bar=>{bar.style.width=bar.dataset.progress;}));
}

function destroyChart(k){if(charts[k]){charts[k].destroy();delete charts[k];}}
function renderTrend(){
 destroyChart("trend");
 const ctx=document.getElementById("trendChart");
 if(!ctx)return;
 charts.trend=new Chart(ctx,{
  type:"bar",
  data:{labels:["CampusFest reference*","Techfest base","Techfest stretch","Venue capacity"],datasets:[
   {label:"Unique attendees",data:[TARGETS.historical_reference_actual_attendees,TARGETS.base_case_target,TARGETS.stretch_case_target,TARGETS.capacity],backgroundColor:["#68717d","#81975b","#b5ed58","#343b43"],borderRadius:4,borderSkipped:false}
  ]},
  options:{
   responsive:true,maintainAspectRatio:false,
   animation:{duration:350},
   plugins:{legend:{display:false},tooltip:{backgroundColor:"#111827",padding:9,titleFont:{size:11},bodyFont:{size:11},callbacks:{label:ctx=>`${num(ctx.parsed.y)} unique attendees`}}},
   scales:{x:{grid:{display:false,border:{display:false}},ticks:{color:"#98a1ad",font:{size:10},maxRotation:0}},y:{beginAtZero:true,max:TARGETS.capacity,border:{display:false},grid:{color:"#2b3139"},ticks:{color:"#98a1ad",font:{size:10},callback:value=>value>=1000?(value/1000).toFixed(value%1000?"1":"0")+"k":value}}}
  }
 });
}
function renderRankedCampaigns(){
 document.getElementById("rankedCampaigns").innerHTML=`<div class="ranked-list">${STRATEGIES.map(s=>`<div class="rank-row"><span class="rank-no">${s.rank}</span><img class="rank-thumb" src="${esc(s.image||"assets/music.jpg")}" alt=""><div><div class="rank-name">${esc(s.name)}</div><div class="rank-sub">${esc(s.owner)} · ${s.additive===false?"Enabling, not additive":`ICE ${s.ice}`}</div></div><div class="rank-value">+${num(s.incremental_attendees)}<span>${s.additive===false?"Estimate*":"Attendees"}</span></div><div class="rank-value">${money(s.budget)}<span>Budget</span></div></div>`).join("")}</div>`;
}
function renderInsights(){
 const insights=TARGETS.reference_insights.map(i=>({tone:"negative",title:i.title,text:i.text}));
 insights.push({tone:"positive",title:`Stretch target is ${num(TARGETS.stretch_case_target-TARGETS.historical_reference_actual_attendees)} above the reference`,text:`The proposed stretch is ${num(TARGETS.stretch_case_target)} attendees versus ${num(TARGETS.historical_reference_actual_attendees)} CampusFest reference attendees; this is not Techfest actual performance.`});
 insights.push({tone:"positive",title:"Conversion investment is an enabling estimate",text:"The ~327-attendee conversion effect is embedded in other initiatives and must not be added again to the stretch target."});
 document.getElementById("growthInsights").innerHTML=insights.map(i=>`<div class="insight ${i.tone}"><span class="insight-dot"></span><div><strong>${esc(i.title)}</strong><p>${esc(i.text)}</p></div></div>`).join("");
}

function wireCampaignControls(){
 document.getElementById("campaignSearch").addEventListener("input",renderCampaigns);
 document.getElementById("campaignStatusFilter").addEventListener("change",renderCampaigns);
 document.querySelectorAll("#campaignViewToggle button").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("#campaignViewToggle button").forEach(x=>x.classList.remove("active"));b.classList.add("active");const table=b.dataset.mode==="table";document.getElementById("campaignCards").classList.toggle("hidden",table);document.getElementById("campaignTableView").classList.toggle("hidden",!table);}));
 document.getElementById("newCampaignBtn").addEventListener("click",()=>openCampaignModal(null));
}
function renderCampaigns(){
 const q=(document.getElementById("campaignSearch")?.value||"").toLowerCase();
 const status=document.getElementById("campaignStatusFilter")?.value||"";
 let rows=[...CAMPAIGNS].filter(c=>(!q||c.name.toLowerCase().includes(q)||c.channel.toLowerCase().includes(q))&&(!status||c.status===status));
 document.getElementById("campaignCards").innerHTML=rows.map(c=>{
  const contribution=c.additive===false?`~${num(c.target_attendees||0)}*`: `+${num(c.target_attendees||0)}`;
  const unitCost=c.target_attendees?money(c.budget/c.target_attendees):"—";
  return `<article class="campaign-card"><div class="campaign-cover"><img src="${esc(c.image||"assets/music.jpg")}" alt=""><span class="campaign-status ${c.status.toLowerCase()}">${esc(c.status)}</span></div>
  <div class="campaign-body"><div class="campaign-title-row"><div><h3>${esc(c.name)}</h3><div class="campaign-channel">${esc(c.channel)} · ${esc(c.audience||"All audiences")}</div></div></div>
  <div class="campaign-metrics"><div class="campaign-metric"><span>Proposed budget</span><b>${money(c.budget)}</b></div><div class="campaign-metric"><span>${c.additive===false?"Enabling estimate":"Stretch contribution"}</span><b>${contribution}</b></div><div class="campaign-metric"><span>Budget / attendee</span><b>${unitCost}</b></div></div>
  <div class="campaign-actions"><button class="btn btn-ghost btn-small" onclick="toggleCampaignStatus('${c.id}')">${c.status==="Paused"?"Resume":"Pause"}</button><button class="btn btn-ghost btn-small" onclick="openCampaignModal('${c.id}')">Edit</button><button class="btn btn-danger btn-small" onclick="removeCampaign('${c.id}')">Delete</button></div></div></article>`;
 }).join("");
 const head="<tr><th>Initiative</th><th>Channel</th><th>Owner</th><th>Status</th><th>Budget</th><th>Spend</th><th>Planned attendees</th><th>Budget / attendee</th><th></th></tr>";
 document.getElementById("campaignsTable").innerHTML=head+rows.map(c=>{const contribution=c.additive===false?`~${num(c.target_attendees||0)}*`:`+${num(c.target_attendees||0)}`;return `<tr><td class="cell-strong">${esc(c.name)}</td><td>${esc(c.channel)}</td><td>${esc(c.owner)}</td><td>${statusPill(c.status)}</td><td>${money(c.budget)}</td><td>${money(c.spend)}</td><td>${contribution}</td><td>${c.target_attendees?money(c.budget/c.target_attendees):"—"}</td><td class="row-actions"><button class="btn btn-ghost btn-small" onclick="openCampaignModal('${c.id}')">Edit</button></td></tr>`;}).join("");
}
function statusPill(status){return `<span class="pill pill-${status.toLowerCase()}">${esc(status)}</span>`;}
async function toggleCampaignStatus(id){const c=CAMPAIGNS.find(x=>x.id===id);if(!c)return;c.status=c.status==="Paused"?"Active":"Paused";await Store.saveCampaign(c);await refreshAll();}
async function removeCampaign(id){if(confirm("Delete this campaign?")){await Store.deleteCampaign(id);await refreshAll();}}

function openCampaignModal(id){
 const c=id?CAMPAIGNS.find(x=>x.id===id):null;const v=c||{id:"camp_"+Math.random().toString(36).slice(2,9),name:"",channel:"paid_social",objective:"",audience:"",geography:"",owner:"",status:"Planned",start_date:"2026-12-01",end_date:"2027-01-18",budget:100000,spend:0,reach:0,engagement:0,actual_identified:0,target_registrations:0,target_confirmed:0,target_attendees:0,actual_registrations:0,actual_confirmed:0,actual_attendees:0,image:"assets/music.jpg",notes:"",is_simulated:true};
 document.getElementById("modal").innerHTML=`<h2>${c?"Edit initiative":"Create initiative"}</h2>
 <div class="form-grid-2"><div class="form-row"><label>Initiative name</label><input id="f_name" value="${esc(v.name)}"></div><div class="form-row"><label>Channel</label><select id="f_channel">${["referrals","ambassadors","college_partners_and_community","paid_social_and_creator","cross_channel_ops","organic","community","outdoor","on_ground","paid_social","creators"].map(x=>`<option ${x===v.channel?"selected":""}>${x}</option>`).join("")}</select></div></div>
 <div class="form-row"><label>Objective</label><input id="f_objective" value="${esc(v.objective||"")}"></div>
 <div class="form-grid-3"><div class="form-row"><label>Target audience</label><input id="f_audience" value="${esc(v.audience||"")}"></div><div class="form-row"><label>Location / geography</label><input id="f_geography" value="${esc(v.geography||"")}"></div><div class="form-row"><label>Owner</label><input id="f_owner" value="${esc(v.owner||"")}"></div></div>
 <div class="form-grid-3"><div class="form-row"><label>Status</label><select id="f_status">${["Planned","Active","Paused","Completed"].map(x=>`<option ${x===v.status?"selected":""}>${x}</option>`).join("")}</select></div><div class="form-row"><label>Start date</label><input type="date" id="f_start" value="${v.start_date}"></div><div class="form-row"><label>End date</label><input type="date" id="f_end" value="${v.end_date}"></div></div>
 <div class="form-grid-3"><div class="form-row"><label>Budget</label><input type="number" id="f_budget" value="${v.budget||0}"></div><div class="form-row"><label>Actual spend</label><input type="number" id="f_spend" value="${v.spend||0}"></div><div class="form-row"><label>Reach</label><input type="number" id="f_reach" value="${v.reach||0}"></div></div>
 <div class="form-grid-3"><div class="form-row"><label>Engagement</label><input type="number" id="f_engagement" value="${v.engagement||0}"></div><div class="form-row"><label>Registrations</label><input type="number" id="f_reg" value="${v.actual_registrations||0}"></div><div class="form-row"><label>Confirmed</label><input type="number" id="f_confirm" value="${v.actual_confirmed||0}"></div></div>
 <div class="form-grid-3"><div class="form-row"><label>Attendees</label><input type="number" id="f_attend" value="${v.actual_attendees||0}"></div><div class="form-row"><label>Target registrations</label><input type="number" id="f_tr" value="${v.target_registrations||0}"></div><div class="form-row"><label>Target attendees</label><input type="number" id="f_ta" value="${v.target_attendees||0}"></div></div>
 <div class="form-row"><label>Notes</label><textarea id="f_notes">${esc(v.notes||"")}</textarea></div>
 <div class="modal-actions"><button class="btn btn-ghost" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="saveCampaignFromModal('${v.id}')">Save campaign</button></div>`;
 showModal();
}
async function saveCampaignFromModal(id){
 const old=CAMPAIGNS.find(c=>c.id===id)||{};
 const c={...old,id,name:document.getElementById("f_name").value.trim()||"Untitled campaign",channel:document.getElementById("f_channel").value,objective:document.getElementById("f_objective").value,audience:document.getElementById("f_audience").value,geography:document.getElementById("f_geography").value,owner:document.getElementById("f_owner").value,status:document.getElementById("f_status").value,start_date:document.getElementById("f_start").value,end_date:document.getElementById("f_end").value,budget:+document.getElementById("f_budget").value||0,spend:+document.getElementById("f_spend").value||0,reach:+document.getElementById("f_reach").value||0,engagement:+document.getElementById("f_engagement").value||0,actual_identified:+document.getElementById("f_reach").value||0,actual_registrations:+document.getElementById("f_reg").value||0,actual_confirmed:+document.getElementById("f_confirm").value||0,actual_attendees:+document.getElementById("f_attend").value||0,target_registrations:+document.getElementById("f_tr").value||0,target_confirmed:+document.getElementById("f_confirm").value||0,target_attendees:+document.getElementById("f_ta").value||0,image:old.image||"assets/music.jpg",notes:document.getElementById("f_notes").value,is_simulated:true};
 await Store.saveCampaign(c);closeModal();await refreshAll();
}

function renderStrategy(){
 document.getElementById("strategyCards").innerHTML=STRATEGIES.map(s=>`<article class="strategy-card"><div class="strategy-rank">${s.rank}</div><div><h3>${esc(s.name)}</h3><p>${esc(s.owner)} · ${esc(s.audience)} · ${esc(s.timeline)}<br>Risk: ${esc(s.risk)}</p></div><div class="strategy-stat">${s.display_attendees||`+${num(s.incremental_attendees)}`}<span>${s.additive===false?"Enabling estimate · not additive":"Incremental attendees"}</span></div><div class="strategy-stat">${money(s.budget)}<span>${money(s.cac)} / attendee · ICE ${s.ice}</span></div></article>`).join("");
 document.getElementById("thresholdsTable").innerHTML="<tr><th>Rank</th><th>Initiative / KPI</th><th>Scale threshold</th><th>Stop threshold</th><th>Response if off track</th></tr>"+STRATEGIES.map(s=>`<tr><td>${s.rank}</td><td><b>${esc(s.name)}</b><br>${esc(s.kpi)}</td><td>${esc(s.scale)}</td><td>${esc(s.stop)}</td><td>${esc(s.action)}</td></tr>`).join("");
 document.getElementById("roadmapGrid").innerHTML=SEED_ROADMAP.map(m=>`<article class="roadmap-card"><span class="eyebrow">${esc(m.period)}</span><h4>${esc(m.title)}</h4><ul>${m.items.map(item=>`<li>${esc(item)}</li>`).join("")}</ul></article>`).join("");
 destroyChart("budget");
 const ctx=document.getElementById("budgetChart");
 charts.budget=new Chart(ctx,{type:"doughnut",data:{labels:STRATEGIES.map(s=>s.name),datasets:[{data:STRATEGIES.map(s=>s.budget),backgroundColor:["#b5ed58","#8da85b","#617a45","#586b60","#66717c"],borderWidth:3,borderColor:"#171c22"}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:"bottom",labels:{color:"#a7b0bc",boxWidth:8,font:{size:9}}}}}});
}

function wireSimulator(){
 ["simBudget","simReg","simEngaged","simConfirm","simAttend","simCapacity","simTarget"].forEach(id=>document.getElementById(id).addEventListener("input",renderSimulator));
 document.getElementById("simBudget").value=SEED_TARGETS.base_case_budget;
 document.getElementById("simReg").value=89.6;
 document.getElementById("simEngaged").value=90;
 document.getElementById("simConfirm").value=92.9;
 document.getElementById("simAttend").value=84.5;
 document.getElementById("simCapacity").value=SEED_TARGETS.capacity;
 document.getElementById("simTarget").value=SEED_TARGETS.base_case_target;
 renderSimulator();
}
function renderSimulator(){
 const budget=+document.getElementById("simBudget").value,reg=+document.getElementById("simReg").value/100,engagedReg=+document.getElementById("simEngaged").value/100,confirm=+document.getElementById("simConfirm").value/100,attend=+document.getElementById("simAttend").value/100,capacity=+document.getElementById("simCapacity").value,target=+document.getElementById("simTarget").value;
 const planningTargets=TARGETS||SEED_TARGETS;
 const reach=Math.round(SEED_TARGETS.base_case_reach*budget/SEED_TARGETS.base_case_budget);
 const engaged=reach*reg,registrations=engaged*engagedReg,confirmed=registrations*confirm;
 const forecast=Math.min(capacity,Math.round(confirmed*attend)),cac=forecast?budget/forecast:0,achievement=target?forecast/target:0;
 document.getElementById("simBudgetOut").textContent=money(budget);document.getElementById("simRegOut").textContent=pct(reg);document.getElementById("simEngagedOut").textContent=pct(engagedReg);document.getElementById("simConfirmOut").textContent=pct(confirm);document.getElementById("simAttendOut").textContent=pct(attend);document.getElementById("simCapacityOut").textContent=num(capacity);document.getElementById("simTargetOut").textContent=num(target);
 const cards=[
  {label:"Estimated reach",value:num(reach),note:"Scaled from the base-case budget",tone:""},
  {label:"Engaged people",value:num(engaged),note:"Reach × reach-to-engaged conversion",tone:""},
  {label:"Estimated registrations",value:num(registrations),note:"Engaged × engaged-to-registration conversion",tone:""},
  {label:"Confirmed registrations",value:num(confirmed),note:"Registrations × confirmation conversion",tone:""},
  {label:"Forecast attendance",value:num(forecast),note:"Confirmed × attendance conversion; capacity-capped",tone:forecast>=target?"good":"warn"},
  {label:"Cost per forecast attendee",value:money(cac),note:"Total budget / projected attendance",tone:cac>planningTargets.base_case_cac?"warn":""},
  {label:"Target achievement",value:pct(achievement),note:`Forecast vs ${num(target)} target`,tone:achievement>=1?"good":"warn"},
  {label:"Capacity utilization",value:pct(forecast/capacity),note:`${num(Math.max(capacity-forecast,0))} seats projected available`,tone:forecast/capacity>.9?"warn":"good"}
 ];
 const results=document.getElementById("simResults");
 results.innerHTML=cards.map(c=>`<article class="sim-card ${c.tone}"><span>${esc(c.label)}</span><b>${esc(c.value)}</b><p>${esc(c.note)}</p></article>`).join("");
}

function wireTaskControls(){
 const ownerSel=document.getElementById("taskOwnerFilter"),campSel=document.getElementById("taskCampaignFilter");
 [ownerSel,campSel,document.getElementById("taskPriorityFilter")].forEach(s=>s.addEventListener("change",renderTasks));
 document.querySelectorAll("#taskViewToggle button").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("#taskViewToggle button").forEach(x=>x.classList.remove("active"));b.classList.add("active");const list=b.dataset.mode==="list";document.getElementById("taskKanban").classList.toggle("hidden",list);document.getElementById("taskListView").classList.toggle("hidden",!list);}));
 document.getElementById("newTaskBtn").addEventListener("click",()=>openTaskModal(null));
}
function populateTaskFilters(){
 const ownerSel=document.getElementById("taskOwnerFilter"),campSel=document.getElementById("taskCampaignFilter");
 const selectedOwner=ownerSel.value,selectedCampaign=campSel.value;
 const owners=[...new Set(TASKS.map(t=>t.owner).filter(Boolean))];
 ownerSel.innerHTML='<option value="">All owners</option>'+owners.map(x=>`<option>${esc(x)}</option>`).join("");
 campSel.innerHTML='<option value="">All initiatives</option>'+CAMPAIGNS.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("");
 ownerSel.value=owners.includes(selectedOwner)?selectedOwner:"";
 campSel.value=CAMPAIGNS.some(c=>c.id===selectedCampaign)?selectedCampaign:"";
}
function renderTasks(){
 const owner=document.getElementById("taskOwnerFilter")?.value||"",campaign=document.getElementById("taskCampaignFilter")?.value||"",priority=document.getElementById("taskPriorityFilter")?.value||"";
 let rows=[...TASKS].filter(t=>(!owner||t.owner===owner)&&(!campaign||t.campaign_id===campaign)&&(!priority||t.priority===priority));
 const today=new Date().toISOString().slice(0,10),overdue=rows.filter(t=>t.status!=="Done"&&t.deadline<today).length;
 document.getElementById("taskSummary").textContent=`${rows.filter(t=>t.status!=="Done").length} active · ${overdue} overdue`;
 const statuses=["Not Started","In Progress","Done"];
 document.getElementById("taskKanban").innerHTML=statuses.map(status=>{
  const cards=rows.filter(t=>t.status===status);
  return `<div class="kanban-column"><div class="kanban-head"><span>${status}</span><span class="kanban-count">${cards.length}</span></div>${cards.map(t=>{
   const camp=CAMPAIGNS.find(c=>c.id===t.campaign_id);const isOverdue=t.status!=="Done"&&t.deadline<today;
   return `<article class="task-card"><span class="pill pill-${t.priority.toLowerCase()}">${esc(t.priority)}</span><h3>${esc(t.title)}</h3><div class="task-meta">${esc(camp?.name||"Cross-functional")} · ${esc(t.owner)}</div><div class="task-footer"><span class="${isOverdue?"overdue":""}">${esc(t.deadline)}${isOverdue?" · overdue":""}</span><button class="btn btn-ghost btn-small" onclick="openTaskModal('${t.id}')">Edit</button></div></article>`;
  }).join("")}</div>`;
 }).join("");
 const head="<tr><th>Task</th><th>Campaign</th><th>Owner</th><th>Priority</th><th>Due date</th><th>Status</th><th></th></tr>";
 document.getElementById("tasksTable").innerHTML=head+rows.map(t=>{const camp=CAMPAIGNS.find(c=>c.id===t.campaign_id);const overdue=t.status!=="Done"&&t.deadline<today;return `<tr><td class="cell-strong">${esc(t.title)}</td><td>${esc(camp?.name||"—")}</td><td>${esc(t.owner)}</td><td>${esc(t.priority)}</td><td class="${overdue?"overdue":""}">${esc(t.deadline)}</td><td><select onchange="updateTaskStatus('${t.id}',this.value)">${statuses.map(s=>`<option ${s===t.status?"selected":""}>${s}</option>`).join("")}</select></td><td class="row-actions"><button class="btn btn-ghost btn-small" onclick="openTaskModal('${t.id}')">Edit</button><button class="btn btn-danger btn-small" onclick="removeTask('${t.id}')">Delete</button></td></tr>`;}).join("");
}
async function updateTaskStatus(id,status){const t=TASKS.find(x=>x.id===id);if(!t)return;t.status=status;await Store.saveTask(t);await refreshAll();}
async function removeTask(id){if(confirm("Delete this task?")){await Store.deleteTask(id);await refreshAll();}}
function openTaskModal(id){
 const t=id?TASKS.find(x=>x.id===id):null;const v=t||{id:"task_"+Math.random().toString(36).slice(2,9),title:"",description:"",campaign_id:"",start_date:"2026-12-01",deadline:"2026-12-08",owner:"",priority:"Medium",status:"Not Started",dependencies:"",comments:[],is_simulated:true};
 document.getElementById("modal").innerHTML=`<h2>${t?"Edit task":"Create task"}</h2><div class="form-row"><label>Task title</label><input id="t_title" value="${esc(v.title)}"></div><div class="form-row"><label>Description</label><textarea id="t_desc">${esc(v.description||"")}</textarea></div>
 <div class="form-grid-2"><div class="form-row"><label>Linked campaign</label><select id="t_campaign"><option value="">Cross-functional</option>${CAMPAIGNS.map(c=>`<option value="${c.id}" ${c.id===v.campaign_id?"selected":""}>${esc(c.name)}</option>`).join("")}</select></div><div class="form-row"><label>Assigned owner</label><input id="t_owner" value="${esc(v.owner||"")}"></div></div>
 <div class="form-grid-3"><div class="form-row"><label>Start date</label><input type="date" id="t_start" value="${v.start_date||"2026-12-01"}"></div><div class="form-row"><label>Due date</label><input type="date" id="t_deadline" value="${v.deadline}"></div><div class="form-row"><label>Priority</label><select id="t_priority">${["High","Medium","Low"].map(p=>`<option ${p===v.priority?"selected":""}>${p}</option>`).join("")}</select></div></div>
 <div class="form-grid-2"><div class="form-row"><label>Status</label><select id="t_status">${["Not Started","In Progress","Done"].map(s=>`<option ${s===v.status?"selected":""}>${s}</option>`).join("")}</select></div><div class="form-row"><label>Dependencies</label><input id="t_dependencies" value="${esc(v.dependencies||"")}"></div></div>
 <div class="modal-actions"><button class="btn btn-ghost" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="saveTaskFromModal('${v.id}')">Save task</button></div>`;
 showModal();
}
async function saveTaskFromModal(id){const old=TASKS.find(t=>t.id===id)||{comments:[]};const t={...old,id,title:document.getElementById("t_title").value.trim()||"Untitled task",description:document.getElementById("t_desc").value,campaign_id:document.getElementById("t_campaign").value||null,start_date:document.getElementById("t_start").value,deadline:document.getElementById("t_deadline").value,owner:document.getElementById("t_owner").value,priority:document.getElementById("t_priority").value,status:document.getElementById("t_status").value,dependencies:document.getElementById("t_dependencies").value,comments:old.comments||[],is_simulated:true};await Store.saveTask(t);closeModal();await refreshAll();}

function showModal(){document.getElementById("modalBackdrop").classList.remove("hidden");}
function closeModal(){document.getElementById("modalBackdrop").classList.add("hidden");}
function wireModals(){document.getElementById("modalBackdrop").addEventListener("click",e=>{if(e.target.id==="modalBackdrop")closeModal();});}

function renderAnalystContext(){
 document.getElementById("analystContext").innerHTML=`<div class="context-row"><span>Proposed base / stretch</span><b>${num(TARGETS.base_case_target)} / ${num(TARGETS.stretch_case_target)}</b></div><div class="context-row"><span>Proposed budgets</span><b>${money(TARGETS.base_case_budget)} / ${money(TARGETS.stretch_case_budget)}</b></div><div class="context-row"><span>Venue capacity</span><b>${num(TARGETS.capacity)}</b></div><div class="context-row"><span>Historical reference*</span><b>${num(TARGETS.historical_reference_actual_attendees)}</b></div><div class="context-row"><span>Initiatives / active tasks</span><b>${CAMPAIGNS.length} / ${TASKS.filter(t=>t.status!=="Done").length}</b></div><p class="analyst-disclaimer">*CampusFest 2025 is a different festival; Techfest values are proposed planning figures, not actuals.</p>`;
}
function renderChatIntro(){
 addChatMessage("ai","Hi, I’m the Techfest Growth Analyst. I can explain the proposed attendee targets, compare the five initiatives, review the CampusFest reference evidence, and test planning scenarios. No Techfest actual performance data is loaded.",[]);
 const qs=["What is the base and stretch target?","Which initiative has the lowest cost per attendee?","What is the biggest reference funnel leak?","How does the conversion initiative count?","What are the scale thresholds?"];
 document.getElementById("chatSuggestions").innerHTML=qs.map(q=>`<button class="chip" onclick="askSuggested(this)">${esc(q)}</button>`).join("");
}
function askSuggested(btn){document.getElementById("chatInput").value=btn.textContent;document.getElementById("chatForm").dispatchEvent(new Event("submit")); }
function addChatMessage(role,text,tags=[]){
 const log=document.getElementById("chatLog"),div=document.createElement("div");div.className="chat-msg "+role;
 div.innerHTML=(tags.map(t=>`<span class="tag tag-${t}">${t}</span>`).join(" ")+(tags.length?"<br>":""))+esc(text).replace(/\n/g,"<br>");
 log.appendChild(div);log.scrollTop=log.scrollHeight;return div;
}
function wireChat(){document.getElementById("chatForm").addEventListener("submit",async e=>{
 e.preventDefault();const input=document.getElementById("chatInput"),text=input.value.trim();if(!text)return;input.value="";
 addChatMessage("user",text);
 chatHistory.push({role:"user",content:text});
 if(/^(hi|hello|hey|good morning|good afternoon|good evening)[!. ]*$/i.test(text)){
  const greeting="Hi! I’m your Techfest Growth Analyst. I can explain the proposed plan, compare initiative economics, review reference data, and explore scenarios. What would you like to know?";
  addChatMessage("ai",greeting,[]);
  chatHistory.push({role:"assistant",content:greeting});
  return;
 }
 const thinking=addChatMessage("ai","Analysing live data…");
 try{
  const response=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:text,context:{totals:DATA.totals,targets:DATA.targets,campaigns:CAMPAIGNS,tasks:TASKS,strategies:STRATEGIES,history:chatHistory.slice(-6)}})});
  const result=await response.json();
  thinking.remove();
  if(!response.ok)throw new Error(result.error||"The live analyst request failed");
  const div=addChatMessage("ai",result.text,["live","fact","calc"]);chatHistory.push({role:"assistant",content:result.text});
 }catch(error){
  thinking.remove();
  const result=respond(text);
  const div=addChatMessage("ai",`Live Gemini is unavailable right now (${error.message}). Here’s the current-data fallback: ${result.text}`,result.tags);
  if(result.draft)addConfirmCard(div,result.draft);
  chatHistory.push({role:"assistant",content:result.text});
 }
});}
function respond(text){
 const q=text.toLowerCase(),additive=STRATEGIES.filter(s=>s.additive!==false);
 const cheapest=[...additive].sort((a,b)=>a.cac-b.cac)[0];
 const highestCost=[...additive].sort((a,b)=>b.cac-a.cac)[0];
 const largest=[...additive].sort((a,b)=>b.incremental_attendees-a.incremental_attendees)[0];
 if(q.includes("target")||q.includes("below")){
  return {text:`This is a proposed plan, not a live Techfest forecast. The base case is ${num(TARGETS.base_case_target)} attendees on ${money(TARGETS.base_case_budget)}; stretch is ${num(TARGETS.stretch_case_target)} on ${money(TARGETS.stretch_case_budget)}. Venue capacity is ${num(TARGETS.capacity)}.`,tags:["fact","assumption"]};
 }
 if(q.includes("lowest")||q.includes("cheapest")){
  return {text:`${cheapest.name} has the lowest proposed initiative cost at ${money(cheapest.cac)} per incremental attendee. Its proposed budget is ${money(cheapest.budget)} for +${num(cheapest.incremental_attendees)} attendees.`,tags:["calc","assumption"]};
 }
 if((q.includes("highest")&&q.includes("cost"))||q.includes("most expensive")){
  return {text:`${highestCost.name} has the highest proposed cost among additive initiatives at ${money(highestCost.cac)} per attendee. Its scale gate is ${highestCost.scale}; pause budget increases if CAC exceeds ${highestCost.stop}.`,tags:["calc","assumption","recommendation"]};
 }
 if(q.includes("best")||q.includes("most attendees")){
  return {text:`${largest.name} has the largest additive stretch contribution at +${num(largest.incremental_attendees)} attendees, with a proposed budget of ${money(largest.budget)}. These are planning estimates, not measured results.`,tags:["calc","assumption"]};
 }
 if(q.includes("conversion")||q.includes("additive")){
  const conversion=STRATEGIES.find(s=>s.additive===false);
  return {text:`${conversion.name} is an enabling estimate of ${conversion.display_attendees} for ${money(conversion.budget)}. Its effect is already embedded in other strategies' show-up assumptions, so do not add it to the stretch target.`,tags:["assumption","fact"]};
 }
 if(q.includes("bottleneck")||q.includes("leak")||q.includes("losing")){
  const insight=TARGETS.reference_insights[0];
  return {text:`${insight.text} This is reference evidence from CampusFest 2025, not a measured Techfest funnel.`,tags:["fact","assumption"]};
 }
 if(q.includes("threshold")||q.includes("scale")||q.includes("stop")){
  return {text:STRATEGIES.map(s=>`${s.name}: scale at ${s.scale}; stop at ${s.stop}.`).join("\n"),tags:["assumption","recommendation"]};
 }
 if(q.includes("1,000")||q.includes("additional")){
  return {text:`The stretch case adds ${num(TARGETS.stretch_case_target-TARGETS.base_case_target)} attendees over base and remains ${num(TARGETS.capacity-TARGETS.stretch_case_target)} below venue capacity. Any further uplift needs a revised funnel and budget; the current deck does not support a reliable extra-attendee cost estimate.`,tags:["calc","assumption"]};
 }
 if(q.includes("pause")){
  const campaign=CAMPAIGNS.find(c=>c.id==="camp_tf_paid_creator");
  return {text:`The deck says to optimise paid/creator before scaling. Its proposed CAC is ${money(highestCost.cac)}; increase spend only at or below ₹150 and pause increases above ₹220 for two consecutive weeks.`,tags:["assumption","recommendation"],draft:{summary:`Draft task: Review ${highestCost.name} against its scale/stop thresholds`,onConfirm:async()=>Store.saveTask({id:"task_"+Math.random().toString(36).slice(2,9),title:`Review ${highestCost.name} against thresholds`,campaign_id:campaign?.id||null,owner:highestCost.owner,deadline:new Date(Date.now()+7*86400000).toISOString().slice(0,10),priority:"High",status:"Not Started",description:"Check the proposed CAC scale and stop thresholds before changing budget.",dependencies:"",comments:[],is_simulated:true})}};
 }
 if(q.includes("compare")){
  const [a,b]=[...additive].sort((x,y)=>y.incremental_attendees-x.incremental_attendees).slice(0,2);
  return {text:`${a.name}: +${num(a.incremental_attendees)} attendees for ${money(a.budget)} (${money(a.cac)} per attendee). ${b.name}: +${num(b.incremental_attendees)} for ${money(b.budget)} (${money(b.cac)} per attendee). These are proposed contributions.`,tags:["calc","assumption"]};
 }
 const campaign=CAMPAIGNS.find(c=>q.includes(c.name.toLowerCase()));
 if(campaign)return {text:`${campaign.name}: proposed budget ${money(campaign.budget)}, proposed attendee contribution ${campaign.additive===false?"~": "+"}${num(campaign.target_attendees||0)}${campaign.additive===false?" (enabling, not additive)":""}. No Techfest actuals are loaded.`,tags:["fact","assumption"]};
 return {text:"I can answer questions about the proposed base/stretch targets, initiative budgets, scale/stop thresholds, planning funnel, or the CampusFest historical reference. Techfest actual performance data is not loaded.",tags:["fact"]};
}
function addConfirmCard(container,draft){const card=document.createElement("div");card.className="confirm-card";card.innerHTML=`<div>${esc(draft.summary)}</div><div class="confirm-actions"><button class="btn btn-primary btn-small">Confirm</button><button class="btn btn-ghost btn-small">Dismiss</button></div>`;const [yes,no]=card.querySelectorAll("button");yes.addEventListener("click",async()=>{await draft.onConfirm();await refreshAll();card.innerHTML='<div style="color:#16805a;font-weight:700">Confirmed · execution task created</div>';});no.addEventListener("click",()=>card.remove());container.appendChild(card);}

window.addEventListener("DOMContentLoaded",boot);
