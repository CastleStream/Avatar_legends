import test from "node:test";
import assert from "node:assert/strict";
import { mod, blocked, gain } from "./core/rules.js";
import { steel, honed } from "./characters/neri/character.js";
test("Muuntimet ja Nuki", () => {
  assert.deepEqual(
    [mod(9), mod(-9), 6 + mod(-1), 6 + mod(2), 6 + mod(2, -2), 9 + mod(2, -1)],
    [4, -3, 5, 8, 6, 10],
  );
});
test("Teräsmieli ja Karaistu", () => {
  const s = { track: { position: -2 }, conditions: [] };
  assert(steel(s));
  s.conditions.push("marked");
  assert(steel(s));
  s.conditions.push("marked");
  assert(!steel(s));
  assert.equal(honed(s), 2);
  s.conditions[1] = "crossed";
  assert(steel(s));
  s.conditions = [];
  s.track.position = 0;
  assert(!steel(s));
});
test("Tekniikat", () => {
  for (const a of ["defend", "attack"]) {
    const f = { a, roll: { total: 8 }, used: [], extra: false };
    assert(!blocked(f, a, 9, "mastered"));
    assert(blocked(f, a, 10, "learned"));
    assert(!blocked(f, a, 10, "mastered"));
    assert(blocked(f, "evade", 10, "mastered"));
    f.roll.total = 10;
    assert(!blocked(f, a, 10, "learned"));
    f.used.push(9);
    assert(blocked(f, a, 9, "mastered"));
    assert(blocked(f, a, 10, "practiced"));
    assert(!blocked(f, a, 10, "mastered"));
  }
});
test("Kasvun ylijäämä", () => {
  const s = { growth: 3, pending: 0 };
  gain(s, 2);
  assert.deepEqual(s, { growth: 1, pending: 1 });
});
test("Lisätekniikat hudilla ja koko valinnan jälkeen", () => {
  const f = {
    a: "attack",
    roll: { total: 5 },
    used: [],
    extra: false,
    bonus: true,
  };
  assert.equal(blocked(f, "attack", 9, "mastered"), "");
  assert(blocked(f, "attack", 10, "learned"));
  assert(blocked(f, "attack", 10, "practiced"));
  f.used.push(9);
  assert(blocked(f, "attack", 3));
  f.extra = true;
  assert.equal(blocked(f, "attack", 3), "");
  f.exclusive = true;
  f.roll.total = 10;
  assert.equal(blocked(f, "attack", 3), "");
  f.used.push(3);
  assert.equal(blocked(f, "attack", 4), "");
  f.used.push(4);
  assert(blocked(f, "attack", 5));
});
