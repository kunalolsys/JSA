import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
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

interface GridPrefs {
  order: string[];
  hiddenKeys: string[];
  pinnedKeys: string[];
  density: "compact" | "comfortable";
}

interface SyneticaDataGridProps<T extends Record<string, any>> {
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
}

export function SyneticaDataGrid<T extends Record<string, any>>({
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
}: SyneticaDataGridProps<T>) {
  const storageKey = `synetica_v3_grid_${gridId}`;
  const defaultOrder = useMemo(() => columns.map((c) => c.key), [columns]);
  const defaultHidden = useMemo(
    () => columns.filter((c) => c.defaultVisible === false).map((c) => c.key),
    [columns]
  );
  const defaultPinned = useMemo(
    () => columns.filter((c) => c.pinned).map((c) => c.key),
    [columns]
  );

  const [prefs, setPrefs] = useState<GridPrefs>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        const set = new Set(parsed.order || []);
        return {
          order: [
            ...(parsed.order || []).filter((k: string) => defaultOrder.includes(k)),
            ...defaultOrder.filter((k) => !set.has(k)),
          ],
          hiddenKeys: parsed.hiddenKeys || defaultHidden,
          pinnedKeys: parsed.pinnedKeys || defaultPinned,
          density: parsed.density || "comfortable",
        };
      }
    } catch {
      // ignore
    }
    return {
      order: defaultOrder,
      hiddenKeys: defaultHidden,
      pinnedKeys: defaultPinned,
      density: "comfortable",
    };
  });

  const [popoverOpen, setPopoverOpen] = useState(false);
  const [colSearch, setColSearch] = useState("");
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(prefs));
  }, [prefs, storageKey]);

  useEffect(() => {
    setPage(1);
  }, [data.length, searchValue]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const reorderColumns = (fromKey: string, toKey: string) => {
    if (!fromKey || !toKey || fromKey === toKey) return;
    setPrefs((prev) => {
      const next = [...prev.order];
      const fromIdx = next.indexOf(fromKey);
      const toIdx = next.indexOf(toKey);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const [item] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, item);
      return { ...prev, order: next };
    });
  };

  const toggleVisibility = (key: string) => {
    setPrefs((prev) => ({
      ...prev,
      hiddenKeys: prev.hiddenKeys.includes(key)
        ? prev.hiddenKeys.filter((k) => k !== key)
        : [...prev.hiddenKeys, key],
    }));
  };

  const togglePin = (key: string) => {
    setPrefs((prev) => ({
      ...prev,
      pinnedKeys: prev.pinnedKeys.includes(key)
        ? prev.pinnedKeys.filter((k) => k !== key)
        : [...prev.pinnedKeys, key],
    }));
  };

  const resetPrefs = () => {
    setPrefs({
      order: defaultOrder,
      hiddenKeys: defaultHidden,
      pinnedKeys: defaultPinned,
      density: "comfortable",
    });
    localStorage.removeItem(storageKey);
  };

  const orderedColumns = useMemo(() => {
    const map = new Map(columns.map((c) => [c.key, c]));
    return prefs.order.map((k) => map.get(k)).filter(Boolean) as GridColumn<T>[];
  }, [columns, prefs.order]);

  const visibleColumns = useMemo(() => {
    const visible = orderedColumns.filter(
      (c) => c.locked || !prefs.hiddenKeys.includes(c.key)
    );
    const pinned = visible.filter((c) => prefs.pinnedKeys.includes(c.key));
    const unpinned = visible.filter((c) => !prefs.pinnedKeys.includes(c.key));
    return [...pinned, ...unpinned];
  }, [orderedColumns, prefs]);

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

  const totalPages = Math.max(1, Math.ceil(data.length / pageSize));
  const paginatedRows = useMemo(() => {
    const start = (page - 1) * pageSize;
    return data.slice(start, start + pageSize);
  }, [data, page, pageSize]);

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

  const rowPadClass = prefs.density === "compact" ? "py-2.5" : "py-3.5";

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {onSearchChange && (
            <div className="relative w-72">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="text"
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)]/80 focus:bg-[var(--bg-card)] pl-9 pr-4 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/15 transition-all"
              />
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
              <RefreshCw size={14} className={loading ? "animate-spin text-[#10B981]" : ""} />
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
                          className={`px-2.5 py-1 rounded-full capitalize font-semibold leading-none cursor-pointer transition-all ${
                            prefs.density === d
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

      {/* Theme-Matched Table Surface with Emerald Accent Header Bar */}
      <div className="w-full overflow-x-auto rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-[0_2px_12px_-2px_rgba(16,185,129,0.06)]">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-[var(--grid-header)] border-b-2 border-[#10B981]/30">
              {enableSelection && (
                <th className="sticky left-0 z-20 w-11 px-3.5 py-3.5 bg-[var(--grid-header)]">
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
                      left: isPinned ? leftOffset : undefined,
                    }}
                    className={`group px-3.5 py-3.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#065F46] dark:text-[#A7F3D0] select-none cursor-grab whitespace-nowrap transition-colors ${
                      isPinned
                        ? "sticky z-20 bg-[var(--grid-header)] shadow-[2px_0_8px_-2px_rgba(16,185,129,0.12)]"
                        : ""
                    } ${draggedKey === col.key ? "synetica-th-dragging" : ""} ${
                      overKey === col.key ? "synetica-th-over" : ""
                    }`}
                  >
                    <div
                      className={`inline-flex items-center gap-1.5 ${
                        col.align === "center"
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
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx} className="animate-pulse">
                  {enableSelection && (
                    <td className="px-3.5 py-3.5">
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
                  className="py-12 text-center text-sm text-[var(--text-muted)]"
                >
                  No matching records found.
                </td>
              </tr>
            ) : (
              paginatedRows.map((row, rowIdx) => {
                const id = String(row[rowKey] || rowIdx);
                const isSelected = selectedIds.includes(id);
                const isEven = rowIdx % 2 === 1;
                return (
                  <motion.tr
                    key={id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, delay: Math.min(rowIdx * 0.025, 0.25) }}
                    className={`transition-colors hover:bg-[var(--grid-hover)] ${
                      isSelected
                        ? "bg-emerald-500/10"
                        : isEven
                          ? "bg-[var(--bg-subtle)]/35"
                          : "bg-[var(--bg-card)]"
                    }`}
                  >
                    {enableSelection && (
                      <td
                        className={`sticky left-0 z-10 px-3.5 ${rowPadClass} bg-inherit`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRowSelect(id)}
                          className="accent-[#10B981] w-3.5 h-3.5 rounded cursor-pointer"
                        />
                      </td>
                    )}

                    {visibleColumns.map((col) => {
                      const isPinned = prefs.pinnedKeys.includes(col.key);
                      const leftOffset = stickyLeftOffsets[col.key];
                      const cellContent = col.render
                        ? col.render(row, (page - 1) * pageSize + rowIdx)
                        : col.accessor
                          ? col.accessor(row, (page - 1) * pageSize + rowIdx)
                          : row[col.key] ?? "—";

                      return (
                        <td
                          key={col.key}
                          style={{
                            left: isPinned ? leftOffset : undefined,
                          }}
                          className={`px-3.5 ${rowPadClass} text-[var(--text-primary)] ${
                            isPinned
                              ? "sticky z-10 bg-inherit shadow-[2px_0_8px_-2px_rgba(0,0,0,0.05)]"
                              : ""
                          } ${
                            col.align === "center"
                              ? "text-center"
                              : col.align === "right"
                                ? "text-right"
                                : ""
                          }`}
                        >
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

      {/* Pagination Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-2.5">
          <span>
            Showing{" "}
            <strong className="text-[var(--text-primary)]">
              {data.length === 0 ? 0 : (page - 1) * pageSize + 1}
            </strong>
            –
            <strong className="text-[var(--text-primary)]">
              {Math.min(page * pageSize, data.length)}
            </strong>{" "}
            of <strong className="text-[var(--text-primary)]">{data.length}</strong>{" "}
            results
          </span>

          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] px-3 py-1 text-xs font-semibold outline-none cursor-pointer"
          >
            {[10, 25, 50, 100].map((s) => (
              <option key={s} value={s}>
                {s} / page
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="w-8 h-8 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] flex items-center justify-center disabled:opacity-40 hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
          >
            <ChevronLeft size={14} />
          </button>

          {Array.from({ length: totalPages }).map((_, idx) => {
            const pNum = idx + 1;
            const active = pNum === page;
            return (
              <button
                key={pNum}
                type="button"
                onClick={() => setPage(pNum)}
                className={`w-8 h-8 rounded-full text-xs font-bold leading-none transition-all cursor-pointer shrink-0 ${
                  active
                    ? "bg-[#10B981] text-white shadow-sm"
                    : "border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                {pNum}
              </button>
            );
          })}

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="w-8 h-8 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] flex items-center justify-center disabled:opacity-40 hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
