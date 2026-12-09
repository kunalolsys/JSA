import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import { AnimatePresence, motion } from "framer-motion";
import {
    AlertCircle,
    Calendar as CalendarIcon,
    ChevronLeft,
    ChevronRight,
    X,
} from "lucide-react";

export interface CommonDateInputProps {
    label?: string;
    required?: boolean;
    error?: string;
    helperText?: string;
    value: string; // "YYYY-MM-DD" (or "YYYY-MM" for type="month")
    onChange: (val: string) => void;
    onBlur?: () => void;
    type?: "date" | "datetime-local" | "month";
    min?: string;
    max?: string;
    placeholder?: string;
    clearable?: boolean;
    disabled?: boolean;
    size?: "sm" | "md";
    variant?: "rounded" | "pill";
    className?: string;
}

const WEEK_DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
];

export const CommonDateInput: React.FC<CommonDateInputProps> = ({
    label,
    required,
    error,
    helperText,
    value,
    onChange,
    onBlur,
    type = "date",
    min,
    max,
    placeholder = "Select date...",
    clearable = true,
    disabled = false,
    size = "md",
    variant = "rounded",
    className = "",
}) => {
    const id = useId();
    const containerRef = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);

    const parsedValue = useMemo(() => {
        if (!value) return null;
        const d = dayjs(value);
        return d.isValid() ? d : null;
    }, [value]);

    const [viewDate, setViewDate] = useState(() => parsedValue || dayjs());
    const [timeStr, setTimeStr] = useState(() =>
        parsedValue && type === "datetime-local" ? parsedValue.format("HH:mm") : "10:00"
    );

    useEffect(() => {
        if (parsedValue) {
            setViewDate(parsedValue);
            if (type === "datetime-local") {
                setTimeStr(parsedValue.format("HH:mm"));
            }
        }
    }, [parsedValue, type]);

    // Close on outside click
    useEffect(() => {
        const handleOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                if (open) {
                    setOpen(false);
                    onBlur?.();
                }
            }
        };
        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, [open, onBlur]);

    const isDateDisabled = (d: dayjs.Dayjs) => {
        if (min && d.isBefore(dayjs(min), "day")) return true;
        if (max && d.isAfter(dayjs(max), "day")) return true;
        return false;
    };

    const calendarDays = useMemo(() => {
        const startOfMonth = viewDate.startOf("month");
        const startDay = startOfMonth.day();
        const daysInMonth = viewDate.daysInMonth();
        const cells: Array<{ date: dayjs.Dayjs; inMonth: boolean }> = [];

        // Previous month trailing days
        for (let i = startDay - 1; i >= 0; i--) {
            cells.push({ date: startOfMonth.subtract(i + 1, "day"), inMonth: false });
        }
        // Current month days
        for (let d = 1; d <= daysInMonth; d++) {
            cells.push({ date: startOfMonth.date(d), inMonth: true });
        }
        // Next month leading days to fill 42 cells (6 rows)
        const remaining = 42 - cells.length;
        const lastDay = startOfMonth.date(daysInMonth);
        for (let i = 1; i <= remaining; i++) {
            cells.push({ date: lastDay.add(i, "day"), inMonth: false });
        }
        return cells;
    }, [viewDate]);

    const handleSelectDay = (d: dayjs.Dayjs) => {
        if (isDateDisabled(d)) return;
        if (type === "datetime-local") {
            onChange(`${d.format("YYYY-MM-DD")}T${timeStr}`);
        } else {
            onChange(d.format("YYYY-MM-DD"));
            setOpen(false);
            onBlur?.();
        }
    };

    const handleSelectMonth = (monthIdx: number) => {
        const target = viewDate.month(monthIdx);
        onChange(target.format("YYYY-MM"));
        setOpen(false);
        onBlur?.();
    };

    const displayLabel = useMemo(() => {
        if (!parsedValue) return "";
        if (type === "month") return parsedValue.format("MMM YYYY");
        if (type === "datetime-local") return parsedValue.format("DD MMM YYYY, hh:mm A");
        return parsedValue.format("DD MMM YYYY");
    }, [parsedValue, type]);

    const sizeClasses =
        size === "sm" ? "h-9 px-3.5 text-xs" : "h-[42px] px-4 text-[13px]";
    const shapeClasses = variant === "pill" ? "rounded-full" : "rounded-2xl";

    const years = useMemo(() => {
        const cur = dayjs().year();
        return Array.from({ length: 31 }, (_, i) => cur - 20 + i);
    }, []);

    return (
        <div ref={containerRef} className={`relative w-full ${className}`}>
            {label && (
                <label
                    htmlFor={id}
                    className="block text-xs font-bold text-[var(--text-primary)] mb-1.5"
                >
                    {label} {required && <span className="text-rose-500">*</span>}
                </label>
            )}

            {/* Trigger Input Box */}
            <div
                id={id}
                role="button"
                tabIndex={disabled ? -1 : 0}
                onClick={() => !disabled && setOpen((o) => !o)}
                onKeyDown={(e) => {
                    if (!disabled && (e.key === "Enter" || e.key === " ")) {
                        e.preventDefault();
                        setOpen((o) => !o);
                    }
                }}
                className={`group flex items-center justify-between gap-2 border transition-all select-none ${sizeClasses} ${shapeClasses} ${disabled
                        ? "opacity-55 cursor-not-allowed bg-[var(--bg-subtle)]/50 border-[var(--border-color)]"
                        : error
                            ? "bg-rose-500/[0.04] border-rose-500 ring-2 ring-rose-500/15 cursor-pointer"
                            : open
                                ? "bg-[var(--bg-card)] border-[#10B981] ring-2 ring-[#10B981]/20 cursor-pointer"
                                : "bg-[var(--bg-subtle)]/80 hover:bg-[var(--bg-card)] border-[var(--border-color)] hover:border-[#10B981]/50 cursor-pointer"
                    }`}
            >
                <div className="flex items-center gap-2 min-w-0">
                    <CalendarIcon
                        size={14}
                        className={`transition-colors shrink-0 ${error
                                ? "text-rose-500"
                                : open || value
                                    ? "text-[#10B981]"
                                    : "text-[var(--text-muted)] group-hover:text-[#10B981]"
                            }`}
                    />
                    <span
                        className={`truncate font-medium ${displayLabel ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"
                            }`}
                    >
                        {displayLabel || placeholder}
                    </span>
                </div>

                {clearable && value && !disabled && (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onChange("");
                        }}
                        title="Clear date"
                        className="p-0.5 rounded-full text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 transition-colors cursor-pointer shrink-0"
                    >
                        <X size={13} />
                    </button>
                )}
            </div>

            {/* Floating Modern Calendar Popover */}
            <AnimatePresence>
                {open && !disabled && (
                    <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.97 }}
                        transition={{ duration: 0.16 }}
                        className="absolute left-0 mt-2 w-[296px] rounded-[22px] border border-[var(--border-color)] bg-[var(--bg-card)] p-3.5 shadow-[0_18px_40px_-8px_rgba(0,0,0,0.22)] z-50"
                    >
                        {/* Header: Month & Year Switcher */}
                        <div className="flex items-center justify-between gap-1 mb-3">
                            <button
                                type="button"
                                onClick={() =>
                                    setViewDate((d) =>
                                        type === "month" ? d.subtract(1, "year") : d.subtract(1, "month")
                                    )
                                }
                                className="h-8 w-8 rounded-full border border-[var(--border-color)] hover:bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
                            >
                                <ChevronLeft size={14} />
                            </button>

                            <div className="flex items-center gap-1">
                                {type !== "month" && (
                                    <select
                                        value={viewDate.month()}
                                        onChange={(e) => setViewDate(viewDate.month(Number(e.target.value)))}
                                        className="rounded-lg bg-[var(--bg-subtle)] px-2 py-1 text-xs font-bold text-[var(--text-primary)] outline-none cursor-pointer"
                                    >
                                        {MONTHS.map((m, idx) => (
                                            <option key={m} value={idx}>
                                                {m}
                                            </option>
                                        ))}
                                    </select>
                                )}
                                <select
                                    value={viewDate.year()}
                                    onChange={(e) => setViewDate(viewDate.year(Number(e.target.value)))}
                                    className="rounded-lg bg-[var(--bg-subtle)] px-2 py-1 text-xs font-bold text-[var(--text-primary)] outline-none cursor-pointer"
                                >
                                    {years.map((y) => (
                                        <option key={y} value={y}>
                                            {y}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <button
                                type="button"
                                onClick={() =>
                                    setViewDate((d) =>
                                        type === "month" ? d.add(1, "year") : d.add(1, "month")
                                    )
                                }
                                className="h-8 w-8 rounded-full border border-[var(--border-color)] hover:bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
                            >
                                <ChevronRight size={14} />
                            </button>
                        </div>

                        {type === "month" ? (
                            <div className="grid grid-cols-3 gap-1.5">
                                {MONTHS.map((m, idx) => {
                                    const isSel =
                                        parsedValue &&
                                        parsedValue.year() === viewDate.year() &&
                                        parsedValue.month() === idx;
                                    return (
                                        <button
                                            key={m}
                                            type="button"
                                            onClick={() => handleSelectMonth(idx)}
                                            className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${isSel
                                                    ? "bg-[#10B981] text-white shadow-sm"
                                                    : "hover:bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                                                }`}
                                        >
                                            {m.slice(0, 3)}
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <>
                                {/* Weekday Header */}
                                <div className="grid grid-cols-7 mb-1 text-center">
                                    {WEEK_DAYS.map((wd) => (
                                        <span
                                            key={wd}
                                            className="text-[10.5px] font-bold uppercase text-[var(--text-muted)] py-1"
                                        >
                                            {wd}
                                        </span>
                                    ))}
                                </div>

                                {/* Days Grid */}
                                <div className="grid grid-cols-7 gap-0.5">
                                    {calendarDays.map(({ date, inMonth }, idx) => {
                                        const isSelected = parsedValue && date.isSame(parsedValue, "day");
                                        const isToday = date.isSame(dayjs(), "day");
                                        const isBlocked = isDateDisabled(date);

                                        return (
                                            <button
                                                key={idx}
                                                type="button"
                                                disabled={isBlocked}
                                                onClick={() => handleSelectDay(date)}
                                                className={`h-8 w-8 mx-auto rounded-full text-xs font-semibold flex items-center justify-center transition-all ${isBlocked
                                                        ? "opacity-25 cursor-not-allowed"
                                                        : isSelected
                                                            ? "bg-[#10B981] text-white font-extrabold shadow-[0_4px_12px_rgba(16,185,129,0.45)] cursor-pointer"
                                                            : isToday
                                                                ? "border border-[#10B981] text-[#059669] dark:text-[#34D399] font-bold cursor-pointer"
                                                                : inMonth
                                                                    ? "text-[var(--text-primary)] hover:bg-[#10B981]/15 cursor-pointer"
                                                                    : "text-[var(--text-muted)]/55 hover:bg-[var(--bg-subtle)] cursor-pointer"
                                                    }`}
                                            >
                                                {date.date()}
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* Time input if datetime-local */}
                                {type === "datetime-local" && (
                                    <div className="mt-2.5 pt-2.5 border-t border-[var(--border-color)] flex items-center justify-between gap-2">
                                        <span className="text-[11px] font-bold text-[var(--text-secondary)]">
                                            Time:
                                        </span>
                                        <input
                                            type="time"
                                            value={timeStr}
                                            onChange={(e) => {
                                                setTimeStr(e.target.value);
                                                const baseD = parsedValue || dayjs();
                                                onChange(`${baseD.format("YYYY-MM-DD")}T${e.target.value}`);
                                            }}
                                            className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2 py-1 text-xs font-bold text-[var(--text-primary)] outline-none"
                                        />
                                    </div>
                                )}
                            </>
                        )}

                        {/* Footer Shortcuts */}
                        <div className="mt-3 pt-2.5 border-t border-[var(--border-color)] flex items-center justify-between">
                            <button
                                type="button"
                                onClick={() => {
                                    const today = dayjs();
                                    if (!isDateDisabled(today)) {
                                        setViewDate(today);
                                        handleSelectDay(today);
                                    }
                                }}
                                className="text-[11px] font-bold text-[#059669] dark:text-[#34D399] hover:underline cursor-pointer"
                            >
                                Today ({dayjs().format("DD MMM")})
                            </button>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                className="text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                                Done
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Error / Helper */}
            <AnimatePresence mode="wait">
                {error ? (
                    <motion.p
                        key="error"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.15 }}
                        className="mt-1.5 flex items-center gap-1 text-[11.5px] font-semibold text-rose-500 m-0"
                    >
                        <AlertCircle size={12} className="shrink-0" />
                        <span>{error}</span>
                    </motion.p>
                ) : helperText ? (
                    <p key="helper" className="mt-1 text-[11px] text-[var(--text-muted)] m-0">
                        {helperText}
                    </p>
                ) : null}
            </AnimatePresence>
        </div>
    );
};