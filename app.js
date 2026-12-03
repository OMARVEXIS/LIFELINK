/*
 * app.js
 * Starts LifeLink: loads demo data, adds the role-based dashboard, starts the router.
 * This file must be loaded last.
 */
(function () {
  // "/dashboard" shows a different page for each role.
  LLRouter.route(/^\/dashboard$/, null, function (params, user) {
    const role = user.getRole();
    if (role === LLConfig.ROLES.ADMIN) {
      return { redirect: "/admin" };
    }
    if (role === LLConfig.ROLES.DONOR) {
      return LLViewsDonor.dashboard(user);
    }
    return LLViewsRequester.dashboard(user);
  }, "Dashboard");

  LLSeed.run();
  LLShell.init();
  LLAnimations.init(); LLExtras.init();
  LLRouter.start();
})();
