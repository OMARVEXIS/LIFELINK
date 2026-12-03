/*
 * storage.js  (Data Tier)
 * All reading and writing of browser localStorage happens here.
 * No other file touches localStorage directly.
 */
const LLStorage = (function () {
  const PREFIX = "lifelink_";

  // Each collection and the name of its id field (same names as the Class Diagram).
  const COLLECTIONS = {
    users: "userId",
    hospitals: "hospitalId",
    requests: "requestId",
    responses: "responseId",
    notifications: "notifId",
    contactShares: "shareId",
    donations: "donationId"
  };

  function readKey(key, fallback) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback; // broken or blocked storage: act as if empty
    }
  }

  function writeKey(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch (error) {
      console.error("LifeLink could not save data:", error);
    }
  }

  // ----- collections (lists of records) -----
  function getAll(name) {
    return readKey(name, []);
  }

  function saveAll(name, list) {
    writeKey(name, list);
  }

  // Gives the next free id for a collection (1, 2, 3, ...).
  function nextId(name) {
    const counters = readKey("counters", {});
    counters[name] = (counters[name] || 0) + 1;
    writeKey("counters", counters);
    return counters[name];
  }

  function add(name, record) {
    const list = getAll(name);
    record[COLLECTIONS[name]] = nextId(name);
    list.push(record);
    saveAll(name, list);
    return record;
  }

  function findById(name, id) {
    const idField = COLLECTIONS[name];
    return getAll(name).find(function (record) {
      return record[idField] === Number(id);
    }) || null;
  }

  function where(name, testFunction) {
    return getAll(name).filter(testFunction);
  }

  // Merges "changes" into the record with this id and returns the updated record.
  function update(name, id, changes) {
    const idField = COLLECTIONS[name];
    const list = getAll(name);
    const index = list.findIndex(function (record) {
      return record[idField] === Number(id);
    });
    if (index === -1) {
      return null;
    }
    list[index] = Object.assign({}, list[index], changes);
    saveAll(name, list);
    return list[index];
  }

  function remove(name, id) {
    const idField = COLLECTIONS[name];
    const list = getAll(name).filter(function (record) {
      return record[idField] !== Number(id);
    });
    saveAll(name, list);
  }

  // ----- session (who is logged in) -----
  function getSession() {
    return readKey("session", null);
  }

  function setSession(userId) {
    writeKey("session", { userId: userId });
  }

  function clearSession() {
    try {
      localStorage.removeItem(PREFIX + "session");
    } catch (error) {
      /* nothing to clear */
    }
  }

  // ----- settings (demo switches such as "simulate SMS failure") -----
  function getSettings() {
    return readKey("settings", { smsServiceDown: false });
  }

  function saveSettings(settings) {
    writeKey("settings", settings);
  }

  // ----- theme (light / dark) -----
  function getTheme() {
    const saved = readKey("theme", null);
    if (saved === "dark" || saved === "light") { return saved; }
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function setTheme(theme) {
    writeKey("theme", theme);
  }

  // ----- reset (used by tests and the "reset demo data" button) -----
  function resetAll() {
    Object.keys(COLLECTIONS).concat(["counters", "session", "settings", "seeded"]).forEach(function (key) {
      try {
        localStorage.removeItem(PREFIX + key);
      } catch (error) {
        /* ignore */
      }
    });
  }

  function isSeeded() {
    return readKey("seeded", false) === true;
  }

  function markSeeded() {
    writeKey("seeded", true);
  }

  return {
    getAll: getAll,
    saveAll: saveAll,
    add: add,
    findById: findById,
    where: where,
    update: update,
    remove: remove,
    getSession: getSession,
    setSession: setSession,
    clearSession: clearSession,
    getSettings: getSettings,
    saveSettings: saveSettings,
    getTheme: getTheme,
    setTheme: setTheme,
    resetAll: resetAll,
    isSeeded: isSeeded,
    markSeeded: markSeeded
  };
})();
