function staffRoleLabel(role) {
  return ({ owner: "เจ้าของอคาเดมี", head_coach: "หัวหน้าผู้ฝึกสอน", assistant_coach: "ผู้ช่วยผู้ฝึกสอน", staff: "ทีมงาน · อ่านอย่างเดียว" })[role] || "ทีมงาน";
}

let academyStaffLoaded = false;
let academyStaffLoading = false;
let academyStaffError = "";

async function loadAcademyStaff() {
  if (!isAcademyOwner() || academyStaffLoading || academyStaffLoaded) return;
  const userId=currentUser?.id;
  const academyId=currentAcademyId();
  academyStaffLoading = true;
  academyStaffError = "";
  try {
    const [membersResult, invitesResult] = await Promise.all([
      supabaseClient.from("academy_memberships").select("user_id,email,role,status,created_at")
        .eq("academy_id", academyId).order("created_at", { ascending: false }),
      supabaseClient.from("academy_invites").select("id,email,role,expires_at,accepted_at,revoked_at,created_at")
        .eq("academy_id", academyId).order("created_at", { ascending: false }).limit(50)
    ]);
    if (membersResult.error) throw membersResult.error;
    if (invitesResult.error) throw invitesResult.error;
    if(currentUser?.id!==userId||currentAcademyId()!==academyId||!isAcademyOwner())return;
    academyMemberships = membersResult.data || [];
    academyInvites = invitesResult.data || [];
    academyStaffLoaded = true;
  } catch (error) {
    if(currentUser?.id!==userId||currentAcademyId()!==academyId||!isAcademyOwner())return;
    academyStaffError = error.message || "โหลดบัญชีทีมงานไม่สำเร็จ";
    academyStaffLoaded = true;
    console.error("Could not load academy staff access.", error);
  } finally {
    if(currentUser?.id===userId&&currentAcademyId()===academyId){
      academyStaffLoading = false;
      if (currentPage === "settings") renderPage();
    }
  }
}

