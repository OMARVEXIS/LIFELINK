/*
 * views-public.js  (Presentation Tier)
 * Pages for visitors: Home, Log in, Register   (UC-01 Register / Log In)
 */
const LLViewsPublic = (function () {
  const E = LLUI.escape;
  const R = LLConfig.ROLES;

  // ---------- Home page pieces ----------

  // The animated blood drop, with a wave of "blood" moving inside it.
  const HERO_DROP =
    '<svg class="hero-drop" viewBox="0 0 200 260" aria-hidden="true">' +
    "<defs>" +
    '<clipPath id="dropClip"><path d="M100 8C100 8 18 108 18 168a82 82 0 0 0 164 0C182 108 100 8 100 8z"/></clipPath>' +
    '<linearGradient id="bloodGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF5A5F"/><stop offset="1" stop-color="#9B0F1E"/></linearGradient>' +
    "</defs>" +
    '<path class="drop-glass" d="M100 8C100 8 18 108 18 168a82 82 0 0 0 164 0C182 108 100 8 100 8z"/>' +
    '<g clip-path="url(#dropClip)"><g class="wave-rise">' +
    '<path class="wave-back" d="M0 110Q25 92 50 110T100 110T150 110T200 110T250 110T300 110T350 110T400 110V300H0Z"/>' +
    '<path class="wave-front" d="M0 118Q25 100 50 118T100 118T150 118T200 118T250 118T300 118T350 118T400 118V300H0Z"/>' +
    "</g></g>" +
    '<path class="drop-shine" d="M52 150a52 52 0 0 0 20 44"/>' +
    '<path class="drop-cross" d="M100 148v44M78 170h44"/>' +
    '<path class="drop-outline" d="M100 8C100 8 18 108 18 168a82 82 0 0 0 164 0C182 108 100 8 100 8z"/>' +
    "</svg>";

  function heroScene() {
    return '<div class="hero-scene tilt" aria-hidden="true">' +
      '<span class="pulse-ring pulse-ring--1"></span><span class="pulse-ring pulse-ring--2"></span><span class="pulse-ring pulse-ring--3"></span>' +
      '<span class="cell cell--1"></span><span class="cell cell--2"></span><span class="cell cell--3"></span><span class="cell cell--4"></span>' +
      HERO_DROP +
      '<div class="float-chip float-chip--1">' + LLUI.icon("check") + "<span>Match found</span></div>" +
      '<div class="float-chip float-chip--2">' + LLUI.icon("bell") + "<span>Donor alerted</span></div>" +
      '<div class="float-chip float-chip--3">' + LLUI.icon("heart") + "<span>Contact shared</span></div></div>";
  }

  function statsBand() {
    const users = LLStorage.getAll("users");
    const donors = users.filter(function (u) { return u.role === R.DONOR; }).length;
    const hospitals = LLStorage.getAll("hospitals").filter(function (h) { return h.status === LLConfig.HOSPITAL_STATUS.VERIFIED; }).length;
    const requests = LLStorage.getAll("requests").length;
    const items = [
      [donors, "Registered donors", "users"],
      [hospitals, "Verified hospitals", "hospital"],
      [requests, "Urgent requests posted", "pulse"],
      [LLConfig.BLOOD_GROUPS.length, "Blood groups matched", "drop"]
    ];
    let html = '<section class="stats-band reveal">';
    items.forEach(function (item) {
      html += '<div class="stats-item"><span class="stats-icon">' + LLUI.icon(item[2]) + '</span><span class="stats-number" data-count="' + item[0] + '">0</span><span class="stats-label">' + E(item[1]) + "</span></div>";
    });
    return html + "</section>";
  }

  // ----- blood group compatibility explorer -----
  function compatibilityBoard(group) {
    let giveTo = "";
    let receiveFrom = "";
    LLConfig.BLOOD_GROUPS.forEach(function (other) {
      giveTo += '<span class="mini-chip' + (LLMatching.checkCompatibility(group, other) ? " is-on" : "") + '">' + E(other) + "</span>";
      receiveFrom += '<span class="mini-chip' + (LLMatching.checkCompatibility(other, group) ? " is-on" : "") + '">' + E(other) + "</span>";
    });
    return '<div class="compat-col"><h3>' + E(group) + " can give to</h3><div class=\"chip-row\">" + giveTo + "</div></div>" +
      '<div class="compat-col"><h3>' + E(group) + " can receive from</h3><div class=\"chip-row\">" + receiveFrom + "</div></div>";
  }

  function explorer() {
    let picker = "";
    LLConfig.BLOOD_GROUPS.forEach(function (group) {
      picker += '<button type="button" class="group-chip' + (group === "A+" ? " is-selected" : "") + '" data-action="pick-group" data-group="' + group + '">' + group + "</button>";
    });
    return '<section class="section explorer reveal"><div class="section-title"><p class="eyebrow">Blood group guide</p><h2>Who can donate to whom?</h2>' +
      "<p>Pick a blood group. This is the same rule LifeLink uses when it matches donors.</p></div>" +
      '<div class="explorer-card"><div class="group-picker" role="group" aria-label="Choose a blood group">' + picker + "</div>" +
      '<div class="compat-board" id="compat-board" aria-live="polite">' + compatibilityBoard("A+") + "</div></div></section>";
  }

  function pickGroup(button) {
    document.querySelectorAll(".group-chip").forEach(function (chip) {
      chip.classList.toggle("is-selected", chip === button);
    });
    const board = document.getElementById("compat-board");
    board.innerHTML = compatibilityBoard(button.dataset.group);
    board.classList.remove("is-updated");
    void board.offsetWidth;            // restart the little pop animation
    board.classList.add("is-updated");
  }

  function features() {
    const list = [
      ["pin", "Smart matching", "Donors are matched by blood group compatibility and distance, nearest first."],
      ["bell", "Instant alerts", "Matched donors get an SMS / push alert the moment a request is posted."],
      ["lock", "Privacy first", "Phone numbers stay hidden until a donor accepts. Nobody else ever sees them."],
      ["clock", "Availability and eligibility", "Only donors who are available and past the 90 day waiting period are contacted."],
      ["hospital", "Verified hospitals", "An administrator verifies every hospital before it can post requests."],
      ["pulse", "Live tracking", "Follow a request from Created to Closed with a live status and radar view."]
    ];
    let html = '<section class="section"><div class="section-title reveal"><p class="eyebrow">Features</p><h2>Built for emergencies</h2></div><div class="feature-grid">';
    list.forEach(function (item, index) {
      html += '<article class="feature-card reveal delay-' + (index % 3 + 1) + '"><span class="feature-icon">' + LLUI.icon(item[0]) + "</span><h3>" + E(item[1]) + "</h3><p>" + E(item[2]) + "</p></article>";
    });
    return html + "</div></section>";
  }

  function howItWorks() {
    const steps = [
      ["Post a request", "Enter blood group, units, urgency and location."],
      ["We match donors", "Only available, eligible donors with a compatible group nearby."],
      ["Donors are alerted", "SMS / push alerts reach matched donors straight away."],
      ["Contact is shared", "When a donor accepts, both sides see each other's contact details."]
    ];
    let html = '<section class="section"><div class="section-title reveal"><p class="eyebrow">How it works</p><h2>From request to donor in four steps</h2></div><ol class="how-grid">';
    steps.forEach(function (step, index) {
      html += '<li class="how-card reveal delay-' + (index + 1) + '"><span class="how-num">' + (index + 1) + "</span><h3>" + E(step[0]) + "</h3><p>" + E(step[1]) + "</p></li>";
    });
    return html + "</ol></section>";
  }

  // ---------- more Home sections ----------
  function marquee() {
    let row = "";
    for (let round = 0; round < 2; round++) {
      LLConfig.BLOOD_GROUPS.forEach(function (group) {
        row += '<span class="marquee-item"><span class="marquee-drop">' + LLUI.icon("drop") + "</span>" + group + "</span>";
      });
    }
    return '<div class="marquee" aria-hidden="true"><div class="marquee-track">' + row + row + "</div></div>";
  }

  function coverage() {
    const donors = LLCharts.donorsByCity();
    const hospitals = LLCharts.hospitalsByCity();
    let list = "";
    Object.keys(LLConfig.CITIES).forEach(function (city) {
      const donorCount = donors[city] || 0;
      const hospitalCount = hospitals[city] || 0;
      list += "<li><span>" + E(city) + "</span><strong>" + donorCount + (donorCount === 1 ? " donor" : " donors") +
        (hospitalCount ? " &middot; " + hospitalCount + (hospitalCount === 1 ? " hospital" : " hospitals") : "") + "</strong></li>";
    });
    return '<section class="section"><div class="section-title reveal"><p class="eyebrow">Live coverage</p><h2>Donors across the region</h2>' +
      "<p>Real numbers from this site. Bigger pulsing circles mean more registered donors.</p></div>" +
      '<div class="coverage reveal"><div class="map-card">' + LLCharts.map({ donors: donors, hospitals: hospitals }) +
      '<div class="map-legend"><span><i class="legend-dot legend-dot--donor"></i>Donors</span><span><i class="legend-dot legend-dot--hospital"></i>Verified hospital</span></div></div>' +
      '<ul class="city-list">' + list + "</ul></div></section>";
  }

  const FAQ = [
    ["Who can donate through LifeLink?", "Any registered donor who is marked Available and whose " + LLConfig.WAITING_DAYS + " day waiting period after the last donation is over, and whose blood group is compatible with the request."],
    ["How is my privacy protected?", "Your phone number stays hidden. It is shared only with the requester of a request you accepted, and theirs is shared with you. Nobody else sees it."],
    ["What if no donor is nearby?", "LifeLink first searches close to the request. If nobody is found it widens the search area automatically, and tells the requester if no donor can be reached."],
    ["Is LifeLink a replacement for the hospital blood bank?", "No. LifeLink helps you reach willing donors faster. Medical screening and the donation itself always happen at the hospital."],
    ["Why must hospitals be verified?", "An administrator verifies every hospital before its staff can post requests, which keeps the platform trustworthy for donors."]
  ];

  function faq() {
    let html = '<section class="section"><div class="section-title reveal"><p class="eyebrow">FAQ</p><h2>Questions people ask</h2></div><div class="faq">';
    FAQ.forEach(function (item, index) {
      html += '<details class="faq-item reveal delay-' + (index % 3 + 1) + '"><summary>' + E(item[0]) + '<span class="faq-plus" aria-hidden="true"></span></summary><div class="faq-body"><p>' + E(item[1]) + "</p></div></details>";
    });
    return html + "</div></section>";
  }

  // ---------- Home ----------
  function home(params, user) {
    const cta = user
      ? '<a class="btn btn--light btn--large" href="#' + (user.getRole() === R.ADMIN ? "/admin" : "/dashboard") + '">Go to my dashboard</a>'
      : '<a class="btn btn--light btn--large" href="#/register">Register now</a>' +
        '<a class="btn btn--ghost btn--large" href="#/login">Log in</a>';

    return '<section class="hero2"><canvas class="hero-canvas" id="hero-canvas" aria-hidden="true"></canvas>' + LLUI.ecg("ecg--hero") +
      '<div class="hero2-copy"><p class="eyebrow eyebrow--light"><span class="live-dot"></span>Urgent blood donor matching</p>' +
      "<h1>Find willing blood donors <span class=\"rotator\" data-words=\"near you|in minutes|in any city|when it matters\">near you</span>, fast.</h1>" +
      '<p class="hero-text">Post an urgent blood request and LifeLink alerts available donors with a compatible blood group. Contact details are shared only after a donor accepts.</p>' +
      '<div class="hero-actions">' + cta + "</div>" +
      '<ul class="hero-points"><li>' + LLUI.icon("check") + "Matched by blood group and distance</li><li>" + LLUI.icon("check") + "Alerts sent in seconds</li><li>" + LLUI.icon("check") + "Private until a donor accepts</li></ul></div>" +
      heroScene() + "</section>" +
      statsBand() + marquee() + howItWorks() + explorer() + coverage() + features() + LLExtras.eligibility() + LLExtras.quotes() + faq() +
      '<section class="cta-band reveal">' + LLUI.ecg("ecg--cta") + "<h2>One request can save a life.</h2><p>Join LifeLink as a donor, a patient or a hospital.</p>" +
      '<a class="btn btn--light btn--large" href="#' + (user ? "/dashboard" : "/register") + '">' + (user ? "Open dashboard" : "Get started") + "</a></section>";
  }

  // ---------- Auth pages (shared look) ----------
  function authArt(title, text) {
    return '<aside class="auth-art" aria-hidden="true"><span class="pulse-ring pulse-ring--1"></span><span class="pulse-ring pulse-ring--2"></span>' +
      '<svg class="auth-drop" viewBox="0 0 24 24"><path d="M12 2C12 2 5 10 5 15a7 7 0 0 0 14 0c0-5-7-13-7-13z"/><path class="auth-drop-cross" d="M12 12v6M9 15h6"/></svg>' +
      "<h2>" + E(title) + "</h2><p>" + E(text) + "</p>" + LLUI.ecg("ecg--auth") + "</aside>";
  }

  // ---------- Log in ----------
  const DEMO_ACCOUNTS = [
    ["Patient", "patient@lifelink.pk", "Patient@123"],
    ["Hospital staff (verified)", "staff@cgh.pk", "Staff@123"],
    ["Hospital staff (pending)", "staff@alshifa.pk", "Staff@123"],
    ["Donor (O-, Chiniot)", "ali@lifelink.pk", "Donor@123"],
    ["Admin", "admin@lifelink.pk", "Admin@123"]
  ];

  function login() {
    let demo = "";
    DEMO_ACCOUNTS.forEach(function (account) {
      demo += '<li><button type="button" class="demo-button" data-action="fill-demo" data-email="' + E(account[1]) +
        '" data-password="' + E(account[2]) + '"><strong>' + E(account[0]) + "</strong><span>" + E(account[1]) + "</span></button></li>";
    });

    return '<div class="auth-shell">' + authArt("Welcome back", "Every minute counts. Log in to post a request or help someone nearby.") +
      '<div class="auth-main"><section class="card auth-card"><h1>Log in</h1>' +
      '<p class="muted">Use your email or phone number.</p>' +
      '<form data-form="login" novalidate>' +
      '<p class="form-error" data-error-for="form"></p>' +
      LLUI.textField({ name: "identifier", label: "Email or phone", autocomplete: "username", placeholder: "you@example.com" }) +
      LLUI.textField({ name: "password", label: "Password", type: "password", autocomplete: "current-password" }) +
      '<button class="btn btn--primary btn--block btn--large" type="submit">Log in</button></form>' +
      '<p class="auth-switch">New to LifeLink? <a href="#/register">Create an account</a></p></section>' +
      '<section class="card demo-card"><h2>Demo accounts</h2><p class="muted">Tap one to fill the form.</p><ul class="demo-list">' + demo + "</ul></section></div></div>";
  }

  function submitLogin(form) {
    const data = LLUI.formData(form);
    const result = LLAuth.login(data.identifier, data.password);
    if (!result.ok) {
      LLUI.showErrors(form, { form: result.message });
      return;
    }
    LLUI.toast("Welcome back, " + result.user.name + ".", "success");
    LLRouter.go(result.user.role === R.ADMIN ? "/admin" : "/dashboard");
  }

  function fillDemo(button) {
    const form = document.querySelector('[data-form="login"]');
    form.elements.identifier.value = button.dataset.email;
    form.elements.password.value = button.dataset.password;
    form.elements.password.focus();
  }

  // ---------- Register ----------
  function register() {
    const roleOptions = [
      { value: R.PATIENT, label: "Patient / family member" },
      { value: R.STAFF, label: "Hospital staff" },
      { value: R.DONOR, label: "Blood donor" }
    ];
    return '<div class="auth-shell">' + authArt("Be someone's hero", "Register in a minute. Donors choose when they are available and stay in control of their details.") +
      '<div class="auth-main"><section class="card auth-card"><h1>Create your account</h1>' +
      '<form data-form="register" novalidate>' +
      LLUI.selectField({ name: "role", label: "I am a", options: roleOptions, value: R.PATIENT, change: "register-role" }) +
      '<div class="form-grid">' +
      LLUI.textField({ name: "name", label: "Full name", autocomplete: "name" }) +
      LLUI.textField({ name: "email", label: "Email", type: "email", autocomplete: "email" }) +
      LLUI.textField({ name: "phone", label: "Phone number", type: "tel", placeholder: "03001234567", autocomplete: "tel" }) +
      LLUI.textField({ name: "password", label: "Password", type: "password", autocomplete: "new-password", hint: "At least " + LLConfig.MIN_PASSWORD_LENGTH + " characters.", input: "password-strength",
        after: '<div class="strength" id="strength" data-level="0"><span></span><span></span><span></span><span></span><em>Enter a password</em></div>' }) +
      LLUI.selectField({ name: "city", label: "City", options: Object.keys(LLConfig.CITIES), placeholder: "Select city" }) +
      '<div data-roles="Patient Donor">' +
      LLUI.selectField({ name: "bloodGroup", label: "Blood group", options: LLConfig.BLOOD_GROUPS, placeholder: "Select blood group" }) +
      "</div></div>" +
      '<div class="hidden" data-roles="HospitalStaff"><div class="form-grid">' +
      LLUI.textField({ name: "hospitalName", label: "Hospital name" }) +
      LLUI.textField({ name: "hospitalAddress", label: "Hospital address" }) +
      LLUI.textField({ name: "designation", label: "Your designation" }) +
      '</div><p class="field-hint">Your hospital must be verified by the admin before you can create requests.</p></div>' +
      '<button class="btn btn--primary btn--block btn--large" type="submit">Register</button></form>' +
      '<p class="auth-switch">Already registered? <a href="#/login">Log in</a></p></section></div></div>';
  }

  // Shows only the fields that belong to the chosen role.
  function showRoleFields(select) {
    const form = select.form;
    form.querySelectorAll("[data-roles]").forEach(function (box) {
      const allowed = box.dataset.roles.split(" ");
      box.classList.toggle("hidden", allowed.indexOf(select.value) === -1);
    });
  }

  function submitRegister(form) {
    const result = LLAuth.register(LLUI.formData(form));
    if (!result.ok) {
      LLUI.showErrors(form, result.errors);
      return;
    }
    LLUI.toast("Account created. Welcome to LifeLink!", "success");
    if (result.user.role === R.STAFF) {
      LLUI.toast("Your hospital is pending admin verification.", "info");
    }
    LLRouter.go("/dashboard");
  }

  // Password strength meter (0 to 4 bars).
  function checkStrength(input) {
    const value = input.value;
    let score = 0;
    if (value.length >= LLConfig.MIN_PASSWORD_LENGTH) { score++; }
    if (/[A-Z]/.test(value) && /[a-z]/.test(value)) { score++; }
    if (/\d/.test(value)) { score++; }
    if (/[^A-Za-z0-9]/.test(value) || value.length >= 12) { score++; }
    if (!value) { score = 0; }
    const meter = document.getElementById("strength");
    if (!meter) { return; }
    meter.dataset.level = score;
    meter.querySelector("em").textContent = ["Enter a password", "Weak", "Fair", "Good", "Strong"][score];
  }

  function logout() {
    LLAuth.logout();
    LLUI.toast("You have been logged out.", "info");
    LLRouter.go("/");
  }

  function toggleNav() {
    document.getElementById("site-header").classList.toggle("nav-open");
  }

  // ---------- register pages and actions ----------
  LLRouter.route(/^\/$/, "any", home, "Home");
  LLRouter.route(/^\/login$/, "public", login, "Log in");
  LLRouter.route(/^\/register$/, "public", register, "Register");
  LLRouter.form("login", submitLogin);
  LLRouter.form("register", submitRegister);
  LLRouter.change("register-role", showRoleFields);
  LLRouter.input("password-strength", checkStrength);
  LLRouter.action("fill-demo", fillDemo);
  LLRouter.action("pick-group", pickGroup);
  LLRouter.action("logout", logout);
  LLRouter.action("toggle-nav", toggleNav);

  return {};
})();
