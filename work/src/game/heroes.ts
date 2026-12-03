import { parseHeroTier } from "./tier.ts";

export { aggregateUserStats, resolvePowerStats, validUserRating } from "./user-stats.ts";
export { hasGoldenTier, parseHeroTier } from "./tier.ts";

export type CatalogMode = "marvel" | "dc" | "both";

export function isCatalogMode(value: unknown): value is CatalogMode {
  return value === "marvel" || value === "dc" || value === "both";
}

export const CATALOG_INFO: Record<CatalogMode, { label: string; url: string }> = {
  marvel: { label: "Marvel", url: "https://www.superherodb.com/marvel-comics/70-1/" },
  dc: { label: "DC", url: "https://www.superherodb.com/dc-comics/70-2/" },
  both: { label: "Marvel + DC", url: "https://www.superherodb.com/" },
};

export type RoleId =
  | "captain"
  | "genius"
  | "tank"
  | "support"
  | "berserk"
  | "tactician";

export interface RoleDef {
  id: RoleId;
  title: string;
  hint: string;
}

export const ROLES: RoleDef[] = [
  { id: "captain", title: "Капитан", hint: "ум + бой + скорость" },
  { id: "genius", title: "Гений", hint: "ум" },
  { id: "tank", title: "Танк", hint: "прочность" },
  { id: "support", title: "Саппорт", hint: "скорость + сила дара" },
  { id: "berserk", title: "Берсерк", hint: "мощь + бой" },
  { id: "tactician", title: "Тактик", hint: "ум + бой" },
];

export interface Hero {
  id: string;
  name: string;
  text: string;
  image: string;
  int: number;
  str: number;
  spd: number;
  dur: number;
  pow: number;
  com: number;
  /** SuperHeroDB Power Stats tier; optional for legacy/custom rosters. */
  tier?: number;
}

/** No fictional fallback characters: the catalog must come from the approved source. */
export const HERO_SOURCE = "/roster.json";

let roster: Hero[] = [];
let byId = new Map<string, Hero>();

export function getHeroes(): Hero[] {
  return roster;
}

export function heroById(id: string | null | undefined): Hero | null {
  if (!id) return null;
  return byId.get(id) ?? null;
}

function safeImage(value: string): boolean {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function stat(value: unknown): number | null {
  const number = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  if (!Number.isFinite(number) || number < 1 || number > 100) return null;
  return number;
}

export function parseHeroRoster(data: unknown): Hero[] | null {
  if (!data || typeof data !== "object") return null;
  const rows = (data as { heroes?: unknown }).heroes;
  if (!Array.isArray(rows)) return null;
  const next: Hero[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const record = row as Record<string, unknown>;
    const id = typeof record.id === "string" ? record.id.trim().slice(0, 40) : "";
    const name = typeof record.name === "string" ? record.name.trim().slice(0, 40) : "";
    const image = typeof record.image === "string" ? record.image.trim() : "";
    const text = typeof record.text === "string" ? record.text.trim().slice(0, 180) : "";
    if (!/^[a-z0-9-]+$/i.test(id) || !name || !safeImage(image)) continue;
    const int = stat(record.int);
    const str = stat(record.str);
    const spd = stat(record.spd);
    const dur = stat(record.dur);
    const pow = stat(record.pow);
    const com = stat(record.com);
    // Never invent a neutral stat: incomplete profiles are excluded.
    if ([int, str, spd, dur, pow, com].some((value) => value === null)) continue;
    next.push({
      id, name, text, image,
      int: int!, str: str!, spd: spd!, dur: dur!, pow: pow!, com: com!,
      tier: parseHeroTier(record.tier ?? record.Tier),
    });
  }
  return next.length >= 4 ? next : null;
}

export async function loadHeroSource(): Promise<void> {
  // The runtime starts with an empty roster. Only a validated approved catalog
  // can populate the draft; no legacy/fictitious fallback is allowed.
  roster = [];
  byId = new Map();
  try {
    const response = await fetch(HERO_SOURCE, { cache: "no-store" });
    if (!response.ok) return;
    const parsed = parseHeroRoster(await response.json());
    if (!parsed) return;
    roster = parsed;
    byId = new Map(parsed.map((hero) => [hero.id, hero]));
  } catch {
    // The entry screen explains that the approved catalog is not available.
  }
}

export function hasHeroCatalog(): boolean {
  return roster.length >= 4;
}

export function roleScore(hero: Hero, role: RoleId): number {
  switch (role) {
    case "captain":
      return hero.int + hero.com + hero.spd;
    case "genius":
      return hero.int;
    case "tank":
      return hero.dur;
    case "support":
      return hero.spd + hero.pow;
    case "berserk":
      return hero.str + hero.com;
    case "tactician":
      return hero.int + hero.com;
  }
}
