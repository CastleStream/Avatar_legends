import base, { id } from "./data.js";
import * as character from "./character.js";
export { id };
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

function migrate(s) {
  if (s?.schemaVersion === 1 && s.characterId === id)
    character.migrate?.(s, base);
}
export function validate(s) {
  migrate(s);
  const t = s.track;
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
    !int(t.maxRight, base.track.maxRight, 3) ||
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
        !["attack", "defend", "evade"].includes(s.fight.a)))
  )
    throw Error("Virheellinen tallenne");
  checkReferences(s);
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
    migrate(snapshot);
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
    s.techniques.every(
      (x) => text(x.name) && (x.text === undefined || text(x.text)),
    ) &&
      s.techniques
        .slice(0, base.techniques.length)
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
  character.validateSave?.(s, { require, int, unique, text, list });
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
  for (const k of ["raw", "situation", "override", "target"])
    require(s.draft[k] == null || Number.isInteger(s.draft[k]));
  const f = s.fight;
  if (f)
    require(
      list(f.effects, text) &&
        typeof f.extra === "boolean" &&
        (f.bonus === undefined || typeof f.bonus === "boolean") &&
        (f.specialCount === undefined ||
          int(f.specialCount, 0, f.used.length)) &&
        text(f.roll.line) &&
        Number.isInteger(f.roll.total) &&
        unique(f.used) &&
        f.used.every((i) => int(i, 0, s.techniques.length + 8)),
    );
  for (const [k, v] of Object.entries(s.draft)) {
    if (
      [
        "baseMove",
        "side",
        "strike",
        "type",
        "away",
        "principle",
        "from",
        "duration",
        "loss",
      ].includes(k)
    )
      require(int(v, 0, 6));
    else require(["number", "string", "boolean"].includes(typeof v));
  }
}
