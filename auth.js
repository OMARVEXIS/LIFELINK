/*
 * auth.js  (Logic Tier - Authentication and Access, FR-01 / UC-01)
 * Register, log in, log out, and role checks.
 * Passwords are stored only as hashes (NFR-03).
 */
const LLAuth = (function () {

  // Simple demo hash (FNV-1a). A real server would use bcrypt or argon2.
  function hashPassword(password) {
    let hash = 2166136261;
    const salted = "lifelink-salt:" + password;
    for (let i = 0; i < salted.length; i++) {
      hash ^= salted.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16);
  }

  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const PHONE_PATTERN = /^03\d{9}$/; // Pakistani mobile number, e.g. 03001234567

  function isValidPhone(phone) {
    return PHONE_PATTERN.test(phone);
  }

  // ---------- Register ----------
  // Returns { ok, errors } where errors is { fieldName: "message" }.
  function register(form) {
    const R = LLConfig.ROLES;
    const errors = {};
    const name = (form.name || "").trim();
    const email = (form.email || "").trim().toLowerCase();
    const phone = (form.phone || "").trim();
    const password = form.password || "";
    const role = form.role;

    if (name.length < 2) { errors.name = "Enter your full name (at least 2 letters)."; }
    if (!EMAIL_PATTERN.test(email)) { errors.email = "Enter a valid email address."; }
    if (!isValidPhone(phone)) { errors.phone = "Enter a phone number like 03001234567."; }
    if (password.length < LLConfig.MIN_PASSWORD_LENGTH) {
      errors.password = "Password must be at least " + LLConfig.MIN_PASSWORD_LENGTH + " characters.";
    }
    if ([R.PATIENT, R.STAFF, R.DONOR].indexOf(role) === -1) {
      errors.role = "Choose how you will use LifeLink.";
    }

    const emailTaken = LLStorage.where("users", function (u) { return u.email === email; }).length > 0;
    if (!errors.email && emailTaken) { errors.email = "This email is already registered."; }
    const phoneTaken = LLStorage.where("users", function (u) { return u.phone === phone; }).length > 0;
    if (!errors.phone && phoneTaken) { errors.phone = "This phone number is already registered."; }

    // Role specific fields
    if (role === R.DONOR || role === R.PATIENT) {
      if (LLConfig.BLOOD_GROUPS.indexOf(form.bloodGroup) === -1) { errors.bloodGroup = "Choose a valid blood group."; }
      if (!LLConfig.CITIES[form.city]) { errors.city = "Choose your city."; }
    }
    if (role === R.STAFF) {
      if (!(form.hospitalName || "").trim()) { errors.hospitalName = "Enter the hospital name."; }
      if (!(form.hospitalAddress || "").trim()) { errors.hospitalAddress = "Enter the hospital address."; }
      if (!LLConfig.CITIES[form.city]) { errors.city = "Choose the hospital city."; }
      if (!(form.designation || "").trim()) { errors.designation = "Enter your designation."; }
    }

    if (Object.keys(errors).length > 0) {
      return { ok: false, errors: errors };
    }

    const record = {
      role: role,
      name: name,
      email: email,
      phone: phone,
      passwordHash: hashPassword(password),
      lastLogin: null,
      isBlocked: false,
      createdAt: new Date().toISOString()
    };

    if (role === R.DONOR) {
      record.bloodGroup = form.bloodGroup;
      record.city = form.city;
      record.lastDonationDate = null;
      record.isAvailable = true;
      record.notificationsEnabled = true;
    }
    if (role === R.PATIENT) {
      record.bloodGroup = form.bloodGroup;
      record.city = form.city;
    }
    if (role === R.STAFF) {
      // Hospital stays "Pending" until the admin verifies it.
      const hospital = LLStorage.add("hospitals", {
        name: form.hospitalName.trim(),
        address: form.hospitalAddress.trim(),
        city: form.city,
        status: LLConfig.HOSPITAL_STATUS.PENDING
      });
      record.hospitalId = hospital.hospitalId;
      record.designation = form.designation.trim();
      record.staffId = "ST-" + Date.now().toString().slice(-6);
    }

    const saved = LLStorage.add("users", record);
    LLStorage.setSession(saved.userId);
    LLStorage.update("users", saved.userId, { lastLogin: new Date().toISOString() });
    return { ok: true, user: saved };
  }

  // ---------- Log in ----------
  // "identifier" can be email or phone.
  function login(identifier, password) {
    const id = (identifier || "").trim().toLowerCase();
    if (!id || !password) {
      return { ok: false, message: "Enter your email or phone and your password." };
    }
    const found = LLStorage.where("users", function (u) {
      return u.email === id || u.phone === id;
    })[0];

    if (!found || found.passwordHash !== hashPassword(password)) {
      return { ok: false, message: "Wrong email/phone or password. Please try again." };
    }
    if (found.isBlocked) {
      return { ok: false, message: "This account is blocked. Please contact the LifeLink administrator." };
    }
    LLStorage.setSession(found.userId);
    LLStorage.update("users", found.userId, { lastLogin: new Date().toISOString() });
    return { ok: true, user: found };
  }

  function logout() {
    LLStorage.clearSession();
  }

  // The logged-in user as a class object (Donor, Patient ...), or null.
  function currentUser() {
    const session = LLStorage.getSession();
    if (!session) {
      return null;
    }
    const record = LLStorage.findById("users", session.userId);
    // A removed or blocked user loses the session.
    if (!record || record.isBlocked) {
      LLStorage.clearSession();
      return null;
    }
    return LLModels.fromRecord(record);
  }

  // Role check used by the router. allowedRoles = null means "any logged in user".
  function hasRole(user, allowedRoles) {
    if (!user) { return false; }
    if (!allowedRoles) { return true; }
    return allowedRoles.indexOf(user.getRole()) !== -1;
  }

  return {
    hashPassword: hashPassword,
    isValidPhone: isValidPhone,
    register: register,
    login: login,
    logout: logout,
    currentUser: currentUser,
    hasRole: hasRole
  };
})();
