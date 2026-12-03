/*
 * views-donor.js  (Presentation Tier)
 * Pages for Donors:
 * Dashboard, Nearby Requests (UC-08), Request details + Accept / Decline (UC-09),
 * Alerts, Profile & Availability (UC-07), Donation History (UC-12)
 */
const LLViewsDonor = (function () {
  const E = LLUI.escape;
  const DONOR_ONLY = [LLConfig.ROLES.DONOR];

  // ---------- small helpers ----------
  function eligibilityText(donor) {
    if (donor.isEligible()) {
      return "You are eligible to donate now.";
    }
    return "Not eligible until " + LLUI.formatDate(donor.getNextEligibleDate()) + ".";
  }

  function availabilityBadge(donor) {
    return donor.isAvailable
      ? '<span class="badge badge--available">Available</span>'
      : '<span class="badge badge--unavailable">Unavailable</span>';
  }

  function nearbyCard(item) {
    const request = item.request;
    return '<a class="request-card" data-urgency="' + E(request.urgency) + '" href="#/nearby/' + request.requestId + '">' +
      '<div class="request-card-main">' + LLUI.bloodTag(request.bloodGroup) +
      "<div><strong>" + request.unitsNeeded + (request.unitsNeeded === 1 ? " unit" : " units") + " needed</strong>" +
      "<span>" + E(item.hospital ? item.hospital.name : "Hospital") + ", " + E(request.city) + "</span></div></div>" +
      '<div class="request-card-side">' + (request.urgency === "Critical" ? '<span class="live-tag"><span class="live-dot"></span>Live</span>' : "") + LLUI.urgencyBadge(request.urgency) +
      "<small>" + (item.distanceKm === 0 ? "In your city" : item.distanceKm + " km away") + " &middot; " + LLUI.timeTag(request.createdAt) + "</small></div></a>";
  }

  // ---------- Dashboard ----------
  // Circle that fills as the waiting period after the last donation passes.
  function eligibilityRing(donor) {
    let percent = 100;
    let big = "Ready";
    let small = "to donate";
    if (!donor.isEligible()) {
      const daysSince = (Date.now() - new Date(donor.lastDonationDate).getTime()) / 86400000;
      const daysLeft = Math.max(1, Math.ceil(LLConfig.WAITING_DAYS - daysSince));
      percent = Math.max(3, Math.min(100, daysSince / LLConfig.WAITING_DAYS * 100));
      big = daysLeft;
      small = daysLeft === 1 ? "day to go" : "days to go";
    }
    return '<div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true">' +
      '<circle class="ring-bg" cx="60" cy="60" r="52" pathLength="100"/>' +
      '<circle class="ring-fg" cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="100 100" stroke-dashoffset="' + (100 - percent).toFixed(1) + '"/></svg>' +
      '<div class="ring-text"><strong>' + big + "</strong><span>" + small + "</span></div></div>";
  }

  function dashboard(user) {
    const nearby = LLDonor.nearbyRequests(user);
    const alerts = LLNotifications.listForDonor(user.userId);
    const unread = LLNotifications.countUnread(user.userId);

    let reminder = "";
    if (!user.isAvailable) {
      reminder = LLUI.alertBox("warning", "You are marked <strong>Unavailable</strong>, so you will not be matched to new requests.");
    }

    let recent = LLUI.emptyState("No open requests nearby", "We will alert you when a matching request appears.");
    if (nearby.length > 0) {
      recent = '<div class="request-list">' + nearby.slice(0, 3).map(nearbyCard).join("") + "</div>";
    }

    const toggleButton = '<button type="button" class="btn btn--light" data-action="toggle-availability">' +
      (user.isAvailable ? "Mark myself Unavailable" : "Mark myself Available") + "</button>";

    return LLUI.banner("Hello, " + E(user.name),
      "Your blood group is " + E(user.bloodGroup) + " and you are in " + E(user.city) + '. <span class="level-chip">' + LLUI.icon("trophy") + E(LLDonor.getHistory(user).level) + "</span>", toggleButton) + reminder +
      '<div class="donor-grid"><section class="card ring-card reveal"><h2>Eligibility</h2>' + eligibilityRing(user) +
      '<p class="ring-caption">' + E(eligibilityText(user)) + "</p></section>" +
      '<div class="stat-grid stat-grid--2">' +
      '<div class="stat reveal delay-1"><span class="stat-icon">' + LLUI.icon("heart") + "</span><span class=\"stat-number\">" + availabilityBadge(user) + "</span><span>Availability</span></div>" +
      '<div class="stat reveal delay-2"><span class="stat-icon">' + LLUI.icon("pin") + '</span><span class="stat-number" data-count="' + nearby.length + '">0</span><span>Open requests for you</span></div>' +
      '<div class="stat reveal delay-3"><span class="stat-icon">' + LLUI.icon("bell") + '</span><span class="stat-number" data-count="' + unread + '">0</span><span>Unread alerts (' + alerts.length + " total)</span></div>" +
      '<div class="stat reveal delay-4"><span class="stat-icon">' + LLUI.icon("drop") + '</span><span class="stat-number">' + E(user.bloodGroup) + "</span><span>Your blood group</span></div></div></div>" +
      '<section class="section"><div class="section-head"><h2>Requests you can help with</h2><a href="#/nearby">View all</a></div>' + recent + "</section>";
  }

  function toggleAvailability() {
    const donor = LLAuth.currentUser();
    donor.setAvailability(!donor.isAvailable);
    LLUI.toast(donor.isAvailable ? "You are now Unavailable." : "You are now Available.", "success");
    LLRouter.refresh();
  }

  // ---------- UC-08 Nearby requests ----------
  function nearby(params, user) {
    const items = LLDonor.nearbyRequests(user);
    let reminder = "";
    if (!user.isAvailable) {
      reminder = LLUI.alertBox("warning", "You are marked Unavailable. Update your availability in your <a href=\"#/profile\">profile</a> to be able to respond.");
    }
    const body = items.length === 0
      ? LLUI.emptyState("No open requests", "There are no open requests matching your blood group and area right now.")
      : LLUI.filterChips("nearby-list", "urgency", [["all", "All"], ["Critical", "Critical"], ["High", "High"], ["Normal", "Normal"]]) +
        '<div class="request-list" id="nearby-list">' + items.map(nearbyCard).join("") + "</div>" +
        '<div class="hidden" id="nearby-list-empty">' + LLUI.emptyState("Nothing at this urgency", "Try another filter above.") + "</div>";
    return '<div class="page-head"><div><h1>Nearby requests</h1>' +
      '<p class="muted">Open requests that match your blood group and area.</p></div></div>' + reminder + body;
  }

  // ---------- UC-09 Request details with Accept / Decline ----------
  function nearbyDetail(params, user) {
    const details = LLDonor.requestForDonor(user, Number(params[0]));
    if (!details.ok) {
      return '<div class="page-head"><h1>Request</h1></div>' + LLUI.alertBox("error", E(details.message)) +
        '<a class="btn btn--secondary" href="#/nearby">Back to nearby requests</a>';
    }
    LLNotifications.markReadForRequest(user.userId, details.request.requestId);

    const request = details.request;
    const S = LLConfig.STATUS;
    let panel = "";

    if (details.contact) {
      // Contact is shown only to the donor who accepted.
      panel = '<section class="card contact-card"><h2>Thank you for accepting</h2>' +
        "<p>Contact the requester to arrange the donation.</p>" +
        '<dl class="detail-list"><div><dt>Name</dt><dd>' + E(details.contact.name) + "</dd></div>" +
        '<div><dt>Phone</dt><dd><a href="tel:' + E(details.contact.phone) + '">' + E(details.contact.phone) + "</a></dd></div></dl></section>";
    } else if (details.myResponse) {
      panel = LLUI.alertBox("info", "You " + E(details.myResponse.decision.toLowerCase()) + " this request on " + LLUI.formatDateTime(details.myResponse.respondedAt) + ".");
    } else if (request.isFinished() || request.status === S.ACCEPTED || request.status === S.SHARED) {
      panel = LLUI.alertBox("info", "This request is already closed or fulfilled. Thank you for your willingness to help.");
    } else if (request.status !== S.NOTIFIED) {
      panel = LLUI.alertBox("info", "This request is still being matched. You can respond once donors are alerted.");
    } else if (!user.isAvailable) {
      panel = LLUI.alertBox("warning", "You are marked Unavailable. Set yourself to Available in your <a href=\"#/profile\">profile</a> to respond.");
    } else if (!user.isEligible()) {
      panel = LLUI.alertBox("warning", E(eligibilityText(user)));
    } else {
      panel = '<section class="card"><h2>Can you help?</h2>' +
        '<p class="muted">If you accept, your phone number is shared with the requester and theirs with you. Nobody else can see it.</p>' +
        '<div class="action-row">' +
        '<button type="button" class="btn btn--primary btn--large" data-action="accept-request" data-id="' + request.requestId + '">Accept</button>' +
        '<button type="button" class="btn btn--secondary btn--large" data-action="decline-request" data-id="' + request.requestId + '">Decline</button>' +
        "</div></section>";
    }

    return '<div class="page-head"><div><a class="back-link" href="#/nearby">&larr; Nearby requests</a><h1>Urgent request #' + request.requestId + "</h1></div>" +
      LLUI.urgencyBadge(request.urgency) + "</div>" +
      '<section class="card"><h2>Request details</h2><dl class="detail-list">' +
      "<div><dt>Blood group</dt><dd>" + LLUI.bloodTag(request.bloodGroup) + "</dd></div>" +
      "<div><dt>Units needed</dt><dd>" + request.unitsNeeded + "</dd></div>" +
      "<div><dt>Hospital</dt><dd>" + E(details.hospital ? details.hospital.getContactInfo() : "-") + "</dd></div>" +
      "<div><dt>Urgency</dt><dd>" + LLUI.urgencyBadge(request.urgency) + "</dd></div>" +
      "<div><dt>Posted</dt><dd>" + LLUI.formatDateTime(request.createdAt) + "</dd></div></dl></section>" + panel;
  }

  function acceptRequest(button) {
    LLUI.confirmDialog("Accept this request?", "Your phone number will be shared with the requester so you can arrange the donation.", "Yes, accept").then(function (yes) {
      if (!yes) { return; }
      const result = LLAuth.currentUser().acceptRequest(Number(button.dataset.id));
      LLUI.toast(result.message, result.ok ? "success" : "error");
      LLRouter.refresh();
      if (result.ok) { LLAnimations.celebrate("Thank you, hero!", "You are helping save a life."); }
    });
  }

  function declineRequest(button) {
    const result = LLAuth.currentUser().declineRequest(Number(button.dataset.id));
    LLUI.toast(result.message, result.ok ? "info" : "error");
    LLRouter.refresh();
  }

  // ---------- Alerts (notifications) ----------
  function alerts(params, user) {
    const list = LLNotifications.listForDonor(user.userId);
    let body = LLUI.emptyState("No alerts yet", "Urgent request alerts sent to you will appear here.");
    if (list.length > 0) {
      body = '<ul class="alert-list">';
      list.forEach(function (n) {
        body += '<li class="alert-item' + (n.isRead ? "" : " is-unread") + '"><div><p>' + E(n.message) + "</p><small>" + LLUI.formatDateTime(n.sentAt) +
          '</small></div><a class="btn btn--secondary btn--small" href="#/nearby/' + n.requestId + '">View request</a></li>';
      });
      body += "</ul>";
    }
    return '<div class="page-head"><h1>Alerts</h1></div>' + body;
  }

  // ---------- UC-07 Profile & availability ----------
  function profile(params, user) {
    return '<div class="page-head"><div><h1>Profile and availability</h1>' +
      '<p class="muted">Keep these details up to date so matching works correctly.</p></div></div>' +
      '<section class="card form-card"><form data-form="profile" novalidate><div class="form-grid">' +
      LLUI.textField({ name: "name", label: "Full name", value: user.name }) +
      LLUI.textField({ name: "email", label: "Email", value: user.email, readonly: true }) +
      LLUI.textField({ name: "phone", label: "Phone number", type: "tel", value: user.phone }) +
      LLUI.selectField({ name: "bloodGroup", label: "Blood group", options: LLConfig.BLOOD_GROUPS, value: user.bloodGroup, placeholder: "Select blood group" }) +
      LLUI.selectField({ name: "city", label: "City", options: Object.keys(LLConfig.CITIES), value: user.city, placeholder: "Select city" }) +
      "</div>" +
      LLUI.radioGroup({ name: "isAvailable", label: "Availability", value: user.isAvailable ? "available" : "unavailable",
        options: [{ value: "available", label: "Available" }, { value: "unavailable", label: "Unavailable" }] }) +
      '<label class="check-row"><input type="checkbox" name="notificationsEnabled" value="on"' + (user.notificationsEnabled !== false ? " checked" : "") +
      "><span>Send me SMS / push alerts for urgent requests</span></label>" +
      '<p class="field-hint">' + E(eligibilityText(user)) + "</p>" +
      '<button class="btn btn--primary" type="submit">Save changes</button></form></section>';
  }

  function submitProfile(form) {
    const donor = LLAuth.currentUser();
    const data = LLUI.formData(form);
    // an unchecked checkbox is missing from the form data
    data.notificationsEnabled = form.elements.notificationsEnabled.checked ? "on" : "off";
    const result = LLDonor.saveProfile(donor, data);
    if (!result.ok) {
      LLUI.showErrors(form, result.errors);
      LLUI.toast("Please correct the highlighted fields.", "error");
      return;
    }
    LLUI.toast("Profile saved.", "success");
    LLRouter.refresh();
  }

  // ---------- UC-12 Donation history ----------
  function history(params, user) {
    const info = LLDonor.getHistory(user);
    let table = LLUI.emptyState("No past donations", "You have no recorded donations, so you are eligible now.");
    if (info.donations.length > 0) {
      table = '<div class="table-wrap"><table class="table"><thead><tr><th>Date</th><th>Hospital</th></tr></thead><tbody>';
      info.donations.forEach(function (d) {
        table += "<tr><td>" + LLUI.formatDate(d.donatedAt) + "</td><td>" + E(d.hospitalName) + "</td></tr>";
      });
      table += "</tbody></table></div>";
    }
    let badges = '<section class="section"><div class="section-head"><h2>Achievements</h2><span class="level-chip">' + LLUI.icon("trophy") + E(info.level) + " &middot; " + info.count +
      (info.count === 1 ? " donation" : " donations") + '</span></div><div class="badge-grid">';
    info.badges.forEach(function (badge, index) {
      const earned = info.count >= badge.min;
      badges += '<div class="badge-card reveal delay-' + (index + 1) + (earned ? " is-earned" : "") + '"><span class="badge-medal">' + LLUI.icon(earned ? "trophy" : "lock") +
        "</span><strong>" + E(badge.name) + "</strong><small>" + E(badge.text) + "</small></div>";
    });
    badges += "</div></section>";
    const next = info.eligibleNow
      ? "You are eligible to donate now."
      : "You can donate again on <strong>" + LLUI.formatDate(info.nextEligibleDate) + "</strong>.";
    return '<div class="page-head"><h1>Donation history</h1></div>' +
      '<section class="card"><h2>Next eligible date</h2><p>' + next + '</p><p class="field-hint">Donors wait ' + LLConfig.WAITING_DAYS +
      " days between donations.</p></section>" + badges + '<section class="section"><h2>Past donations</h2>' + table + "</section>";
  }

  // ---------- register pages and actions ----------
  LLRouter.route(/^\/nearby$/, DONOR_ONLY, nearby, "Nearby requests");
  LLRouter.route(/^\/nearby\/(\d+)$/, DONOR_ONLY, nearbyDetail, "Request details");
  LLRouter.route(/^\/alerts$/, DONOR_ONLY, alerts, "Alerts");
  LLRouter.route(/^\/profile$/, DONOR_ONLY, profile, "Profile");
  LLRouter.route(/^\/history$/, DONOR_ONLY, history, "Donation history");
  LLRouter.form("profile", submitProfile);
  LLRouter.action("toggle-availability", toggleAvailability);
  LLRouter.action("accept-request", acceptRequest);
  LLRouter.action("decline-request", declineRequest);

  return { dashboard: dashboard };
})();
