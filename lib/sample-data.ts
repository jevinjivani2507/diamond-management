import type { Kapaan, Person, Receive } from "@/lib/store";

// Dev-only sample data generator. Deterministic so every load looks the same.

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SHAPES = ["Round", "Oval", "Princess", "Emerald", "Pear", "Marquise", "Cushion", "Heart", "Asscher", "Radiant"];
const PURITIES = ["IF", "VVS1", "VVS2", "VS1", "VS2", "SI1", "SI2", "I1"];
const COLORS = ["D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "YELLOW", "BROWN", "DARK BROWN", "FANCY PINK"];
const LABS = ["IGI", "GIA"];
const NAMES = [
  "Ramesh Patel",
  "Suresh Shah",
  "Mahesh Desai",
  "Kalpesh Mehta",
  "Jignesh Vora",
  "Hitesh Bhatt",
  "Nilesh Joshi",
  "Paresh Trivedi",
];

export function generateSampleData(): {
  persons: Person[];
  kapaans: Kapaan[];
  receives: Receive[];
} {
  const rand = mulberry32(42);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
  const between = (min: number, max: number) => min + rand() * (max - min);
  const round2 = (n: number) => Math.round(n * 100) / 100;

  const persons: Person[] = NAMES.map((name, i) => ({
    id: `seed-p${i + 1}`,
    name,
    phone: `98${String(10000000 + i * 1234567).slice(0, 8)}`,
  }));

  const kapaans: Kapaan[] = [];
  const receives: Receive[] = [];
  const start = new Date();
  start.setMonth(start.getMonth() - 8);

  for (let i = 0; i < 60; i++) {
    const d = new Date(start);
    // Spread across ~8 months, but shuffled so insertion order != date order
    d.setDate(d.getDate() + Math.floor(rand() * 240));
    const date = d.toISOString().slice(0, 10);
    const pcs = Math.floor(between(20, 120));
    const weight = round2(between(5, 40));

    const kapaan: Kapaan = {
      id: `seed-k${i + 1}`,
      kapaanNo: `K-${String(101 + i)}`,
      date,
      pcs,
      weight,
      personId: pick(persons).id,
    };
    kapaans.push(kapaan);

    const receiveCount = 3 + Math.floor(rand() * 7);
    for (let j = 0; j < receiveCount; j++) {
      const rd = new Date(d);
      rd.setDate(rd.getDate() + 3 + Math.floor(rand() * 20));
      receives.push({
        id: `seed-r${i + 1}-${j + 1}`,
        kapaanId: kapaan.id,
        date: rd.toISOString().slice(0, 10),
        shape: pick(SHAPES),
        pcs: Math.floor(between(1, 12)),
        weight: round2(between(0.3, 3.5)),
        purity: pick(PURITIES),
        color: pick(COLORS),
        lab: pick(LABS),
      });
    }
  }

  return { persons, kapaans, receives };
}
