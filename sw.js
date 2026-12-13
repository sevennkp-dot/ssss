const CACHE_NAME = "football-classroom-supabase-v457";
const ROUTES = ["dashboard","players","attendance","wellness","matches","schedule","preclass","scores","teamMaker","lineups","tactics","fitness","gym","timer","reports","attendanceSummary","teamReport","development","compare","playerAttendance","playerProfile","playerProgressReport","attendanceTrends","branches","coaches","coachHours","payroll","payments","finance","inventory","groups","settings","pin","guide","install","feedback"];
const APP_COMPONENTS = ["app-state.js","app-auth.js","app-data.js","app-navigation.js","app-render-dashboard.js","app-render-players.js","app-render-wellness.js","app-render-matches.js","app-render-attendance.js","app-render-schedule.js","app-render-reports.js","app-parent-portal.js","app-staff-settings.js","app-record-forms.js","app-data-tools.js","app-id-card-ocr.js","app-actions.js","app-events.js","app-bootstrap.js"];
const APP_FILES = ["./","./index.html","./styles.css","./app.js",...APP_COMPONENTS.map((file)=>`./${file}`),"./supabase-config.js","./manifest.webmanifest","./icon.svg",
  "./platform-loader.js","./platform.mobile.js","./platform.desktop.js","./styles.mobile.css","./styles.desktop.css",
  "./registry.json",
  ...ROUTES.flatMap((route)=>[
    `./features-${route}.html`,
    `./pages-${route}.html`,
  ])];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(
    APP_FILES.map((file) => new Request(new URL(file, self.registration.scope), { cache: "reload" }))
  )));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
      if (response.ok && new URL(event.request.url).origin === self.location.origin) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
      }
      return response;
    }))
  );
});