function staffInviteUrl(token) {
  const url = new URL(location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("staff-invite", token);
  return url.toString();
}

async function createAcademyInvite(form) {
  if (!isAcademyOwner()) {
    showToast("เฉพาะเจ้าของอคาเดมีเท่านั้นที่เชิญทีมงานได้");
    return;
  }
  const values = new FormData(form);
  const email = String(values.get("email") || "").trim().toLowerCase();
  const role = String(values.get("role") || "assistant_coach");
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const token = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  try {
    const { data: inviteId, error } = await supabaseClient.rpc("create_academy_invite", {
      p_email: email || null,
      p_role: role,
      p_token_hash: await hashShareToken(token)
    });
    if (error) throw error;
    newStaffInvite = { id: inviteId, url: staffInviteUrl(token) };
    academyStaffLoaded = false;
    await loadAcademyStaff();
    showToast("สร้างลิงก์เชิญทีมงานแล้ว · ส่งให้ผู้ที่กำหนดเท่านั้น");
  } catch (error) {
    console.error("Could not create academy invitation.", error);
    showToast(error.message || "สร้างลิงก์เชิญทีมงานไม่สำเร็จ");
  }
}

async function copyAcademyInvite() {
  if (!newStaffInvite?.url) return;
  try {
    await navigator.clipboard.writeText(newStaffInvite.url);
    showToast("คัดลอกลิงก์เชิญแล้ว");
  } catch (error) {
    console.error("Could not copy academy invitation.", error);
    showToast("คัดลอกไม่ได้ โปรดตรวจสิทธิ์คลิปบอร์ด");
  }
}

async function revokeAcademyInvite(inviteId) {
  if (!isAcademyOwner() || !confirm("เพิกถอนลิงก์เชิญนี้ใช่หรือไม่?")) return;
  try {
    const { error } = await supabaseClient.rpc("revoke_academy_invite", { p_invite_id: inviteId });
    if (error) throw error;
    newStaffInvite = null;
    academyStaffLoaded = false;
    await loadAcademyStaff();
    showToast("เพิกถอนลิงก์เชิญแล้ว");
  } catch (error) {
    console.error("Could not revoke academy invitation.", error);
    showToast(error.message || "เพิกถอนลิงก์เชิญไม่สำเร็จ");
  }
}

async function revokeAcademyMember(userId) {
  if (!isAcademyOwner() || !confirm("เพิกถอนสิทธิ์สมาชิกทีมงานนี้ใช่หรือไม่?")) return;
  try {
    const { error } = await supabaseClient.rpc("revoke_academy_member", { p_user_id: userId });
    if (error) throw error;
    academyStaffLoaded = false;
    await loadAcademyStaff();
    showToast("เพิกถอนสิทธิ์ทีมงานแล้ว");
  } catch (error) {
    console.error("Could not revoke academy membership.", error);
    showToast(error.message || "เพิกถอนสิทธิ์ไม่สำเร็จ");
  }
}

function renderAcademyAccessPanel() {
  if (!isAcademyOwner()) {
    return `<section class="panel"><div class="panel-heading"><div><h3>สิทธิ์บัญชี</h3><p>${escapeHTML(staffRoleLabel(academyRole()))}</p></div></div>
      <p class="notice">ข้อมูลการเงินและบัญชีผู้ดูแลสงวนไว้สำหรับเจ้าของอคาเดมี บทบาททีมงานถูกกำหนดโดยลิงก์เชิญ</p></section>`;
  }
  const members = academyMemberships.map((member) => `<article class="parent-link-card">
    <div><strong>${escapeHTML(member.email || member.user_id)}</strong><small>${escapeHTML(staffRoleLabel(member.role))} · เพิ่มเมื่อ ${escapeHTML(formatDate(member.created_at?.slice(0, 10)))}</small></div>
    <button type="button" class="button button-danger button-small" data-action="revoke-academy-member" data-user-id="${escapeHTML(member.user_id)}">เพิกถอน</button>
  </article>`).join("");
  const invites = academyInvites.map((invite) => {
    const state = invite.revoked_at ? "เพิกถอนแล้ว" : invite.accepted_at ? "รับคำเชิญแล้ว" : "รอรับคำเชิญ";
    return `<article class="parent-link-card"><div><strong>${escapeHTML(invite.email || "ลิงก์เชิญแบบไม่จำกัดอีเมล")} · ${escapeHTML(staffRoleLabel(invite.role))}</strong>
      <small>${state} · หมดอายุ ${escapeHTML(formatDateTime(invite.expires_at))}</small></div>
      ${!invite.revoked_at && !invite.accepted_at ? `<button type="button" class="button button-danger button-small" data-action="revoke-academy-invite" data-invite-id="${escapeHTML(invite.id)}">เพิกถอน</button>` : ""}</article>`;
  }).join("");
  return `<section class="panel"><div class="panel-heading"><div><h3>บัญชีทีมงานและสิทธิ์</h3><p>เชิญด้วยลิงก์แบบใช้ครั้งเดียว อายุ 7 วัน</p></div><button type="button" class="button button-secondary button-small" data-action="refresh-academy-staff">รีเฟรช</button></div>
    <form id="staff-invite-form" class="form-grid">
      <label class="field">อีเมลผู้รับ (ไม่บังคับ)<input name="email" type="email" maxlength="254" placeholder="coach@example.com"></label>
      <label class="field">บทบาท<select name="role"><option value="head_coach">หัวหน้าผู้ฝึกสอน</option><option value="assistant_coach" selected>ผู้ช่วยผู้ฝึกสอน</option><option value="staff">ทีมงาน · อ่านอย่างเดียว</option></select></label>
      <div class="form-actions"><button class="button button-primary" type="submit">สร้างลิงก์เชิญ</button></div>
    </form>
    ${newStaffInvite?.url ? `<article class="parent-link-card"><div><strong>ลิงก์เชิญใหม่</strong><small>ลิงก์นี้แสดงเฉพาะครั้งเดียว · ส่งให้ผู้รับที่กำหนดเท่านั้น</small><code>${escapeHTML(newStaffInvite.url)}</code></div>
      <button type="button" class="button button-secondary button-small" data-action="copy-academy-invite">คัดลอก</button></article>` : ""}
    ${academyStaffError ? `<p class="form-message" role="alert">${escapeHTML(academyStaffError)}</p>` : ""}
    <div class="parent-link-list">${members || `<div class="empty-state">ยังไม่มีสมาชิกทีมงาน</div>`}</div>
    ${invites ? `<h4>ลิงก์เชิญล่าสุด</h4><div class="parent-link-list">${invites}</div>` : ""}
    <p class="notice">เจ้าของอคาเดมีเท่านั้นที่เห็นค่าเรียน เงินเดือน และรายการการเงิน ผู้ช่วยโค้ชแก้ไขข้อมูลกีฬาได้ ส่วนทีมงานบทบาทอ่านอย่างเดียว</p>
  </section>`;
}

function renderSettings() {
  const disabled = canEditAcademy() ? "" : "disabled";
  const profileInitial = (data.academy.name || data.academy.manager || "A").trim().charAt(0).toUpperCase();
  const profilePhotoPath = typeof data.academy.profilePhotoPath === "string" ? data.academy.profilePhotoPath : "";
  const profilePhotoAttribute = profilePhotoPath
    ? ` data-player-photo-path="${escapeHTML(profilePhotoPath)}" data-player-photo-initial="${escapeHTML(profileInitial)}"`
    : "";
  const menuSettings = menuGroups.map((group) => {
    const items = group.items.filter((route) => route !== "settings" && canAccessRoute(route));
    if (!items.length) return "";
    const enabledCount=items.filter((route)=>isMenuEnabled(route)).length;
    return `<div class="menu-setting-group" data-menu-setting-group>
      <header class="menu-setting-group-heading">
        <div><h3>${escapeHTML(group.title)}</h3><small data-menu-group-count>${enabledCount}/${items.length} รายการที่แสดง</small></div>
        <div class="menu-setting-group-actions">
          <button type="button" class="button button-secondary button-small" data-action="menu-visibility-group" data-menu-mode="all" ${disabled}>เลือกทั้งหมด</button>
          <button type="button" class="button button-secondary button-small" data-action="menu-visibility-group" data-menu-mode="none" ${disabled}>ปิดทั้งหมด</button>
        </div>
      </header>
      <div class="menu-toggle-grid">
      ${items.map((route) => `<label class="menu-toggle-item" data-menu-setting-card data-menu-route="${escapeHTML(route)}" data-menu-search="${escapeHTML(`${routeInfo[route][0]} ${routeInfo[route][1]}`.toLocaleLowerCase())}">
        <input type="checkbox" name="enabledMenus" value="${escapeHTML(route)}" ${isMenuEnabled(route) ? "checked" : ""} ${disabled}>
        <span class="menu-toggle-icon" aria-hidden="true">${escapeHTML(routeInfo[route][2])}</span>
        <span class="menu-toggle-copy"><strong>${escapeHTML(routeInfo[route][0])}</strong><small>${escapeHTML(routeInfo[route][1])}</small><span class="menu-toggle-badges">${quickMenuRoutes.includes(route)?`<b>เมนูด่วน</b>`:""}${["payroll","payments","finance"].includes(route)?`<b class="owner-only">เจ้าของอคาเดมี</b>`:""}</span></span>
      </label>`).join("")}
    </div></div>`;
  }).join("");
  const menuItemCount=menuRoutes.filter((route)=>route!=="settings"&&canAccessRoute(route)).length;
  const enabledMenuCount=menuRoutes.filter((route)=>route!=="settings"&&isMenuEnabled(route)).length;
  return `<div class="welcome-row"><div><h2>ตั้งค่าอคาเดมี</h2><p>ข้อมูลอคาเดมีนี้ใช้แสดงในหน้าจัดการและรายงาน</p></div></div>
    ${renderAcademyAccessPanel()}
    <section class="panel"><form id="settings-form" class="form-grid">
      <div class="field field-span profile-photo-field"><span>โลโก้อคาเดมี่</span>
        <div class="profile-photo-editor">
          <span class="profile-avatar profile-photo-preview player-photo"${profilePhotoAttribute} aria-hidden="true">${escapeHTML(profileInitial)}</span>
          <div class="profile-photo-actions">
            <button type="button" class="button button-secondary button-small photo-picker-button" data-action="open-photo-picker" aria-controls="academy-profile-photo-file" ${disabled}>เลือกรูปโลโก้</button>
            ${profilePhotoPath ? `<label class="profile-photo-remove"><input name="removeProfilePhoto" type="checkbox" ${disabled}> ลบโลโก้ปัจจุบัน</label>` : ""}
          </div>
          <input id="academy-profile-photo-file" class="photo-picker-input" name="profilePhotoFile" type="file" accept="image/jpeg,image/png,image/webp" ${disabled}>
        </div>
        <small class="field-hint">โลโก้จะแสดงในหัวรายงาน · JPG, PNG หรือ WebP · ไม่เกิน 5 MB<br>เลือกรูปแล้วกดบันทึกการตั้งค่า</small>
        <span class="profile-photo-filename" data-profile-photo-filename>ยังไม่ได้เลือกไฟล์</span>
      </div>
      <label class="field">ชื่ออคาเดมี<input name="name" maxlength="80" required value="${escapeHTML(data.academy.name)}" ${disabled}></label>
      <label class="field">ชื่อผู้ดูแล<input name="manager" maxlength="80" required value="${escapeHTML(data.academy.manager)}" ${disabled}></label>
      <label class="field">อีเมล<input name="email" type="email" value="${escapeHTML(data.academy.email)}" ${disabled}></label>
      <div class="form-actions"><button class="button button-primary" type="submit" ${disabled}>บันทึกการตั้งค่า</button></div>
    </form></section>
    <section class="panel"><div class="panel-heading"><div><h3>สำรองและกู้คืนข้อมูล</h3><p>จัดการไฟล์สำรองของข้อมูลจาก Supabase</p></div></div>
      <div class="toolbar"><button class="button button-secondary" data-action="export-json">ดาวน์โหลดไฟล์สำรอง</button>${canEditAcademy()?`<label class="button button-secondary" for="import-file">นำเข้าไฟล์สำรอง<input id="import-file" type="file" accept="application/json,.json" hidden></label>`:""}${isAcademyOwner()?`<button class="button button-danger" data-action="clear-data">ลบข้อมูลใน Supabase</button>`:""}</div>
      <p class="notice">ไฟล์สำรองอาจมีข้อมูลติดต่อและสุขภาพ การนำเข้าจะแทนที่ข้อมูลของบัญชีนี้ และการลบข้อมูลไม่สามารถย้อนคืนได้</p>
    </section>
    <section class="panel"><div class="panel-heading"><div><h3>เมนูที่แสดง</h3><p>เลือกเปิดหรือปิดเมนูแต่ละรายการในแถบด้านข้างและเมนูด่วน</p></div></div>
      <form id="menu-visibility-form" ${canEditAcademy()?"":"aria-disabled=\"true\""}>
        <div class="menu-visibility-toolbar">
          <label class="menu-visibility-search"><span aria-hidden="true">⌕</span><input type="search" data-menu-setting-search placeholder="ค้นหาเมนู..." autocomplete="off"></label>
          <div class="menu-visibility-summary"><small>กำลังแสดง</small><strong data-menu-enabled-count>${enabledMenuCount}/${menuItemCount} รายการ</strong></div>
          <div class="menu-visibility-global-actions">
            <button type="button" class="button button-secondary button-small" data-action="menu-visibility-global" data-menu-mode="all" ${disabled}>เปิดทุกเมนู</button>
            <button type="button" class="button button-secondary button-small" data-action="menu-visibility-global" data-menu-mode="none" ${disabled}>ปิดทุกเมนู</button>
          </div>
        </div>
        <div class="menu-setting-groups">${menuSettings}</div>
        <article class="menu-setting-fixed"><span aria-hidden="true">${escapeHTML(routeInfo.settings[2])}</span><div><strong>${escapeHTML(routeInfo.settings[0])}</strong><small>${escapeHTML(routeInfo.settings[1])}</small></div><b>เปิดไว้เสมอ</b></article>
        <p class="notice">การตั้งค่าจะบันทึกไปยังบัญชีนี้ใน Supabase · เมนูตั้งค่าอคาเดมีเปิดไว้เสมอ · รายการการเงินซ่อนจากทีมงานที่ไม่ใช่เจ้าของอคาเดมีตามสิทธิ์บัญชี</p>
        <div class="form-actions"><button class="button button-primary" type="submit" ${disabled}>บันทึกเมนู</button></div>
      </form>
    </section>`;
}

function renderPinSettings() {
  const hasPin=Boolean(data.preferences.pinHash);
  return `<section class="panel"><div class="panel-heading"><div><h3>${hasPin?"เปลี่ยนหรือลบ PIN":"ตั้ง PIN ล็อกหน้าจอ"}</h3><p>ช่วยป้องกันการเปิดดูหน้าจอโดยไม่ได้ตั้งใจ</p></div></div>
    <p class="notice">PIN เป็นเพียงการล็อกหน้าจอ ไม่ใช่การเข้ารหัสหรือการควบคุมสิทธิ์ ข้อมูลได้รับการปกป้องด้วย Supabase Auth และ RLS</p>
    ${hasPin?`<button class="button button-danger" data-action="remove-pin">ลบ PIN</button>`:`<form id="pin-settings-form" class="form-grid"><label class="field">PIN ใหม่ (4–8 หลัก)<input name="pin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" required minlength="4" maxlength="8"></label><label class="field">ยืนยัน PIN<input name="confirmPin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" required minlength="4" maxlength="8"></label><div class="form-actions"><button class="button button-primary">บันทึก PIN</button></div></form>`}
  </section>`;
}

function renderGuide() {
  const sections=[
    ["เริ่มต้น","ตั้งชื่ออคาเดมีและสร้างสนาม/สาขากับรุ่น/กลุ่มก่อน จากนั้นเพิ่มนักเตะและโค้ช แล้ววางตารางซ้อม"],
    ["เช็คชื่อและ Wellness","เลือกวันที่และรุ่นในเมนูเช็คชื่อ แล้วเปลี่ยนสถานะรายคน; บันทึก Wellness แยกตามวัน"],
    ["ฝึกซ้อมและแข่งขัน","สร้างตาราง รายการแข่ง คะแนนซ้อม และไลน์อัพ; ทำซ้ำรอบซ้อมจากรายการทั้งหมดเพื่อเปิดฟอร์มวันที่ถัดไป 7 วัน แล้วตรวจสอบก่อนบันทึก"],
    ["พัฒนาการและรายงาน","บันทึกผลทดสอบ เป้าหมายรายบุคคล และใช้รายงาน/เปรียบเทียบเพื่อดูภาพรวม"],
    ["การเงินและข้อมูล","เพิ่มรายการรายรับ/รายจ่าย ค่าสมาชิก ค่าตอบแทน เวลาทำงานโค้ช และอุปกรณ์; สำรอง JSON เป็นระยะ"],
    ["ความเป็นส่วนตัว","ข้อมูลจัดเก็บใน Supabase และจำกัดการอ่าน/เขียนด้วย Supabase Auth และ RLS ควรสำรองข้อมูลและปกป้องบัญชีผู้ดูแล"]
  ];
  return `<div class="welcome-row"><div><h2>คู่มือการใช้งาน</h2><p>ขั้นตอนเริ่มใช้งานห้องเรียนฟุตบอล</p></div></div>
    <div class="feature-grid">${sections.map(([title,text],index)=>`<article class="feature-card"><h3>${index+1}. ${title}</h3><p>${text}</p></article>`).join("")}</div>`;
}

function renderInstall() {
  const supported=Boolean(installPrompt);
  return `<div class="welcome-row"><div><h2>ติดตั้งแอปบนหน้าจอ</h2><p>เปิดใช้งานแบบเต็มหน้าจอผ่านเบราว์เซอร์ที่รองรับ</p></div></div>
    <section class="panel"><div class="panel-heading"><div><h3>ติดตั้งเว็บแอป</h3><p>ฟีเจอร์นี้ต้องเปิดแอปผ่านเว็บไซต์ HTTPS หรือ localhost</p></div></div>
      <p class="notice">${supported?"เบราว์เซอร์นี้รองรับการติดตั้ง":"หากไม่เห็นปุ่มติดตั้ง ให้เปิดเมนูของเบราว์เซอร์แล้วเลือก “ติดตั้งแอป” หรือ “เพิ่มไปยังหน้าจอหลัก”"}</p>
      <button class="button button-primary" data-action="install-app" ${supported?"":"disabled"}>ติดตั้งแอป</button>
    </section>`;
}

