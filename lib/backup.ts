import type { Kapaan, Person, Receive } from "@/lib/store";

export interface StoreData {
  kapaans: Kapaan[];
  persons: Person[];
  receives: Receive[];
}

export interface BackupFile {
  app: "diamond-management";
  version: 1;
  exportedAt: string;
  data: StoreData;
}

const LOCAL_BACKUP_PREFIX = "diamond-management-backup:";
const MAX_LOCAL_BACKUPS = 5;

export function buildBackup(data: StoreData): BackupFile {
  return {
    app: "diamond-management",
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      kapaans: data.kapaans,
      persons: data.persons,
      receives: data.receives,
    },
  };
}

export function downloadBackup(data: StoreData) {
  const backup = buildBackup(data);
  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: "application/json",
  });
  const stamp = backup.exportedAt.slice(0, 16).replace(/[:T]/g, "-");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `diamond-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;

function hasStringId(v: unknown) {
  return isObj(v) && typeof v.id === "string";
}

/**
 * Parse and validate a backup file. Accepts our BackupFile format, or a raw
 * `{ kapaans, persons, receives }` object (e.g. the zustand persist value's `state`).
 * Throws an Error with a readable message when the file is not usable.
 */
export function parseBackup(text: string): StoreData {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("This file is not valid JSON.");
  }

  let data: unknown = json;
  if (isObj(json) && isObj(json.data)) data = json.data;
  else if (isObj(json) && isObj(json.state)) data = json.state;

  if (
    !isObj(data) ||
    !Array.isArray(data.kapaans) ||
    !Array.isArray(data.persons) ||
    !Array.isArray(data.receives)
  ) {
    throw new Error("This file does not look like a Diamond Management backup.");
  }

  const { kapaans, persons, receives } = data as Record<string, unknown[]>;
  if (![...kapaans, ...persons, ...receives].every(hasStringId)) {
    throw new Error("Backup is damaged: some records are missing an id.");
  }

  return {
    kapaans: kapaans as Kapaan[],
    persons: persons as Person[],
    receives: receives as Receive[],
  };
}

/** Keep a copy of the current data in localStorage before it gets replaced. */
export function saveLocalBackup(data: StoreData, reason: string) {
  try {
    const key = `${LOCAL_BACKUP_PREFIX}${new Date().toISOString()}`;
    localStorage.setItem(key, JSON.stringify({ reason, ...buildBackup(data) }));

    // Prune old ones, newest first
    const keys = Object.keys(localStorage)
      .filter((k) => k.startsWith(LOCAL_BACKUP_PREFIX))
      .sort()
      .reverse();
    for (const k of keys.slice(MAX_LOCAL_BACKUPS)) localStorage.removeItem(k);
  } catch {
    // Storage full or blocked: the caller already confirmed with the user,
    // and the export button remains the primary backup path.
  }
}
