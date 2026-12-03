/*
 * extras.js  (Presentation Tier)
 * Extra "pro" features: rotating hero words, testimonials, eligibility check,
 * request countdown, back-to-top button, shortcuts help, CSV export.
 */
const LLExtras = (function () {
  let rotateTimer = null;
  let quoteTimer = null;
  let countTimer = null;

  // ---------- rotating words in the hero ----------
  function startRotator() {
    clearInterval(rotateTimer);
    const el = document.querySelector(".rotator");
    if (!el) { return; }
    const words = el.dataset.words.split("|");
    let index = 0;
    rotateTimer = setInterval(function () {
      index = (index + 1) % words.length;
      el.classList.add("rotator--out");
      setTimeout(function () {
        el.textContent = words[index];
        el.classList.remove("rotator--out");
      }, 350);
    }, 2400);
  }

  // ---------- testimonials ----------
  const QUOTES = [
    { text: "My father needed O- blood at night. Within minutes two donors had answered.", name: "Hina R.", role: "Patient family" },
    { text: "Verified hospital requests mean I only get alerts that are real and close to me.", name: "Ali K.", role: "Donor, Faisalabad" },
    { text: "We stopped calling around. LifeLink alerts the right donors and keeps us updated.", name: "Dr. Saima", role: "Hospital staff" }
  ];

  function quotes() {
    let slides = "";
    let dots = "";
    QUOTES.forEach(function (q, i) {
      slides += '<figure class="quote' + (i === 0 ? " is-active" : "") + '"><blockquote>' + LLUI.escape(q.text) + "</blockquote><figcaption><strong>" +
        LLUI.escape(q.name) + "</strong><span>" + LLUI.escape(q.role) + "</span></figcaption></figure>";
      dots += '<button type="button" class="quote-dot' + (i === 0 ? " is-active" : "") + '" data-action="show-quote" data-index="' + i + '" aria-label="Story ' + (i + 1) + '"></button>';
    });
    return '<section class="section"><div class="section-title reveal"><p class="eyebrow">Stories</p><h2>Why people trust LifeLink</h2></div>' +
      '<div class="quotes card reveal">' + slides + '<div class="quote-dots">' + dots + "</div></div></section>";
  }

  function showQuote(index) {
    document.querySelectorAll(".quote").forEach(function (q, i) { q.classList.toggle("is-active", i === index); });
    document.querySelectorAll(".quote-dot").forEach(function (d, i) { d.classList.toggle("is-active", i === index); });
  }

  function startQuotes() {
    clearInterval(quoteTimer);
    if (!document.querySelector(".quotes")) { return; }
    let index = 0;
    quoteTimer = setInterval(function () {
      index = (index + 1) % QUOTES.length;
      showQuote(index);
    }, 5000);
  }

  // ---------- eligibility check ----------
  const QUESTIONS = [
    "I am between 18 and 60 years old",
    "I weigh at least 50 kg",
    "I feel healthy today (no fever or infection)",
    "I have not donated blood in the last 90 days",
    "I have not had a tattoo or surgery in the last 6 months"
  ];

  function eligibility() {
    let boxes = "";
    QUESTIONS.forEach(function (q, i) {
      boxes += '<label class="check-row"><input type="checkbox" data-change="eligibility" id="elig-' + i + '"><span>' + LLUI.escape(q) + "</span></label>";
    });
    return '<section class="section"><div class="section-title reveal"><p class="eyebrow">Quick check</p><h2>Can I donate today?</h2></div>' +
      '<div class="card elig reveal"><div class="elig-list">' + boxes + '</div><div class="elig-result" id="elig-result" aria-live="polite">' +
      '<div class="elig-ring"><span id="elig-count">0</span>/' + QUESTIONS.length + '</div><p id="elig-text">Tick each statement that is true for you.</p></div></div></section>';
  }

  function checkEligibility() {
    const yes = document.querySelectorAll(".elig-list input:checked").length;
    document.getElementById("elig-count").textContent = yes;
    const box = document.getElementById("elig-result");
    const text = document.getElementById("elig-text");
    box.classList.toggle("elig-result--ok", yes === QUESTIONS.length);
    text.textContent = yes === QUESTIONS.length
      ? "Great news, you can probably donate. Register as a donor to get alerts."
      : "Keep ticking. You must be able to tick all five to donate.";
  }

  // ---------- request countdown ----------
  const HOURS = { Critical: 2, High: 6, Normal: 24 };

  function countdown(request) {
    if (!LLModels.request(request).isOpen()) { return ""; }
    const deadline = new Date(request.createdAt).getTime() + (HOURS[request.urgency] || 24) * 3600000;
    return '<section class="card sla" data-deadline="' + deadline + '"><div class="sla-icon">' + LLUI.icon("clock") + '</div><div><h3>Target time to find a donor</h3>' +
      '<p class="sla-time" data-sla-time>--:--:--</p></div><div class="sla-bar"><span data-sla-bar></span></div></section>';
  }

  function startCountdown() {
    clearInterval(countTimer);
    const el = document.querySelector(".sla");
    if (!el) { return; }
    const deadline = Number(el.dataset.deadline);
    const total = deadline - Date.now();
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    function tick() {
      const left = deadline - Date.now();
      const out = el.querySelector("[data-sla-time]");
      if (left <= 0) {
        out.textContent = "Over target time";
        el.classList.add("sla--late");
        el.querySelector("[data-sla-bar]").style.setProperty("--fill", "0");
        return;
      }
      const s = Math.floor(left / 1000);
      out.textContent = pad(Math.floor(s / 3600)) + ":" + pad(Math.floor(s % 3600 / 60)) + ":" + pad(s % 60);
      el.querySelector("[data-sla-bar]").style.setProperty("--fill", Math.max(0, left / total).toFixed(3));
    }
    tick();
    countTimer = setInterval(tick, 1000);
  }

  // ---------- back to top + shortcuts ----------
  function addBackToTop() {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "to-top";
    btn.setAttribute("aria-label", "Back to top");
    btn.innerHTML = LLUI.icon("bolt");
    btn.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
    document.body.appendChild(btn);
    window.addEventListener("scroll", function () {
      btn.classList.toggle("to-top--show", window.scrollY > 700);
    }, { passive: true });
  }

  function showShortcuts() {
    if (document.getElementById("shortcuts")) { return; }
    const el = document.createElement("div");
    el.id = "shortcuts";
    el.className = "shortcuts";
    el.innerHTML = '<div class="shortcuts-card card"><h2>Keyboard shortcuts</h2><ul>' +
      "<li><kbd>Ctrl</kbd> + <kbd>K</kbd><span>Open quick search</span></li>" +
      "<li><kbd>?</kbd><span>Show this help</span></li>" +
      "<li><kbd>Esc</kbd><span>Close windows</span></li></ul>" +
      '<button type="button" class="btn btn--primary" data-action="close-shortcuts">Got it</button></div>';
    document.body.appendChild(el);
  }

  function closeShortcuts() {
    const el = document.getElementById("shortcuts");
    if (el) { el.remove(); }
  }

  // ---------- CSV export (admin) ----------
  function exportCsv() {
    let csv = "Name,Email,Role,Blocked\n";
    LLAdmin.listUsers().forEach(function (u) {
      csv += [u.name, u.email, u.role, u.isBlocked ? "yes" : "no"].map(function (v) {
        return '"' + String(v).replace(/"/g, '""') + '"';
      }).join(",") + "\n";
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = "lifelink-users.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    LLUI.toast("Users exported as CSV.", "success");
  }

  function afterRender() {
    startRotator();
    startQuotes();
    startCountdown();
    const app = document.getElementById("app");
    app.classList.remove("page-in");
    void app.offsetWidth;
    app.classList.add("page-in");
  }

  function init() {
    addBackToTop();
    document.addEventListener("keydown", function (event) {
      const tag = (event.target.tagName || "").toLowerCase();
      if (event.key === "?" && tag !== "input" && tag !== "textarea" && tag !== "select") { showShortcuts(); }
      if (event.key === "Escape") { closeShortcuts(); }
    });
  }

  LLRouter.action("show-quote", function (b) { showQuote(Number(b.dataset.index)); });
  LLRouter.action("close-shortcuts", closeShortcuts);
  LLRouter.action("export-csv", exportCsv);
  LLRouter.change("eligibility", checkEligibility);

  return { quotes: quotes, eligibility: eligibility, countdown: countdown, afterRender: afterRender, init: init };
})();
