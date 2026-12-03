/*
 * views-admin.js  (Presentation Tier)
 * Administration page (UC-11 Verify Hospitals & Manage Users).
 */
const LLViewsAdmin = (function () {
  const E = LLUI.escape;
  const ADMIN_ONLY = [LLConfig.ROLES.ADMIN];

  function hospitalBadge(status) {
    return '<span class="badge badge--hospital-' + status.toLowerCase() + '">' + E(status) + "</span>";
  }

  function roleLabel(role) {
    return role === LLConfig.ROLES.STAFF ? "Hospital staff" : role;
  }

  function adminPage(params, user) {
    const stats = LLAdmin.stats();
    const smsDown = LLStorage.getSettings().smsServiceDown;

    // hospitals
    let hospitalRows = "";
    LLAdmin.listHospitals().forEach(function (item) {
      const h = item.hospital;
      let buttons = "";
      if (h.status !== LLConfig.HOSPITAL_STATUS.VERIFIED) {
        buttons += '<button type="button" class="btn btn--primary btn--small" data-action="approve-hospital" data-id="' + h.hospitalId + '">Verify</button>';
      }
      if (h.status !== LLConfig.HOSPITAL_STATUS.REJECTED) {
        buttons += '<button type="button" class="btn btn--danger btn--small" data-action="reject-hospital" data-id="' + h.hospitalId + '">Reject</button>';
      }
      hospitalRows += "<tr><td><strong>" + E(h.name) + "</strong><br><small>" + E(h.address) + ", " + E(h.city) + "</small></td>" +
        "<td>" + (item.staff ? E(item.staff.name) + "<br><small>" + E(item.staff.designation) + "</small>" : "-") + "</td>" +
        "<td>" + hospitalBadge(h.status) + '</td><td class="row-actions">' + buttons + "</td></tr>";
    });

    // users
    let userRows = "";
    LLAdmin.listUsers().forEach(function (u) {
      let buttons = "";
      if (u.role !== LLConfig.ROLES.ADMIN) {
        buttons = '<button type="button" class="btn btn--secondary btn--small" data-action="' + (u.isBlocked ? "unblock-user" : "block-user") +
          '" data-id="' + u.userId + '">' + (u.isBlocked ? "Unblock" : "Block") + "</button>" +
          '<button type="button" class="btn btn--danger btn--small" data-action="remove-user" data-id="' + u.userId + '" data-name="' + E(u.name) + '">Remove</button>';
      }
      userRows += "<tr><td><strong>" + E(u.name) + "</strong><br><small>" + E(u.email) + "</small></td><td>" + E(roleLabel(u.role)) + "</td>" +
        "<td>" + (u.isBlocked ? '<span class="badge badge--blocked">Blocked</span>' : '<span class="badge badge--available">Active</span>') +
        '</td><td class="row-actions">' + buttons + "</td></tr>";
    });

    // charts and activity
    const a = LLAdmin.analytics();
    const donutHtml = LLCharts.donut(Object.keys(a.statusCounts).map(function (key) {
      return { label: key, value: a.statusCounts[key], cls: key.toLowerCase().replace(/\s+/g, "-") };
    }), "requests");
    const barsHtml = LLCharts.bars(LLConfig.BLOOD_GROUPS.map(function (g) { return { label: g, value: a.donorsByGroup[g] }; }));
    let feed = '<p class="muted">No activity yet. Create a request to see it here.</p>';
    if (a.events.length > 0) {
      feed = '<ul class="feed">' + a.events.map(function (ev) {
        return '<li><span class="feed-dot"></span><div><p>' + E(ev.text) + "</p><small>" + LLUI.timeTag(ev.at) + "</small></div></li>";
      }).join("") + "</ul>";
    }

    return LLUI.banner("Administration", "Verify hospitals, manage users and watch the platform.", "") +
      '<div class="stat-grid">' +
      '<div class="stat reveal delay-1"><span class="stat-icon">' + LLUI.icon("users") + '</span><span class="stat-number" data-count="' + stats.users + '">0</span><span>Users</span></div>' +
      '<div class="stat reveal delay-2"><span class="stat-icon">' + LLUI.icon("drop") + '</span><span class="stat-number" data-count="' + stats.donors + '">0</span><span>Donors</span></div>' +
      '<div class="stat reveal delay-3"><span class="stat-icon">' + LLUI.icon("hospital") + '</span><span class="stat-number" data-count="' + stats.pendingHospitals + '">0</span><span>Hospitals pending</span></div>' +
      '<div class="stat reveal delay-4"><span class="stat-icon">' + LLUI.icon("pulse") + '</span><span class="stat-number" data-count="' + stats.openRequests + '">0</span><span>Open requests</span></div></div>' +

      '<section class="section"><h2>Analytics</h2><div class="chart-grid">' +
      '<div class="card chart-card reveal"><h3>Requests by status</h3>' + donutHtml + "</div>" +
      '<div class="card chart-card reveal delay-1"><h3>Donors by blood group</h3>' + barsHtml + "</div>" +
      '<div class="card map-card chart-card reveal"><h3>Donor coverage</h3>' + LLCharts.map({ donors: LLCharts.donorsByCity(), hospitals: LLCharts.hospitalsByCity() }) + "</div>" +
      '<div class="card chart-card reveal delay-1"><h3>Recent activity</h3>' + feed + "</div></div></section>" +

      '<section class="section"><h2>Hospitals</h2><div class="table-wrap"><table class="table"><thead><tr><th>Hospital</th><th>Staff</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
      hospitalRows + "</tbody></table></div></section>" +

      '<section class="section"><div class="section-head"><h2>Users</h2><div class="search-field">' + LLUI.icon("search") +
      '<input type="search" placeholder="Search users..." aria-label="Search users" data-input="user-search"></div></div>' +
      '<div class="table-wrap"><table class="table" id="users-table"><thead><tr><th>User</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
      userRows + "</tbody></table></div></section>" +

      '<section class="card"><h2>Demo controls</h2>' +
      '<p class="muted">SMS / push service: <strong>' + (smsDown ? "DOWN (simulated)" : "Working") + "</strong>. Turn it off to show how LifeLink handles a failed notification service.</p>" +
      '<div class="action-row"><button type="button" class="btn btn--secondary" data-action="toggle-sms">' + (smsDown ? "Bring SMS service back up" : "Simulate SMS service failure") + "</button>" +
      '<button type="button" class="btn btn--secondary" data-action="export-csv">Export users (CSV)</button><button type="button" class="btn btn--danger" data-action="reset-demo">Reset all demo data</button></div></section>';
  }

  // ---------- actions ----------
  function report(result) {
    LLUI.toast(result.message, result.ok ? "success" : "error");
    LLRouter.refresh();
  }

  function setHospital(button, approve) {
    report(LLAuth.currentUser().verifyHospital(Number(button.dataset.id), approve));
  }

  function setBlocked(button, blocked) {
    report(LLAdmin.setBlocked(LLAuth.currentUser(), Number(button.dataset.id), blocked));
  }

  function removeUser(button) {
    LLUI.confirmDialog("Remove " + button.dataset.name + "?", "The account will be deleted. This cannot be undone.", "Yes, remove").then(function (yes) {
      if (yes) { report(LLAdmin.removeUser(LLAuth.currentUser(), Number(button.dataset.id))); }
    });
  }

  function toggleSms() {
    const isDown = LLStorage.getSettings().smsServiceDown;
    report(LLAdmin.setSmsServiceDown(LLAuth.currentUser(), !isDown));
  }

  function resetDemo() {
    LLUI.confirmDialog("Reset all demo data?", "All users, requests and alerts return to the starting demo data. You will be logged out.", "Yes, reset").then(function (yes) {
      if (!yes) { return; }
      LLStorage.resetAll();
      LLSeed.run();
      LLUI.toast("Demo data was reset.", "success");
      LLRouter.go("/login");
    });
  }

  function searchUsers(box) {
    const query = box.value.trim().toLowerCase();
    document.querySelectorAll("#users-table tbody tr").forEach(function (row) {
      row.classList.toggle("hidden", row.textContent.toLowerCase().indexOf(query) === -1);
    });
  }

  LLRouter.route(/^\/admin$/, ADMIN_ONLY, adminPage, "Administration");
  LLRouter.input("user-search", searchUsers);
  LLRouter.action("approve-hospital", function (b) { setHospital(b, true); });
  LLRouter.action("reject-hospital", function (b) { setHospital(b, false); });
  LLRouter.action("block-user", function (b) { setBlocked(b, true); });
  LLRouter.action("unblock-user", function (b) { setBlocked(b, false); });
  LLRouter.action("remove-user", removeUser);
  LLRouter.action("toggle-sms", toggleSms);
  LLRouter.action("reset-demo", resetDemo);

  return {};
})();
