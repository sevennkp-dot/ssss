(function () {
  const scriptUrl = document.currentScript?.src;
  const assetBaseUrl = scriptUrl ? new URL(".", scriptUrl) : new URL("./", location.href);
  const breakpoint = window.matchMedia("(max-width: 760px)");
  let activeMode = null;
  let activeStylesheet = null;
  let activationId = 0;
  let latestActivation = Promise.resolve();
  const moduleLoads = new Map();

  function getMode() {
    return breakpoint.matches ? "mobile" : "desktop";
  }

  function loadStylesheet(mode) {
    return new Promise((resolve, reject) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = new URL(`styles.${mode}.css`, assetBaseUrl).href;
      link.dataset.platformStyles = mode;
      link.onload = () => resolve(link);
      link.onerror = () => {
        link.remove();
        reject(new Error(`Could not load styles.${mode}.css`));
      };
      document.head.appendChild(link);
    });
  }

  function loadPlatformModule(mode) {
    const existing = window.AcademyPlatformModules?.[mode];
    if (existing) return Promise.resolve(existing);
    if (moduleLoads.has(mode)) return moduleLoads.get(mode);

    const load = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = new URL(`platform.${mode}.js`, assetBaseUrl).href;
      script.onload = () => {
        const platformModule = window.AcademyPlatformModules?.[mode];
        if (!platformModule) {
          reject(new Error(`platform.${mode}.js did not register its UI module`));
          return;
        }
        resolve(platformModule);
      };
      script.onerror = () => reject(new Error(`Could not load platform.${mode}.js`));
      document.head.appendChild(script);
    });
    moduleLoads.set(mode, load);
    load.catch(() => moduleLoads.delete(mode));
    return load;
  }

  async function activate(mode, id, announce) {
    const stylesheetLoad = loadStylesheet(mode);
    try {
      const [loadedStylesheet, platformModule] = await Promise.all([
        stylesheetLoad,
        loadPlatformModule(mode)
      ]);

      if (id !== activationId) {
        loadedStylesheet.remove();
        return latestActivation;
      }

      const previousStylesheet = activeStylesheet;
      activeStylesheet = loadedStylesheet;
      activeMode = mode;
      window.AcademyPlatformUI = platformModule;
      platformModule.setMenuOpen(false);
      previousStylesheet?.remove();

      if (announce) {
        window.dispatchEvent(new CustomEvent("academy-platform-change", { detail: { mode } }));
      }
      return platformModule;
    } catch (error) {
      const failedStylesheet = await stylesheetLoad.catch(() => null);
      failedStylesheet?.remove();
      throw error;
    }
  }

  function requestActivation(announce) {
    const id = ++activationId;
    latestActivation = activate(getMode(), id, announce);
    return latestActivation;
  }

  window.academyPlatformReady = requestActivation(false);

  const onBreakpointChange = () => {
    if (getMode() === activeMode) return;
    requestActivation(true).catch((error) => {
      window.dispatchEvent(new CustomEvent("academy-platform-error", { detail: { error } }));
    });
  };

  if (breakpoint.addEventListener) breakpoint.addEventListener("change", onBreakpointChange);
  else breakpoint.addListener(onBreakpointChange);
})();
