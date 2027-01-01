import base from "./data.js";
export const id = new URL(".", location.href).pathname
    .split("/")
    .filter(Boolean)
    .pop(),
  neri = id === "neri";
export function fresh() {
  return {
    ...structuredClone(base),
    schemaVersion: 1,
    characterId: id,
    revision: 0,
    savedAt: null,
    conditions: Array(5).fill("clear"),
    pending: 0,
    log: [],
    sessions: [],
    notes: {},
    draft: {},
    custom: [],
    favorites: [],
    status: {},
    done: [],
    archive: [],
    round: 1,
  };
}
const int = (x, l, h) => Number.isInteger(x) && x >= l && x <= h;
function updateTitle(s) {
  if (neri && s?.title === "Kuun jääpuikko") s.title = base.title;
}
export function validate(s) {
  const t = s.track;
  if (
    neri &&
    s.schemaVersion === 1 &&
    s.characterId === id &&
    Array.isArray(s.techniques)
  ) {
    const ice = s.techniques.find(
      (x) => x.originalName === "Ice Spear" || x.name === "Ice Spear",
    );
    if (ice) {
      ice.originalName = "Ice Spear";
      if (ice.name === "Ice Spear") ice.name = base.techniques[0].name;
      s.techniques = s.techniques.filter(
        (x) =>
          x === ice ||
          (x.originalName !== "Ice Spear" && x.name !== "Ice Spear"),
      );
    }
  }
  function shape(obj, template) {
    for (const [k, v] of Object.entries(template)) {
      if (v === null) continue;
      if (
        typeof obj[k] !== typeof v ||
        obj[k] === null ||
        Array.isArray(v) !== Array.isArray(obj[k])
      )
        throw Error("Tietorakenne");
      if (typeof v === "object") shape(obj[k], v);
    }
  }
  shape(s, fresh());
  if (
    s.characterId !== id ||
    s.schemaVersion !== 1 ||
    !int(s.revision, 0, 1e12) ||
    !int(s.pending, 0, 1e9) ||
    !int(s.fatigue, 0, 5) ||
    !int(s.growth, 0, 3) ||
    !int(t.maxRight, neri ? 0 : 3, 3) ||
    ![t.position, t.center].every((x) => int(x, -3, t.maxRight)) ||
    s.conditions.length !== 5 ||
    s.conditions.some((x) => !["clear", "marked", "crossed"].includes(x)) ||
    Object.values(s.stats).some((x) => !int(x, -99, 99)) ||
    s.techniques.some(
      (x) =>
        !["learned", "practiced", "mastered"].includes(x.level) ||
        !["attack", "defend", "evade"].includes(x.approach),
    ) ||
    s.sessions.some((x, i) => x.id !== i + 1 || !Array.isArray(x.answers)) ||
    (s.fight &&
      (!Array.isArray(s.fight.used) ||
        !["attack", "defend", "evade"].includes(s.fight.a))) ||
    (!neri && !int(s.plan.hold, 0, 2))
  )
    throw Error("Virheellinen tallenne");
  checkReferences(s);
  updateTitle(s);
  return s;
}
let db,
  revision = 0;
