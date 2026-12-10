import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Columns3,
  GripVertical,
  Pin,
  PinOff,
  RefreshCw,
  RotateCcw,
  Search,
} from "lucide-react";
import { COMMON_UI } from "@/theme/tokens";

export interface GridColumn<T = any> {
  key: string;
  title: string;
  accessor?: (row: T, index: number) => any;
  render?: (row: T, index: number) => React.ReactNode;
  width?: number;
  align?: "left" | "center" | "right";
  pinned?: boolean;
  locked?: boolean;
  defaultVisible?: boolean;
}

export interface GridPaginationMeta {
  page: number;
  limit: number;
  total?: number;
  totalRecords?: number;
  totalPages: number;
}

interface GridPrefs {
  order: string[];
  hiddenKeys: string[];
  pinnedKeys: string[];
  density: "compact" | "comfortable";
}

interface CommonDataGridProps<T extends Record<string, any>> {
  gridId: string;
  columns: GridColumn<T>[];
  data: T[];
  rowKey?: string;
  loading?: boolean;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  onRefresh?: () => void;
  toolbarExtras?: React.ReactNode;
  enableSelection?: boolean;
  onBulkDelete?: (selectedIds: string[]) => void;
  /** Optional server-side pagination config. Omit for automatic client-side pagination. */
  pagination?: {
    meta: GridPaginationMeta;
    onPageChange: (page: number) => void;
    onLimitChange?: (limit: number) => void;
    pageSizeOptions?: number[];
    showQuickJump?: boolean;
  };
  /** Deprecated: kept optional so existing pages don't break */
  hidePagination?: boolean;
  /** Fixed viewport height so parent card & pagination never jump */
  tableHeight?: string;
}

