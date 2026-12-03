import test from "node:test";
import assert from "node:assert/strict";
import { hasGoldenTier, parseHeroTier } from "./tier.ts";

test("parseHeroTier accepts numeric values and plus labels", () => {
  assert.equal(parseHeroTier(8), 8);
  assert.equal(parseHeroTier("7+"), 7);
  assert.equal(parseHeroTier(" 9 "), 9);
  assert.equal(parseHeroTier("Tier 7"), undefined);
  assert.equal(parseHeroTier(null), undefined);
});

test("golden draft treatment starts at tier 7", () => {
  assert.equal(hasGoldenTier(6.9), false);
  assert.equal(hasGoldenTier(7), true);
  assert.equal(hasGoldenTier(8), true);
  assert.equal(hasGoldenTier(undefined), false);
});

import { parseHeroRoster } from "./heroes.ts";

const completeHero = (id: string) => ({
  id, name: `Hero ${id}`, image: `https://example.com/${id}.jpg`,
  int: 10, str: 20, spd: 30, dur: 40, pow: 50, com: 60, tier: "7+",
});

test("roster parser rejects missing stats instead of inventing defaults", () => {
  const invalid = completeHero("invalid") as Record<string, unknown>;
  delete invalid.int;
  assert.equal(parseHeroRoster({ heroes: [invalid, completeHero("b"), completeHero("c"), completeHero("d")] }), null);
});

test("roster parser preserves valid profiles and fractional median stats", () => {
  const first = completeHero("first");
  const second = { ...completeHero("second"), int: 37.5 };
  const parsed = parseHeroRoster({ heroes: [first, second, completeHero("third"), completeHero("fourth")] });
  assert.ok(parsed);
  assert.equal(parsed[1]?.int, 37.5);
  assert.equal(parsed[0]?.tier, 7);
});
