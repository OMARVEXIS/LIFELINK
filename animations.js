/*
 * animations.js  (Presentation Tier - motion helpers)
 * The look of every animation lives in css/style.css.
 * This file only does what CSS cannot do alone:
 *   1. scroll reveal       - adds "is-visible" when an element scrolls into view
 *   2. count-up numbers    - data-count="25"
 *   3. live "x min ago"    - time tags refresh by themselves
 *   4. floating blood cells on the hero (canvas)
 *   5. pointer effects     - card spotlight, 3D tilt, button ripple
 *   6. scroll progress bar
 *   7. celebration         - blood drops when a donor accepts
 * Everything is calmer for people who prefer reduced motion.
 */
const LLAnimations = (function () {
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let observer = null;

  // ---------- 1. scroll reveal ----------
  function setupReveal() {
    const items = document.querySelectorAll(".reveal");
    if (observer) { observer.disconnect(); }
    if (reduce || !("IntersectionObserver" in window)) {
      items.forEach(function (item) { item.classList.add("is-visible"); });
      return;
    }
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach(function (item) { observer.observe(item); });
  }

  // ---------- 2. count-up numbers ----------
  function countUp() {
    document.querySelectorAll("[data-count]").forEach(function (element) {
      const target = Number(element.dataset.count);
      if (reduce || target === 0) {
        element.textContent = target;
        return;
      }
      const duration = 1200;
      const start = performance.now();
      function tick(now) {
        const progress = Math.min((now - start) / duration, 1);
        element.textContent = Math.round(target * (1 - Math.pow(1 - progress, 3)));
        if (progress < 1 && document.body.contains(element)) { requestAnimationFrame(tick); }
      }
      requestAnimationFrame(tick);
    });
  }

  // ---------- 3. live times ----------
  function updateTimes() {
    document.querySelectorAll("[data-since]").forEach(function (el) {
      el.textContent = LLUI.timeAgo(el.dataset.since);
    });
  }

  // ---------- 4. hero blood cells (canvas) ----------
  function startParticles() {
    const canvas = document.getElementById("hero-canvas");
    if (!canvas || reduce) { return; }
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    let width = 0;
    let height = 0;
    const cells = [];

    function resize() {
      const box = canvas.parentElement.getBoundingClientRect();
      width = box.width;
      height = box.height;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();

    const count = Math.max(14, Math.min(46, Math.floor(width / 26)));
    for (let i = 0; i < count; i++) {
      cells.push({
        x: Math.random() * width, y: Math.random() * height,
        r: 2 + Math.random() * 5, speed: 0.2 + Math.random() * 0.6,
        sway: Math.random() * Math.PI * 2, swaySpeed: 0.01 + Math.random() * 0.02,
        alpha: 0.15 + Math.random() * 0.45
      });
    }

    function frame() {
      if (!document.body.contains(canvas)) { return; }   // page changed: stop
      ctx.clearRect(0, 0, width, height);
      cells.forEach(function (c) {
        c.y -= c.speed;
        c.sway += c.swaySpeed;
        c.x += Math.sin(c.sway) * 0.4;
        if (c.y < -10) { c.y = height + 10; c.x = Math.random() * width; }
      });
      // faint lines between cells that are close together
      for (let i = 0; i < cells.length; i++) {
        for (let j = i + 1; j < cells.length; j++) {
          const dx = cells[i].x - cells[j].x;
          const dy = cells[i].y - cells[j].y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < 90) {
            ctx.strokeStyle = "rgba(255, 120, 120, " + (0.18 * (1 - distance / 90)).toFixed(3) + ")";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(cells[i].x, cells[i].y);
            ctx.lineTo(cells[j].x, cells[j].y);
            ctx.stroke();
          }
        }
      }
      cells.forEach(function (c) {
        ctx.fillStyle = "rgba(255, 110, 110, " + c.alpha.toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
      });
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    window.addEventListener("resize", resize);
  }

  // ---------- called after every page is drawn ----------
  function afterRender() {
    setupReveal();
    countUp();
    updateTimes();
    startParticles();
    if (typeof LLExtras !== "undefined") { LLExtras.afterRender(); }
  }

  // ---------- 5 + 6. global listeners (added once) ----------
  const GLOW_CARDS = ".feature-card, .stat, .how-card, .request-card, .stats-item, .explorer-card, .map-card, .chart-card, .badge-card";

  function init() {
    if (!reduce) {
      document.addEventListener("pointermove", function (event) {
        if (event.pointerType === "touch") { return; }
        const card = event.target.closest(GLOW_CARDS);
        if (card) {
          const box = card.getBoundingClientRect();
          card.style.setProperty("--mx", (event.clientX - box.left) + "px");
          card.style.setProperty("--my", (event.clientY - box.top) + "px");
        }
        const tilt = event.target.closest(".tilt");
        if (tilt) {
          const box = tilt.getBoundingClientRect();
          const px = (event.clientX - box.left) / box.width - 0.5;
          const py = (event.clientY - box.top) / box.height - 0.5;
          tilt.style.setProperty("--ry", (px * 16).toFixed(1) + "deg");
          tilt.style.setProperty("--rx", (-py * 16).toFixed(1) + "deg");
        }
      });
      document.addEventListener("pointerout", function (event) {
        const tilt = event.target.closest(".tilt");
        if (tilt && !tilt.contains(event.relatedTarget)) {
          tilt.style.setProperty("--rx", "0deg");
          tilt.style.setProperty("--ry", "0deg");
        }
      });
      // button ripple
      document.addEventListener("click", function (event) {
        const button = event.target.closest(".btn");
        if (!button) { return; }
        const box = button.getBoundingClientRect();
        const ripple = document.createElement("span");
        ripple.className = "ripple";
        ripple.style.setProperty("--x", (event.clientX - box.left) + "px");
        ripple.style.setProperty("--y", (event.clientY - box.top) + "px");
        button.appendChild(ripple);
        setTimeout(function () { ripple.remove(); }, 700);
      });
    }

    const bar = document.getElementById("scroll-progress");
    if (bar) {
      window.addEventListener("scroll", function () {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.setProperty("--p", max > 0 ? (window.scrollY / max).toFixed(3) : "0");
      }, { passive: true });
    }
    setInterval(updateTimes, 30000);
  }

  // ---------- 7. celebration ----------
  function celebrate(title, text) {
    if (reduce) { return; }
    const overlay = document.createElement("div");
    overlay.className = "celebrate";
    let drops = "";
    for (let i = 0; i < 18; i++) { drops += '<span class="celebrate-drop"></span>'; }
    overlay.innerHTML = drops +
      '<div class="celebrate-card"><svg class="celebrate-heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>' +
      "<h2>" + LLUI.escape(title) + "</h2><p>" + LLUI.escape(text) + "</p></div>";
    document.body.appendChild(overlay);
    setTimeout(function () { overlay.remove(); }, 3600);
  }

  return { init: init, afterRender: afterRender, celebrate: celebrate };
})();
