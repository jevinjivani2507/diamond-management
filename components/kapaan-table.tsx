"use client";

import {
  memo,
  useCallback,
  useMemo,
  useState,
  type MouseEvent,
} from "react";
import moment from "moment";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Database,
  Diamond,
  PackageOpen,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import {
  useDiamondStore,
  selectKapaans,
  selectPersons,
  selectReceives,
  selectHydrated,
  type Kapaan,
  type Receive,
} from "@/lib/store";
import { AddKapaanDialog } from "@/components/add-kapaan-dialog";
import { AddReceiveDialog } from "@/components/add-receive-dialog";
import { ReceiveSheet } from "@/components/receive-sheet";
import { MultiSelectKapaan } from "@/components/multi-select-kapaan";
import { DatePicker } from "@/components/date-picker";
import { cn } from "@/lib/utils";
import { ReceiveFilters } from "@/components/receive-filters";
import {
  EMPTY_RECEIVE_FILTERS,
  applyReceiveFilters,
  countActiveReceiveFilters,
  getReceiveFilterOptions,
  type ReceiveFilterState,
} from "@/lib/receive-filters";
import { generateSampleData } from "@/lib/sample-data";

const IS_DEV = process.env.NODE_ENV === "development";

// ── Memoised Row ───────────────────────────────────────────────────────────

interface KapaanRowProps {
  kapaan: Kapaan;
  personName: string;
  receiveCount: number;
  isSelected: boolean;
  onRowClick: (kapaan: Kapaan) => void;
  onToggleSelect: (id: string) => void;
  onAddReceive: (kapaan: Kapaan) => void;
  onEdit: (kapaan: Kapaan) => void;
  onDelete: (kapaan: Kapaan) => void;
}