export function CommonDataGrid<T extends Record<string, any>>({
  gridId,
  columns,
  data,
  rowKey = "_id",
  loading = false,
  searchValue = "",
  onSearchChange,
  searchPlaceholder = "Search records...",
  onRefresh,
  toolbarExtras,
  enableSelection = false,
  onBulkDelete,
  pagination,
  hidePagination = false,
  tableHeight = "calc(100vh - 335px)",
}: CommonDataGridProps<T>) {
  const storageKey = `jsa_crm_grid_${gridId}`;

  const defaultOrder = useMemo(() => columns.map((c) => c.key), [columns]);
  const defaultOrderSignature = defaultOrder.join("|");

  const defaultHidden = useMemo(
    () => columns.filter((c) => c.defaultVisible === false).map((c) => c.key),
    [columns]
  );

  const defaultPinned = useMemo(
    () => columns.filter((c) => c.pinned).map((c) => c.key),
    [columns]
  );

  const readPrefsFromStorage = useCallback(
    (key: string): GridPrefs => {
      try {
        const raw = localStorage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw);
          const savedOrder: string[] = Array.isArray(parsed.order) ? parsed.order : [];

          if (defaultOrder.length === 0) {
            return {
              order: savedOrder,
              hiddenKeys: Array.isArray(parsed.hiddenKeys) ? parsed.hiddenKeys : defaultHidden,
              pinnedKeys: Array.isArray(parsed.pinnedKeys) ? parsed.pinnedKeys : defaultPinned,
              density: parsed.density === "compact" ? "compact" : "comfortable",
            };
          }

          const savedSet = new Set(savedOrder);
          const validSavedOrder = savedOrder.filter((k) => defaultOrder.includes(k));
          const newCols = defaultOrder.filter((k) => !savedSet.has(k));

          return {
            order: [...validSavedOrder, ...newCols],
            hiddenKeys: Array.isArray(parsed.hiddenKeys)
              ? parsed.hiddenKeys.filter((k: string) => defaultOrder.includes(k))
              : defaultHidden,
            pinnedKeys: Array.isArray(parsed.pinnedKeys)
              ? parsed.pinnedKeys.filter((k: string) => defaultOrder.includes(k))
              : defaultPinned,
            density: parsed.density === "compact" ? "compact" : "comfortable",
          };
        }
      } catch {
        // Ignore corrupted localStorage JSON and fallback to defaults
      }

      return {
        order: defaultOrder,
        hiddenKeys: defaultHidden,
        pinnedKeys: defaultPinned,
        density: "comfortable",
      };
    },
    [defaultOrder, defaultHidden, defaultPinned]
  );

  const [prefs, setPrefs] = useState<GridPrefs>(() => readPrefsFromStorage(storageKey));
  const loadedGridRef = useRef<string>(storageKey);

  // Sync prefs safely when switching between different tables (gridId) or when columns load async
  useEffect(() => {
    const freshPrefs = readPrefsFromStorage(storageKey);
    loadedGridRef.current = storageKey;
    setPrefs(freshPrefs);
  }, [storageKey, defaultOrderSignature, readPrefsFromStorage]);

  // Persist prefs ONLY when active grid matches loaded grid and columns are ready
  useEffect(() => {
    if (loadedGridRef.current !== storageKey) return;
    if (columns.length === 0) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(prefs));
    } catch {
      // Ignore quota exceeded errors
    }
  }, [prefs, storageKey, columns.length]);

  const [popoverOpen, setPopoverOpen] = useState(false);
  const [colSearch, setColSearch] = useState("");
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Client-side pagination fallback states
  const [clientPage, setClientPage] = useState(1);
  const [clientLimit, setClientLimit] = useState(10);

  // Pagination UI states
  const [limitOpen, setLimitOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const limitDropdownRef = useRef<HTMLDivElement>(null);

  const isServerPaginated = Boolean(pagination);
  const activePage = isServerPaginated ? pagination!.meta.page || 1 : clientPage;
  const activeLimit = isServerPaginated ? pagination!.meta.limit || 10 : clientLimit;
  const activeTotal = isServerPaginated
    ? pagination!.meta.totalRecords ?? pagination!.meta.total ?? data.length
    : data.length;
  const activeTotalPages = Math.max(
    1,
    isServerPaginated
      ? pagination!.meta.totalPages || Math.ceil(activeTotal / activeLimit) || 1
      : Math.ceil(activeTotal / activeLimit) || 1
  );
  const pageSizeOptions = pagination?.pageSizeOptions || [5, 10, 20, 50, 100];
  const showQuickJump = pagination?.showQuickJump ?? true;

  const [jumpInput, setJumpInput] = useState(String(activePage));

  useEffect(() => {
    setJumpInput(String(activePage));
  }, [activePage]);

  useEffect(() => {
    if (!isServerPaginated) {
      setClientPage(1);
    }
  }, [data.length, searchValue, isServerPaginated]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
      if (
        limitDropdownRef.current &&
        !limitDropdownRef.current.contains(e.target as Node)
      ) {
        setLimitOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const prevPageRef = useRef<number>(activePage);
  const pageDirection = activePage >= prevPageRef.current ? 1 : -1;

  useEffect(() => {
    prevPageRef.current = activePage;
  }, [activePage]);

  const handlePageChange = (newPage: number) => {
    const clamped = Math.max(1, Math.min(activeTotalPages, newPage));
    if (isServerPaginated) {
      pagination!.onPageChange(clamped);
    } else {
      setClientPage(clamped);
    }
  };

  const handleLimitChange = (newLimit: number) => {
    if (isServerPaginated) {
      pagination!.onLimitChange?.(newLimit);
    } else {
      setClientLimit(newLimit);
      setClientPage(1);
    }
  };

  const reorderColumns = useCallback((fromKey: string, toKey: string) => {
    if (!fromKey || !toKey || fromKey === toKey) return;
    setPrefs((prev) => {
      const next = [...prev.order];
      const fromIdx = next.indexOf(fromKey);
      const toIdx = next.indexOf(toKey);
      if (fromIdx === -1 || toIdx === -1) return prev;

      const [item] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, item);

      // Sync pin state with target drop zone so pinned columns don't override user drag order
      const isTargetPinned = prev.pinnedKeys.includes(toKey);
      let nextPinned = prev.pinnedKeys.filter((k) => k !== fromKey);
      if (isTargetPinned) {
        nextPinned = [...nextPinned, fromKey];
      }

      return { ...prev, order: next, pinnedKeys: nextPinned };
    });
  }, []);

  const toggleVisibility = useCallback((key: string) => {
    setPrefs((prev) => ({
      ...prev,
      hiddenKeys: prev.hiddenKeys.includes(key)
        ? prev.hiddenKeys.filter((k) => k !== key)
        : [...prev.hiddenKeys, key],
    }));
  }, []);

  const togglePin = useCallback((key: string) => {
    setPrefs((prev) => ({
      ...prev,
      pinnedKeys: prev.pinnedKeys.includes(key)
        ? prev.pinnedKeys.filter((k) => k !== key)
        : [...prev.pinnedKeys, key],
    }));
  }, []);

  const resetPrefs = useCallback(() => {
    const defaults: GridPrefs = {
      order: defaultOrder,
      hiddenKeys: defaultHidden,
      pinnedKeys: defaultPinned,
      density: "comfortable",
    };
    setPrefs(defaults);
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  }, [defaultOrder, defaultHidden, defaultPinned, storageKey]);

  const orderedColumns = useMemo(() => {
    const map = new Map(columns.map((c) => [c.key, c]));
    const ordered = prefs.order.map((k) => map.get(k)).filter(Boolean) as GridColumn<T>[];
    if (ordered.length === 0 && columns.length > 0) {
      return columns;
    }
    return ordered;
  }, [columns, prefs.order]);

  const visibleColumns = useMemo(() => {
    const visible = orderedColumns.filter(
      (c) => c.locked || !prefs.hiddenKeys.includes(c.key)
    );
    const pinned = visible.filter((c) => prefs.pinnedKeys.includes(c.key));
    const unpinned = visible.filter((c) => !prefs.pinnedKeys.includes(c.key));
    return [...pinned, ...unpinned];
  }, [orderedColumns, prefs.hiddenKeys, prefs.pinnedKeys]);

  const stickyLeftOffsets = useMemo(() => {
    const offsets: Record<string, number> = {};
    let currentLeft = enableSelection ? 44 : 0;
    for (const col of visibleColumns) {
      if (prefs.pinnedKeys.includes(col.key)) {
        offsets[col.key] = currentLeft;
        currentLeft += col.width || 160;
      }
    }
    return offsets;
  }, [visibleColumns, prefs.pinnedKeys, enableSelection]);

  // Identify the last pinned column so the divider shadow renders only on the outer pinned edge
  const lastPinnedKey = useMemo(() => {
    const pinnedVisible = visibleColumns.filter((c) => prefs.pinnedKeys.includes(c.key));
    return pinnedVisible.length > 0
      ? pinnedVisible[pinnedVisible.length - 1].key
      : null;
  }, [visibleColumns, prefs.pinnedKeys]);

  const paginatedRows = useMemo(() => {
    if (isServerPaginated || hidePagination) return data;
    const start = (activePage - 1) * activeLimit;
    return data.slice(start, start + activeLimit);
  }, [data, activePage, activeLimit, isServerPaginated, hidePagination]);

  const allCurrentSelected =
    paginatedRows.length > 0 &&
    paginatedRows.every((r) => selectedIds.includes(String(r[rowKey])));

  const toggleSelectAll = () => {
    if (allCurrentSelected) {
      const currentSet = new Set(paginatedRows.map((r) => String(r[rowKey])));
      setSelectedIds((prev) => prev.filter((id) => !currentSet.has(id)));
    } else {
      const merged = new Set([
        ...selectedIds,
        ...paginatedRows.map((r) => String(r[rowKey])),
      ]);
      setSelectedIds(Array.from(merged));
    }
  };

  const toggleRowSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const getPageNumbers = (): (number | "...")[] => {
    if (activeTotalPages <= 7) {
      return Array.from({ length: activeTotalPages }, (_, i) => i + 1);
    }
    if (activePage <= 3) {
      return [1, 2, 3, 4, "...", activeTotalPages];
    }
    if (activePage >= activeTotalPages - 2) {
      return [
        1,
        "...",
        activeTotalPages - 3,
        activeTotalPages - 2,
        activeTotalPages - 1,
        activeTotalPages,
      ];
    }
    return [1, "...", activePage - 1, activePage, activePage + 1, "...", activeTotalPages];
  };

  const handleQuickJump = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(jumpInput);
    if (
      !Number.isNaN(target) &&
      target >= 1 &&
      target <= activeTotalPages &&
      target !== activePage
    ) {
      handlePageChange(target);
    } else {
      setJumpInput(String(activePage));
    }
  };

  const rowPadClass = prefs.density === "compact" ? "py-2.5" : "py-3.5";
  const iconBtnClass =
    "inline-flex items-center justify-center h-8 w-8 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[#10B981]/50 hover:bg-[#10B981]/10 hover:text-[#059669] dark:hover:text-[#34D399] disabled:opacity-35 disabled:pointer-events-none transition-all cursor-pointer active:scale-95";

  const startRecord = activeTotal === 0 ? 0 : (activePage - 1) * activeLimit + 1;
  const endRecord = Math.min(activePage * activeLimit, activeTotal);
  const canChangeLimit = !isServerPaginated || Boolean(pagination?.onLimitChange);

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {onSearchChange && (
            <div
              role="search"
              className="group flex items-center gap-2 w-full sm:w-80 h-10 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] px-1.5 shadow-2xs hover:border-[#10B981]/50 focus-within:border-[#10B981] focus-within:ring-2 focus-within:ring-[#10B981]/15 transition-all"
            >
              <div className="h-7 w-7 rounded-xl bg-[var(--bg-subtle)] group-focus-within:bg-[#10B981] text-[var(--text-muted)] group-focus-within:text-white flex items-center justify-center shrink-0 transition-colors">
                <Search size={13} />
              </div>

              <input
                type="text"
                inputMode="search"
                role="searchbox"
                name={`dt_filter_${Math.random().toString(36).slice(2, 8)}`}
                value={searchValue}
                onChange={(e) => {
                  if (document.activeElement !== e.currentTarget) return;
                  onSearchChange(e.target.value);
                }}
                placeholder={searchPlaceholder}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                data-lpignore="true"
                data-1p-ignore="true"
                data-bwignore="true"
                data-form-type="other"
                readOnly
                onPointerDown={(e) => e.currentTarget.removeAttribute("readOnly")}
                onFocus={(e) => e.currentTarget.removeAttribute("readOnly")}
                onBlur={(e) => e.currentTarget.setAttribute("readOnly", "true")}
                className="w-full bg-transparent text-xs font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
              />

              {searchValue && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  title="Clear search"
                  className="shrink-0 rounded-xl bg-[var(--bg-subtle)] hover:bg-rose-500/15 hover:text-rose-500 px-2 py-1 text-[10.5px] font-bold text-[var(--text-secondary)] transition-colors cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          )}

          <AnimatePresence>
            {selectedIds.length > 0 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                className="inline-flex items-center gap-2.5 rounded-full bg-[#111827] text-white px-4 py-2 text-xs leading-none font-semibold shadow-md whitespace-nowrap"
              >
                <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                <span>{selectedIds.length} selected</span>
                {onBulkDelete && (
                  <button
                    onClick={() => {
                      onBulkDelete(selectedIds);
                      setSelectedIds([]);
                    }}
                    className="ml-1 text-rose-400 hover:text-rose-300 underline cursor-pointer"
                  >
                    Delete
                  </button>
                )}
                <button
                  onClick={() => setSelectedIds([])}
                  className="ml-1 text-neutral-400 hover:text-white cursor-pointer"
                >
                  Clear
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {toolbarExtras}
        </div>

        <div className="flex items-center gap-2">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              title="Refresh dataset"
              className={COMMON_UI.pillBtnGhost}
            >
              <RefreshCw
                size={14}
                className={loading ? "animate-spin text-[#10B981]" : ""}
              />
            </button>
          )}

          <div className="relative" ref={popoverRef}>
            <button
              type="button"
              onClick={() => setPopoverOpen((o) => !o)}
              className={COMMON_UI.pillBtnGhost}
            >
              <Columns3 size={14} className="text-[#10B981]" />
              <span>
                Columns ({visibleColumns.length}/{columns.length})
              </span>
            </button>

            <AnimatePresence>
              {popoverOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  className="absolute right-0 mt-2 w-72 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-3.5 shadow-2xl z-40"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-[var(--text-primary)]">
                      Customize & Pin Columns
                    </span>
                    <button
                      type="button"
                      onClick={resetPrefs}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#059669] dark:text-[#34D399] hover:underline cursor-pointer"
                    >
                      <RotateCcw size={11} />
                      Reset
                    </button>
                  </div>

                  <input
                    type="text"
                    value={colSearch}
                    onChange={(e) => setColSearch(e.target.value)}
                    placeholder="Find column..."
                    className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs mb-2 outline-none focus:border-[#10B981]"
                  />

                  <div className="max-h-60 overflow-y-auto flex flex-col gap-1 pr-1">
                    {orderedColumns
                      .filter((c) =>
                        c.title.toLowerCase().includes(colSearch.toLowerCase())
                      )
                      .map((col) => {
                        const isVis =
                          col.locked || !prefs.hiddenKeys.includes(col.key);
                        const isPin = prefs.pinnedKeys.includes(col.key);
                        return (
                          <div
                            key={col.key}
                            draggable
                            onDragStart={() => setDraggedKey(col.key)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                              if (draggedKey) reorderColumns(draggedKey, col.key);
                              setDraggedKey(null);
                            }}
                            className="flex items-center justify-between px-2 py-1.5 rounded-xl bg-[var(--bg-subtle)]/75 hover:bg-[var(--bg-subtle)] text-xs cursor-grab"
                          >
                            <label className="flex items-center gap-2 cursor-pointer select-none">
                              <GripVertical
                                size={13}
                                className="text-[var(--text-muted)]"
                              />
                              <input
                                type="checkbox"
                                checked={isVis}
                                disabled={col.locked}
                                onChange={() => toggleVisibility(col.key)}
                                className="accent-[#10B981] rounded cursor-pointer"
                              />
                              <span className="font-medium text-[var(--text-primary)]">
                                {col.title}
                              </span>
                            </label>

                            <button
                              type="button"
                              onClick={() => togglePin(col.key)}
                              title={isPin ? "Unpin column" : "Pin column left"}
                              className="p-1 rounded-lg hover:bg-[var(--bg-card)] cursor-pointer"
                            >
                              {isPin ? (
                                <Pin size={12} className="text-[#10B981]" />
                              ) : (
                                <PinOff size={12} className="text-[var(--text-muted)]" />
                              )}
                            </button>
                          </div>
                        );
                      })}
                  </div>

                  <div className="border-t border-[var(--border-color)] mt-2.5 pt-2.5 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      Row Density
                    </span>
                    <div className="inline-flex rounded-full bg-[var(--bg-subtle)] p-0.5 text-[11px]">
                      {(["compact", "comfortable"] as const).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setPrefs((p) => ({ ...p, density: d }))}
                          className={`px-2.5 py-1 rounded-full capitalize font-semibold leading-none cursor-pointer transition-all ${prefs.density === d
                            ? "bg-[#10B981] text-white"
                            : "text-[var(--text-secondary)]"
                            }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Fixed-Height Scrollable Table Container */}
      <div
        style={{ height: tableHeight, minHeight: "340px" }}
        className="w-full overflow-auto rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-[0_2px_12px_-2px_rgba(16,185,129,0.06)] flex flex-col justify-between"
      >
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-30 bg-[var(--grid-header)] shadow-[0_2px_0_0_rgba(16,185,129,0.28)]">
            <tr>
              {enableSelection && (
                <th
                  style={{ width: 44, minWidth: 44, maxWidth: 44 }}
                  className={`sticky left-0 z-40 px-3.5 py-3.5 bg-[var(--grid-header)] ${!lastPinnedKey
                    ? "border-r border-[var(--border-color)] shadow-[4px_0_12px_-4px_rgba(17,24,39,0.14)]"
                    : ""
                    }`}
                >
                  <input
                    type="checkbox"
                    checked={allCurrentSelected}
                    onChange={toggleSelectAll}
                    className="accent-[#10B981] w-3.5 h-3.5 rounded cursor-pointer"
                  />
                </th>
              )}

              {visibleColumns.map((col) => {
                const isPinned = prefs.pinnedKeys.includes(col.key);
                const isLastPinned = col.key === lastPinnedKey;
                const leftOffset = stickyLeftOffsets[col.key];
                return (
                  <th
                    key={col.key}
                    draggable
                    onDragStart={() => setDraggedKey(col.key)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (draggedKey && draggedKey !== col.key) setOverKey(col.key);
                    }}
                    onDragLeave={() => {
                      if (overKey === col.key) setOverKey(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (draggedKey) reorderColumns(draggedKey, col.key);
                      setDraggedKey(null);
                      setOverKey(null);
                    }}
                    onDragEnd={() => {
                      setDraggedKey(null);
                      setOverKey(null);
                    }}
                    style={{
                      minWidth: col.width || 150,
                      width: isPinned ? col.width || 150 : undefined,
                      left: isPinned ? leftOffset : undefined,
                    }}
                    className={`group px-3.5 py-3.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#065F46] dark:text-[#A7F3D0] bg-[var(--grid-header)] select-none cursor-grab whitespace-nowrap transition-colors ${isPinned
                      ? `sticky z-40 ${isLastPinned
                        ? "border-r border-[var(--border-color)] shadow-[4px_0_12px_-4px_rgba(17,24,39,0.14)]"
                        : ""
                      }`
                      : ""
                      } ${draggedKey === col.key ? "crm-th-dragging" : ""} ${overKey === col.key ? "crm-th-over" : ""
                      }`}
                  >
                    <div
                      className={`inline-flex items-center gap-1.5 ${col.align === "center"
                        ? "justify-center w-full"
                        : col.align === "right"
                          ? "justify-end w-full"
                          : ""
                        }`}
                    >
                      <GripVertical
                        size={12}
                        className="text-[#10B981]/60 group-hover:text-[#10B981] shrink-0 transition-colors"
                      />
                      <span>{col.title}</span>
                      {isPinned && <Pin size={10} className="text-[#10B981]" />}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--border-color)] text-[13px]">
            {loading ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <tr key={idx} className="animate-pulse bg-[var(--bg-card)]">
                  {enableSelection && (
                    <td className="sticky left-0 z-20 px-3.5 py-3.5 bg-[var(--bg-card)]">
                      <div className="h-4 w-4 rounded bg-[var(--bg-subtle)]" />
                    </td>
                  )}
                  {visibleColumns.map((col) => (
                    <td key={col.key} className="px-3.5 py-3.5">
                      <div className="h-4 w-3/4 rounded-md bg-[var(--bg-subtle)]" />
                    </td>
                  ))}
                </tr>
              ))
            ) : paginatedRows.length === 0 ? (
              <tr>
                <td
                  colSpan={visibleColumns.length + (enableSelection ? 1 : 0)}
                  className="py-16 text-center text-sm text-[var(--text-muted)]"
                >
                  No matching records found.
                </td>
              </tr>
            ) : (
              paginatedRows.map((row, rowIdx) => {
                const id = String(row[rowKey] ?? rowIdx);
                const isSelected = selectedIds.includes(id);
                const isEven = rowIdx % 2 === 1;
                const rowIndex = rowIdx;
                const serialNumber = (activePage - 1) * activeLimit + rowIdx + 1;

                // Solid opaque surface classes so scrolled cells NEVER bleed behind pinned columns
                const rowSurfaceClass = isSelected
                  ? "bg-emerald-50 dark:bg-[#063729]"
                  : isEven
                    ? "bg-[var(--bg-subtle)]"
                    : "bg-[var(--bg-card)]";

                const stickySurfaceClass = isSelected
                  ? "bg-emerald-50 dark:bg-[#063729] group-hover:bg-emerald-100/90 dark:group-hover:bg-[#084534]"
                  : isEven
                    ? "bg-[var(--bg-subtle)] group-hover:bg-[var(--bg-card)]"
                    : "bg-[var(--bg-card)] group-hover:bg-[var(--bg-subtle)]";

                return (
                  <motion.tr
                    key={`${activePage}-${id}`}
                    initial={{ opacity: 0, x: pageDirection * 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 380,
                      damping: 30,
                      delay: Math.min(rowIdx * 0.014, 0.16),
                    }}
                    className={`group transition-colors hover:bg-[var(--grid-hover)] ${rowSurfaceClass}`}
                  >
                    {enableSelection && (
                      <td
                        style={{ width: 44, minWidth: 44, maxWidth: 44 }}
                        className={`sticky left-0 z-20 px-3.5 ${rowPadClass} ${stickySurfaceClass} transition-colors ${!lastPinnedKey
                          ? "border-r border-[var(--border-color)] shadow-[4px_0_12px_-4px_rgba(17,24,39,0.12)]"
                          : ""
                          }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRowSelect(id)}
                          className="accent-[#10B981] w-3.5 h-3.5 rounded cursor-pointer"
                        />
                      </td>
                    )}

                    {visibleColumns.map((col, colIdx) => {
                      const isPinned = prefs.pinnedKeys.includes(col.key);
                      const isLastPinned = col.key === lastPinnedKey;
                      const leftOffset = stickyLeftOffsets[col.key];
                      const cellContent = col.render
                        ? col.render(row, rowIndex)
                        : col.accessor
                          ? col.accessor(row, rowIndex)
                          : col.key === "srNo"
                            ? String(serialNumber).padStart(2, "0")
                            : row[col.key] ?? "—";

                      return (
                        <td
                          key={col.key}
                          style={{
                            left: isPinned ? leftOffset : undefined,
                            width: isPinned ? col.width || 150 : undefined,
                            minWidth: col.width || 150,
                          }}
                          className={`relative px-3.5 ${rowPadClass} text-[var(--text-primary)] ${isPinned
                            ? `sticky z-20 ${stickySurfaceClass} transition-colors ${isLastPinned
                              ? "border-r border-[var(--border-color)] shadow-[4px_0_12px_-4px_rgba(17,24,39,0.12)]"
                              : ""
                            }`
                            : "z-0"
                            } ${col.align === "center"
                              ? "text-center"
                              : col.align === "right"
                                ? "text-right"
                                : ""
                            }`}
                        >
                          {colIdx === 0 && !enableSelection && (
                            <span className="pointer-events-none absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#10B981] opacity-0 group-hover:opacity-100 transition-opacity duration-150" />
                          )}
                          {cellContent}
                        </td>
                      );
                    })}
                  </motion.tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Fixed-Position Pill Pagination Bar */}
      {!hidePagination && activeTotal > 0 && (
        <div className="flex flex-col lg:flex-row items-center justify-between gap-3.5 pt-3 border-t border-[var(--border-color)] shrink-0">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-xs">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-subtle)]/90 border border-[var(--border-color)] px-3.5 py-1.5 text-[var(--text-secondary)] overflow-hidden">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              <span className="inline-flex items-center gap-1">
                <span>Showing</span>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.strong
                    key={`${startRecord}-${endRecord}`}
                    initial={{ opacity: 0, y: pageDirection * 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: pageDirection * -8 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className="inline-block font-bold text-[var(--text-primary)] tabular-nums"
                  >
                    {startRecord}–{endRecord}
                  </motion.strong>
                </AnimatePresence>
                <span>of</span>
                <strong className="font-bold text-[var(--text-primary)] tabular-nums">
                  {activeTotal}
                </strong>
              </span>
            </div>

            {canChangeLimit && (
              <div className="relative" ref={limitDropdownRef}>
                <button
                  type="button"
                  onClick={() => setLimitOpen((o) => !o)}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[#10B981]/50 px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] shadow-2xs transition-all cursor-pointer"
                >
                  <span className="text-[var(--text-muted)] font-medium">Rows:</span>
                  <span className="font-bold text-[#059669] dark:text-[#34D399]">
                    {activeLimit}
                  </span>
                  <ChevronDown
                    size={13}
                    className={`text-[var(--text-muted)] transition-transform duration-200 ${limitOpen ? "rotate-180 text-[#10B981]" : ""
                      }`}
                  />
                </button>

                <AnimatePresence>
                  {limitOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={{ duration: 0.15 }}
                      className="absolute bottom-full left-0 mb-2 w-36 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-1.5 shadow-xl z-40"
                    >
                      {pageSizeOptions.map((size) => {
                        const active = size === activeLimit;
                        return (
                          <button
                            key={size}
                            type="button"
                            onClick={() => {
                              handleLimitChange(size);
                              setLimitOpen(false);
                            }}
                            className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${active
                              ? "bg-[#10B981]/15 text-[#059669] dark:text-[#34D399] font-bold"
                              : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                              }`}
                          >
                            <span>{size} / page</span>
                            {active && <Check size={13} className="text-[#10B981]" />}
                          </button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                title="First Page"
                disabled={activePage <= 1}
                onClick={() => handlePageChange(1)}
                className={iconBtnClass}
              >
                <ChevronsLeft size={14} />
              </button>

              <button
                type="button"
                title="Previous Page"
                disabled={activePage <= 1}
                onClick={() => handlePageChange(activePage - 1)}
                className={iconBtnClass}
              >
                <ChevronLeft size={14} />
              </button>

              <div className="relative inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)]/75 p-1 mx-0.5">
                {getPageNumbers().map((item, idx) =>
                  item === "..." ? (
                    <span
                      key={`ellipsis-${idx}`}
                      className="px-2 text-xs font-bold text-[var(--text-muted)] select-none"
                    >
                      •••
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handlePageChange(item)}
                      className={`relative h-7 min-w-[28px] px-2.5 rounded-full text-xs font-bold transition-colors duration-150 cursor-pointer ${activePage === item
                        ? "text-white"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                    >
                      {activePage === item && (
                        <>
                          <motion.span
                            key={`splash-${activePage}`}
                            initial={{ scale: 0.75, opacity: 0.65 }}
                            animate={{ scale: 1.45, opacity: 0 }}
                            transition={{ duration: 0.45, ease: "easeOut" }}
                            className="pointer-events-none absolute inset-0 rounded-full border border-[#10B981]"
                          />

                          <motion.span
                            layoutId={`jsa_water_drop_${gridId}`}
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 26,
                              mass: 0.75,
                            }}
                            className="absolute inset-0 rounded-full bg-gradient-to-b from-[#34D399] via-[#10B981] to-[#059669] shadow-[0_3px_10px_rgba(16,185,129,0.45),inset_0_1px_1px_rgba(255,255,255,0.45)]"
                          />
                        </>
                      )}

                      <motion.span
                        animate={
                          activePage === item
                            ? { scale: [1, 1.15, 1] }
                            : { scale: 1 }
                        }
                        transition={{ duration: 0.28, ease: "easeOut" }}
                        className="relative z-10 inline-block"
                      >
                        {item}
                      </motion.span>
                    </button>
                  )
                )}
              </div>

              <button
                type="button"
                title="Next Page"
                disabled={activePage >= activeTotalPages}
                onClick={() => handlePageChange(activePage + 1)}
                className={iconBtnClass}
              >
                <ChevronRight size={14} />
              </button>

              <button
                type="button"
                title="Last Page"
                disabled={activePage >= activeTotalPages}
                onClick={() => handlePageChange(activeTotalPages)}
                className={iconBtnClass}
              >
                <ChevronsRight size={14} />
              </button>
            </div>

            {showQuickJump && activeTotalPages > 1 && (
              <form
                onSubmit={handleQuickJump}
                className="hidden sm:inline-flex items-center gap-1.5 pl-2 border-l border-[var(--border-color)] text-xs text-[var(--text-muted)]"
              >
                <span>Go to</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={jumpInput}
                  onChange={(e) => setJumpInput(e.target.value.replace(/\D/g, ""))}
                  onBlur={handleQuickJump}
                  aria-label="Jump to page"
                  className="w-11 h-7 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] text-center text-xs font-bold text-[var(--text-primary)] outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/15 transition-all"
                />
                <span>/ {activeTotalPages}</span>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}