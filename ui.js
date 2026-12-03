/*
 * ui.js  (Presentation Tier helpers)
 * Everything that builds HTML or touches the DOM for all pages:
 * page layout, form fields, badges, icons, toasts, confirm dialog, animated status pictures.
 */
const LLUI = (function () {

  // ---------- safety: stop user text from running as HTML ----------
  function escape(value) {
    return String(value === null || value === undefined ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // ---------- dates ----------
  function formatDate(value) {
    if (!value) { return "-"; }
    return new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  }

  function formatDateTime(value) {
    if (!value) { return "-"; }
    return new Date(value).toLocaleString("en-GB", {
      day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
    });
  }

  // "just now", "5 min ago", "3 h ago", "2 days ago"
  function timeAgo(iso) {
    const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (seconds < 60) { return "just now"; }
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) { return minutes + " min ago"; }
    const hours = Math.floor(minutes / 60);
    if (hours < 24) { return hours + " h ago"; }
    const days = Math.floor(hours / 24);
    return days + (days === 1 ? " day ago" : " days ago");
  }

  // A time that keeps itself up to date (animations.js refreshes data-since).
  function timeTag(iso) {
    return '<time class="timeago" data-since="' + escape(iso) + '">' + timeAgo(iso) + "</time>";
  }

  // ---------- icons (simple line icons) ----------
  const ICONS = {
    drop: '<path d="M12 2.5S5 10 5 15a7 7 0 0 0 14 0c0-5-7-12.5-7-12.5z"/>',
    bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    hospital: '<path d="M3 21V7l9-4 9 4v14z"/><path d="M12 9v6M9 12h6"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    check: '<path d="m5 12.5 5 5 9-10"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.4c2 .7 3.5 2.6 3.5 5.6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7.5v.5"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17v.5"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'
  };

  function icon(name, extraClass) {
    return '<svg class="icon' + (extraClass ? " " + extraClass : "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + "</svg>";
  }

  // ---------- small building blocks ----------
  function slug(text) {
    return String(text).toLowerCase().replace(/\s+/g, "-");
  }

  function statusBadge(status) {
    return '<span class="badge badge--' + slug(status) + '">' + escape(status) + "</span>";
  }

  function urgencyBadge(urgency) {
    return '<span class="badge badge--urgency-' + slug(urgency) + '">' + escape(urgency) + "</span>";
  }

  function bloodTag(group) {
    return '<span class="blood-tag">' + escape(group) + "</span>";
  }

  function alertBox(type, message) {
    return '<div class="alert alert--' + type + '" role="alert">' + message + "</div>";
  }

  function emptyState(title, text, linkHref, linkLabel) {
    let html = '<div class="empty-state"><div class="empty-art">' + icon("drop") + "</div><h3>" + escape(title) + "</h3><p>" + escape(text) + "</p>";
    if (linkHref) {
      html += '<a class="btn btn--primary" href="' + linkHref + '">' + escape(linkLabel) + "</a>";
    }
    return html + "</div>";
  }

  // Row of filter chips. Clicking one hides list items whose data-<key> differs.
  function filterChips(targetId, key, options) {
    let html = '<div class="filter-row" role="group" aria-label="Filter">';
    options.forEach(function (option, index) {
      html += '<button type="button" class="filter-chip' + (index === 0 ? " is-selected" : "") + '" data-action="filter" data-target="' + targetId +
        '" data-key="' + key + '" data-value="' + escape(option[0]) + '">' + escape(option[1]) + "</button>";
    });
    return html + "</div>";
  }

  // The 6 normal steps of a request (State Diagram).
  const FLOW = ["Created", "Searching", "Donors Notified", "Donor Accepted", "Contact Shared", "Closed"];

  // Progress line + dots. The filled part of the line grows with the status.
  function statusStepper(status) {
    if (status === LLConfig.STATUS.CANCELLED) {
      return '<p class="stepper-note">This request was cancelled.</p>';
    }
    const currentIndex = FLOW.indexOf(status);
    let html = '<div class="stepper-wrap"><div class="stepper-track"><div class="stepper-fill stepper-fill--' + currentIndex + '"></div></div><ol class="stepper">';
    FLOW.forEach(function (step, index) {
      let cls = "step";
      if (index < currentIndex) { cls += " step--done"; }
      if (index === currentIndex) { cls += " step--current"; }
      html += '<li class="' + cls + '"><span class="step-dot">' + (index < currentIndex ? icon("check") : index + 1) + '</span><span class="step-label">' + escape(step) + "</span></li>";
    });
    return html + "</ol></div>";
  }

  // Heartbeat line: a faint base line with a bright pulse that travels along it.
  const ECG_PATH = "M0 40H90L105 40L115 14L128 66L140 28L150 40H260L275 40L285 14L298 66L310 28L320 40H430L445 40L455 14L468 66L480 28L490 40H600";
  function ecg(extraClass) {
    return '<svg class="ecg ' + (extraClass || "") + '" viewBox="0 0 600 80" preserveAspectRatio="none" aria-hidden="true">' +
      '<path class="ecg-base" d="' + ECG_PATH + '"/><path class="ecg-pulse" pathLength="1000" d="' + ECG_PATH + '"/></svg>';
  }

  // Welcome banner at the top of the dashboards.
  function banner(title, text, actionsHtml) {
    return '<section class="welcome-banner">' + ecg("ecg--banner") +
      '<div class="welcome-copy"><h1>' + title + "</h1><p>" + text + "</p></div>" +
      '<div class="welcome-actions">' + (actionsHtml || "") + "</div></section>";
  }

  /*
   * statusVisual(request, alertedCount)
   * A small animated picture that shows what is happening to the request:
   *   Searching  -> radar sweeping for donors
   *   Notified   -> alert waves going out from a bell
   *   Accepted / Contact Shared -> beating heart
   *   Closed     -> tick drawing itself
   */
  function statusVisual(request, alertedCount) {
    const S = LLConfig.STATUS;
    let art = "";
    let title = "";
    let text = "";
    let kind = "";

    if (request.status === S.CREATED || request.status === S.SEARCHING) {
      kind = "searching";
      art = '<div class="radar"><span class="radar-ring radar-ring--1"></span><span class="radar-ring radar-ring--2"></span><span class="radar-ring radar-ring--3"></span>' +
        '<span class="radar-sweep"></span><span class="radar-dot radar-dot--1"></span><span class="radar-dot radar-dot--2"></span><span class="radar-dot radar-dot--3"></span>' +
        '<span class="radar-center">' + icon("pin") + "</span></div>";
      title = "Searching for donors";
      text = "Looking for available donors with a compatible " + request.bloodGroup + " match near " + request.city + ".";
    } else if (request.status === S.NOTIFIED) {
      kind = "notified";
      art = '<div class="broadcast"><span class="wave wave--1"></span><span class="wave wave--2"></span><span class="wave wave--3"></span><span class="broadcast-core">' + icon("bell") + "</span></div>";
      title = alertedCount + (alertedCount === 1 ? " donor alerted" : " donors alerted");
      text = "Waiting for a donor to accept. You will see their contact details as soon as they do.";
    } else if (request.status === S.ACCEPTED || request.status === S.SHARED) {
      kind = "accepted";
      art = '<div class="heart-pulse"><span class="wave wave--1"></span><span class="wave wave--2"></span>' + icon("heart", "heart-pulse-icon") + "</div>";
      title = "A donor is on the way";
      text = "A donor accepted and contact details are shared. Please contact them to arrange the donation.";
    } else if (request.status === S.CLOSED) {
      kind = "closed";
      art = '<div class="done-badge"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path pathLength="100" d="m5 12.5 5 5 9-10"/></svg></div>';
      title = "Request completed";
      text = "The blood was received. Thank you to everyone who helped.";
    } else {
      return "";
    }
    return '<section class="status-visual status-visual--' + kind + '">' + art +
      '<div class="status-visual-text"><h2>' + escape(title) + "</h2><p>" + escape(text) + "</p></div></section>";
  }

  // ---------- form fields ----------
  // Every field has an empty error line that showErrors() fills in.
  function errorLine(name) {
    return '<p class="field-error" data-error-for="' + name + '"></p>';
  }

  function optionsHtml(options, selectedValue, placeholder) {
    let html = placeholder ? '<option value="">' + escape(placeholder) + "</option>" : "";
    options.forEach(function (option) {
      const value = typeof option === "object" ? option.value : option;
      const label = typeof option === "object" ? option.label : option;
      html += '<option value="' + escape(value) + '"' + (String(value) === String(selectedValue) ? " selected" : "") + ">" + escape(label) + "</option>";
    });
    return html;
  }

  function textField(o) {
    const isPassword = o.type === "password";
    const input = '<input id="f-' + o.name + '" name="' + o.name + '" type="' + (o.type || "text") + '" value="' + escape(o.value || "") + '"' +
      (o.placeholder ? ' placeholder="' + escape(o.placeholder) + '"' : "") +
      (o.autocomplete ? ' autocomplete="' + o.autocomplete + '"' : "") +
      (o.min !== undefined ? ' min="' + o.min + '"' : "") +
      (o.max !== undefined ? ' max="' + o.max + '"' : "") +
      (o.input ? ' data-input="' + o.input + '"' : "") +
      (o.readonly ? " readonly" : "") + ">";
    const control = isPassword
      ? '<div class="input-wrap">' + input + '<button type="button" class="eye" data-action="toggle-password" aria-label="Show password">' + icon("eye") + "</button></div>"
      : input;
    return '<div class="field"><label for="f-' + o.name + '">' + escape(o.label) + "</label>" + control +
      (o.hint ? '<p class="field-hint">' + escape(o.hint) + "</p>" : "") +
      (o.after || "") + errorLine(o.name) + "</div>";
  }

  function selectField(o) {
    return '<div class="field"><label for="f-' + o.name + '">' + escape(o.label) + "</label>" +
      '<select id="f-' + o.name + '" name="' + o.name + '"' + (o.change ? ' data-change="' + o.change + '"' : "") + ">" +
      optionsHtml(o.options, o.value, o.placeholder) + "</select>" + errorLine(o.name) + "</div>";
  }

  // Group of radio buttons shown as buttons (used for urgency, availability).
  function radioGroup(o) {
    let html = '<fieldset class="field"><legend>' + escape(o.label) + '</legend><div class="radio-row">';
    o.options.forEach(function (option) {
      const value = typeof option === "object" ? option.value : option;
      const label = typeof option === "object" ? option.label : option;
      html += '<label class="radio-pill"><input type="radio" name="' + o.name + '" value="' + escape(value) + '"' +
        (String(value) === String(o.value) ? " checked" : "") + "><span>" + escape(label) + "</span></label>";
    });
    return html + "</div>" + errorLine(o.name) + "</fieldset>";
  }

  // Reads all fields of a form into a plain object.
  function formData(form) {
    const data = {};
    new FormData(form).forEach(function (value, key) { data[key] = value; });
    return data;
  }

  // Shows errors ({ fieldName: message }) under the matching fields.
  function showErrors(form, errors) {
    form.querySelectorAll(".field-error").forEach(function (line) { line.textContent = ""; });
    form.querySelectorAll(".is-invalid").forEach(function (el) { el.classList.remove("is-invalid"); });
    let firstInvalid = null;
    Object.keys(errors).forEach(function (name) {
      const line = form.querySelector('[data-error-for="' + name + '"]');
      if (line) { line.textContent = errors[name]; }
      const input = form.querySelector('[name="' + name + '"]');
      if (input) {
        input.classList.add("is-invalid");
        if (!firstInvalid) { firstInvalid = input; }
      }
    });
    if (firstInvalid) { firstInvalid.focus(); }
  }

  // ---------- toast messages ----------
  function toast(message, type) {
    const kind = type || "info";
    const root = document.getElementById("toast-root");
    const item = document.createElement("div");
    item.className = "toast toast--" + kind;
    item.innerHTML = icon(kind === "success" ? "check" : kind === "error" ? "alert" : "info", "toast-icon") +
      '<span class="toast-text"></span><span class="toast-bar"></span>';
    item.querySelector(".toast-text").textContent = message;   // textContent keeps user text safe
    root.appendChild(item);
    setTimeout(function () { item.remove(); }, 6000);
  }

  // ---------- confirm dialog (returns a Promise: true / false) ----------
  function confirmDialog(title, message, confirmLabel) {
    return new Promise(function (resolve) {
      const root = document.getElementById("modal-root");
      root.innerHTML =
        '<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
        '<h2 id="modal-title">' + escape(title) + "</h2><p>" + escape(message) + "</p>" +
        '<div class="modal-actions"><button type="button" class="btn btn--secondary" data-modal="no">Go back</button>' +
        '<button type="button" class="btn btn--primary" data-modal="yes">' + escape(confirmLabel || "Confirm") + "</button></div></div></div>";

      function finish(answer) {
        root.innerHTML = "";
        document.removeEventListener("keydown", onKey);
        resolve(answer);
      }
      function onKey(event) { if (event.key === "Escape") { finish(false); } }

      root.querySelector('[data-modal="no"]').addEventListener("click", function () { finish(false); });
      root.querySelector('[data-modal="yes"]').addEventListener("click", function () { finish(true); });
      document.addEventListener("keydown", onKey);
      root.querySelector('[data-modal="yes"]').focus();
    });
  }

  // ---------- page layout ----------
  const LOGO = '<svg class="logo-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C12 2 5 10 5 15a7 7 0 0 0 14 0c0-5-7-13-7-13z"/><path class="logo-shine" d="M8.5 14.5a3.5 3.5 0 0 0 2.5 3"/></svg>';

  function navLinks(user) {
    if (!user) {
      return [["/", "Home"], ["/login", "Log in"], ["/register", "Register"]];
    }
    const R = LLConfig.ROLES;
    const role = user.getRole();
    if (role === R.DONOR) {
      const unread = LLNotifications.countUnread(user.userId);
      return [["/dashboard", "Dashboard"], ["/nearby", "Nearby requests"],
        ["/alerts", "Alerts" + (unread > 0 ? " (" + unread + ")" : "")],
        ["/profile", "Profile"], ["/history", "History"]];
    }
    if (role === R.ADMIN) {
      return [["/admin", "Administration"]];
    }
    return [["/dashboard", "Dashboard"], ["/requests/new", "New request"], ["/requests", "My requests"]];
  }

  // Round "urgent request" shortcut for patients and hospital staff.
  function floatingButton(user, currentPath) {
    if (!user || currentPath === "/requests/new") { return ""; }
    const role = user.getRole();
    if (role !== LLConfig.ROLES.PATIENT && role !== LLConfig.ROLES.STAFF) { return ""; }
    return '<a class="fab" href="#/requests/new" aria-label="Create urgent blood request"><span class="fab-ring"></span>' + icon("drop") + "<span>Urgent request</span></a>";
  }

  // Bell with a drop-down list of the donor's latest alerts.
  function bell(user) {
    if (!user || user.getRole() !== LLConfig.ROLES.DONOR) { return ""; }
    const unread = LLNotifications.countUnread(user.userId);
    const latest = LLNotifications.listForDonor(user.userId).slice(0, 4);
    let list = '<p class="bell-empty">No alerts yet.</p>';
    if (latest.length > 0) {
      list = '<ul class="bell-list">';
      latest.forEach(function (n) {
        list += '<li><a class="bell-item' + (n.isRead ? "" : " is-unread") + '" href="#/nearby/' + n.requestId + '"><span>' + escape(n.message) + "</span><small>" + timeAgo(n.sentAt) + "</small></a></li>";
      });
      list += "</ul>";
    }
    return '<div class="bell-wrap"><button type="button" class="icon-btn" data-action="toggle-bell" aria-label="Alerts" aria-expanded="false">' + icon("bell") +
      (unread > 0 ? '<span class="bell-badge">' + unread + "</span>" : "") + "</button>" +
      '<div class="bell-panel" id="bell-panel"><h3>Latest alerts</h3>' + list + '<a class="bell-all" href="#/alerts">View all alerts</a></div></div>';
  }

  function headerTools(user) {
    return '<div class="nav-tools">' +
      '<button type="button" class="search-pill" data-action="open-palette" aria-label="Quick search">' + icon("search") + "<span>Search</span><kbd>Ctrl K</kbd></button>" +
      '<button type="button" class="icon-btn theme-btn" data-action="toggle-theme" aria-label="Switch light or dark theme"><span class="theme-sun">' + icon("sun") + '</span><span class="theme-moon">' + icon("moon") + "</span></button>" +
      bell(user) + "</div>";
  }

  function footer() {
    return '<footer class="site-footer"><div class="container footer-grid">' +
      '<div><a class="brand brand--light" href="#/">' + LOGO + "<span>LifeLink</span></a>" +
      "<p>Urgent blood donor matching. It helps you reach willing donors faster; it does not replace hospital blood banks or medical screening.</p></div>" +
      '<div><h4>Platform</h4><a href="#/">Home</a><a href="#/register">Register</a><a href="#/login">Log in</a></div>' +
      '<div><h4>Good to know</h4><span>Donors wait ' + LLConfig.WAITING_DAYS + " days between donations</span><span>Contact shared only after acceptance</span><span>Hospitals verified by an admin</span></div>" +
      '</div><div class="container footer-base">SE1001 ITSE Course Project - Fall 2026</div></footer>';
  }

  function layout(user, contentHtml, currentPath) {
    let links = "";
    navLinks(user).forEach(function (link) {
      const active = currentPath === link[0] || (link[0] !== "/" && currentPath.indexOf(link[0] + "/") === 0 && link[0] !== "/requests");
      links += '<a class="nav-link' + (active ? " is-active" : "") + '" href="#' + link[0] + '">' + escape(link[1]) + "</a>";
    });
    const userBox = user
      ? '<span class="nav-user">' + escape(user.name) + '<small>' + escape(user.getRole() === "HospitalStaff" ? "Hospital staff" : user.getRole()) + '</small></span>' +
        '<button type="button" class="btn btn--secondary btn--small" data-action="logout">Log out</button>'
      : "";

    return '<header class="site-header" id="site-header"><div class="container header-inner">' +
      '<a class="brand" href="#/">' + LOGO + "<span>LifeLink</span></a>" +
      '<button type="button" class="nav-toggle" data-action="toggle-nav" aria-label="Open menu" aria-controls="main-nav">Menu</button>' +
      '<nav class="main-nav" id="main-nav" aria-label="Main">' + links + headerTools(user) + '<div class="nav-account">' + userBox + "</div></nav>" +
      "</div></header>" +
      '<main class="container page" id="main" tabindex="-1">' + contentHtml + "</main>" + floatingButton(user, currentPath) + footer();
  }

  function render(html) {
    document.getElementById("app").innerHTML = html;
  }

  return {
    escape: escape,
    formatDate: formatDate,
    formatDateTime: formatDateTime,
    timeAgo: timeAgo,
    timeTag: timeTag,
    icon: icon,
    statusBadge: statusBadge,
    urgencyBadge: urgencyBadge,
    bloodTag: bloodTag,
    alertBox: alertBox,
    emptyState: emptyState,
    filterChips: filterChips,
    statusStepper: statusStepper,
    statusVisual: statusVisual,
    ecg: ecg,
    banner: banner,
    textField: textField,
    selectField: selectField,
    radioGroup: radioGroup,
    optionsHtml: optionsHtml,
    formData: formData,
    showErrors: showErrors,
    toast: toast,
    confirmDialog: confirmDialog,
    layout: layout,
    render: render
  };
})();
