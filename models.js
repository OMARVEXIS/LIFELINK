/*
 * models.js  (Logic Tier - Domain classes)
 * These classes follow the Class Diagram (Figure 4):
 *   User  <-  Donor, Patient, HospitalStaff, Admin
 *   BloodRequest, Hospital, DonorResponse, ContactShare, Notification
 * Stored records are plain objects; LLModels.fromRecord() turns them into class objects.
 */

// ---------- User (abstract) ----------
class User {
  constructor(record) {
    Object.assign(this, record); // userId, name, email, phone, passwordHash, lastLogin ...
  }

  // updateProfile(): saves new details for this user.
  updateProfile(changes) {
    return LLStorage.update("users", this.userId, changes);
  }

  // getRole(): each subclass answers with its own role name.
  getRole() {
    throw new Error("getRole() must be written in the subclass");
  }
}

// ---------- Donor ----------
class Donor extends User {
  getRole() {
    return LLConfig.ROLES.DONOR;
  }

  // setAvailability(status): Available / Unavailable.
  setAvailability(isAvailable) {
    return this.updateProfile({ isAvailable: isAvailable });
  }

  // Date from which the donor may donate again (last donation + waiting period).
  getNextEligibleDate() {
    if (!this.lastDonationDate) {
      return null;
    }
    const next = new Date(this.lastDonationDate);
    next.setDate(next.getDate() + LLConfig.WAITING_DAYS);
    return next;
  }

  // isEligible(): true when the waiting period after the last donation is over.
  isEligible() {
    const nextDate = this.getNextEligibleDate();
    return nextDate === null || nextDate <= new Date();
  }

  acceptRequest(requestId) {
    return LLResponses.respond(this, requestId, LLConfig.DECISION.ACCEPTED);
  }

  declineRequest(requestId) {
    return LLResponses.respond(this, requestId, LLConfig.DECISION.DECLINED);
  }
}

// ---------- Patient ----------
class Patient extends User {
  getRole() {
    return LLConfig.ROLES.PATIENT;
  }

  createRequest(formData) {
    return LLRequests.createRequest(this, formData);
  }

  cancelRequest(requestId) {
    return LLRequests.cancelRequest(this, requestId);
  }

  closeRequest(requestId) {
    return LLRequests.closeRequest(this, requestId);
  }
}

// ---------- HospitalStaff ----------
class HospitalStaff extends User {
  getRole() {
    return LLConfig.ROLES.STAFF;
  }

  getHospital() {
    return LLStorage.findById("hospitals", this.hospitalId);
  }

  // FR-01: staff may create requests only after the admin verified their hospital.
  canCreateRequests() {
    const hospital = this.getHospital();
    return hospital !== null && hospital.status === LLConfig.HOSPITAL_STATUS.VERIFIED;
  }

  createRequest(formData) {
    return LLRequests.createRequest(this, formData);
  }

  cancelRequest(requestId) {
    return LLRequests.cancelRequest(this, requestId);
  }

  closeRequest(requestId) {
    return LLRequests.closeRequest(this, requestId);
  }
}

// ---------- Admin ----------
class Admin extends User {
  getRole() {
    return LLConfig.ROLES.ADMIN;
  }

  verifyHospital(hospitalId, approve) {
    return LLAdmin.reviewHospital(this, hospitalId, approve);
  }

  blockUser(userId) {
    return LLAdmin.setBlocked(this, userId, true);
  }
}

// ---------- BloodRequest ----------
class BloodRequest {
  constructor(record) {
    Object.assign(this, record);
  }

  // Open = still being offered to donors.
  isOpen() {
    return this.status === LLConfig.STATUS.SEARCHING || this.status === LLConfig.STATUS.NOTIFIED;
  }

  // The state diagram allows cancel before a donor accepts.
  canCancel() {
    const S = LLConfig.STATUS;
    return [S.CREATED, S.SEARCHING, S.NOTIFIED].indexOf(this.status) !== -1;
  }

  // Close = blood received, only after contact was shared.
  canClose() {
    return this.status === LLConfig.STATUS.SHARED;
  }

  isFinished() {
    return this.status === LLConfig.STATUS.CLOSED || this.status === LLConfig.STATUS.CANCELLED;
  }
}

// ---------- Hospital ----------
class Hospital {
  constructor(record) {
    Object.assign(this, record);
  }

  getContactInfo() {
    return this.name + ", " + this.address + ", " + this.city;
  }

  isVerified() {
    return this.status === LLConfig.HOSPITAL_STATUS.VERIFIED;
  }
}

// ---------- DonorResponse ----------
class DonorResponse {
  constructor(record) {
    Object.assign(this, record);
  }

  isAccepted() {
    return this.decision === LLConfig.DECISION.ACCEPTED;
  }
}

// ---------- Factory: record -> class object ----------
const LLModels = {
  fromRecord: function (record) {
    if (!record) {
      return null;
    }
    const R = LLConfig.ROLES;
    if (record.role === R.DONOR) { return new Donor(record); }
    if (record.role === R.PATIENT) { return new Patient(record); }
    if (record.role === R.STAFF) { return new HospitalStaff(record); }
    if (record.role === R.ADMIN) { return new Admin(record); }
    return new User(record);
  },
  request: function (record) { return record ? new BloodRequest(record) : null; },
  hospital: function (record) { return record ? new Hospital(record) : null; },
  response: function (record) { return record ? new DonorResponse(record) : null; }
};
