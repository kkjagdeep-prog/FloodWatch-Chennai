document.addEventListener("DOMContentLoaded", async function () {
  const db = window.getFloodWatchSupabase ? window.getFloodWatchSupabase() : null;
  const $ = (id) => document.getElementById(id);
  const status = (message, error=false) => { const el=$("globalStatus"); if(el){el.textContent=message;el.className="global-status"+(error?" error":"");} };
  if (!db) { document.body.innerHTML='<main class="auth-card"><h1>Supabase is not configured</h1><p>Open supabase-config.js and add your project URL and anon key.</p><a href="admin-login.html">Return to sign in</a></main>'; return; }
  const { data: sessionData } = await db.auth.getSession();
  if (!sessionData.session) { location.replace("admin-login.html"); return; }
  const { data: allowed, error: roleError } = await db.rpc("is_floodwatch_admin");
  if (roleError || allowed !== true) { await db.auth.signOut(); location.replace("admin-login.html"); return; }
  $("adminEmail").textContent = sessionData.session.user.email || "Administrator";
  $("logoutButton").addEventListener("click", async()=>{await db.auth.signOut();location.replace("admin-login.html");});

  const titles={overview:["Overview","A summary of the information stored in your project database."],rainfall:["Rainfall records","Add, edit, publish or remove monthly rainfall observations."],reports:["Flood reports","Review community observations submitted from the public website."],drainage:["Drainage inspections","Maintain inspection records without editing source GeoJSON."],activity:["Activity log","A traceable record of administrative data changes."]};
  document.querySelectorAll("[data-view]").forEach(btn=>btn.addEventListener("click",()=>showView(btn.dataset.view)));
  document.querySelectorAll("[data-go]").forEach(btn=>btn.addEventListener("click",()=>showView(btn.dataset.go)));
  function showView(name){document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===name));document.querySelectorAll(".view-panel").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));$("viewTitle").textContent=titles[name][0];$("viewSubtitle").textContent=titles[name][1];}
  const esc=(v)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const date=(v)=>v?new Date(v).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"}):"—";
  const monthName=(n)=>new Date(2000,Number(n)-1,1).toLocaleString("en-IN",{month:"long"});
  async function fetchRows(table,query){const {data,error}=await query;if(error)throw error;return data||[];}
  async function refreshAll(){try{await Promise.all([loadOverview(),loadRainfall(),loadReports(),loadInspections(),loadActivity()]);status("");}catch(e){status("Could not load data: "+e.message,true);}}
  async function loadOverview(){
    const [rain,reports,inspections]=await Promise.all([
      fetchRows("rainfall_records",db.from("rainfall_records").select("id")),
      fetchRows("flood_reports",db.from("flood_reports").select("id,status")),
      fetchRows("drainage_inspections",db.from("drainage_inspections").select("id"))
    ]);
    $("statRainfall").textContent=rain.length;
    $("statPending").textContent=reports.filter(r=>r.status==="pending").length;
    $("statVerified").textContent=reports.filter(r=>r.status==="verified").length;
    $("statInspections").textContent=inspections.length;
    $("pendingBadge").textContent=reports.filter(r=>r.status==="pending").length;
    const recent=await fetchRows("flood_reports",db.from("flood_reports").select("id,location,report_type,observed_at,status").order("created_at",{ascending:false}).limit(6));
    $("recentReportsBody").innerHTML=recent.length?recent.map(r=>`<tr><td>${esc(r.location)}</td><td>${esc(r.report_type.replaceAll("_"," "))}</td><td>${date(r.observed_at)}</td><td>${badge(r.status)}</td></tr>`).join(""):'<tr><td colspan="4">No reports received yet.</td></tr>';
  }
  function badge(v){return `<span class="pill ${esc(v)}">${esc(String(v||"").replaceAll("_"," "))}</span>`;}
  async function loadRainfall(){const rows=await fetchRows("rainfall_records",db.from("rainfall_records").select("*").order("year",{ascending:false}).order("month"));$("rainfallBody").innerHTML=rows.length?rows.map(r=>`<tr><td>${r.year}</td><td>${monthName(r.month)}</td><td>${Number(r.rainfall_mm).toFixed(2)} mm</td><td>${r.is_published?badge("published"):badge("draft")}</td><td class="actions"><button class="link-button" data-edit-rain="${r.id}">Edit</button><button class="link-button danger" data-delete-rain="${r.id}">Delete</button></td></tr>`).join(""):'<tr><td colspan="5">No rainfall records yet. Add records or run the optional seed SQL.</td></tr>';
    $("rainfallBody").querySelectorAll("[data-edit-rain]").forEach(b=>b.addEventListener("click",()=>editRain(rows.find(r=>r.id===b.dataset.editRain))));
    $("rainfallBody").querySelectorAll("[data-delete-rain]").forEach(b=>b.addEventListener("click",()=>deleteRain(b.dataset.deleteRain)));
  }
  const rainForm=$("rainfallForm");
  function editRain(r){rainForm.classList.remove("hidden");const f=rainForm.elements;f.id.value=r?.id||"";f.year.value=r?.year||2026;f.month.value=r?.month||"";f.rainfall_mm.value=r?.rainfall_mm??"";f.source.value=r?.source||"";f.notes.value=r?.notes||"";f.is_published.checked=r?.is_published??true;rainForm.scrollIntoView({behavior:"smooth",block:"center"});}
  $("newRainfallButton").addEventListener("click",()=>editRain(null));$("cancelRainfallButton").addEventListener("click",()=>rainForm.classList.add("hidden"));
  rainForm.addEventListener("submit",async e=>{e.preventDefault();const f=rainForm.elements;const payload={year:Number(f.year.value),month:Number(f.month.value),rainfall_mm:Number(f.rainfall_mm.value),source:f.source.value.trim()||null,notes:f.notes.value.trim()||null,is_published:f.is_published.checked};try{let q=f.id.value?db.from("rainfall_records").update(payload).eq("id",f.id.value):db.from("rainfall_records").insert(payload);const {error}=await q;if(error)throw error;rainForm.classList.add("hidden");status("Rainfall record saved.");await refreshAll();}catch(err){status("Could not save rainfall record: "+err.message,true);}});
  async function deleteRain(id){if(!confirm("Delete this rainfall record? This cannot be undone."))return;try{const {error}=await db.from("rainfall_records").delete().eq("id",id);if(error)throw error;status("Rainfall record deleted.");await refreshAll();}catch(e){status(e.message,true);}}

  let allReports=[];
  async function loadReports(){allReports=await fetchRows("flood_reports",db.from("flood_reports").select("*").order("created_at",{ascending:false}));renderReports();$("pendingBadge").textContent=allReports.filter(r=>r.status==="pending").length;}
  function renderReports(){const filter=$("reportFilter").value;const rows=allReports.filter(r=>filter==="all"||r.status===filter);$("reportsBody").innerHTML=rows.length?rows.map(r=>`<tr><td><strong>${esc(r.location)}</strong><br><small>${esc(r.zone||"Zone not provided")}</small></td><td><strong>${esc(r.report_type.replaceAll("_"," "))}</strong><br><small>${esc(r.description)}</small></td><td>${date(r.observed_at)}</td><td>${badge(r.status)}</td><td class="actions"><button class="link-button" data-report-status="verified" data-id="${r.id}">Verify</button><button class="link-button" data-report-status="rejected" data-id="${r.id}">Reject</button><button class="link-button danger" data-report-delete="${r.id}">Delete</button></td></tr>`).join(""):'<tr><td colspan="5">No reports in this filter.</td></tr>';
    $("reportsBody").querySelectorAll("[data-report-status]").forEach(b=>b.addEventListener("click",()=>setReportStatus(b.dataset.id,b.dataset.reportStatus)));
    $("reportsBody").querySelectorAll("[data-report-delete]").forEach(b=>b.addEventListener("click",()=>deleteReport(b.dataset.reportDelete)));
  }
  $("reportFilter").addEventListener("change",renderReports);
  async function setReportStatus(id,next){try{const {error}=await db.from("flood_reports").update({status:next,reviewed_at:new Date().toISOString()}).eq("id",id);if(error)throw error;status("Report marked "+next+".");await refreshAll();}catch(e){status(e.message,true);}}
  async function deleteReport(id){if(!confirm("Delete this report permanently?"))return;try{const {error}=await db.from("flood_reports").delete().eq("id",id);if(error)throw error;status("Report deleted.");await refreshAll();}catch(e){status(e.message,true);}}

  const inspectForm=$("inspectionForm");
  async function loadInspections(){const rows=await fetchRows("drainage_inspections",db.from("drainage_inspections").select("*").order("inspected_on",{ascending:false}));$("inspectionsBody").innerHTML=rows.length?rows.map(r=>`<tr><td><strong>${esc(r.location)}</strong><br><small>${esc(r.notes||"")}</small></td><td>${esc(r.zone)} / ${esc(r.ward||"—")}</td><td>${badge(r.condition)}</td><td>${esc(r.status.replaceAll("_"," "))}</td><td>${esc(r.inspected_on)}</td><td class="actions"><button class="link-button" data-edit-inspection="${r.id}">Edit</button><button class="link-button danger" data-delete-inspection="${r.id}">Delete</button></td></tr>`).join(""):'<tr><td colspan="6">No inspection records yet.</td></tr>';
    $("inspectionsBody").querySelectorAll("[data-edit-inspection]").forEach(b=>b.addEventListener("click",()=>editInspection(rows.find(r=>r.id===b.dataset.editInspection))));
    $("inspectionsBody").querySelectorAll("[data-delete-inspection]").forEach(b=>b.addEventListener("click",()=>deleteInspection(b.dataset.deleteInspection)));
  }
  function editInspection(r){inspectForm.classList.remove("hidden");const f=inspectForm.elements;f.id.value=r?.id||"";f.zone.value=r?.zone||"";f.ward.value=r?.ward||"";f.location.value=r?.location||"";f.condition.value=r?.condition||"good";f.inspected_on.value=r?.inspected_on||new Date().toISOString().slice(0,10);f.status.value=r?.status||"recorded";f.notes.value=r?.notes||"";inspectForm.scrollIntoView({behavior:"smooth",block:"center"});}
  $("newInspectionButton").addEventListener("click",()=>editInspection(null));$("cancelInspectionButton").addEventListener("click",()=>inspectForm.classList.add("hidden"));
  inspectForm.addEventListener("submit",async e=>{e.preventDefault();const f=inspectForm.elements;const payload={zone:f.zone.value.trim(),ward:f.ward.value.trim()||null,location:f.location.value.trim(),condition:f.condition.value,status:f.status.value,inspected_on:f.inspected_on.value,notes:f.notes.value.trim()||null};try{const q=f.id.value?db.from("drainage_inspections").update(payload).eq("id",f.id.value):db.from("drainage_inspections").insert(payload);const {error}=await q;if(error)throw error;inspectForm.classList.add("hidden");status("Inspection record saved.");await refreshAll();}catch(err){status("Could not save inspection: "+err.message,true);}});
  async function deleteInspection(id){if(!confirm("Delete this inspection record?"))return;try{const {error}=await db.from("drainage_inspections").delete().eq("id",id);if(error)throw error;status("Inspection deleted.");await refreshAll();}catch(e){status(e.message,true);}}

  async function loadActivity(){const rows=await fetchRows("admin_activity_logs",db.from("admin_activity_logs").select("*").order("created_at",{ascending:false}).limit(100));$("activityBody").innerHTML=rows.length?rows.map(r=>`<tr><td>${date(r.created_at)}</td><td>${esc(r.action)}</td><td>${esc(r.table_name)}</td><td><code>${esc(r.record_id||"—")}</code></td></tr>`).join(""):'<tr><td colspan="4">No activity recorded yet.</td></tr>';}
  await refreshAll();
});
