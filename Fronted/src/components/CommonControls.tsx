import React from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";

/* 1. SPRING SWITCH TOGGLE (Active/Inactive, Notifications, Auto-Sync) */
interface CommonSwitchProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label?: string;
    description?: string;
    disabled?: boolean;
}

export const CommonSwitch: React.FC<CommonSwitchProps> = ({
    checked,
    onChange,
    label,
    description,
    disabled = false,
}) => (
    <label
        className={`inline-flex items-center justify-between gap-3 select-none ${disabled ? "opacity-55 cursor-not-allowed" : "cursor-pointer"
            }`}
    >
        {(label || description) && (
            <div className="min-w-0">
                {label && (
                    <div className="text-xs font-bold text-[var(--text-primary)]">{label}</div>
                )}
                {description && (
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        {description}
                    </div>
                )}
            </div>
        )}

        <button
            type="button"
            role="switch"
            aria-checked={checked}
            disabled={disabled}
            onClick={() => !disabled && onChange(!checked)}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 cursor-pointer ${checked
                    ? "bg-[#10B981] shadow-[0_2px_8px_rgba(16,185,129,0.4)]"
                    : "bg-[var(--bg-subtle)] border border-[var(--border-color)]"
                }`}
        >
            <motion.span
                layout
                transition={{ type: "spring", stiffness: 500, damping: 32 }}
                className={`h-5 w-5 rounded-full bg-white shadow-sm ${checked ? "translate-x-5" : "translate-x-0"
                    }`}
            />
        </button>
    </label>
);

/* 2. CUSTOM EMERALD CHECKBOX */
interface CommonCheckboxProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label?: string;
    description?: string;
    disabled?: boolean;
}

export const CommonCheckbox: React.FC<CommonCheckboxProps> = ({
    checked,
    onChange,
    label,
    description,
    disabled = false,
}) => (
    <label
        className={`inline-flex items-start gap-2.5 select-none ${disabled ? "opacity-55 cursor-not-allowed" : "cursor-pointer"
            }`}
    >
        <button
            type="button"
            role="checkbox"
            aria-checked={checked}
            disabled={disabled}
            onClick={() => !disabled && onChange(!checked)}
            className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition-all cursor-pointer ${checked
                    ? "border-[#10B981] bg-[#10B981] text-white shadow-2xs"
                    : "border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[#10B981]"
                }`}
        >
            {checked && <Check size={12} strokeWidth={3} />}
        </button>

        {(label || description) && (
            <div className="leading-tight">
                {label && (
                    <span className="block text-xs font-semibold text-[var(--text-primary)]">
                        {label}
                    </span>
                )}
                {description && (
                    <span className="block text-[11px] text-[var(--text-muted)] mt-0.5">
                        {description}
                    </span>
                )}
            </div>
        )}
    </label>
);

/* 3. LIQUID SEGMENTED TABS (With Scoped Water-Drop Glide) */
interface SegmentedOption {
    label: string;
    value: string;
    icon?: React.ReactNode;
    count?: number;
}

interface CommonSegmentedTabsProps {
    id: string;
    options: SegmentedOption[];
    value: string;
    onChange: (val: string) => void;
}

export const CommonSegmentedTabs: React.FC<CommonSegmentedTabsProps> = ({
    id,
    options,
    value,
    onChange,
}) => (
    <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)]/80 p-1">
        {options.map((opt) => {
            const active = opt.value === value;
            return (
                <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChange(opt.value)}
                    className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold leading-none transition-colors cursor-pointer ${active
                            ? "text-white"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                >
                    {active && (
                        <motion.span
                            layoutId={`jsa_seg_${id}`}
                            transition={{ type: "spring", stiffness: 420, damping: 28 }}
                            className="absolute inset-0 rounded-full bg-[#10B981] shadow-[0_2px_8px_rgba(16,185,129,0.38)]"
                        />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                        {opt.icon}
                        <span>{opt.label}</span>
                        {opt.count !== undefined && (
                            <span
                                className={`rounded-full px-1.5 py-0.5 text-[10px] ${active
                                        ? "bg-white/20 text-white"
                                        : "bg-[var(--bg-card)] text-[var(--text-muted)]"
                                    }`}
                            >
                                {opt.count}
                            </span>
                        )}
                    </span>
                </button>
            );
        })}
    </div>
);

/* 4. STATUS PILL BADGE (Paid, Pending, Overdue, Active, Inactive) */
export type BadgeTone = "emerald" | "amber" | "rose" | "sky" | "neutral";

const TONE_CLASSES: Record<BadgeTone, string> = {
    emerald:
        "bg-emerald-500/12 text-[#059669] dark:text-[#34D399] border-emerald-500/25",
    amber: "bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25",
    rose: "bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25",
    sky: "bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25",
    neutral:
        "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-color)]",
};

export const StatusBadge: React.FC<{
    label: string;
    tone?: BadgeTone;
    dot?: boolean;
}> = ({ label, tone = "neutral", dot = true }) => (
    <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold leading-none whitespace-nowrap ${TONE_CLASSES[tone]}`}
    >
        {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
        <span>{label}</span>
    </span>
);