export async function openDB() {
  db = await new Promise((ok, no) => {
    const r = indexedDB.open("tiegu-" + id, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("game");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  const record = await new Promise((ok, no) => {
    const tx = db.transaction("game"),
      r = tx.objectStore("game").get("current");
    tx.oncomplete = () => ok(r.result);
    tx.onabort = () => no(tx.error);
  });
  if (record === undefined) return { s: fresh(), past: [], ends: [] };
  const original = structuredClone(record.s);
  revision = validate(record.s).revision;
  for (const snapshot of [...record.past, ...record.ends, record.restore])
    updateTitle(snapshot);
  if (JSON.stringify(record.s) !== JSON.stringify(original)) {
    record.restore ??= original;
    record.migrated = true;
  }
  return record;
}
export function write(record) {
  return new Promise((ok, no) => {
    const tx = db.transaction("game", "readwrite"),
      store = tx.objectStore("game"),
      read = store.get("current");
    let conflict = false;
    read.onsuccess = () => {
      if ((read.result?.s.revision ?? 0) !== revision) {
        conflict = true;
        tx.abort();
        return;
      }
      store.put(record, "current");
    };
    tx.oncomplete = () => {
      revision = record.s.revision;
      ok();
    };
    tx.onabort = () =>
      no(
        conflict
          ? "Toinen välilehti tallensi ensin. Vie kopio ja avaa sivu uudelleen."
          : "Kirjoitusvirhe",
      );
  });
}

function checkReferences(s) {
  const require = (ok) => {
    if (!ok) throw Error("Virheellinen viite");
  };
  const text = (x) => typeof x === "string";
  require(s.notes.roleplay === undefined || text(s.notes.roleplay));
  const unique = (a) => new Set(a).size === a.length;
  const list = (a, check) => Array.isArray(a) && a.every(check);
  require(Object.keys(s.stats).join() === Object.keys(base.stats).join());
  require(
    int(s.round, 1, 1e9) &&
      int(s.age, 0, 999) &&
      (!s.loss || [-1, 1].includes(s.loss)),
  );
  require(
    list(s.log, text) &&
      list(s.archive, text) &&
      list(s.favorites, text) &&
      list(s.custom, (x) => text(x.name) && text(x.text)),
  );
  require(
    s.techniques.every((x) => text(x.name)) &&
      s.techniques
        .slice(0, 2)
        .every(
          (x, i) =>
            x.name === base.techniques[i].name &&
            x.approach === base.techniques[i].approach,
        ),
  );
  require(
    s.sessions.every(
      (x, i) =>
        int(x.earned, 0, 1e9) &&
        (!x.closed || x.answers.length === 4) &&
        (x.closed || i === s.sessions.length - 1),
    ),
  );
  require(
    Object.entries(s.status).every(
      ([i, x]) =>
        int(+i, 0, 7) &&
        int(x.from, 1, s.round + 1) &&
        (!x.end || x.end === x.from),
    ),
  );
  require(
    !s.reward ||
      (neri && int(s.reward.left, 1, 2) && Number.isInteger(s.reward.total)),
  );
  if (neri) {
    require(!s.gift || int(s.gift, 1, s.track.maxRight));
    require(
      unique(s.connectionGifts.map((x) => x.level)) &&
        s.connectionGifts.every(
          (x) =>
            int(x.level, 1, s.track.maxRight) && text(x.name) && text(x.friend),
        ),
    );
    require(
      s.techniques.filter((x) => x.originalName === "Ice Spear").length === 1,
    );
  }
  require(
    !s.rolls ||
      list(
        s.rolls,
        (x) =>
          text(x.line) &&
          text(x.result) &&
          int(x.session, 1, s.sessions.length),
      ),
  );
  require(
    !s.savedAt || (text(s.savedAt) && Number.isFinite(Date.parse(s.savedAt))),
  );
  for (const k of ["raw", "against", "situation", "override", "target"])
    require(s.draft[k] == null || Number.isInteger(s.draft[k]));
  const f = s.fight;
  if (f)
    require(
      list(f.effects, text) &&
        typeof f.extra === "boolean" &&
        text(f.roll.line) &&
        Number.isInteger(f.roll.total) &&
        unique(f.used) &&
        f.used.every((i) => int(i, 0, s.techniques.length + 8)),
    );
  for (const [k, v] of Object.entries(s.draft)) {
    if (
      [
        "ice",
        "baseMove",
        "side",
        "strike",
        "type",
        "away",
        "principle",
        "from",
        "duration",
        "lured",
        "loss",
        "cross",
        "nuki",
      ].includes(k)
    )
      require(int(v, 0, 6));
    else require(["number", "string", "boolean"].includes(typeof v));
  }
}