const KapaanRow = memo(function KapaanRow({
  kapaan,
  personName,
  receiveCount,
  isSelected,
  onRowClick,
  onToggleSelect,
  onAddReceive,
  onEdit,
  onDelete,
}: KapaanRowProps) {
  const handleRowClick = useCallback(() => {
    onRowClick(kapaan);
  }, [kapaan, onRowClick]);

  const stop = (e: MouseEvent) => e.stopPropagation();

  const handleCheckbox = useCallback(
    (e: MouseEvent) => {
      e.stopPropagation();
      onToggleSelect(kapaan.id);
    },
    [kapaan.id, onToggleSelect]
  );

  const handleAddReceive = useCallback(
    (e: MouseEvent) => {
      e.stopPropagation();
      onAddReceive(kapaan);
    },
    [kapaan, onAddReceive]
  );

  const handleEdit = useCallback(
    (e: MouseEvent) => {
      e.stopPropagation();
      onEdit(kapaan);
    },
    [kapaan, onEdit]
  );

  const handleDelete = useCallback(
    (e: MouseEvent) => {
      e.stopPropagation();
      onDelete(kapaan);
    },
    [kapaan, onDelete]
  );

  const formattedDate = moment(kapaan.date).format("DD MMM YYYY");

  return (
    <TableRow
      className={cn(
        "cursor-pointer transition-colors",
        isSelected
          ? "bg-blue-50 hover:bg-blue-100"
          : "hover:bg-muted/40"
      )}
      onClick={handleRowClick}
    >
      {/* Checkbox cell */}
      <TableCell className="w-10 pr-0" onClick={handleCheckbox}>
        <div
          className={cn(
            "flex size-4 items-center justify-center rounded-[3px] border transition-colors",
            isSelected
              ? "bg-primary border-primary text-primary-foreground"
              : "border-input bg-background hover:border-primary/50"
          )}
        >
          {isSelected && <Check className="size-3" />}
        </div>
      </TableCell>
      <TableCell className="font-semibold">{kapaan.kapaanNo}</TableCell>
      <TableCell className="text-muted-foreground text-sm">
        {formattedDate}
      </TableCell>
      <TableCell className="text-right">{kapaan.pcs}</TableCell>
      <TableCell className="text-right">{kapaan.weight}</TableCell>
      <TableCell>{personName}</TableCell>
      <TableCell>
        <Badge variant="outline">{receiveCount}</Badge>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1" onClick={stop}>
          <Button
            variant="outline"
            size="sm"
            className="h-7 gap-1"
            onClick={handleAddReceive}
          >
            <Plus className="size-3.5" />
            Receive
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            onClick={handleEdit}
          >
            <Pencil className="size-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-7 text-destructive hover:text-destructive"
            onClick={handleDelete}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
});

// ── Main Table ─────────────────────────────────────────────────────────────

type ViewMode = "kapaan" | "received";
type DateSort = "asc" | "desc" | null;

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

function KapaanTableInner() {
  const kapaans = useDiamondStore(selectKapaans);
  const persons = useDiamondStore(selectPersons);
  const receives = useDiamondStore(selectReceives);
  const hydrated = useDiamondStore(selectHydrated);
  const removeKapaan = useDiamondStore((s) => s.removeKapaan);
  const replaceAll = useDiamondStore((s) => s.replaceAll);
  const clearAll = useDiamondStore((s) => s.clearAll);

  // View mode
  const [viewMode, setViewMode] = useState<ViewMode>("kapaan");

  // Kapaan filter state
  const [kapaanSearch, setKapaanSearch] = useState("");
  const [selectedKapaanIds, setSelectedKapaanIds] = useState<string[]>([]);
  const [personFilter, setPersonFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [dateSort, setDateSort] = useState<DateSort>(null);

  // Row selection state (kapaan view)
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set());

  // Row selection state (received view)
  const [selectedRcvIds, setSelectedRcvIds] = useState<Set<string>>(new Set());

  // Receive filter state
  const [rcvFilters, setRcvFilters] = useState<ReceiveFilterState>(EMPTY_RECEIVE_FILTERS);
  const [rcvKapaanFilter, setRcvKapaanFilter] = useState("all");

  // Dialog state
  const [addKapaanOpen, setAddKapaanOpen] = useState(false);
  const [receiveTarget, setReceiveTarget] = useState<Kapaan | null>(null);
  const [editTarget, setEditTarget] = useState<Kapaan | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Kapaan | null>(null);
  const [sheetKapaans, setSheetKapaans] = useState<Kapaan[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editReceiveTarget, setEditReceiveTarget] = useState<Receive | null>(null);

  // Multi-select options (memoised, unique by kapaanNo)
  const kapaanOptions = useMemo(() => {
    const seen = new Set<string>();
    return kapaans.reduce<{ value: string; label: string }[]>((acc, k) => {
      if (!seen.has(k.kapaanNo)) {
        seen.add(k.kapaanNo);
        acc.push({ value: k.id, label: k.kapaanNo });
      }
      return acc;
    }, []);
  }, [kapaans]);

  // Lookup maps (memoised)
  const personMap = useMemo(
    () => new Map(persons.map((p) => [p.id, p.name])),
    [persons]
  );

  const receiveCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of receives) {
      map.set(r.kapaanId, (map.get(r.kapaanId) ?? 0) + 1);
    }
    return map;
  }, [receives]);

  const hasFilters =
    kapaanSearch !== "" ||
    selectedKapaanIds.length > 0 ||
    personFilter !== "all" ||
    dateFrom !== "" ||
    dateTo !== "";

  const clearFilters = useCallback(() => {
    setKapaanSearch("");
    setSelectedKapaanIds([]);
    setPersonFilter("all");
    setDateFrom("");
    setDateTo("");
  }, []);

  // Build a set of selected kapaanNo values for filtering
  const selectedKapaanNos = useMemo(() => {
    if (selectedKapaanIds.length === 0) return null;
    const idToNo = new Map(kapaans.map((k) => [k.id, k.kapaanNo]));
    return new Set(selectedKapaanIds.map((id) => idToNo.get(id)).filter(Boolean));
  }, [selectedKapaanIds, kapaans]);

  // Filtered kapaans
  const filteredKapaans = useMemo(() => {
    return kapaans.filter((k) => {
      if (kapaanSearch && !k.kapaanNo.toLowerCase().includes(kapaanSearch.toLowerCase()))
        return false;
      if (selectedKapaanNos && !selectedKapaanNos.has(k.kapaanNo))
        return false;
      if (personFilter !== "all" && k.personId !== personFilter) return false;
      if (dateFrom && k.date < dateFrom) return false;
      if (dateTo && k.date > dateTo) return false;
      return true;
    });
  }, [kapaans, kapaanSearch, selectedKapaanNos, personFilter, dateFrom, dateTo]);

  // Sorted view of the filtered kapaans (null = original order)
  const sortedKapaans = useMemo(() => {
    if (!dateSort) return filteredKapaans;
    const dir = dateSort === "asc" ? 1 : -1;
    // Array.prototype.sort is stable, so same-date rows keep their original order
    return [...filteredKapaans].sort((a, b) => a.date.localeCompare(b.date) * dir);
  }, [filteredKapaans, dateSort]);

  const cycleDateSort = useCallback(() => {
    setDateSort((s) => (s === null ? "asc" : s === "asc" ? "desc" : null));
  }, []);

  // ── Row selection ───────────────────────────────────────────────────────

  const handleToggleRow = useCallback((id: string) => {
    setSelectedRowIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const allFilteredSelected =
    filteredKapaans.length > 0 &&
    filteredKapaans.every((k) => selectedRowIds.has(k.id));

  const someFilteredSelected =
    !allFilteredSelected && filteredKapaans.some((k) => selectedRowIds.has(k.id));

  const handleSelectAll = useCallback(() => {
    if (allFilteredSelected) {
      setSelectedRowIds((prev) => {
        const next = new Set(prev);
        filteredKapaans.forEach((k) => next.delete(k.id));
        return next;
      });
    } else {
      setSelectedRowIds((prev) => {
        const next = new Set(prev);
        filteredKapaans.forEach((k) => next.add(k.id));
        return next;
      });
    }
  }, [allFilteredSelected, filteredKapaans]);

  // Selection totals (only visible/filtered rows that are selected)
  const selectionStats = useMemo(() => {
    const selected = filteredKapaans.filter((k) => selectedRowIds.has(k.id));
    const selectedIds = new Set(selected.map((k) => k.id));
    let receivedPcs = 0;
    let receivedWeight = 0;
    for (const r of receives) {
      if (selectedIds.has(r.kapaanId)) {
        receivedPcs += r.pcs || 0;
        receivedWeight += r.weight || 0;
      }
    }
    return {
      selected,
      count: selected.length,
      totalPcs: selected.reduce((sum, k) => sum + k.pcs, 0),
      totalWeight: selected.reduce((sum, k) => sum + k.weight, 0),
      receivedPcs,
      receivedWeight,
    };
  }, [filteredKapaans, selectedRowIds, receives]);

  // ── Receive view logic ──────────────────────────────────────────────────

  // Received row selection handlers (defined here, used after filteredReceives)
  const handleToggleRcvRow = useCallback((id: string) => {
    setSelectedRcvIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  // Kapaan lookup map for receive view
  const kapaanMap = useMemo(
    () => new Map(kapaans.map((k) => [k.id, k])),
    [kapaans]
  );

  // Unique filter options for receives
  const rcvFilterOptions = useMemo(() => getReceiveFilterOptions(receives), [receives]);

  // Filtered receives
  const filteredReceives = useMemo(() => {
    const byKapaan =
      rcvKapaanFilter === "all"
        ? receives
        : receives.filter((r) => r.kapaanId === rcvKapaanFilter);
    return applyReceiveFilters(byKapaan, rcvFilters, (id) => kapaanMap.get(id)?.kapaanNo);
  }, [receives, rcvKapaanFilter, rcvFilters, kapaanMap]);

  const hasRcvFilters =
    countActiveReceiveFilters(rcvFilters) > 0 || rcvKapaanFilter !== "all";

  const clearRcvFilters = useCallback(() => {
    setRcvFilters(EMPTY_RECEIVE_FILTERS);
    setRcvKapaanFilter("all");
  }, []);

  // Handlers
  const handleRowClick = useCallback((kapaan: Kapaan) => {
    setSheetKapaans([kapaan]);
    setSheetOpen(true);
  }, []);

  const openSelectedReceives = useCallback(() => {
    if (selectionStats.selected.length === 0) return;
    setSheetKapaans(selectionStats.selected);
    setSheetOpen(true);
  }, [selectionStats.selected]);

  const loadSampleData = useCallback(() => {
    if (
      (kapaans.length > 0 || receives.length > 0) &&
      !window.confirm("Replace all current data with sample data?")
    )
      return;
    replaceAll(generateSampleData());
    setSelectedRowIds(new Set());
    setSelectedRcvIds(new Set());
  }, [kapaans.length, receives.length, replaceAll]);

  const clearAllData = useCallback(() => {
    if (!window.confirm("Delete ALL kapaans, persons and receives?")) return;
    clearAll();
    setSelectedRowIds(new Set());
    setSelectedRcvIds(new Set());
  }, [clearAll]);

  const handleAddReceive = useCallback((kapaan: Kapaan) => {
    setReceiveTarget(kapaan);
  }, []);

  const handleReceiveDialogClose = useCallback((open: boolean) => {
    if (!open) setReceiveTarget(null);
  }, []);

  const handleEdit = useCallback((kapaan: Kapaan) => {
    setEditTarget(kapaan);
  }, []);

  const handleEditClose = useCallback((open: boolean) => {
    if (!open) setEditTarget(null);
  }, []);

  const handleDelete = useCallback((kapaan: Kapaan) => {
    setDeleteTarget(kapaan);
  }, []);

  const handleEditReceiveClose = useCallback((open: boolean) => {
    if (!open) setEditReceiveTarget(null);
  }, []);

  const confirmDelete = useCallback(() => {
    if (deleteTarget) {
      removeKapaan(deleteTarget.id);
      setDeleteTarget(null);
    }
  }, [deleteTarget, removeKapaan]);

  return (
    <>
      <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border bg-white shadow-sm">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-4">
            <h1 className="text-lg font-semibold">Kapaan Management</h1>
            {/* View Mode Toggle */}
            <div className="flex items-center rounded-lg border bg-muted/30 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("kapaan")}
                className={`rounded-md px-3 py-1 text-sm font-medium transition-all ${
                  viewMode === "kapaan"
                    ? "bg-white text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Kapaan
              </button>
              <button
                type="button"
                onClick={() => setViewMode("received")}
                className={`rounded-md px-3 py-1 text-sm font-medium transition-all ${
                  viewMode === "received"
                    ? "bg-white text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Received
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {IS_DEV && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={loadSampleData}
                  className="gap-1.5 border-dashed"
                  title="Dev only"
                >
                  <Database className="size-3.5" />
                  Load sample data
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearAllData}
                  className="text-destructive hover:text-destructive"
                  title="Dev only"
                >
                  Clear all data
                </Button>
              </>
            )}
            {viewMode === "kapaan" && (
              <Button onClick={() => setAddKapaanOpen(true)} className="gap-1.5">
                <Plus className="size-4" />
                Add Kapaan
              </Button>
            )}
          </div>
        </div>

        {viewMode === "kapaan" ? (
          <>
            {/* Kapaan Filters */}
            <div className="relative shrink-0 border-b p-4">
              {hasFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="absolute top-1.5 right-2 h-7 gap-1 text-xs text-muted-foreground"
                  onClick={clearFilters}
                >
                  <X className="size-3" />
                  Clear filters
                </Button>
              )}
              <div className="grid grid-cols-5 gap-3">
                {/* Search */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Search</label>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                    <Input
                      value={kapaanSearch}
                      onChange={(e) => setKapaanSearch(e.target.value)}
                      placeholder="Kapaan No..."
                      className="pl-8 h-9 pr-7"
                    />
                    {kapaanSearch && (
                      <button
                        type="button"
                        onClick={() => setKapaanSearch("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 hover:bg-muted"
                      >
                        <X className="size-3 text-muted-foreground" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Kapaan No.
                  </label>
                  <MultiSelectKapaan
                    options={kapaanOptions}
                    selected={selectedKapaanIds}
                    onChange={setSelectedKapaanIds}
                    placeholder="All Kapaans"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">Person</label>
                  <Select value={personFilter} onValueChange={setPersonFilter}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      {persons.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Date From
                  </label>
                  <DatePicker
                    value={dateFrom}
                    onChange={setDateFrom}
                    placeholder="From"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">Date To</label>
                  <DatePicker
                    value={dateTo}
                    onChange={setDateTo}
                    placeholder="To"
                  />
                </div>
              </div>
            </div>

            {/* Selection summary bar */}
            {selectionStats.count > 0 && (
              <div className="flex shrink-0 items-center justify-between border-b bg-blue-50 px-4 py-2">
                <div className="flex items-center gap-4 text-sm">
                  <span className="font-medium text-blue-700">
                    {selectionStats.count} row{selectionStats.count !== 1 ? "s" : ""} selected
                  </span>
                  <span className="text-blue-600/70">|</span>
                  <span className="text-blue-700">
                    Total Pcs: <span className="font-semibold">{selectionStats.totalPcs}</span>
                  </span>
                  <span className="text-blue-600/70">|</span>
                  <span className="text-blue-700">
                    Total Weight: <span className="font-semibold">{selectionStats.totalWeight.toFixed(2)} ct</span>
                  </span>
                  <span className="text-blue-600/70">|</span>
                  <span className="text-blue-700">
                    Received Pcs: <span className="font-semibold">{selectionStats.receivedPcs}</span>
                  </span>
                  <span className="text-blue-600/70">|</span>
                  <button
                    type="button"
                    onClick={openSelectedReceives}
                    className="rounded-md px-1.5 py-0.5 -mx-1.5 text-blue-700 underline decoration-dotted underline-offset-4 hover:bg-blue-100 hover:decoration-solid transition-colors"
                    title="View all received entries for selected kapaans"
                  >
                    Received Weight: <span className="font-semibold">{selectionStats.receivedWeight.toFixed(2)} ct</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRowIds(new Set())}
                  className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-blue-600 hover:bg-blue-100 transition-colors"
                >
                  <X className="size-3" />
                  Clear selection
                </button>
              </div>
            )}

            {/* Kapaan Content */}
            {!hydrated ? (
              <div className="flex items-center justify-center py-20">
                <div className="size-6 animate-spin rounded-full border-2 border-muted border-t-primary" />
              </div>
            ) : kapaans.length === 0 ? (
              /* ── Empty state (no kapaans at all) ── */
              <div className="flex flex-col items-center justify-center py-16 px-4">
                <div className="flex size-16 items-center justify-center rounded-full bg-muted/60 mb-4">
                  <Diamond className="size-7 text-muted-foreground" />
                </div>
                <h2 className="text-lg font-semibold">No kapaans yet</h2>
                <p className="mt-1 max-w-sm text-center text-sm text-muted-foreground">
                  Get started by adding your first kapaan. All data is saved
                  automatically in your browser.
                </p>
                <Button
                  onClick={() => setAddKapaanOpen(true)}
                  className="mt-5 gap-1.5"
                >
                  <Plus className="size-4" />
                  Add Your First Kapaan
                </Button>
              </div>
            ) : (
              /* ── Kapaan Table ── */
              <div className="min-h-0 flex-1 overflow-hidden [&_[data-slot=table-container]]:h-full [&_[data-slot=table-container]]:overflow-auto">
              <Table>
                <TableCaption className="mb-4">
                  Kapaan inventory &middot; Click a row to view receives
                </TableCaption>
                <TableHeader className="sticky top-0 z-10 bg-white shadow-[inset_0_-1px_0_var(--border)]">
                  <TableRow>
                    {/* Select all checkbox */}
                    <TableHead className="w-10 pr-0">
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={handleSelectAll}
                        onKeyDown={(e) => e.key === "Enter" && handleSelectAll()}
                        className={cn(
                          "flex size-4 cursor-pointer items-center justify-center rounded-[3px] border transition-colors",
                          allFilteredSelected
                            ? "bg-primary border-primary text-primary-foreground"
                            : someFilteredSelected
                              ? "bg-primary/20 border-primary/60"
                              : "border-input bg-background hover:border-primary/50"
                        )}
                      >
                        {allFilteredSelected && <Check className="size-3" />}
                        {someFilteredSelected && (
                          <div className="size-2 rounded-[1px] bg-primary" />
                        )}
                      </div>
                    </TableHead>
                    <TableHead>Kapaan No.</TableHead>
                    <TableHead
                      aria-sort={
                        dateSort === "asc"
                          ? "ascending"
                          : dateSort === "desc"
                            ? "descending"
                            : "none"
                      }
                    >
                      <button
                        type="button"
                        onClick={cycleDateSort}
                        className={cn(
                          "-ml-2 inline-flex items-center gap-1 rounded-md px-2 py-1 hover:bg-muted transition-colors",
                          dateSort && "text-foreground"
                        )}
                        title={
                          dateSort === null
                            ? "Sort oldest first"
                            : dateSort === "asc"
                              ? "Sort newest first"
                              : "Clear sort"
                        }
                      >
                        Date
                        {dateSort === "asc" ? (
                          <ArrowUp className="size-3.5" />
                        ) : dateSort === "desc" ? (
                          <ArrowDown className="size-3.5" />
                        ) : (
                          <ArrowUpDown className="size-3.5 text-muted-foreground/60" />
                        )}
                      </button>
                    </TableHead>
                    <TableHead className="text-right">Pcs</TableHead>
                    <TableHead className="text-right">Weight (ct)</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Receives</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredKapaans.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="h-32">
                        <div className="flex flex-col items-center justify-center gap-1">
                          <PackageOpen className="size-8 text-muted-foreground/50" />
                          <p className="text-sm font-medium text-muted-foreground">
                            No results
                          </p>
                          <p className="text-xs text-muted-foreground/70">
                            Try adjusting your filters
                          </p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    sortedKapaans.map((k) => (
                      <KapaanRow
                        key={k.id}
                        kapaan={k}
                        personName={personMap.get(k.personId) ?? "Unknown"}
                        receiveCount={receiveCountMap.get(k.id) ?? 0}
                        isSelected={selectedRowIds.has(k.id)}
                        onRowClick={handleRowClick}
                        onToggleSelect={handleToggleRow}
                        onAddReceive={handleAddReceive}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                      />
                    ))
                  )}
                </TableBody>
              </Table>
              </div>
            )}
          </>
        ) : (
          <>
            {/* Receive Filters */}
            <div className="shrink-0 space-y-3 border-b p-4">
              <div className="flex items-end justify-between gap-3">
                <div className="w-56">
                  <label className="mb-1.5 block text-sm font-medium">Kapaan</label>
                  <Select value={rcvKapaanFilter} onValueChange={setRcvKapaanFilter}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Kapaans</SelectItem>
                      {kapaans.map((k) => (
                        <SelectItem key={k.id} value={k.id}>
                          {k.kapaanNo}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {hasRcvFilters && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 text-xs text-muted-foreground"
                    onClick={clearRcvFilters}
                  >
                    <X className="size-3" />
                    Clear all filters
                  </Button>
                )}
              </div>
              <ReceiveFilters
                options={rcvFilterOptions}
                value={rcvFilters}
                onChange={setRcvFilters}
              />
            </div>

            {/* Receives Content */}
            {!hydrated ? (
              <div className="flex items-center justify-center py-20">
                <div className="size-6 animate-spin rounded-full border-2 border-muted border-t-primary" />
              </div>
            ) : filteredReceives.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-4">
                <div className="flex size-16 items-center justify-center rounded-full bg-muted/60 mb-4">
                  <Diamond className="size-7 text-muted-foreground" />
                </div>
                <h2 className="text-lg font-semibold">No receives yet</h2>
                <p className="mt-1 max-w-sm text-center text-sm text-muted-foreground">
                  {hasRcvFilters
                    ? "No receives match the selected filters."
                    : "Add receives from the Kapaan view to see them here."}
                </p>
              </div>
            ) : (() => {
              const allRcvSelected =
                filteredReceives.length > 0 &&
                filteredReceives.every((r) => selectedRcvIds.has(r.id));
              const someRcvSelected =
                !allRcvSelected && filteredReceives.some((r) => selectedRcvIds.has(r.id));
              const selectedRcv = filteredReceives.filter((r) => selectedRcvIds.has(r.id));
              const rcvStats = {
                count: selectedRcv.length,
                totalPcs: selectedRcv.reduce((sum, r) => sum + (r.pcs || 0), 0),
                totalWeight: selectedRcv.reduce((sum, r) => sum + (r.weight || 0), 0),
              };
              const handleRcvSelectAll = () => {
                if (allRcvSelected) {
                  setSelectedRcvIds((prev) => {
                    const next = new Set(prev);
                    filteredReceives.forEach((r) => next.delete(r.id));
                    return next;
                  });
                } else {
                  setSelectedRcvIds((prev) => {
                    const next = new Set(prev);
                    filteredReceives.forEach((r) => next.add(r.id));
                    return next;
                  });
                }
              };
              return (
                <>
                  {/* Received selection summary bar */}
                  {rcvStats.count > 0 && (
                    <div className="flex shrink-0 items-center justify-between border-b bg-blue-50 px-4 py-2">
                      <div className="flex items-center gap-4 text-sm">
                        <span className="font-medium text-blue-700">
                          {rcvStats.count} row{rcvStats.count !== 1 ? "s" : ""} selected
                        </span>
                        <span className="text-blue-600/70">|</span>
                        <span className="text-blue-700">
                          Total Pcs: <span className="font-semibold">{rcvStats.totalPcs}</span>
                        </span>
                        <span className="text-blue-600/70">|</span>
                        <span className="text-blue-700">
                          Total Weight: <span className="font-semibold">{rcvStats.totalWeight.toFixed(2)} ct</span>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedRcvIds(new Set())}
                        className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-blue-600 hover:bg-blue-100 transition-colors"
                      >
                        <X className="size-3" />
                        Clear selection
                      </button>
                    </div>
                  )}
                  <div className="min-h-0 flex-1 overflow-hidden [&_[data-slot=table-container]]:h-full [&_[data-slot=table-container]]:overflow-auto">
                  <Table>
                    <TableCaption className="mb-4">
                      All receive entries &middot; {filteredReceives.length} total
                    </TableCaption>
                    <TableHeader className="sticky top-0 z-10 bg-white shadow-[inset_0_-1px_0_var(--border)]">
                      <TableRow>
                        <TableHead className="w-10 pr-0">
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={handleRcvSelectAll}
                            onKeyDown={(e) => e.key === "Enter" && handleRcvSelectAll()}
                            className={cn(
                              "flex size-4 cursor-pointer items-center justify-center rounded-[3px] border transition-colors",
                              allRcvSelected
                                ? "bg-primary border-primary text-primary-foreground"
                                : someRcvSelected
                                  ? "bg-primary/20 border-primary/60"
                                  : "border-input bg-background hover:border-primary/50"
                            )}
                          >
                            {allRcvSelected && <Check className="size-3" />}
                            {someRcvSelected && (
                              <div className="size-2 rounded-[1px] bg-primary" />
                            )}
                          </div>
                        </TableHead>
                        <TableHead>Kapaan No.</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Shape</TableHead>
                        <TableHead className="text-right">Pcs</TableHead>
                        <TableHead className="text-right">Weight (ct)</TableHead>
                        <TableHead>Purity</TableHead>
                        <TableHead>Color</TableHead>
                        <TableHead>Lab</TableHead>
                        <TableHead className="w-10"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredReceives.map((r) => {
                        const rKapaan = kapaanMap.get(r.kapaanId);
                        const isRcvSelected = selectedRcvIds.has(r.id);
                        return (
                          <TableRow
                            key={r.id}
                            className={cn(
                              "transition-colors",
                              isRcvSelected ? "bg-blue-50 hover:bg-blue-100" : "hover:bg-muted/40"
                            )}
                          >
                            <TableCell
                              className="w-10 pr-0 cursor-pointer"
                              onClick={() => handleToggleRcvRow(r.id)}
                            >
                              <div
                                className={cn(
                                  "flex size-4 items-center justify-center rounded-[3px] border transition-colors",
                                  isRcvSelected
                                    ? "bg-primary border-primary text-primary-foreground"
                                    : "border-input bg-background hover:border-primary/50"
                                )}
                              >
                                {isRcvSelected && <Check className="size-3" />}
                              </div>
                            </TableCell>
                            <TableCell className="font-semibold">
                              {rKapaan?.kapaanNo ?? "—"}
                            </TableCell>
                            <TableCell className="text-muted-foreground text-sm">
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
                              <Button
                                variant="ghost"
                                size="icon"
                                className="size-7"
                                onClick={() => setEditReceiveTarget(r)}
                              >
                                <Pencil className="size-3.5" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                  </div>
                </>
              );
            })()}
          </>
        )}
      </div>

      {/* Dialogs / Sheet */}
      <AddKapaanDialog
        open={addKapaanOpen}
        onOpenChange={setAddKapaanOpen}
      />

      {editTarget && (
        <AddKapaanDialog
          key={editTarget.id}
          kapaan={editTarget}
          open={!!editTarget}
          onOpenChange={handleEditClose}
        />
      )}

      {receiveTarget && (
        <AddReceiveDialog
          kapaanId={receiveTarget.id}
          kapaanNo={receiveTarget.kapaanNo}
          open={!!receiveTarget}
          onOpenChange={handleReceiveDialogClose}
        />
      )}

      {editReceiveTarget && (() => {
        const rcvKapaan = kapaanMap.get(editReceiveTarget.kapaanId);
        return (
          <AddReceiveDialog
            key={editReceiveTarget.id}
            kapaanId={editReceiveTarget.kapaanId}
            kapaanNo={rcvKapaan?.kapaanNo ?? "—"}
            receive={editReceiveTarget}
            open={!!editReceiveTarget}
            onOpenChange={handleEditReceiveClose}
          />
        );
      })()}

      <ReceiveSheet
        kapaans={sheetKapaans}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
      />

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Kapaan?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete{" "}
              <span className="font-semibold">{deleteTarget?.kapaanNo}</span>{" "}
              and all its receive entries. This action cannot be undone.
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
    </>
  );
}

export const KapaanTable = memo(KapaanTableInner);
