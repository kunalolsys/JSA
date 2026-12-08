import React, { useId } from "react";
import { Calendar, X } from "lucide-react";

export interface CommonDateInputProps {
    label?: string;
    required?: boolean;
    error?: string;
    value: string;
    onChange: (val: string) => void;
    type?: "date" | "datetime-local" | "month";
    min?: string;
    max?: string;
    clearable?: boolean;
    disabled?: boolean;
    size?: "sm" | "md";
    variant?: "rounded" | "pill";
    className?: string;
}

export const CommonDateInput: React.FC<CommonDateInputProps> = ({
    label,
    required,
    error,
    value,
    onChange,
    type = "date",
    min,
    max,
    clearable = true,
    disabled = false,
    size = "md",
    variant = "rounded",
    className = "",
}) => {
    const id = useId();
    const sizeClasses =
        size === "sm" ? "h-9 px-3.5 text-xs" : "h-[42px] px-4 text-[13px]";
    const shapeClasses = variant === "pill" ? "rounded-full" : "rounded-2xl";

    return (
        <div className={`w-full ${className}`}>
            {label && (
                <label
                    htmlFor={id}
                    className="block text-xs font-bold text-[var(--text-primary)] mb-1.5"
                >
                    {label} {required && <span className="text-rose-500">*</span>}
                </label>
            )}

            <div
                className={`group flex items-center gap-2 border transition-all ${sizeClasses} ${shapeClasses} ${disabled
                        ? "opacity-55 cursor-not-allowed bg-[var(--bg-subtle)]/50 border-[var(--border-color)]"
                        : error
                            ? "bg-[var(--bg-subtle)]/75 border-rose-500 ring-2 ring-rose-500/15"
                            : "bg-[var(--bg-subtle)]/80 focus-within:bg-[var(--bg-card)] border-[var(--border-color)] hover:border-[#10B981]/50 focus-within:border-[#10B981] focus-within:ring-2 focus-within:ring-[#10B981]/18"
                    }`}
            >
                <Calendar
                    size={14}
                    className="text-[var(--text-muted)] group-focus-within:text-[#10B981] transition-colors shrink-0"
                />

                <input
                    id={id}
                    type={type}
                    value={value}
                    min={min}
                    max={max}
                    disabled={disabled}
                    onChange={(e) => onChange(e.target.value)}
                    className="w-full bg-transparent font-medium text-[var(--text-primary)] outline-none cursor-pointer disabled:cursor-not-allowed"
                />

                {clearable && value && !disabled && (
                    <button
                        type="button"
                        onClick={() => onChange("")}
                        title="Clear date"
                        className="p-0.5 rounded-full text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 transition-colors cursor-pointer shrink-0"
                    >
                        <X size={13} />
                    </button>
                )}
            </div>

            {error && (
                <p className="mt-1 text-[11.5px] font-medium text-rose-500 m-0">{error}</p>
            )}
        </div>
    );
};