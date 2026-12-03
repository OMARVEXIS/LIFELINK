/*
 * shell.js  (Presentation Tier - app shell features)
 * Things that belong to the whole app, not one page:
 *   - dark / light theme
 *   - quick search "command palette" (Ctrl + K)
 *   - notification bell drop-down
 *   - show / hide password
 *   - list filters, copy to clipboard
 */
const LLShell = (function () {

  // ---------- theme ----------
  function applyTheme() {
    document.documentElement.setAttribute("data-theme", LLStorage.getTheme());
  }

  function toggleTheme() {
    const root = document.documentElement;
    root.classList.add("theme-fade");                 // smooth colour change
    LLStorage.setTheme(LLStorage.getTheme() === "dark" ? "light" : "dark");
    applyTheme();
    setTimeout(function () { root.classList.remove("theme-fade"); }, 500);
  }

  // ---------- bell ----------
  function toggleBell(button) {
    const panel = document.getElementById("bell-panel");
    if (!panel) { return; }
    const open = panel.classList.toggle("is-open");
    button.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function closeBell() {
    const panel = document.getElementById("bell-panel");
    if (panel) { panel.classList.remove("is-open"); }
  }

  // ---------- password eye ----------
  function togglePassword(button) {
    const input = button.parentElement.querySelector("input");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    button.classList.toggle("is-on", show);
    button.setAttribute("aria-label", show ? "Hide password" : "Show password");
  }

  // ---------- filter chips ----------
  function filterList(chip) {
    const list = document.getElementById(chip.dataset.target);
    const key = chip.dataset.key;
    const value = chip.dataset.value;
    chip.parentElement.querySelectorAll(".filter-chip").forEach(function (c) {
      c.classList.toggle("is-selected", c === chip);
    });
    let shown = 0;
    list.querySelectorAll("[data-" + key + "]").forEach(function (item) {
      const match = value === "all" || item.dataset[key] === value;
      item.classList.toggle("hidden", !match);
      if (match) { shown++; }
    });
    const empty = document.getElementById(chip.dataset.target + "-empty");
    if (empty) { empty.classList.toggle("hidden", shown > 0); }
  }

  // ---------- copy ----------
  function copyText(button) {
    const text = button.dataset.text;
    function done() { LLUI.toast("Copied. You can paste it into a message.", "success"); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { LLUI.toast("Could not copy. Please copy the text by hand.", "error"); });
    } else {
      LLUI.toast("Copying is not available in this browser.", "error");
    }
  }

  // ---------- command palette ----------
  let paletteState = null;

  function paletteItems() {
    const user = LLAuth.currentUser();
    const R = LLConfig.ROLES;
    const items = [];
    function page(label, hint, path) {
      items.push({ label: label, hint: hint, run: function () { LLRouter.go(path); } });
    }

    if (!user) {
      page("Home", "Page", "/");
      page("Log in", "Page", "/login");
      page("Register", "Page", "/register");
    } else if (user.getRole() === R.ADMIN) {
      page("Administration", "Page", "/admin");
    } else if (user.getRole() === R.DONOR) {
      page("Dashboard", "Page", "/dashboard");
      page("Nearby requests", "Page", "/nearby");
      page("Alerts", "Page", "/alerts");
      page("Profile and availability", "Page", "/profile");
      page("Donation history", "Page", "/history");
      items.push({ label: user.isAvailable ? "Mark myself Unavailable" : "Mark myself Available", hint: "Action", run: function () {
        user.setAvailability(!user.isAvailable);
        LLUI.toast(user.isAvailable ? "You are now Unavailable." : "You are now Available.", "success");
        LLRouter.refresh();
      } });
      LLDonor.nearbyRequests(user).slice(0, 3).forEach(function (item) {
        page("Request #" + item.request.requestId + " - " + item.request.bloodGroup + " at " + item.request.city, "Open request", "/nearby/" + item.request.requestId);
      });
    } else {
      page("Dashboard", "Page", "/dashboard");
      page("New urgent request", "Page", "/requests/new");
      page("My requests", "Page", "/requests");
      LLRequests.listForRequester(user.userId).slice(0, 5).forEach(function (request) {
        page("Request #" + request.requestId + " - " + request.bloodGroup + " in " + request.city + " (" + request.status + ")", "Request", "/requests/" + request.requestId);
      });
    }

    items.push({ label: "Switch light / dark theme", hint: "Action", run: toggleTheme });
    if (user) {
      items.push({ label: "Log out", hint: "Action", run: function () {
        LLAuth.logout();
        LLUI.toast("You have been logged out.", "info");
        LLRouter.go("/");
      } });
    }
    return items;
  }

  function closePalette() {
    const el = document.getElementById("palette");
    if (el) { el.remove(); }
    paletteState = null;
  }

  function drawPaletteList() {
    const list = document.querySelector("#palette .palette-list");
    const query = paletteState.query.trim().toLowerCase();
    paletteState.visible = paletteState.items.filter(function (item) {
      return item.label.toLowerCase().indexOf(query) !== -1;
    });
    if (paletteState.active >= paletteState.visible.length) { paletteState.active = 0; }
    if (paletteState.visible.length === 0) {
      list.innerHTML = '<li class="palette-empty">Nothing found</li>';
      return;
    }
    list.innerHTML = paletteState.visible.map(function (item, index) {
      return '<li><button type="button" class="palette-item' + (index === paletteState.active ? " is-active" : "") + '" data-index="' + index + '"><span>' +
        LLUI.escape(item.label) + "</span><small>" + LLUI.escape(item.hint) + "</small></button></li>";
    }).join("");
  }

  function runPaletteItem(index) {
    const item = paletteState && paletteState.visible[index];
    if (!item) { return; }
    closePalette();
    item.run();
  }

  function openPalette() {
    if (document.getElementById("palette")) { return; }
    paletteState = { items: paletteItems(), query: "", active: 0, visible: [] };
    const overlay = document.createElement("div");
    overlay.id = "palette";
    overlay.className = "palette-backdrop";
    overlay.innerHTML = '<div class="palette" role="dialog" aria-modal="true" aria-label="Quick search">' +
      '<div class="palette-input">' + LLUI.icon("search") + '<input type="text" placeholder="Search pages and actions..." autocomplete="off" aria-label="Search"><kbd>Esc</kbd></div>' +
      '<ul class="palette-list"></ul></div>';
    document.body.appendChild(overlay);
    drawPaletteList();

    const input = overlay.querySelector("input");
    input.focus();
    input.addEventListener("input", function () { paletteState.query = input.value; paletteState.active = 0; drawPaletteList(); });
    input.addEventListener("keydown", function (event) {
      const count = paletteState.visible.length;
      if (event.key === "ArrowDown" && count) { event.preventDefault(); paletteState.active = (paletteState.active + 1) % count; drawPaletteList(); }
      if (event.key === "ArrowUp" && count) { event.preventDefault(); paletteState.active = (paletteState.active - 1 + count) % count; drawPaletteList(); }
      if (event.key === "Enter") { event.preventDefault(); runPaletteItem(paletteState.active); }
      if (event.key === "Escape") { closePalette(); }
    });
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) { closePalette(); return; }
      const button = event.target.closest(".palette-item");
      if (button) { runPaletteItem(Number(button.dataset.index)); }
    });
  }

  // ---------- start ----------
  function init() {
    applyTheme();
    LLRouter.action("toggle-theme", toggleTheme);
    LLRouter.action("toggle-bell", toggleBell);
    LLRouter.action("toggle-password", togglePassword);
    LLRouter.action("filter", filterList);
    LLRouter.action("copy-text", copyText);
    LLRouter.action("open-palette", openPalette);

    document.addEventListener("keydown", function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (document.getElementById("palette")) { closePalette(); } else { openPalette(); }
      }
      if (event.key === "Escape") { closeBell(); }
    });
    // clicking anywhere else closes the bell panel
    document.addEventListener("click", function (event) {
      if (!event.target.closest(".bell-wrap")) { closeBell(); }
    });
  }

  return { init: init, openPalette: openPalette };
})();
