/*
 * admin.js  (Logic Tier - Administration, FR-08 / UC-11)
 * Verify hospitals, block or remove users, and the demo SMS switch.
 */
const LLAdmin = (function () {

  function isAdmin(user) {
    return user && user.getRole() === LLConfig.ROLES.ADMIN;
  }

  // Only the admin may use any admin function (UC-11 special requirement).
  const NOT_ALLOWED = { ok: false, message: "Only the administrator can do this." };

  function listHospitals() {
    return LLStorage.getAll("hospitals").map(function (hospital) {
      const staff = LLStorage.where("users", function (u) {
        return u.role === LLConfig.ROLES.STAFF && u.hospitalId === hospital.hospitalId;
      })[0];
      return { hospital: LLModels.hospital(hospital), staff: staff || null };
    });
  }

  function listUsers() {
    return LLStorage.getAll("users");
  }

  function reviewHospital(admin, hospitalId, approve) {
    if (!isAdmin(admin)) { return NOT_ALLOWED; }
    const hospital = LLStorage.findById("hospitals", hospitalId);
    if (!hospital) { return { ok: false, message: "Hospital not found." }; }
    const status = approve ? LLConfig.HOSPITAL_STATUS.VERIFIED : LLConfig.HOSPITAL_STATUS.REJECTED;
    LLStorage.update("hospitals", hospitalId, { status: status });
    return { ok: true, message: hospital.name + " was " + status.toLowerCase() + "." };
  }

  function setBlocked(admin, userId, blocked) {
    if (!isAdmin(admin)) { return NOT_ALLOWED; }
    const user = LLStorage.findById("users", userId);
    if (!user) { return { ok: false, message: "User not found." }; }
    if (user.role === LLConfig.ROLES.ADMIN) { return { ok: false, message: "Admin accounts cannot be blocked." }; }
    LLStorage.update("users", userId, { isBlocked: blocked });
    return { ok: true, message: user.name + (blocked ? " was blocked." : " was unblocked.") };
  }

  function removeUser(admin, userId) {
    if (!isAdmin(admin)) { return NOT_ALLOWED; }
    const user = LLStorage.findById("users", userId);
    if (!user) { return { ok: false, message: "User not found." }; }
    if (user.role === LLConfig.ROLES.ADMIN) { return { ok: false, message: "Admin accounts cannot be removed." }; }
    LLStorage.remove("users", userId);
    return { ok: true, message: user.name + " was removed." };
  }

  function setSmsServiceDown(admin, isDown) {
    if (!isAdmin(admin)) { return NOT_ALLOWED; }
    LLStorage.saveSettings({ smsServiceDown: isDown });
    return { ok: true, message: isDown ? "SMS / push service is now simulated as DOWN." : "SMS / push service is back up." };
  }

  function stats() {
    const users = LLStorage.getAll("users");
    const requests = LLStorage.getAll("requests");
    return {
      users: users.length,
      donors: users.filter(function (u) { return u.role === LLConfig.ROLES.DONOR; }).length,
      pendingHospitals: LLStorage.getAll("hospitals").filter(function (h) {
        return h.status === LLConfig.HOSPITAL_STATUS.PENDING;
      }).length,
      openRequests: requests.filter(function (r) { return LLModels.request(r).isOpen(); }).length
    };
  }

  // Numbers for the charts on the admin page.
  function analytics() {
    const requests = LLStorage.getAll("requests");
    const users = LLStorage.getAll("users");
    const statusCounts = {};
    Object.keys(LLConfig.STATUS).forEach(function (key) { statusCounts[LLConfig.STATUS[key]] = 0; });
    requests.forEach(function (r) { statusCounts[r.status] = (statusCounts[r.status] || 0) + 1; });

    const donorsByGroup = {};
    LLConfig.BLOOD_GROUPS.forEach(function (g) { donorsByGroup[g] = 0; });
    users.filter(function (u) { return u.role === LLConfig.ROLES.DONOR; })
      .forEach(function (u) { donorsByGroup[u.bloodGroup] = (donorsByGroup[u.bloodGroup] || 0) + 1; });

    // Recent activity: every status change of every request, newest first.
    const events = [];
    requests.forEach(function (r) {
      r.statusHistory.forEach(function (h) {
        events.push({ at: h.at, text: "Request #" + r.requestId + " (" + r.bloodGroup + ", " + r.city + ") became " + h.status });
      });
    });
    events.sort(function (a, b) { return new Date(b.at) - new Date(a.at); });
    return { statusCounts: statusCounts, donorsByGroup: donorsByGroup, events: events.slice(0, 8) };
  }

  return {
    analytics: analytics,
    listHospitals: listHospitals,
    listUsers: listUsers,
    reviewHospital: reviewHospital,
    setBlocked: setBlocked,
    removeUser: removeUser,
    setSmsServiceDown: setSmsServiceDown,
    stats: stats
  };
})();
