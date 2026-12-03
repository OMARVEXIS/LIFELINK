/*
 * views-requester.js  (Presentation Tier)
 * Pages for Patients and Hospital Staff:
 * Dashboard, New Request (UC-02), My Requests + Request Status (UC-03), Close / Cancel (UC-04)
 */
const LLViewsRequester = (function () {
  const E = LLUI.escape;
  const R = LLConfig.ROLES;
  const REQUESTER_ROLES = [R.PATIENT, R.STAFF];

  function hospitalOf(request) {
    return LLModels.hospital(LLStorage.findById("hospitals", request.hospitalId));
  }

  // Which filter group a request belongs to.
  function groupOf(request) {
    const S = LLConfig.STATUS;
    if (request.status === S.SHARED) { return "shared"; }
    if (request.status === S.CLOSED) { return "closed"; }
    if (request.status === S.CANCELLED) { return "cancelled"; }
    return "active";
  }

  // One request as a clickable card.
  function requestCard(request) {
    const hospital = hospitalOf(request);
    return '<a class="request-card" data-group="' + groupOf(request) + '" href="#/requests/' + request.requestId + '">' +
      '<div class="request-card-main">' + LLUI.bloodTag(request.bloodGroup) +
      "<div><strong>" + request.unitsNeeded + (request.unitsNeeded === 1 ? " unit" : " units") + " needed</strong>" +
      "<span>" + E(hospital ? hospital.name : "Hospital") + ", " + E(request.city) + "</span></div></div>" +
      '<div class="request-card-side">' + LLUI.urgencyBadge(request.urgency) + LLUI.statusBadge(request.status) +
      "<small>" + LLUI.timeTag(request.createdAt) + "</small></div></a>";
  }

  // ---------- Dashboard ----------
  function dashboard(user) {
    const requests = LLRequests.listForRequester(user.userId);
    const S = LLConfig.STATUS;
    const active = requests.filter(function (r) { return !r.isFinished(); }).length;
    const shared = requests.filter(function (r) { return r.status === S.SHARED; }).length;
    const closed = requests.filter(function (r) { return r.status === S.CLOSED; }).length;

    let notice = "";
    if (user.getRole() === R.STAFF && !user.canCreateRequests()) {
      const hospital = user.getHospital();
      notice = LLUI.alertBox("warning", hospital && hospital.status === LLConfig.HOSPITAL_STATUS.REJECTED
        ? "Your hospital was rejected by the administrator, so you cannot create requests."
        : "Your hospital is <strong>pending verification</strong>. You can create requests after the admin verifies it.");
    }

    let list = LLUI.emptyState("No requests yet", "When you create an urgent request it will appear here.", "#/requests/new", "Create urgent request");
    if (requests.length > 0) {
      list = '<div class="request-list">' + requests.slice(0, 4).map(requestCard).join("") + "</div>";
    }

    return LLUI.banner("Hello, " + E(user.name), "Create urgent blood requests and follow their progress.",
      '<a class="btn btn--light" href="#/requests/new">Create urgent request</a>') + notice +
      '<div class="stat-grid">' +
      '<div class="stat reveal delay-1"><span class="stat-icon">' + LLUI.icon("pulse") + '</span><span class="stat-number" data-count="' + requests.length + '">0</span><span>Total requests</span></div>' +
      '<div class="stat reveal delay-2"><span class="stat-icon">' + LLUI.icon("clock") + '</span><span class="stat-number" data-count="' + active + '">0</span><span>Active</span></div>' +
      '<div class="stat reveal delay-3"><span class="stat-icon">' + LLUI.icon("heart") + '</span><span class="stat-number" data-count="' + shared + '">0</span><span>Contact shared</span></div>' +
      '<div class="stat reveal delay-4"><span class="stat-icon">' + LLUI.icon("check") + '</span><span class="stat-number" data-count="' + closed + '">0</span><span>Closed</span></div></div>' +
      '<section class="section"><div class="section-head"><h2>Recent requests</h2>' +
      (requests.length > 4 ? '<a href="#/requests">View all</a>' : "") + "</div>" + list + "</section>";
  }

  // ---------- UC-02 New request ----------
  function newRequest(params, user) {
    const isStaff = user.getRole() === R.STAFF;
    if (isStaff && !user.canCreateRequests()) {
      return '<div class="page-head"><h1>New urgent request</h1></div>' +
        LLUI.alertBox("warning", "Your hospital is not verified yet, so you cannot create requests. Please wait for the administrator to verify it.");
    }

    let hospitalField;
    let defaultCity = user.city || "";
    if (isStaff) {
      const hospital = user.getHospital();
      defaultCity = hospital.city;
      hospitalField = LLUI.textField({ name: "hospitalName", label: "Hospital", value: hospital.name, readonly: true });
    } else {
      const verified = LLStorage.where("hospitals", function (h) { return h.status === LLConfig.HOSPITAL_STATUS.VERIFIED; })
        .map(function (h) { return { value: h.hospitalId, label: h.name + " (" + h.city + ")" }; });
      hospitalField = LLUI.selectField({ name: "hospitalId", label: "Hospital", options: verified, placeholder: "Select hospital" });
    }

    return '<div class="page-head"><div><h1>New urgent request</h1>' +
      '<p class="muted">Fill in the details. Matching donors are alerted as soon as you submit.</p></div></div>' +
      '<section class="card form-card"><form data-form="new-request" novalidate>' +
      '<div class="form-grid">' +
      LLUI.selectField({ name: "bloodGroup", label: "Blood group needed", options: LLConfig.BLOOD_GROUPS, value: user.bloodGroup || "", placeholder: "Select blood group" }) +
      LLUI.textField({ name: "unitsNeeded", label: "Units needed", type: "number", value: "1", min: LLConfig.MIN_UNITS, max: LLConfig.MAX_UNITS, hint: "Between " + LLConfig.MIN_UNITS + " and " + LLConfig.MAX_UNITS + "." }) +
      LLUI.selectField({ name: "city", label: "City where blood is needed", options: Object.keys(LLConfig.CITIES), value: defaultCity, placeholder: "Select city" }) +
      hospitalField + "</div>" +
      LLUI.radioGroup({ name: "urgency", label: "Urgency level", options: LLConfig.URGENCY, value: "Critical" }) +
      '<button class="btn btn--primary btn--large" type="submit">Submit urgent request</button></form></section>';
  }

  function submitNewRequest(form) {
    const user = LLAuth.currentUser();
    const result = user.createRequest(LLUI.formData(form));
    if (!result.ok) {
      LLUI.showErrors(form, result.errors || {});
      LLUI.toast(result.message, "error");
      return;
    }
    const summary = result.summary;
    LLUI.toast("Request #" + result.request.requestId + " submitted. " + LLRequests.describeSearch(summary), summary.sent > 0 ? "success" : "error");
    LLRouter.go("/requests/" + result.request.requestId);
  }

  // ---------- My requests ----------
  function myRequests(params, user) {
    const requests = LLRequests.listForRequester(user.userId);
    const body = requests.length === 0
      ? LLUI.emptyState("No requests yet", "Create your first urgent blood request.", "#/requests/new", "Create urgent request")
      : LLUI.filterChips("requests-list", "group", [["all", "All"], ["active", "Active"], ["shared", "Contact shared"], ["closed", "Closed"], ["cancelled", "Cancelled"]]) +
        '<div class="request-list" id="requests-list">' + requests.map(requestCard).join("") + "</div>" +
        '<div class="hidden" id="requests-list-empty">' + LLUI.emptyState("Nothing in this filter", "Try another filter above.") + "</div>";
    return '<div class="page-head"><h1>My requests</h1><a class="btn btn--primary" href="#/requests/new">New request</a></div>' + body;
  }

  // ---------- UC-03 Track request status ----------
  function requestDetail(params, user) {
    const details = LLRequests.getDetails(user, Number(params[0]));
    if (!details.ok) {
      return '<div class="page-head"><h1>Request</h1></div>' + LLUI.alertBox("error", E(details.message)) +
        '<a class="btn btn--secondary" href="#/requests">Back to my requests</a>';
    }
    const request = details.request;
    const hospital = details.hospital;
    const S = LLConfig.STATUS;

    // messages about what happened during the search
    let notes = "";
    if (request.notificationFailed) {
      notes += LLUI.alertBox("error", "Donors were found but the SMS / push service could not alert them. Press <strong>Search again</strong> to retry.");
    } else if (request.status === S.SEARCHING) {
      notes += LLUI.alertBox("info", "No donors have been alerted yet. The request stays in Searching. You can search again at any time.");
    }
    if (request.searchWidened && details.alertedCount > 0) {
      notes += LLUI.alertBox("info", "No donors were available nearby, so the search area was widened.");
    }

    let contactCard = "";
    if (details.contact) {
      contactCard = '<section class="card contact-card"><h2>Donor accepted</h2>' +
        "<p>The donor has agreed to help. Contact them to arrange the donation.</p>" +
        '<dl class="detail-list"><div><dt>Name</dt><dd>' + E(details.contact.name) + "</dd></div>" +
        '<div><dt>Phone</dt><dd><a href="tel:' + E(details.contact.phone) + '">' + E(details.contact.phone) + "</a></dd></div>" +
        '<div><dt>Shared on</dt><dd>' + LLUI.formatDateTime(details.contact.sharedAt) + "</dd></div></dl></section>";
    }

    let buttons = "";
    if (request.status === S.SEARCHING) {
      buttons += '<button type="button" class="btn btn--secondary" data-action="retry-search" data-id="' + request.requestId + '">Search again</button>';
    }
    if (request.canClose()) {
      buttons += '<button type="button" class="btn btn--primary" data-action="close-request" data-id="' + request.requestId + '">Close request (blood received)</button>';
    }
    if (request.canCancel()) {
      buttons += '<button type="button" class="btn btn--danger" data-action="cancel-request" data-id="' + request.requestId + '">Cancel request</button>';
    }

    // map of where donors were alerted (city names and counts only)
    let reach = "";
    if (details.alertedCount > 0) {
      const hospitalCities = {};
      if (hospital) { hospitalCities[hospital.city] = 1; }
      const cityCount = Object.keys(details.alertedByCity).length;
      reach = '<section class="card map-card chart-card"><div class="section-head"><h2>Alert reach</h2><span class="muted">' + details.alertedCount +
        (details.alertedCount === 1 ? " donor" : " donors") + " alerted in " + cityCount + (cityCount === 1 ? " city" : " cities") + "</span></div>" +
        LLCharts.map({ origin: request.city, alerted: details.alertedByCity, hospitals: hospitalCities }) +
        '<p class="field-hint">Only city names and counts are shown. Donor identities stay private.</p></section>';
    }

    // share the request (no contact details are included)
    let share = "";
    if (request.isOpen()) {
      const shareText = "URGENT: " + request.bloodGroup + " blood needed (" + request.unitsNeeded + (request.unitsNeeded === 1 ? " unit" : " units") + ") at " +
        (hospital ? hospital.name : "a hospital") + ", " + request.city + ". Urgency: " + request.urgency + ". If you can donate, please register on LifeLink: " + window.location.href.split("#")[0];
      share = '<section class="card share-card"><div><h2>Spread the word</h2><p class="muted">Share this request with friends and family. No contact details are included.</p></div>' +
        '<div class="action-row"><a class="btn btn--secondary" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(shareText) + '">' + LLUI.icon("share") + " Share on WhatsApp</a>" +
        '<button type="button" class="btn btn--secondary" data-action="copy-text" data-text="' + E(shareText) + '">' + LLUI.icon("copy") + " Copy message</button></div></section>";
    }

    let history = "";
    request.statusHistory.slice().reverse().forEach(function (item) {
      history += "<li>" + LLUI.statusBadge(item.status) + "<span>" + LLUI.formatDateTime(item.at) + "</span></li>";
    });

    return '<div class="page-head"><div><a class="back-link" href="#/requests">&larr; My requests</a>' +
      "<h1>Request #" + request.requestId + '</h1><p class="muted">Created ' + LLUI.timeTag(request.createdAt) + "</p></div>" + LLUI.statusBadge(request.status) + "</div>" +
      '<section class="card">' + LLUI.statusStepper(request.status) + "</section>" +
      LLUI.statusVisual(request, details.alertedCount) + LLExtras.countdown(request) + notes + reach + share +
      '<div class="two-col"><section class="card"><h2>Request details</h2><dl class="detail-list">' +
      "<div><dt>Blood group</dt><dd>" + LLUI.bloodTag(request.bloodGroup) + "</dd></div>" +
      "<div><dt>Units needed</dt><dd>" + request.unitsNeeded + "</dd></div>" +
      "<div><dt>Urgency</dt><dd>" + LLUI.urgencyBadge(request.urgency) + "</dd></div>" +
      "<div><dt>City</dt><dd>" + E(request.city) + "</dd></div>" +
      "<div><dt>Hospital</dt><dd>" + E(hospital ? hospital.getContactInfo() : "-") + "</dd></div>" +
      "<div><dt>Created</dt><dd>" + LLUI.formatDateTime(request.createdAt) + "</dd></div></dl></section>" +
      '<section class="card"><h2>Donor progress</h2><dl class="detail-list">' +
      "<div><dt>Donors alerted</dt><dd>" + details.alertedCount + "</dd></div>" +
      "<div><dt>Accepted</dt><dd>" + details.acceptedCount + "</dd></div>" +
      "<div><dt>Declined</dt><dd>" + details.declinedCount + "</dd></div></dl>" +
      '<p class="field-hint">Donor contact details stay private until a donor accepts.</p></section></div>' +
      contactCard +
      '<section class="card"><h2>Status history</h2><ul class="history-list">' + history + "</ul></section>" +
      (buttons ? '<div class="action-row">' + buttons + "</div>" : "");
  }

  // ---------- actions ----------
  function cancelRequest(button) {
    LLUI.confirmDialog("Cancel this request?", "Donors will no longer see it. This cannot be undone.", "Yes, cancel request").then(function (yes) {
      if (!yes) { return; }
      const result = LLAuth.currentUser().cancelRequest(Number(button.dataset.id));
      LLUI.toast(result.ok ? "Request cancelled." : result.message, result.ok ? "success" : "error");
      LLRouter.refresh();
    });
  }

  function closeRequest(button) {
    LLUI.confirmDialog("Close this request?", "Confirm that the blood has been received. The request will be closed.", "Yes, close request").then(function (yes) {
      if (!yes) { return; }
      const result = LLAuth.currentUser().closeRequest(Number(button.dataset.id));
      LLUI.toast(result.ok ? "Request closed. Thank you!" : result.message, result.ok ? "success" : "error");
      LLRouter.refresh();
    });
  }

  function retrySearch(button) {
    const result = LLRequests.retrySearch(LLAuth.currentUser(), Number(button.dataset.id));
    if (result.ok) {
      LLUI.toast(LLRequests.describeSearch(result.summary), result.summary.sent > 0 ? "success" : "error");
    } else {
      LLUI.toast(result.message, "error");
    }
    LLRouter.refresh();
  }

  // ---------- register pages and actions ----------
  LLRouter.route(/^\/requests\/new$/, REQUESTER_ROLES, newRequest, "New request");
  LLRouter.route(/^\/requests$/, REQUESTER_ROLES, myRequests, "My requests");
  LLRouter.route(/^\/requests\/(\d+)$/, REQUESTER_ROLES, requestDetail, "Request status");
  LLRouter.form("new-request", submitNewRequest);
  LLRouter.action("cancel-request", cancelRequest);
  LLRouter.action("close-request", closeRequest);
  LLRouter.action("retry-search", retrySearch);

  return { dashboard: dashboard };
})();
