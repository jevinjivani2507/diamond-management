"use client";

import { memo, useCallback, useMemo, useState } from "react";
import moment from "moment";
import { Pencil, Trash2 } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  useDiamondStore,
  selectReceives,
  selectPersons,
  type Kapaan,
  type Receive,
} from "@/lib/store";
import { AddReceiveDialog } from "@/components/add-receive-dialog";
import { ReceiveFilters } from "@/components/receive-filters";
import {
  EMPTY_RECEIVE_FILTERS,
  applyReceiveFilters,
  countActiveReceiveFilters,
  getReceiveFilterOptions,
  type ReceiveFilterState,
} from "@/lib/receive-filters";

interface ReceiveSheetProps {
  /** One kapaan = single view; several = combined view across all of them. */
  kapaans: Kapaan[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const shapeColors: Record<string, string> = {
  Round: "bg-blue-50 text-blue-700 border-blue-200",
  Princess: "bg-purple-50 text-purple-700 border-purple-200",
  Emerald: "bg-green-50 text-green-700 border-green-200",
  Oval: "bg-amber-50 text-amber-700 border-amber-200",
  Marquise: "bg-rose-50 text-rose-700 border-rose-200",
  Pear: "bg-teal-50 text-teal-700 border-teal-200",
  Cushion: "bg-indigo-50 text-indigo-700 border-indigo-200",
  Asscher: "bg-cyan-50 text-cyan-700 border-cyan-200",
  Radiant: "bg-orange-50 text-orange-700 border-orange-200",
  Heart: "bg-pink-50 text-pink-700 border-pink-200",
};

function ReceiveSheetInner({ kapaans, open, onOpenChange }: ReceiveSheetProps) {
  const allReceives = useDiamondStore(selectReceives);
  const persons = useDiamondStore(selectPersons);
  const removeReceive = useDiamondStore((s) => s.removeReceive);

  // Edit state
  const [editReceive, setEditReceive] = useState<Receive | null>(null);
  // Delete state
  const [deleteReceive, setDeleteReceive] = useState<Receive | null>(null);

  const [filters, setFilters] = useState<ReceiveFilterState>(EMPTY_RECEIVE_FILTERS);

  const handleEditClose = useCallback((open: boolean) => {
    if (!open) setEditReceive(null);
  }, []);

  const confirmDelete = useCallback(() => {
    if (deleteReceive) removeReceive(deleteReceive.id);
    setDeleteReceive(null);
  }, [deleteReceive, removeReceive]);

  // Reset state when closing
  const handleOpenChange = useCallback(
    (val: boolean) => {
      if (!val) {
        setFilters(EMPTY_RECEIVE_FILTERS);
        setEditReceive(null);
        setDeleteReceive(null);
      }
      onOpenChange(val);
    },
    [onOpenChange]
  );

  const isMulti = kapaans.length > 1;
  const kapaan = kapaans.length === 1 ? kapaans[0] : null;

  const kapaanMap = useMemo(
    () => new Map(kapaans.map((k) => [k.id, k])),
    [kapaans]
  );

  // Receives for these kapaans
  const kapaanReceives = useMemo(
    () => allReceives.filter((r) => kapaanMap.has(r.kapaanId)),
    [allReceives, kapaanMap]
  );

  const filterOptions = useMemo(
    () => getReceiveFilterOptions(kapaanReceives),
    [kapaanReceives]
  );

  const receives = useMemo(
    () =>
      applyReceiveFilters(kapaanReceives, filters, (id) => kapaanMap.get(id)?.kapaanNo),
    [kapaanReceives, filters, kapaanMap]
  );

  const hasFilters = countActiveReceiveFilters(filters) > 0;

  const person = useMemo(
    () => (kapaan ? persons.find((p) => p.id === kapaan.personId) : null),
    [persons, kapaan]
  );

  const issued = useMemo(
    () => ({
      pcs: kapaans.reduce((sum, k) => sum + (k.pcs || 0), 0),
      weight: kapaans.reduce((sum, k) => sum + (k.weight || 0), 0),
    }),
    [kapaans]
  );

  const totalPcs = useMemo(
    () => receives.reduce((sum, r) => sum + (r.pcs || 0), 0),
    [receives]
  );

  const totalWeight = useMemo(
    () => receives.reduce((sum, r) => sum + (r.weight || 0), 0),
    [receives]
  );

  const editKapaan = editReceive ? kapaanMap.get(editReceive.kapaanId) : undefined;

  if (kapaans.length === 0) return null;

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        className={`overflow-hidden ${isMulti ? "sm:max-w-2xl" : "sm:max-w-xl"}`}
      >
        <SheetHeader>
          {kapaan ? (
            <>
              <SheetTitle>Kapaan {kapaan.kapaanNo}</SheetTitle>
              <SheetDescription>
                Person: {person?.name ?? "Unknown"} &middot; {kapaan.pcs} pcs
                &middot; {kapaan.weight} ct
              </SheetDescription>
            </>
          ) : (
            <>
              <SheetTitle>Received &middot; {kapaans.length} kapaans</SheetTitle>
              <SheetDescription className="line-clamp-2">
                {kapaans.map((k) => k.kapaanNo).join(", ")} &middot; {issued.pcs} pcs
                &middot; {issued.weight.toFixed(2)} ct issued
              </SheetDescription>
            </>
          )}
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-4 px-4 pb-4">
          {/* Filters */}
          <ReceiveFilters
            className="shrink-0"
            options={filterOptions}
            value={filters}
            onChange={setFilters}
          />

          {/* Summary */}
          <div className="grid shrink-0 grid-cols-2 gap-3">
            <div className="rounded-lg border bg-muted/40 p-3 text-center">
              <p className="text-xs text-muted-foreground">Total Received Pcs</p>
              <p className="text-lg font-semibold">{totalPcs}</p>
            </div>
            <div className="rounded-lg border bg-muted/40 p-3 text-center">
              <p className="text-xs text-muted-foreground">
                Total Received Weight
              </p>
              <p className="text-lg font-semibold">{totalWeight.toFixed(2)} ct</p>
            </div>
          </div>

          {/* Receives Table */}
          {receives.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              {hasFilters
                ? "No receives match the selected filters."
                : "No receive entries yet."}
            </div>
          ) : (
            <div className="min-h-0 flex-1 overflow-hidden rounded-lg border [&_[data-slot=table-container]]:h-full [&_[data-slot=table-container]]:overflow-auto">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-background shadow-[inset_0_-1px_0_var(--border)]">
                <TableRow>
                  {isMulti && <TableHead>Kapaan</TableHead>}
                  <TableHead>Date</TableHead>
                  <TableHead>Shape</TableHead>
                  <TableHead className="text-right">Pcs</TableHead>
                  <TableHead className="text-right">Weight</TableHead>
                  <TableHead>Purity</TableHead>
                  <TableHead>Color</TableHead>
                  <TableHead>Lab</TableHead>
                  <TableHead className="w-20"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {receives.map((r) => (
                  <TableRow key={r.id}>
                    {isMulti && (
                      <TableCell className="text-xs font-semibold">
                        {kapaanMap.get(r.kapaanId)?.kapaanNo ?? "—"}
                      </TableCell>
                    )}
                    <TableCell className="text-xs whitespace-nowrap">
                      {r.date
                        ? moment(r.date).format("DD MMM YYYY")
                        : "—"}
                    </TableCell>
                    <TableCell>
                      {r.shape ? (
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${
                            shapeColors[r.shape] ??
                            "bg-gray-50 text-gray-700 border-gray-200"
                          }`}
                        >
                          {r.shape}
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {r.pcs || "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      {r.weight ? r.weight.toFixed(2) : "—"}
                    </TableCell>
                    <TableCell>
                      {r.purity ? (
                        <Badge variant="outline">{r.purity}</Badge>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {r.color ? (
                        <Badge variant="secondary">{r.color}</Badge>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {r.lab ? (
                        <Badge
                          className={
                            r.lab === "GIA"
                              ? "bg-blue-50 text-blue-700 border-blue-200"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200"
                          }
                          variant="outline"
                        >
                          {r.lab}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          onClick={() => setEditReceive(r)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7 text-destructive hover:text-destructive"
                          onClick={() => setDeleteReceive(r)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          )}
        </div>

        {/* Edit Receive Dialog */}
        {editReceive && (
          <AddReceiveDialog
            key={editReceive.id}
            kapaanId={editReceive.kapaanId}
            kapaanNo={editKapaan?.kapaanNo ?? "—"}
            receive={editReceive}
            open={!!editReceive}
            onOpenChange={handleEditClose}
          />
        )}

        {/* Delete Receive Confirmation */}
        <AlertDialog
          open={!!deleteReceive}
          onOpenChange={(val) => !val && setDeleteReceive(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Receive?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete this receive entry
                {deleteReceive?.date
                  ? ` from ${moment(deleteReceive.date).format("DD MMM YYYY")}`
                  : ""}
                . This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDelete}
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SheetContent>
    </Sheet>
  );
}

export const ReceiveSheet = memo(ReceiveSheetInner);
