(function () {
  function syncMenuButtons(open) {
    document.querySelectorAll("[data-more-open]").forEach((button) => {
      button.setAttribute("aria-expanded", String(open));
    });
    const menuButton = document.querySelector("#mobile-menu");
    menuButton?.setAttribute("aria-expanded", String(open));
    menuButton?.setAttribute("aria-label", open ? "ปิดเมนู" : "เปิดเมนู");
  }

  function syncSidebar() {
    const sidebar = document.querySelector("#sidebar");
    const open = document.body.classList.contains("menu-open");
    if (sidebar) {
      sidebar.setAttribute("aria-hidden", String(!open));
      sidebar.setAttribute("role", "dialog");
      sidebar.setAttribute("aria-modal", "true");
    }
    syncMenuButtons(open);
  }

  window.AcademyPlatformModules = window.AcademyPlatformModules || {};
  window.AcademyPlatformModules.desktop = {
    mode: "desktop",
    syncSidebar,
    setMenuOpen(open, restoreFocus = false) {
      const shouldOpen = Boolean(open);
      document.body.classList.toggle("menu-open", shouldOpen);
      syncSidebar();
      if (shouldOpen) document.querySelector("#sidebar .sidebar-close")?.focus({ preventScroll: true });
      else if (restoreFocus) document.querySelector("#mobile-nav [data-more-open]")?.focus({ preventScroll: true });
    }
  };
})();
