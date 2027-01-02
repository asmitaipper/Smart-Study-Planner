(function (global) {
  "use strict";

  const KEY = "recallgrid_state_v2";
  const LEGACY_KEY = "smart_study_tasks";
  const LEGACY_DISMISSED = "recallgrid_legacy_dismissed";

  function load() {
    try {
      const raw = global.localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.subjects) && Array.isArray(parsed.blocks)) {
          return normalize(parsed);
        }
      }
    } catch {
      // fall back to seed
    }
    const seed = global.RGRID.data.createSeedState();
    save(seed);
    return seed;
  }

  function normalize(obj) {
    const fallback = global.RGRID.data.createSeedState();
    return {
      version: 2,
      subjects: obj.subjects && obj.subjects.length ? obj.subjects : fallback.subjects,
      recallTopics: Array.isArray(obj.recallTopics) ? obj.recallTopics : [],
      blocks: Array.isArray(obj.blocks) ? obj.blocks : []
    };
  }

  function save(doc) {
    global.localStorage.setItem(KEY, JSON.stringify(doc));
  }

  function detectLegacy() {
    if (global.localStorage.getItem(LEGACY_DISMISSED) === "1") return [];
    try {
      const raw = global.localStorage.getItem(LEGACY_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter((t) => t && t.topic) : [];
    } catch {
      return [];
    }
  }

  function dismissLegacy() {
    global.localStorage.setItem(LEGACY_DISMISSED, "1");
  }

  function download(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  global.RGRID = global.RGRID || {};
  global.RGRID.store = {
    load,
    save,
    normalize,
    detectLegacy,
    dismissLegacy,
    download
  };
})(typeof window !== "undefined" ? window : globalThis);
