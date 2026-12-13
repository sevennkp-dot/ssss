(() => {
  const componentFiles = [
    "app-state.js",
    "app-auth.js",
    "app-data.js",
    "app-navigation.js",
    "app-render-dashboard.js",
    "app-render-players.js",
    "app-render-wellness.js",
    "app-render-matches.js",
    "app-render-attendance.js",
    "app-render-schedule.js",
    "app-render-reports.js",
    "app-parent-portal.js",
    "app-staff-settings.js",
    "app-record-forms.js",
    "app-data-tools.js",
    "app-id-card-ocr.js",
    "app-actions.js",
    "app-events.js",
    "app-bootstrap.js",
  ];
  const loaderScript = document.currentScript;
  if (!loaderScript?.src) throw new Error("Could not determine the app loader URL.");
  const componentBaseUrl = new URL("./", loaderScript.src);
  const loadComponent = (file) => new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.async = false;
    script.src = new URL(file, componentBaseUrl).href;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Could not load ${file}`));
    document.head.appendChild(script);
  });

  (async () => {
    try {
      for (const file of componentFiles) await loadComponent(file);
    } catch (error) {
      console.error("Could not load academy app components.", error);
      const message = document.querySelector("#auth-message");
      if (message) message.textContent = "โหลดระบบไม่ครบ โปรดลองรีเฟรชหน้า";
    }
  })();
})();
