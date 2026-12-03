/*
 * responses.js  (Logic Tier - Donor Response + Contact Sharing, FR-06 / FR-07)
 * UC-09 Accept / Decline Request and UC-10 Share Contact Details.
 * Contact details are released ONLY after a donor accepts (NFR-04 privacy).
 */
const LLResponses = (function () {
  const S = LLConfig.STATUS;

  function getResponse(requestId, donorId) {
    return LLStorage.where("responses", function (r) {
      return r.requestId === requestId && r.donorId === donorId;
    })[0] || null;
  }

  function getShare(requestId) {
    return LLStorage.where("contactShares", function (s) {
      return s.requestId === Number(requestId);
    })[0] || null;
  }

  /*
   * shareContacts(responseId)   (UC-10)
   * 1. check the response is "Accepted"   2. check the request is still open
   * 3. record the ContactShare            4. status -> Contact Shared
   */
  function shareContacts(responseId) {
    const response = LLStorage.findById("responses", responseId);
    if (!response || response.decision !== LLConfig.DECISION.ACCEPTED) {
      return { ok: false, message: "Nothing is shared because the donor has not accepted." };
    }
    const request = LLStorage.findById("requests", response.requestId);
    if (request.status !== S.ACCEPTED) {
      return { ok: false, message: "This request was closed in the meantime. Nothing was shared." };
    }
    const share = LLStorage.add("contactShares", {
      requestId: request.requestId,
      responseId: response.responseId,
      donorId: response.donorId,
      requesterId: request.requesterId,
      sharedAt: new Date().toISOString()
    });
    LLRequests.updateStatus(request.requestId, S.SHARED);
    return { ok: true, share: share };
  }

  /*
   * respond(donor, requestId, decision)   (UC-09)
   * Returns { ok, message, closed }.
   */
  function respond(donor, requestId, decision) {
    const record = LLStorage.findById("requests", requestId);
    if (!record) {
      return { ok: false, message: "Request not found." };
    }
    const request = LLModels.request(record);

    // Closed or already fulfilled: tell the donor and do nothing.
    if (request.isFinished() || request.status === S.ACCEPTED || request.status === S.SHARED) {
      return { ok: false, closed: true, message: "This request is already closed or fulfilled. Thank you for your willingness to help." };
    }
    if (request.status !== S.NOTIFIED) {
      return { ok: false, message: "This request is not ready for responses yet." };
    }
    if (!LLMatching.checkCompatibility(donor.bloodGroup, request.bloodGroup)) {
      return { ok: false, message: "Your blood group cannot donate for this request." };
    }
    if (getResponse(request.requestId, donor.userId)) {
      return { ok: false, message: "You have already responded to this request." };
    }
    if (!donor.isAvailable) {
      return { ok: false, message: "You are marked Unavailable. Set yourself to Available in your profile first." };
    }
    if (!donor.isEligible()) {
      return { ok: false, message: "You are not eligible to donate until " + LLUI.formatDate(donor.getNextEligibleDate()) + "." };
    }

    const saved = LLStorage.add("responses", {
      requestId: request.requestId,
      donorId: donor.userId,
      decision: decision,
      respondedAt: new Date().toISOString()
    });

    if (decision === LLConfig.DECISION.ACCEPTED) {
      LLRequests.updateStatus(request.requestId, S.ACCEPTED);
      const shared = shareContacts(saved.responseId);
      if (!shared.ok) {
        return { ok: false, message: shared.message };
      }
      return { ok: true, message: "Thank you! Your contact details and the requester's details have been shared." };
    }

    // Declined: back to Searching and look for other donors.
    LLRequests.updateStatus(request.requestId, S.SEARCHING);
    LLRequests.keepSearching(request.requestId);
    return { ok: true, message: "You declined this request. We will keep searching for other donors." };
  }

  /*
   * contactFor(viewer, requestId)
   * Gives the OTHER party's contact details, but only if a ContactShare exists
   * and the viewer is one of the two parties. Everyone else gets null.
   */
  function contactFor(viewer, requestId) {
    const share = getShare(requestId);
    if (!share) { return null; }
    let otherId = null;
    if (viewer.userId === share.requesterId) { otherId = share.donorId; }
    if (viewer.userId === share.donorId) { otherId = share.requesterId; }
    if (otherId === null) { return null; }
    const other = LLStorage.findById("users", otherId);
    if (!other) { return null; }
    return { name: other.name, phone: other.phone, email: other.email, sharedAt: share.sharedAt };
  }

  return {
    getResponse: getResponse,
    getShare: getShare,
    shareContacts: shareContacts,
    respond: respond,
    contactFor: contactFor
  };
})();
