/*
 * notification.js  (Logic Tier - Notification Service)
 * Simulates the external SMS / push service (the 4th actor in the Use Case Diagram).
 * No real SMS is sent. The "sms service down" switch on the Admin page lets us
 * demonstrate NFR-10 (failure handled gracefully).
 */
const LLNotifications = (function () {

  // Builds the short alert text for a request (UC-06 step 1).
  function buildMessage(request, hospital) {
    return "URGENT: " + request.bloodGroup + " blood needed (" + request.unitsNeeded +
      (request.unitsNeeded === 1 ? " unit" : " units") + ") at " +
      (hospital ? hospital.name : "a hospital") + ", " + request.city +
      ". Urgency: " + request.urgency + ". Open LifeLink to respond.";
  }

  // Pretends to send one SMS/push. Returns true when "delivered".
  function deliver(donor) {
    if (LLStorage.getSettings().smsServiceDown) {
      return false;                       // whole service is down
    }
    if (donor.notificationsEnabled === false) {
      return false;                       // this donor cannot be reached
    }
    return true;
  }

  /*
   * sendToDonors(request, donors)
   * UC-06: sends an alert to every matched donor and records each one.
   * Returns { sent, failed, serviceDown }.
   */
  function sendToDonors(request, donors) {
    const hospital = LLStorage.findById("hospitals", request.hospitalId);
    const message = buildMessage(request, hospital);
    let sent = 0;
    let failed = 0;

    donors.forEach(function (donor) {
      const delivered = deliver(donor);
      LLStorage.add("notifications", {
        donorId: donor.userId,
        requestId: request.requestId,
        message: message,
        sentAt: new Date().toISOString(),
        isRead: false,
        delivered: delivered
      });
      if (delivered) {
        sent++;
      } else {
        failed++;     // a donor who cannot be reached must not stop the others
      }
    });

    return { sent: sent, failed: failed, serviceDown: LLStorage.getSettings().smsServiceDown };
  }

  // Alerts a donor can see (only delivered ones), newest first.
  function listForDonor(donorId) {
    return LLStorage.where("notifications", function (n) {
      return n.donorId === donorId && n.delivered;
    }).reverse();
  }

  function countUnread(donorId) {
    return listForDonor(donorId).filter(function (n) { return !n.isRead; }).length;
  }

  // markRead(): called when the donor opens the alert.
  function markReadForRequest(donorId, requestId) {
    LLStorage.where("notifications", function (n) {
      return n.donorId === donorId && n.requestId === requestId && !n.isRead;
    }).forEach(function (n) {
      LLStorage.update("notifications", n.notifId, { isRead: true });
    });
  }

  // Did this donor get a delivered alert for this request?
  function wasNotified(donorId, requestId) {
    return LLStorage.where("notifications", function (n) {
      return n.donorId === donorId && n.requestId === requestId && n.delivered;
    }).length > 0;
  }

  // Ids of donors who already received an alert (so nobody is alerted twice).
  // Donors whose alert failed are NOT listed, so a later retry can reach them.
  function alreadyAlertedIds(requestId) {
    return LLStorage.where("notifications", function (n) {
      return n.requestId === requestId && n.delivered;
    }).map(function (n) { return n.donorId; });
  }

  return {
    sendToDonors: sendToDonors,
    listForDonor: listForDonor,
    countUnread: countUnread,
    markReadForRequest: markReadForRequest,
    wasNotified: wasNotified,
    alreadyAlertedIds: alreadyAlertedIds
  };
})();
