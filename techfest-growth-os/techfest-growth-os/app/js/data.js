/* ===========================================================================
   data.js — persistence layer for Techfest Growth OS
   ---------------------------------------------------------------------------
   Uses the Claude Artifact `db` capability when available (shared, persists
   across refresh and across sessions for the owner). If `db` cannot be
   reached (capability not granted, offline, etc.) it falls back to the
   browser's localStorage so the demo still works and nothing crashes —
   but that fallback is PER BROWSER ONLY and is clearly flagged in the UI.
   =========================================================================== */

const Store = (() => {
  let db = null;
  let dbReady = false;
  let mode = "connecting"; // "db" | "local" | "connecting"

  const LOCAL_KEY = "techfest_growth_os_v2";

  function readLocal() {
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore */ }
    return null;
  }
  function writeLocal(data) {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(data)); } catch (e) { /* ignore */ }
  }

  let localCache = { campaigns: {}, tasks: {}, targets: {} };

  async function init() {
    try {
      if (window.claude && typeof window.claude.use === "function") {
        const resolved = await Promise.race([
          window.claude.use("db"),
          new Promise((resolve) => setTimeout(() => resolve(undefined), 4000))
        ]);
        if (resolved) {
          db = resolved;
          mode = "db";
          dbReady = true;
          return;
        }
      }
    } catch (e) {
      console.warn("db capability unavailable, falling back to localStorage", e);
    }
    mode = "local";
    const existing = readLocal();
    if (existing) localCache = existing;
    dbReady = true;
  }

  async function seedIfEmpty(seedCampaigns, seedTasks, seedTargets) {
    if (mode === "db") {
      const existingCampaigns = await db.collection("campaigns").get().catch(() => []);
      if (!existingCampaigns || existingCampaigns.length === 0) {
        for (const c of seedCampaigns) await db.doc("campaigns/" + c.id).set(c);
        for (const t of seedTasks) await db.doc("tasks/" + t.id).set(t);
        await db.doc("targets/targets_v1").set(seedTargets);
      }
    } else {
      if (Object.keys(localCache.campaigns).length === 0) {
        seedCampaigns.forEach(c => localCache.campaigns[c.id] = c);
        seedTasks.forEach(t => localCache.tasks[t.id] = t);
        localCache.targets["targets_v1"] = seedTargets;
        writeLocal(localCache);
      }
    }
  }

  async function resetToSeed(seedCampaigns, seedTasks, seedTargets) {
    if (mode === "db") {
      const existingCampaigns = await db.collection("campaigns").get().catch(() => []);
      const existingTasks = await db.collection("tasks").get().catch(() => []);
      for (const c of existingCampaigns) await db.doc("campaigns/" + c.id).delete().catch(()=>{});
      for (const t of existingTasks) await db.doc("tasks/" + t.id).delete().catch(()=>{});
      for (const c of seedCampaigns) await db.doc("campaigns/" + c.id).set(c);
      for (const t of seedTasks) await db.doc("tasks/" + t.id).set(t);
      await db.doc("targets/targets_v1").set(seedTargets);
    } else {
      localCache = { campaigns: {}, tasks: {}, targets: {} };
      seedCampaigns.forEach(c => localCache.campaigns[c.id] = c);
      seedTasks.forEach(t => localCache.tasks[t.id] = t);
      localCache.targets["targets_v1"] = seedTargets;
      writeLocal(localCache);
    }
  }

  async function listCampaigns() {
    if (mode === "db") return await db.collection("campaigns").get();
    return Object.values(localCache.campaigns);
  }
  async function listTasks() {
    if (mode === "db") return await db.collection("tasks").get();
    return Object.values(localCache.tasks);
  }
  async function getTargets() {
    if (mode === "db") return await db.doc("targets/targets_v1").get();
    return localCache.targets["targets_v1"];
  }
  async function setTargets(obj) {
    if (mode === "db") return await db.doc("targets/targets_v1").set(obj);
    localCache.targets["targets_v1"] = obj; writeLocal(localCache);
  }
  async function saveCampaign(c) {
    if (mode === "db") return await db.doc("campaigns/" + c.id).set(c);
    localCache.campaigns[c.id] = c; writeLocal(localCache);
  }
  async function deleteCampaign(id) {
    if (mode === "db") return await db.doc("campaigns/" + id).delete();
    delete localCache.campaigns[id]; writeLocal(localCache);
  }
  async function saveTask(t) {
    if (mode === "db") return await db.doc("tasks/" + t.id).set(t);
    localCache.tasks[t.id] = t; writeLocal(localCache);
  }
  async function deleteTask(id) {
    if (mode === "db") return await db.doc("tasks/" + id).delete();
    delete localCache.tasks[id]; writeLocal(localCache);
  }

  return {
    init, seedIfEmpty, resetToSeed,
    listCampaigns, listTasks, getTargets, setTargets,
    saveCampaign, deleteCampaign, saveTask, deleteTask,
    getMode: () => mode,
  };
})();
