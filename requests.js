/*
 * requests.js  (Logic Tier - Blood Request Management, FR-02 / FR-04 / FR-05)
 * Covers UC-02 Create Urgent Blood Request, UC-03 Track Request Status,
 * UC-04 Close / Cancel Request, and drives UC-05 / UC-06 (matching + alerts).
 *
 * The allowed status changes below are exactly the State Diagram (Figure 5).
 */
const LLRequests = (function () {
  const S = LLConfig.STATUS;

  // status -> statuses it may move to next
  const TRANSITIONS = {};
  TRANSITIONS[S.CREATED] = [S.SEARCHING, S.CANCELLED];
  TRANSITIONS[S.SEARCHING] = [S.NOTIFIED, S.CANCELLED];
  TRANSITIONS[S.NOTIFIED] = [S.SEARCHING, S.ACCEPTED, S.CANCELLED];
  TRANSITIONS[S.ACCEPTED] = [S.SHARED];
  TRANSITIONS[S.SHARED] = [S.CLOSED];
  TRANSITIONS[S.CLOSED] = [];
  TRANSITIONS[S.CANCELLED] = [];

  // updateStatus(): the only place a request status is changed (NFR-05 data integrity).
  function updateStatus(requestId, newStatus) {
    const request = LLStorage.findById("requests", requestId);
    if (!request) {
      return { ok: false, message: "Request not found." };
    }
    if (TRANSITIONS[request.status].indexOf(newStatus) === -1) {
      return { ok: false, message: "A request cannot move from " + request.status + " to " + newStatus + "." };
    }
    const history = request.statusHistory.concat([{ status: newStatus, at: new Date().toISOString() }]);
    const updated = LLStorage.update("requests", requestId, { status: newStatus, statusHistory: history });
    return { ok: true, request: updated };
  }

  // ---------- validation ----------
  function validate(form, hospitalChoiceNeeded) {
    const errors = {};
    if (LLConfig.BLOOD_GROUPS.indexOf(form.bloodGroup) === -1) {
      errors.bloodGroup = "Choose a valid blood group (A, B, AB or O with + or -).";
    }
    const units = Number(form.unitsNeeded);
    if (form.unitsNeeded === "" || form.unitsNeeded === undefined || !Number.isInteger(units) ||
        units < LLConfig.MIN_UNITS || units > LLConfig.MAX_UNITS) {
      errors.unitsNeeded = "Units must be a whole number from " + LLConfig.MIN_UNITS + " to " + LLConfig.MAX_UNITS + ".";
    }
    if (LLConfig.URGENCY.indexOf(form.urgency) === -1) {
      errors.urgency = "Choose an urgency level.";
    }
    if (!LLConfig.CITIES[form.city]) {
      errors.city = "Choose the city where blood is needed.";
    }
    if (hospitalChoiceNeeded) {
      const hospital = LLStorage.findById("hospitals", form.hospitalId);
      if (!hospital || hospital.status !== LLConfig.HOSPITAL_STATUS.VERIFIED) {
        errors.hospitalId = "Choose a verified hospital.";
      }
    }
    return errors;
  }

  /*
   * runSearch(requestId)
   * UC-05 + UC-06: finds donors, alerts them, and moves the status on.
   * Created -> Searching -> Donors Notified (or stays Searching).
   */
  function runSearch(requestId) {
    let request = LLStorage.findById("requests", requestId);
    if (request.status === S.CREATED) {
      updateStatus(requestId, S.SEARCHING);
      request = LLStorage.findById("requests", requestId);
    }

    const alreadyAlerted = LLNotifications.alreadyAlertedIds(requestId);
    const found = LLMatching.findDonors(request, alreadyAlerted);
    const summary = { matched: found.donors.length, widened: found.widened, sent: 0, failed: 0, serviceDown: false };

    if (found.donors.length > 0) {
      const result = LLNotifications.sendToDonors(request, found.donors);
      summary.sent = result.sent;
      summary.failed = result.failed;
      summary.serviceDown = result.serviceDown;
      if (result.sent > 0 && request.status === S.SEARCHING) {
        updateStatus(requestId, S.NOTIFIED);
      }
    }

    LLStorage.update("requests", requestId, {
      searchWidened: summary.widened && summary.matched > 0,
      notificationFailed: summary.matched > 0 && summary.sent === 0,
      lastSearchNote: summary
    });
    return summary;
  }

  // True when some donors were alerted but have not answered yet.
  function hasPendingAlerts(requestId) {
    return LLStorage.where("notifications", function (n) {
      return n.requestId === requestId && n.delivered;
    }).some(function (n) {
      return LLStorage.where("responses", function (r) {
        return r.requestId === requestId && r.donorId === n.donorId;
      }).length === 0;
    });
  }

  /*
   * keepSearching(requestId)
   * After a decline (or a manual retry) the system searches for other donors.
   * If donors who were already alerted are still waiting, the request goes back to
   * "Donors Notified".
   */
  function keepSearching(requestId) {
    const summary = runSearch(requestId);
    const request = LLStorage.findById("requests", requestId);
    if (request.status === S.SEARCHING && hasPendingAlerts(requestId)) {
      updateStatus(requestId, S.NOTIFIED);
    }
    return summary;
  }

  // ---------- UC-02 Create Urgent Blood Request ----------
  function createRequest(requester, form) {
    const R = LLConfig.ROLES;
    const role = requester.getRole();
    if (role !== R.PATIENT && role !== R.STAFF) {
      return { ok: false, errors: {}, message: "Only patients and hospital staff can create requests." };
    }
    if (role === R.STAFF && !requester.canCreateRequests()) {
      return { ok: false, errors: {}, message: "Your hospital is not verified yet. You can create requests after the admin verifies it." };
    }

    const isPatient = role === R.PATIENT;
    const data = Object.assign({}, form);
    if (!isPatient) {
      data.hospitalId = requester.hospitalId; // staff always post for their own hospital
    }
    const errors = validate(data, isPatient);
    if (Object.keys(errors).length > 0) {
      return { ok: false, errors: errors, message: "Please correct the highlighted fields." };
    }

    const now = new Date().toISOString();
    const saved = LLStorage.add("requests", {
      requesterId: requester.userId,
      requesterRole: role,
      hospitalId: Number(data.hospitalId),
      bloodGroup: data.bloodGroup,
      unitsNeeded: Number(data.unitsNeeded),
      urgency: data.urgency,
      city: data.city,
      status: S.CREATED,
      createdAt: now,
      statusHistory: [{ status: S.CREATED, at: now }],
      searchWidened: false,
      notificationFailed: false
    });

    const summary = runSearch(saved.requestId);
    return { ok: true, request: LLStorage.findById("requests", saved.requestId), summary: summary };
  }

  // Short sentence telling the requester what the search did (used for the confirmation).
  function describeSearch(summary) {
    if (summary.matched === 0) {
      return "No available donors were found, even after widening the search area. We will keep the request in Searching.";
    }
    if (summary.sent === 0) {
      return summary.serviceDown
        ? "The SMS / push service is not available right now, so donors could not be alerted. Please try again shortly."
        : "Matching donors were found but none could be reached. Please try again shortly.";
    }
    let text = summary.sent + (summary.sent === 1 ? " donor was" : " donors were") + " alerted.";
    if (summary.widened) { text += " No donors were nearby, so the search area was widened."; }
    if (summary.failed > 0) { text += " " + summary.failed + " could not be reached."; }
    return text;
  }

  // ---------- UC-03 Track Request Status ----------
  function listForRequester(userId) {
    return LLStorage.where("requests", function (r) {
      return r.requesterId === userId;
    }).reverse().map(LLModels.request);
  }

  function getDetails(user, requestId) {
    const record = LLStorage.findById("requests", requestId);
    if (!record || record.requesterId !== user.userId) {
      return { ok: false, message: "This request could not be loaded. Please try again." };
    }
    const responses = LLStorage.where("responses", function (r) { return r.requestId === record.requestId; });
    const notifications = LLStorage.where("notifications", function (n) { return n.requestId === record.requestId && n.delivered; });
    // Only city names and counts are shown to the requester, never donor identities.
    const alertedByCity = {};
    notifications.forEach(function (n) {
      const donor = LLStorage.findById("users", n.donorId);
      if (donor) { alertedByCity[donor.city] = (alertedByCity[donor.city] || 0) + 1; }
    });
    return {
      ok: true,
      request: LLModels.request(record),
      hospital: LLModels.hospital(LLStorage.findById("hospitals", record.hospitalId)),
      alertedCount: notifications.length,
      alertedByCity: alertedByCity,
      acceptedCount: responses.filter(function (r) { return r.decision === LLConfig.DECISION.ACCEPTED; }).length,
      declinedCount: responses.filter(function (r) { return r.decision === LLConfig.DECISION.DECLINED; }).length,
      contact: LLResponses.contactFor(user, record.requestId)
    };
  }

  // ---------- UC-04 Close / Cancel ----------
  function loadOwned(user, requestId) {
    const record = LLStorage.findById("requests", requestId);
    if (!record || record.requesterId !== user.userId) {
      return null;
    }
    return LLModels.request(record);
  }

  function cancelRequest(user, requestId) {
    const request = loadOwned(user, requestId);
    if (!request) { return { ok: false, message: "Request not found." }; }
    if (request.isFinished()) { return { ok: false, message: "This request is already " + request.status.toLowerCase() + "." }; }
    if (!request.canCancel()) { return { ok: false, message: "A request cannot be cancelled after a donor has accepted. Close it once the blood is received." }; }
    return updateStatus(requestId, S.CANCELLED);
  }

  function closeRequest(user, requestId) {
    const request = loadOwned(user, requestId);
    if (!request) { return { ok: false, message: "Request not found." }; }
    if (request.isFinished()) { return { ok: false, message: "This request is already " + request.status.toLowerCase() + "." }; }
    if (!request.canClose()) { return { ok: false, message: "You can close a request after a donor has accepted and contact details are shared." }; }
    const result = updateStatus(requestId, S.CLOSED);
    if (result.ok) {
      // The donor who accepted has now donated: add it to their history.
      const share = LLResponses.getShare(requestId);
      if (share) {
        LLDonor.recordDonation(share.donorId, request);
      }
    }
    return result;
  }

  function retrySearch(user, requestId) {
    const request = loadOwned(user, requestId);
    if (!request) { return { ok: false, message: "Request not found." }; }
    if (request.status !== S.SEARCHING) { return { ok: false, message: "Only a request in Searching status can be searched again." }; }
    return { ok: true, summary: keepSearching(requestId) };
  }

  return {
    TRANSITIONS: TRANSITIONS,
    updateStatus: updateStatus,
    createRequest: createRequest,
    describeSearch: describeSearch,
    keepSearching: keepSearching,
    listForRequester: listForRequester,
    getDetails: getDetails,
    cancelRequest: cancelRequest,
    closeRequest: closeRequest,
    retrySearch: retrySearch
  };
})();
