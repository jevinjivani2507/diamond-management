import type { Receive } from "@/lib/store";

export const PURITIES = [
  "IF",
  "VVS1",
  "VVS2",
  "VS1",
  "VS2",
  "SI1",
  "SI2",
  "I1",
  "I2",
] as const;

export const KNOWN_COLORS = [
  "D",
  "E",
  "F",
  "G",
  "H",
  "I",
  "J",
  "K",
  "L",
  "M",
  "YELLOW",
  "BROWN",
  "DARK BROWN",
] as const;

export const LABS = ["IGI", "GIA"] as const;

export interface ReceiveFilterState {
  search: string;
  shapes: string[];
  purities: string[];
  colors: string[];
  labs: string[];
  minWeight: string;
  maxWeight: string;
}

export const EMPTY_RECEIVE_FILTERS: ReceiveFilterState = {
  search: "",
  shapes: [],
  purities: [],
  colors: [],
  labs: [],
  minWeight: "",
  maxWeight: "",
};

export interface ReceiveFilterOptions {
  shapes: string[];
  purities: string[];
  colors: string[];
  labs: string[];
}

/** Sort values by a known order first, then alphabetically for anything else. */
function sortByKnownOrder(values: Set<string>, order: readonly string[]) {
  const rank = new Map(order.map((v, i) => [v, i]));
  return Array.from(values).sort((a, b) => {
    const ra = rank.get(a);
    const rb = rank.get(b);
    if (ra !== undefined && rb !== undefined) return ra - rb;
    if (ra !== undefined) return -1;
    if (rb !== undefined) return 1;
    return a.localeCompare(b);
  });
}

export function getReceiveFilterOptions(receives: Receive[]): ReceiveFilterOptions {
  const shapes = new Set<string>();
  const purities = new Set<string>();
  const colors = new Set<string>();
  const labs = new Set<string>();

  for (const r of receives) {
    if (r.shape) shapes.add(r.shape);
    if (r.purity) purities.add(r.purity);
    if (r.color) colors.add(r.color);
    if (r.lab) labs.add(r.lab);
  }

  return {
    shapes: Array.from(shapes).sort((a, b) => a.localeCompare(b)),
    purities: sortByKnownOrder(purities, PURITIES),
    colors: sortByKnownOrder(colors, KNOWN_COLORS),
    labs: sortByKnownOrder(labs, LABS),
  };
}

/**
 * @param getKapaanNo lookup used by the text search, which matches kapaan number only
 */
export function applyReceiveFilters(
  receives: Receive[],
  f: ReceiveFilterState,
  getKapaanNo?: (kapaanId: string) => string | undefined
): Receive[] {
  const query = f.search.trim().toLowerCase();
  const min = f.minWeight === "" ? null : Number(f.minWeight);
  const max = f.maxWeight === "" ? null : Number(f.maxWeight);
  const shapes = f.shapes.length ? new Set(f.shapes) : null;
  const purities = f.purities.length ? new Set(f.purities) : null;
  const colors = f.colors.length ? new Set(f.colors) : null;
  const labs = f.labs.length ? new Set(f.labs) : null;

  return receives.filter((r) => {
    if (shapes && !shapes.has(r.shape)) return false;
    if (purities && !purities.has(r.purity)) return false;
    if (colors && !colors.has(r.color)) return false;
    if (labs && !labs.has(r.lab)) return false;
    const w = r.weight || 0;
    if (min !== null && !Number.isNaN(min) && w < min) return false;
    if (max !== null && !Number.isNaN(max) && w > max) return false;
    if (query) {
      const kapaanNo = getKapaanNo?.(r.kapaanId)?.toLowerCase() ?? "";
      if (!kapaanNo.includes(query)) return false;
    }
    return true;
  });
}

export function countActiveReceiveFilters(f: ReceiveFilterState): number {
  return (
    (f.search.trim() ? 1 : 0) +
    f.shapes.length +
    f.purities.length +
    f.colors.length +
    f.labs.length +
    (f.minWeight !== "" || f.maxWeight !== "" ? 1 : 0)
  );
}
