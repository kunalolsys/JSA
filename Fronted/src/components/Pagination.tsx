import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
} from "lucide-react";

export interface PaginationMeta {
    page: number;
    limit: number;
    total?: number;
    totalRecords?: number;
    totalPages: number;
}

interface PaginationProps {
    meta: PaginationMeta;
    onPageChange: (page: number) => void;
    onLimitChange?: (limit: number) => void;
    pageSizeOptions?: number[];
    showQuickJump?: boolean;
}

export const Pagination: React.FC<PaginationProps> = ({
    meta,
    onPageChange,
    onLimitChange,
    pageSizeOptions = [5,10, 20, 50, 100],
    showQuickJump = true,
}) => {
    const { page = 1, limit = 10 } = meta;
    const total = meta.totalRecords ?? meta.total ?? 0;
    const totalPages = Math.max(1, meta.totalPages || Math.ceil(total / limit) || 1);

    const [limitOpen, setLimitOpen] = useState(false);
    const [jumpInput, setJumpInput] = useState(String(page));
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setJumpInput(String(page));
    }, [page]);

    useEffect(() => {
        const handleOutside = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setLimitOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, []);

    if (total === 0) return null;

    const startRecord = (page - 1) * limit + 1;
    const endRecord = Math.min(page * limit, total);

    const getPageNumbers = (): (number | "...")[] => {
        if (totalPages <= 7) {
            return Array.from({ length: totalPages }, (_, i) => i + 1);
        }
        if (page <= 3) {
            return [1, 2, 3, 4, "...", totalPages];
        }
        if (page >= totalPages - 2) {
            return [1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
        }
        return [1, "...", page - 1, page, page + 1, "...", totalPages];
    };

    const handleQuickJump = (e: React.FormEvent) => {
        e.preventDefault();
        const target = Number(jumpInput);
        if (!Number.isNaN(target) && target >= 1 && target <= totalPages && target !== page) {
            onPageChange(target);
        } else {
            setJumpInput(String(page));
        }
    };

    const iconBtnClass =
        "inline-flex items-center justify-center h-8 w-8 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[#10B981]/50 hover:bg-[#10B981]/10 hover:text-[#059669] dark:hover:text-[#34D399] disabled:opacity-35 disabled:pointer-events-none transition-all cursor-pointer active:scale-95";

    return (
        <div className="flex flex-col lg:flex-row items-center justify-between gap-3.5 pt-4 mt-4 border-t border-[var(--border-color)]">
            {/* Left: Summary Badge + Custom Rows-Per-Page Dropdown */}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-xs">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-subtle)]/90 border border-[var(--border-color)] px-3.5 py-1.5 text-[var(--text-secondary)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                    <span>
                        Showing{" "}
                        <strong className="font-bold text-[var(--text-primary)]">{startRecord}</strong>
                        –
                        <strong className="font-bold text-[var(--text-primary)]">{endRecord}</strong>{" "}
                        of <strong className="font-bold text-[var(--text-primary)]">{total}</strong>
                    </span>
                </div>

                {onLimitChange && (
                    <div className="relative" ref={dropdownRef}>
                        <button
                            type="button"
                            onClick={() => setLimitOpen((o) => !o)}
                            className="inline-flex items-center gap-2 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[#10B981]/50 px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] shadow-2xs transition-all cursor-pointer"
                        >
                            <span className="text-[var(--text-muted)] font-medium">Rows:</span>
                            <span className="font-bold text-[#059669] dark:text-[#34D399]">{limit}</span>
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
                                        const active = size === limit;
                                        return (
                                            <button
                                                key={size}
                                                type="button"
                                                onClick={() => {
                                                    onLimitChange(size);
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

            {/* Right: Pill Page Navigation + Quick Page Jump */}
            <div className="flex flex-wrap items-center justify-center gap-2">
                <div className="inline-flex items-center gap-1">
                    <button
                        type="button"
                        title="First Page"
                        disabled={page <= 1}
                        onClick={() => onPageChange(1)}
                        className={iconBtnClass}
                    >
                        <ChevronsLeft size={14} />
                    </button>

                    <button
                        type="button"
                        title="Previous Page"
                        disabled={page <= 1}
                        onClick={() => onPageChange(page - 1)}
                        className={iconBtnClass}
                    >
                        <ChevronLeft size={14} />
                    </button>

                    {/* Grouped Pill Track for Page Numbers */}
                    <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)]/75 p-1 mx-0.5">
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
                                    onClick={() => onPageChange(item)}
                                    className={`relative h-7 min-w-[28px] px-2.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${page === item
                                            ? "text-white"
                                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                        }`}
                                >
                                    {page === item && (
                                        <motion.span
                                            layoutId="jsaActivePagePill"
                                            transition={{ type: "spring", stiffness: 380, damping: 30 }}
                                            className="absolute inset-0 rounded-full bg-[#10B981] shadow-[0_2px_8px_rgba(16,185,129,0.38)]"
                                        />
                                    )}
                                    <span className="relative z-10">{item}</span>
                                </button>
                            )
                        )}
                    </div>

                    <button
                        type="button"
                        title="Next Page"
                        disabled={page >= totalPages}
                        onClick={() => onPageChange(page + 1)}
                        className={iconBtnClass}
                    >
                        <ChevronRight size={14} />
                    </button>

                    <button
                        type="button"
                        title="Last Page"
                        disabled={page >= totalPages}
                        onClick={() => onPageChange(totalPages)}
                        className={iconBtnClass}
                    >
                        <ChevronsRight size={14} />
                    </button>
                </div>

                {/* Quick Page Jump (shows when multiple pages exist) */}
                {showQuickJump && totalPages > 1 && (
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
                        <span>/ {totalPages}</span>
                    </form>
                )}
            </div>
        </div>
    );
};