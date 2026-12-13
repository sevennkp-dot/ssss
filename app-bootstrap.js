async function initialize() {
  setupEvents();
  const routeFromBody = document.body?.dataset?.page;
  if(routeFromBody && routeInfo[routeFromBody]) currentPage=routeFromBody;
  const pageQuery = new URLSearchParams(location.search);
  let selectedFromUrl = pageQuery.get("player");
  if(!selectedFromUrl){
    try{selectedFromUrl=sessionStorage.getItem("selected-player-profile-id");}catch{}
  }
  if(selectedFromUrl){
    if(currentPage==="playerProfile"||currentPage==="playerProgressReport")selectedPlayerProfileId=selectedFromUrl;
    if(currentPage==="development")developmentPlayerFilter=selectedFromUrl;
    if(currentPage==="fitness")fitnessPlayerFilter=selectedFromUrl;
  }
  const resetType = new URLSearchParams(location.hash.slice(1)).get("type");
  if(resetType==="recovery")setAuthMode("password-recovery");
  else updateAuthControls();
  if(pendingStaffInviteToken)setAuthMessage("ได้รับคำเชิญทีมงานแล้ว · เข้าสู่ระบบหรือสมัครด้วยอีเมลที่ได้รับคำเชิญ");
  const config = window.ACADEMY_SUPABASE_CONFIG;
  if (!window.supabase?.createClient || !config?.url || !config?.anonKey) {
    setAuthMessage("ตั้งค่า Supabase ไม่ครบ โปรดตรวจสอบ supabase-config.js");
    return;
  }
  supabaseClient = window.supabase.createClient(config.url,config.anonKey,{
    auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}
  });
  if(parentPreviewToken){
    await loadParentPortal(parentPreviewToken);
    return;
  }
  if(publicApplicationToken){
    await loadPublicPlayerApplication(publicApplicationToken);
    return;
  }
  const {data:sessionData,error} = await supabaseClient.auth.getSession();
  if(error){
    console.error("Could not restore Supabase session.",error);
    setAuthMessage(`เชื่อมต่อ Supabase ไม่สำเร็จ: ${error.message}`);
    return;
  }
  await applyAuthSession(sessionData.session);
  setupParentLinkSync();
  supabaseClient.auth.onAuthStateChange((event,session)=>{
    if(event==="PASSWORD_RECOVERY"){
      setAuthMode("password-recovery");
      document.body.classList.add("logged-out");
      document.body.classList.remove("parent-view");
      return;
    }
    if(event==="TOKEN_REFRESHED"&&session?.user?.id===currentUser?.id)return;
    setTimeout(()=>{applyAuthSession(session);},0);
  });
  if("serviceWorker" in navigator && location.protocol.startsWith("http")){
    const appScript=document.querySelector('script[src$="/app.js"],script[src="app.js"]');
    const swUrl=appScript?new URL("sw.js",appScript.src):new URL("/sw.js",location.origin);
    navigator.serviceWorker.register(swUrl).catch((error)=>console.warn("Offline support is unavailable.",error));
  }
}

window.academyPlatformReady.then(initialize).catch((error)=>{
  console.error("Could not load platform UI.",error);
  setAuthMessage("โหลดหน้าจอตามอุปกรณ์ไม่สำเร็จ โปรดลองรีเฟรชหน้า");
});
