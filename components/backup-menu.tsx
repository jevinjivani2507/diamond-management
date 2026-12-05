"use client";

import { memo, useCallback, useRef, type ChangeEvent } from "react";
import { Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDiamondStore } from "@/lib/store";
import { downloadBackup, parseBackup, saveLocalBackup } from "@/lib/backup";

function BackupMenuInner() {
  const fileRef = useRef<HTMLInputElement>(null);
  const importData = useDiamondStore((s) => s.importData);

  const handleExport = useCallback(() => {
    const { kapaans, persons, receives } = useDiamondStore.getState();
    downloadBackup({ kapaans, persons, receives });
  }, []);

  const handleFile = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = ""; // allow re-selecting the same file
      if (!file) return;

      try {
        const incoming = parseBackup(await file.text());
        const current = useDiamondStore.getState();
        const ok = window.confirm(
          `Replace current data with this backup?\n\n` +
            `Backup: ${incoming.kapaans.length} kapaans, ${incoming.receives.length} receives, ${incoming.persons.length} persons\n` +
            `Current: ${current.kapaans.length} kapaans, ${current.receives.length} receives, ${current.persons.length} persons\n\n` +
            `A copy of the current data is kept in this browser first.`
        );
        if (!ok) return;

        saveLocalBackup(
          {
            kapaans: current.kapaans,
            persons: current.persons,
            receives: current.receives,
          },
          "before-import"
        );
        importData(incoming);
      } catch (err) {
        window.alert(err instanceof Error ? err.message : "Could not read that file.");
      }
    },
    [importData]
  );

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={handleExport}
        className="gap-1.5"
        title="Download all data as a JSON backup"
      >
        <Download className="size-3.5" />
        Export
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => fileRef.current?.click()}
        className="gap-1.5"
        title="Restore data from a JSON backup"
      >
        <Upload className="size-3.5" />
        Import
      </Button>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={handleFile}
      />
    </>
  );
}

export const BackupMenu = memo(BackupMenuInner);
