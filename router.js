/*
 * router.js  (Presentation Tier - page navigation)
 * Pages are chosen by the part of the address after "#" (for example #/requests/3).
 * The view files register their pages, button actions and forms here.
 * This is why the HTML needs no inline onclick="" handlers.
 */
const LLRouter = (function () {
  const routes = [];
  const actions = {};   // data-action="name"  -> function(element)
  const forms = {};     // data-form="name"    -> function(formElement)
  const changes = {};   // data-change="name"  -> function(element)
  const inputs = {};    // data-input="name"   -> function(element)  (fires while typing)

  // roles: "public" (guests only), "any" (everyone), null (any logged in user) or a list of roles.
  function route(pattern, roles, render, title) {
    routes.push({ pattern: pattern, roles: roles, render: render, title: title });
  }
  function action(name, handler) { actions[name] = handler; }
  function form(name, handler) { forms[name] = handler; }
  function change(name, handler) { changes[name] = handler; }
  function input(name, handler) { inputs[name] = handler; }

  function currentPath() {
    return window.location.hash.replace(/^#/, "") || "/";
  }

  function go(path) {
    if (currentPath() === path) {
      resolve();
    } else {
      window.location.hash = "#" + path;
    }
  }

  // Draws the page for the current address.
  function resolve() {
    const path = currentPath();
    const user = LLAuth.currentUser();
    let match = null;
    let params = [];

    routes.forEach(function (r) {
      const found = path.match(r.pattern);
      if (!match && found) {
        match = r;
        params = found.slice(1);
      }
    });

    if (!match) {
      LLUI.render(LLUI.layout(user, LLUI.emptyState("Page not found", "The page you asked for does not exist.", user ? "#/dashboard" : "#/", user ? "Go to dashboard" : "Go home"), path));
      document.title = "Not found - LifeLink";
      return;
    }

    // Guests-only pages (login, register) send logged in users to their dashboard.
    if (match.roles === "public") {
      if (user) { go(user.getRole() === LLConfig.ROLES.ADMIN ? "/admin" : "/dashboard"); return; }
    } else if (match.roles !== "any") {
      // Protected pages need a login and the right role (FR-01).
      if (!user) {
        LLUI.toast("Please log in to continue.", "info");
        go("/login");
        return;
      }
      if (!LLAuth.hasRole(user, match.roles)) {
        LLUI.render(LLUI.layout(user, LLUI.emptyState("Access denied", "Your role is not allowed to open this page.", "#/dashboard", "Go to dashboard"), path));
        document.title = "Access denied - LifeLink";
        return;
      }
    }

    const result = match.render(params, user);
    if (result && result.redirect) {
      go(result.redirect);
      return;
    }
    LLUI.render(LLUI.layout(user, result, path));
    document.title = (match.title || "LifeLink") + " - LifeLink";
    window.scrollTo(0, 0);
    LLAnimations.afterRender();
  }

  // One listener per event type handles every button and form (event delegation).
  function start() {
    document.addEventListener("click", function (event) {
      const el = event.target.closest("[data-action]");
      if (el && actions[el.dataset.action]) {
        event.preventDefault();
        actions[el.dataset.action](el);
      }
    });

    document.addEventListener("submit", function (event) {
      const formEl = event.target.closest("[data-form]");
      if (formEl && forms[formEl.dataset.form]) {
        event.preventDefault();
        forms[formEl.dataset.form](formEl);
      }
    });

    document.addEventListener("change", function (event) {
      const el = event.target.closest("[data-change]");
      if (el && changes[el.dataset.change]) {
        changes[el.dataset.change](el);
      }
    });

    document.addEventListener("input", function (event) {
      const el = event.target.closest("[data-input]");
      if (el && inputs[el.dataset.input]) {
        inputs[el.dataset.input](el);
      }
    });

    window.addEventListener("hashchange", resolve);
    resolve();
  }

  return {
    route: route,
    action: action,
    form: form,
    change: change,
    input: input,
    go: go,
    refresh: resolve,
    currentPath: currentPath,
    start: start
  };
})();
