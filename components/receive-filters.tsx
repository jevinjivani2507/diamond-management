"use client";

import { memo, useCallback, useState } from "react";
import { ChevronDown, Filter, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  EMPTY_RECEIVE_FILTERS,
  countActiveReceiveFilters,
  type ReceiveFilterOptions,
  type ReceiveFilterState,
} from "@/lib/receive-filters";

type ListKey = "shapes" | "purities" | "colors" | "labs";

const SECTIONS: { key: ListKey; label: string }[] = [
  { key: "shapes", label: "Shape" },
  { key: "purities", label: "Purity" },
  { key: "colors", label: "Color" },
  { key: "labs", label: "Lab" },
];

interface ReceiveFiltersProps {
  options: ReceiveFilterOptions;
  value: ReceiveFilterState;
  onChange: (value: ReceiveFilterState) => void;
  className?: string;
  defaultOpen?: boolean;
  searchPlaceholder?: string;
}

function ReceiveFiltersInner({
  options,
  value,
  onChange,
  className,
  defaultOpen = true,
  searchPlaceholder = "Search kapaan no…",
}: ReceiveFiltersProps) {
  const [open, setOpen] = useState(defaultOpen);
  const activeCount = countActiveReceiveFilters(value);

  const toggle = useCallback(
    (key: ListKey, item: string) => {
      const list = value[key];
      onChange({
        ...value,
        [key]: list.includes(item)
          ? list.filter((v) => v !== item)
          : [...list, item],
      });
    },
    [value, onChange]
  );

  const clear = useCallback(() => onChange(EMPTY_RECEIVE_FILTERS), [onChange]);

  return (
    <div className={cn("rounded-lg border bg-muted/20", className)}>
      {/* Header */}
      <div className="flex items-center gap-3 px-3 py-2">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex shrink-0 items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground hover:text-foreground"
        >
          <Filter className="size-3" />
          Filters
          {activeCount > 0 && (
            <span className="ml-1 rounded-full bg-primary px-1.5 py-px text-[10px] font-semibold text-primary-foreground normal-case">
              {activeCount}
            </span>
          )}
          <ChevronDown
            className={cn("size-3.5 transition-transform", !open && "-rotate-90")}
          />
        </button>

        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={value.search}
            onChange={(e) => onChange({ ...value, search: e.target.value })}
            placeholder={searchPlaceholder}
            className="h-8 bg-background pl-8 pr-7 text-xs"
          />
          {value.search && (
            <button
              type="button"
              onClick={() => onChange({ ...value, search: "" })}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 hover:bg-muted"
              aria-label="Clear search"
            >
              <X className="size-3 text-muted-foreground" />
            </button>
          )}
        </div>

        {activeCount > 0 && (
          <button
            type="button"
            onClick={clear}
            className="flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-3" />
            Clear
          </button>
        )}
      </div>

      {open && (
        <div className="space-y-2.5 border-t px-3 py-3">
          {SECTIONS.map(({ key, label }) => (
            <div key={key} className="flex items-start gap-3">
              <span className="w-14 shrink-0 pt-1 text-xs font-medium text-muted-foreground">
                {label}
              </span>
              <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
                {options[key].length === 0 ? (
                  <span className="pt-1 text-xs text-muted-foreground/60">—</span>
                ) : (
                  options[key].map((item) => {
                    const active = value[key].includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggle(key, item)}
                        aria-pressed={active}
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input bg-background text-foreground hover:border-primary/50 hover:bg-muted"
                        )}
                      >
                        {item}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          ))}

          {/* Weight range */}
          <div className="flex items-center gap-3">
            <span className="w-14 shrink-0 text-xs font-medium text-muted-foreground">
              Weight
            </span>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                inputMode="decimal"
                step="0.01"
                min={0}
                placeholder="Min ct"
                value={value.minWeight}
                onChange={(e) => onChange({ ...value, minWeight: e.target.value })}
                className="h-7 w-24 text-xs"
              />
              <span className="text-xs text-muted-foreground">to</span>
              <Input
                type="number"
                inputMode="decimal"
                step="0.01"
                min={0}
                placeholder="Max ct"
                value={value.maxWeight}
                onChange={(e) => onChange({ ...value, maxWeight: e.target.value })}
                className="h-7 w-24 text-xs"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export const ReceiveFilters = memo(ReceiveFiltersInner);
