function setAuthMessage(message) {
  const element = $("#auth-message");
  if (element) element.textContent = message;
}

function updateAuthControls() {
  const copy = authCopy[authLanguage];
  const isRecovery = authMode === "password-recovery";
  document.querySelectorAll("[data-auth-copy]").forEach((element) => {
    const key = element.dataset.authCopy;
    if (copy[key]) element.textContent = copy[key];
  });
  document.querySelectorAll("[data-auth-language]").forEach((button) => {
    const active = button.dataset.authLanguage === authLanguage;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  document.querySelectorAll("[data-auth-mode]").forEach((button) => {
    const active = button.dataset.authMode === authMode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  $("#auth-mode").hidden = isRecovery;
  $("#auth-email-field").hidden = isRecovery;
  $("#auth-email-field").querySelector("input").required = !isRecovery;
  $("#auth-confirm-field").hidden = !(authMode === "sign-up" || isRecovery);
  $("#auth-confirm-password").required = authMode === "sign-up" || isRecovery;
  $("#auth-password").autocomplete = authMode === "sign-in" ? "current-password" : "new-password";
  $("[data-action='forgot-password']").hidden = authMode !== "sign-in";
  $("#auth-submit").textContent = isRecovery ? copy.resetPasswordButton
    : authMode === "sign-up" ? copy.signUpButton : copy.signInButton;
  document.querySelector('[name="email"]').placeholder = copy.emailPlaceholder;
  $("#auth-password").placeholder = copy.passwordPlaceholder;
  $("#auth-confirm-password").placeholder = copy.confirmPlaceholder;
  const passwordToggle = $("[data-action='toggle-password']");
  const passwordVisible = $("#auth-password").type === "text";
  passwordToggle.setAttribute("aria-label", passwordVisible ? copy.hidePassword : copy.showPassword);
}

function setAuthMode(mode) {
  authMode = mode;
  setAuthMessage(mode === "password-recovery" ? authCopy[authLanguage].resetPrompt : "");
  updateAuthControls();
}

function setAuthLanguage(language) {
  authLanguage = language === "en" ? "en" : "th";
  updateAuthControls();
}

async function authenticate(form) {
  const values = new FormData(form);
  const email = String(values.get("email") || "").trim();
  const password = String(values.get("password") || "");
  const copy = authCopy[authLanguage];
  setAuthMessage("");
  try {
    if (authMode === "password-recovery") {
      if (password !== String(values.get("confirmPassword") || "")) {
        setAuthMessage(copy.passwordMismatch);
        return;
      }
      const { error } = await supabaseClient.auth.updateUser({ password });
      if (error) throw error;
      setAuthMode("sign-in");
      const { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
      if (sessionError) throw sessionError;
      await applyAuthSession(sessionData.session);
      showToast(copy.passwordUpdated);
      return;
    }
    if (authMode === "sign-up" && password !== String(values.get("confirmPassword") || "")) {
      setAuthMessage(copy.passwordMismatch);
      return;
    }
    const result = authMode === "sign-up"
      ? await supabaseClient.auth.signUp({
        email,
        password,
        ...(pendingStaffInviteToken ? { options: { emailRedirectTo: location.href } } : {})
      })
      : await supabaseClient.auth.signInWithPassword({ email, password });
    if (result.error) throw result.error;
    if (authMode === "sign-up" && !result.data.session) {
      setAuthMessage(copy.signupSuccess);
    }
  } catch (error) {
    console.error("Authentication failed.", error);
    setAuthMessage(error.message || "เข้าสู่ระบบไม่สำเร็จ");
  }
}

async function sendPasswordReset() {
  const emailInput = document.querySelector('#auth-form [name="email"]');
  const email = emailInput.value.trim();
  const copy = authCopy[authLanguage];
  if (!email) {
    setAuthMessage(copy.emailRequired);
    emailInput.focus();
    return;
  }
  try {
    const redirectTo = `${location.origin}${location.pathname}`;
    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;
    setAuthMessage(copy.resetSent);
  } catch (error) {
    console.error("Could not send password reset email.", error);
    setAuthMessage(error.message || "ส่งอีเมลรีเซ็ตรหัสผ่านไม่สำเร็จ");
  }
}

async function applyAuthSession(session) {
  const requestId = ++authRequestId;
  if (!session?.user) {
    playerPhotoUrlCache.clear();
    playerPhotoLoadErrorNotified = false;
    currentUser = null;
    academyContext = null;
    academyMemberships = [];
    academyInvites = [];
    parentAttendanceRequests = [];
    academyStaffLoaded = false;
    academyStaffLoading = false;
    parentRequestsLoaded = false;
    parentRequestsLoading = false;
    parentRequestSubmitted = null;
    loadedParentShare = null;
    newStaffInvite = null;
    data = blankData();
    document.body.classList.remove("parent-view");
    document.body.classList.add("logged-out");
    sessionStorage.removeItem("academy-unlocked");
    setStorageStatus("saved");
    setAuthMessage("");
    return;
  }
  if (authMode === "password-recovery") {
    currentUser = null;
    data = blankData();
    document.body.classList.add("logged-out");
    document.body.classList.remove("parent-view");
    return;
  }
  if (currentUser?.id !== session.user.id) {
    playerPhotoUrlCache.clear();
    playerPhotoLoadErrorNotified = false;
    currentUser = null;
    academyContext = null;
    academyMemberships = [];
    academyInvites = [];
    parentAttendanceRequests = [];
    academyStaffLoaded = false;
    academyStaffLoading = false;
    parentRequestsLoaded = false;
    parentRequestsLoading = false;
    parentRequestSubmitted = null;
    loadedParentShare = null;
    newStaffInvite = null;
    data = blankData();
    document.body.classList.add("logged-out");
    document.body.classList.remove("parent-view");
    sessionStorage.removeItem("academy-unlocked");
  }
  try {
    let inviteFailure = "";
    if (pendingStaffInviteToken && acceptedStaffInviteUserId !== session.user.id) {
      const { error: inviteError } = await supabaseClient.rpc("accept_academy_invite", {
        p_token: pendingStaffInviteToken
      });
      if (inviteError) {
        acceptedStaffInviteUserId = session.user.id;
        inviteFailure = inviteError.message || "รับคำเชิญทีมงานไม่สำเร็จ";
      } else {
        acceptedStaffInviteUserId = session.user.id;
        pendingStaffInviteToken = "";
        const cleanUrl = new URL(location.href);
        cleanUrl.searchParams.delete("staff-invite");
        history.replaceState(null, "", cleanUrl);
      }
    }
    const { data: context, error: contextError } = await supabaseClient.rpc("get_academy_context");
    if (contextError) throw contextError;
    if (!context?.academyId || !context?.role) throw new Error("Supabase ไม่ได้ส่งบริบทอคาเดมีกลับมา");
    if(academyContext?.academyId&&academyContext.academyId!==context.academyId){
      academyMemberships=[];
      academyInvites=[];
      parentAttendanceRequests=[];
      academyStaffLoaded=false;
      academyStaffLoading=false;
      parentRequestsLoaded=false;
      parentRequestsLoading=false;
    }
    academyContext = context;
    const { data: academyState, error: stateError } = await supabaseClient.rpc("get_academy_state", {
      p_academy_id: academyContext.academyId
    });
    if (stateError) throw stateError;
    if (requestId !== authRequestId) return;
    if (currentUser?.id !== session.user.id) sessionStorage.removeItem("academy-unlocked");
    currentUser = session.user;
    academyContext.role = academyState?.role || academyContext.role;
    academyContext.updatedAt = academyState?.updatedAt || null;
    academyContext.conflict = false;
    data = normalizeData(academyState?.data || blankData());
    const relationalAcademyId = academyContext.academyId;
    if (!academyState?.updatedAt) {
      try {
        const { data: relationalPlayers, error: relationalError } = await supabaseClient
          .from("players")
          .select("*")
          .eq("academy_id", relationalAcademyId);
        if (relationalError) throw relationalError;
        if (Array.isArray(relationalPlayers) && relationalPlayers.length) {
          const monthlyFees = academyState?.data?.monthlyFees || {};
          data.players = relationalPlayers.map((playerRow) => ({
            id: playerRow.player_id,
            name: playerRow.full_name,
            surname: playerRow.guardian_info?.surname || "",
            nickname: playerRow.nickname || "",
            birthDate: playerRow.birth_date || "",
            isMinor: Boolean(playerRow.is_minor),
            heightCm: playerRow.height_cm ?? "",
            weightKg: playerRow.weight_kg ?? "",
            position: playerRow.position || "",
            jerseyNumber: playerRow.jersey_number ?? "",
            photoPath: typeof playerRow.photo_url === "string" && playerRow.photo_url.startsWith(`${relationalAcademyId}/`)
              ? playerRow.photo_url
              : "",
            guardian: playerRow.guardian_info?.name || "",
            guardianRelationship: playerRow.guardian_info?.relationship || "",
            school: playerRow.guardian_info?.school || "",
            guardianPhone2: playerRow.guardian_info?.phone2 || "",
            guardianConsent: playerRow.guardian_info?.consent || "รอยืนยัน",
            phone: playerRow.guardian_info?.phone || "",
            lineContact: playerRow.line_contact || playerRow.guardian_info?.line || "",
            facebook: playerRow.facebook || playerRow.guardian_info?.facebook || "",
            nationalId: playerRow.guardian_info?.nationalId || "",
            address: playerRow.guardian_info?.address || "",
            medical: playerRow.health_notes || "",
            status: playerRow.academy_status || (playerRow.status === "injured" ? "พักซ้อม" : playerRow.status === "inactive" ? "จบหลักสูตร" : "กำลังฝึก"),
            group: playerRow.group_name || "",
            branch: playerRow.branch_id || "",
            joined: playerRow.joined_at || "",
            monthlyFee: monthlyFees[playerRow.player_id] ?? playerRow.monthly_fee ?? "",
            skill: playerRow.skill ?? "",
            restReason: playerRow.rest_reason || "",
            restSince: playerRow.rest_since || "",
            gender: playerRow.gender || "",
            age: playerRow.age ?? ""
          }));
        }
      } catch (relationalError) {
        console.warn("Could not load legacy relational players.", relationalError);
      }
    }
    setStorageStatus("saved");
    document.body.classList.remove("logged-out");
    document.body.classList.remove("parent-view");
    try {
      renderPage();
      renderLockedState();
    } catch (renderError) {
      console.error("Supabase data loaded, but the academy page could not be rendered.", renderError);
      setStorageStatus("error");
      showToast(`โหลดข้อมูลแล้ว แต่แสดงหน้าไม่สำเร็จ: ${renderError.message || "กรุณารีเฟรชหน้า"}`);
      return;
    }
    if (inviteFailure) showToast(`เปิดอคาเดมีแล้ว แต่รับคำเชิญไม่สำเร็จ: ${inviteFailure}`);
  } catch (error) {
    if (requestId !== authRequestId) return;
    console.error("Could not load academy data from Supabase.", error);
    currentUser = null;
    academyContext = null;
    data = blankData();
    document.body.classList.add("logged-out");
    setStorageStatus("error");
    setAuthMessage(`โหลดข้อมูลไม่สำเร็จ: ${error.message || "ตรวจสอบว่าได้ติดตั้ง supabase/schema.sql แล้ว"}`);
  }
}

