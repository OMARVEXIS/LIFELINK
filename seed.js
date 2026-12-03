/*
 * seed.js
 * Puts demo data into localStorage the first time the site opens,
 * so the app is usable straight away (no backend needed).
 *
 * Demo logins (password in brackets):
 *   admin@lifelink.pk   (Admin@123)     patient@lifelink.pk (Patient@123)
 *   staff@cgh.pk        (Staff@123)     staff@alshifa.pk    (Staff@123, hospital pending)
 *   ali@lifelink.pk     (Donor@123)     and other donors below
 */
const LLSeed = (function () {

  function daysAgo(days) {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date.toISOString();
  }

  function run() {
    if (LLStorage.isSeeded()) {
      return;
    }
    const R = LLConfig.ROLES;
    const joined = daysAgo(60);

    // Hospitals
    const cgh = LLStorage.add("hospitals", {
      name: "Chiniot General Hospital", address: "Jhang Road", city: "Chiniot",
      status: LLConfig.HOSPITAL_STATUS.VERIFIED
    });
    const alshifa = LLStorage.add("hospitals", {
      name: "Al-Shifa Clinic", address: "Canal Road", city: "Faisalabad",
      status: LLConfig.HOSPITAL_STATUS.PENDING
    });

    // Admin, patient, hospital staff
    LLStorage.add("users", {
      role: R.ADMIN, name: "LifeLink Admin", email: "admin@lifelink.pk", phone: "03000000001",
      passwordHash: LLAuth.hashPassword("Admin@123"), lastLogin: null, isBlocked: false,
      adminLevel: 1, createdAt: joined
    });
    LLStorage.add("users", {
      role: R.PATIENT, name: "Hina Raza", email: "patient@lifelink.pk", phone: "03000000002",
      passwordHash: LLAuth.hashPassword("Patient@123"), lastLogin: null, isBlocked: false,
      bloodGroup: "A+", city: "Chiniot", createdAt: joined
    });
    LLStorage.add("users", {
      role: R.STAFF, name: "Dr. Bilal Ahmed", email: "staff@cgh.pk", phone: "03000000003",
      passwordHash: LLAuth.hashPassword("Staff@123"), lastLogin: null, isBlocked: false,
      staffId: "ST-0001", designation: "Blood Bank Officer", hospitalId: cgh.hospitalId, createdAt: joined
    });
    LLStorage.add("users", {
      role: R.STAFF, name: "Sara Iqbal", email: "staff@alshifa.pk", phone: "03000000004",
      passwordHash: LLAuth.hashPassword("Staff@123"), lastLogin: null, isBlocked: false,
      staffId: "ST-0002", designation: "Administrator", hospitalId: alshifa.hospitalId, createdAt: joined
    });

    // Donors: name, email, phone, blood group, city, available, days since last donation (null = never)
    const donors = [
      ["Ali Khan", "ali@lifelink.pk", "03001110001", "O-", "Chiniot", true, 200],
      ["Usman Tariq", "usman@lifelink.pk", "03001110002", "A+", "Chiniot", true, 30],
      ["Ayesha Noor", "ayesha@lifelink.pk", "03001110003", "B+", "Faisalabad", true, null],
      ["Hamza Sheikh", "hamza@lifelink.pk", "03001110004", "O+", "Chiniot", true, 150],
      ["Zainab Malik", "zainab@lifelink.pk", "03001110005", "AB+", "Lahore", true, 400],
      ["Bilal Hussain", "bilal@lifelink.pk", "03001110006", "A-", "Jhang", false, 120],
      ["Fatima Zahra", "fatima@lifelink.pk", "03001110007", "A+", "Chiniot", true, null],
      ["Saad Anwar", "saad@lifelink.pk", "03001110008", "A+", "Faisalabad", true, 95]
    ];

    donors.forEach(function (d) {
      const lastDonation = d[6] === null ? null : daysAgo(d[6]);
      const donor = LLStorage.add("users", {
        role: R.DONOR, name: d[0], email: d[1], phone: d[2],
        passwordHash: LLAuth.hashPassword("Donor@123"), lastLogin: null, isBlocked: false,
        bloodGroup: d[3], city: d[4], isAvailable: d[5], notificationsEnabled: true,
        lastDonationDate: lastDonation, createdAt: joined
      });
      if (lastDonation) {
        LLStorage.add("donations", {
          donorId: donor.userId, requestId: null, donatedAt: lastDonation,
          hospitalName: "Chiniot General Hospital"
        });
      }
    });

    LLStorage.markSeeded();
  }

  return { run: run };
})();
