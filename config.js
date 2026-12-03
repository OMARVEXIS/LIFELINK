/*
 * config.js
 * Fixed values used everywhere in LifeLink (blood groups, cities, statuses, rules).
 * Keeping them in one place means the rest of the code has no "magic" numbers.
 */
const LLConfig = {
  ROLES: {
    PATIENT: "Patient",
    STAFF: "HospitalStaff",
    DONOR: "Donor",
    ADMIN: "Admin"
  },

  BLOOD_GROUPS: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],

  // City coordinates (latitude, longitude). Used by MatchingService to find "nearby" donors.
  CITIES: {
    "Chiniot": { lat: 31.72, lng: 72.98 },
    "Faisalabad": { lat: 31.4504, lng: 73.135 },
    "Jhang": { lat: 31.2681, lng: 72.3181 },
    "Lahore": { lat: 31.5204, lng: 74.3587 },
    "Multan": { lat: 30.1575, lng: 71.5249 },
    "Islamabad": { lat: 33.6844, lng: 73.0479 }
  },

  URGENCY: ["Critical", "High", "Normal"],

  // The blood request states from the State Diagram (Figure 5).
  STATUS: {
    CREATED: "Created",
    SEARCHING: "Searching",
    NOTIFIED: "Donors Notified",
    ACCEPTED: "Donor Accepted",
    SHARED: "Contact Shared",
    CLOSED: "Closed",
    CANCELLED: "Cancelled"
  },

  DECISION: { ACCEPTED: "Accepted", DECLINED: "Declined" },

  HOSPITAL_STATUS: { PENDING: "Pending", VERIFIED: "Verified", REJECTED: "Rejected" },

  WAITING_DAYS: 90,     // days a donor must wait after a donation (FR-03)
  NEAR_KM: 25,          // normal search radius
  WIDE_KM: 150,         // widened search radius (FR-04)
  MIN_UNITS: 1,
  MAX_UNITS: 10,
  MIN_PASSWORD_LENGTH: 8
};
