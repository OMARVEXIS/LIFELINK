/*
 * donor.js  (Logic Tier - Donor Profile and Availability, FR-03 / FR-06)
 * UC-07 Manage Profile & Availability, UC-08 View Nearby Requests,
 * UC-12 View Donation History.
 */
const LLDonor = (function () {

  // ---------- UC-07 ----------
  function saveProfile(donor, form) {
    const errors = {};
    const name = (form.name || "").trim();
    const phone = (form.phone || "").trim();

    if (name.length < 2) { errors.name = "Enter your full name (at least 2 letters)."; }
    if (!LLAuth.isValidPhone(phone)) { errors.phone = "Enter a phone number like 03001234567."; }
    if (LLConfig.BLOOD_GROUPS.indexOf(form.bloodGroup) === -1) { errors.bloodGroup = "Choose a valid blood group."; }
    if (!LLConfig.CITIES[form.city]) { errors.city = "Choose your city."; }

    const phoneTaken = LLStorage.where("users", function (u) {
      return u.phone === phone && u.userId !== donor.userId;
    }).length > 0;
    if (!errors.phone && phoneTaken) { errors.phone = "This phone number belongs to another account."; }

    if (Object.keys(errors).length > 0) {
      return { ok: false, errors: errors };
    }

    donor.updateProfile({
      name: name,
      phone: phone,
      bloodGroup: form.bloodGroup,
      city: form.city,
      isAvailable: form.isAvailable === "available",
      notificationsEnabled: form.notificationsEnabled === "on"
    });
    return { ok: true };
  }

  // ---------- UC-08 ----------
  /*
   * Open requests the donor could help with: a compatible blood group and either
   * in the donor's area or already alerted to the donor. Requests the donor
   * has already declined are hidden.
   */
  function nearbyRequests(donor) {
    return LLStorage.where("requests", function (r) {
      const request = LLModels.request(r);
      if (!request.isOpen()) { return false; }
      if (!LLMatching.checkCompatibility(donor.bloodGroup, request.bloodGroup)) { return false; }
      const response = LLResponses.getResponse(request.requestId, donor.userId);
      if (response) { return false; }
      const nearby = LLMatching.distanceKm(donor.city, request.city) <= LLConfig.NEAR_KM;
      return nearby || LLNotifications.wasNotified(donor.userId, request.requestId);
    }).reverse().map(function (r) {
      return {
        request: LLModels.request(r),
        hospital: LLModels.hospital(LLStorage.findById("hospitals", r.hospitalId)),
        distanceKm: Math.round(LLMatching.distanceKm(donor.city, r.city))
      };
    });
  }

  // One request as the donor sees it (details only, no requester contact yet).
  function requestForDonor(donor, requestId) {
    const record = LLStorage.findById("requests", requestId);
    if (!record) { return { ok: false, message: "This request could not be found." }; }
    if (!LLMatching.checkCompatibility(donor.bloodGroup, record.bloodGroup)) {
      return { ok: false, message: "This request does not match your blood group." };
    }
    return {
      ok: true,
      request: LLModels.request(record),
      hospital: LLModels.hospital(LLStorage.findById("hospitals", record.hospitalId)),
      myResponse: LLModels.response(LLResponses.getResponse(record.requestId, donor.userId)),
      contact: LLResponses.contactFor(donor, record.requestId)
    };
  }

  // Donor levels (shown as badges on the history page).
  const BADGES = [
    { min: 1, name: "First Drop", text: "Made your first donation" },
    { min: 3, name: "Life Saver", text: "3 donations completed" },
    { min: 5, name: "Hero", text: "5 donations completed" },
    { min: 10, name: "Legend", text: "10 donations completed" }
  ];

  function levelFor(count) {
    let level = "New Donor";
    BADGES.forEach(function (badge) { if (count >= badge.min) { level = badge.name; } });
    return level;
  }

  // ---------- UC-12 ----------
  function getHistory(donor) {
    const donations = LLStorage.where("donations", function (d) {
      return d.donorId === donor.userId;
    }).sort(function (a, b) { return new Date(b.donatedAt) - new Date(a.donatedAt); });
    return {
      donations: donations,
      count: donations.length,
      level: levelFor(donations.length),
      badges: BADGES,
      nextEligibleDate: donor.getNextEligibleDate(),
      eligibleNow: donor.isEligible()
    };
  }

  // Called when a request is closed: the accepted donor has donated today.
  function recordDonation(donorId, request) {
    const hospital = LLStorage.findById("hospitals", request.hospitalId);
    const now = new Date().toISOString();
    LLStorage.add("donations", {
      donorId: donorId,
      requestId: request.requestId,
      donatedAt: now,
      hospitalName: hospital ? hospital.name : "Hospital"
    });
    LLStorage.update("users", donorId, { lastDonationDate: now });
  }

  return {
    saveProfile: saveProfile,
    nearbyRequests: nearbyRequests,
    requestForDonor: requestForDonor,
    getHistory: getHistory,
    levelFor: levelFor,
    recordDonation: recordDonation
  };
})();
