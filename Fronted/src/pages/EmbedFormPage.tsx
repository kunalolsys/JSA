import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import {
    AlertCircle,
    CheckCircle2,
    ChevronDown,
    Loader2,
    RotateCcw,
    Send,
    ShieldCheck,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1";

const getPlaceholder = (field: any) => {
    if (field.placeholder) return field.placeholder;
    switch (field.type) {
        case "email":
            return "you@company.com";
        case "phone":
            return "+91 98765 43210";
        case "textarea":
            return `Enter ${(field.label || "details").toLowerCase()}...`;
        default:
            return `Enter ${(field.label || "value").toLowerCase()}...`;
    }
};

const getCategoryLabel = (rawCategory: any): string => {
    if (!rawCategory) return "ENQUIRY";
    if (typeof rawCategory === "string") return rawCategory;
    if (typeof rawCategory === "object") {
        return String(rawCategory.name || rawCategory.label || rawCategory.title || "ENQUIRY");
    }
    return "ENQUIRY";
};

const getParentUrl = (): string => {
    if (document.referrer) return document.referrer;
    try {
        const origins = (window.location as any).ancestorOrigins;
        if (origins && origins.length > 0) return String(origins[0]);
    } catch {
        // Ignore ancestorOrigins restrictions
    }
    return "";
};

export const EmbedFormPage: React.FC = () => {
    const { slug } = useParams();
    const containerRef = useRef<HTMLDivElement | null>(null);

    const [form, setForm] = useState<any>(null);
    const [values, setValues] = useState<Record<string, any>>({});
    const [error, setError] = useState("");
    const [loadingForm, setLoadingForm] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [done, setDone] = useState(false);

    const loadForm = useCallback(
        (signal?: AbortSignal) => {
            if (!slug) {
                setError("Invalid form link.");
                setLoadingForm(false);
                return;
            }

            setLoadingForm(true);
            setError("");
            setDone(false);
            setValues({});

            fetch(`${API_BASE}/public/forms/${encodeURIComponent(slug)}`, {
                headers: { Accept: "application/json" },
                signal,
            })
                .then(async (r) => {
                    const res = await r.json().catch(() => ({}));
                    if (!r.ok || !res.success) {
                        throw new Error(res.message || "Form not found");
                    }
                    return res.data;
                })
                .then((data) => {
                    setForm(data);
                })
                .catch((e: any) => {
                    if (e?.name === "AbortError") return;
                    setError(e?.message || "Failed to load form");
                })
                .finally(() => {
                    if (!signal?.aborted) setLoadingForm(false);
                });
        },
        [slug],
    );

    useEffect(() => {
        const controller = new AbortController();
        loadForm(controller.signal);
        return () => controller.abort();
    }, [loadForm]);

    useEffect(() => {
        const el = containerRef.current;
        if (!el || typeof ResizeObserver === "undefined") return;

        const postHeight = () => {
            const height = Math.ceil(el.scrollHeight + 12);
            window.parent.postMessage({ type: "JSA_FORM_RESIZE", slug, height }, "*");
        };

        postHeight();
        const observer = new ResizeObserver(postHeight);
        observer.observe(el);

        return () => observer.disconnect();
    }, [slug, form, done, error, loadingForm]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!slug || submitting) return;
        setError("");
        setSubmitting(true);

        try {
            const res = await fetch(
                `${API_BASE}/public/forms/${encodeURIComponent(slug)}/submit`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Accept: "application/json",
                    },
                    body: JSON.stringify({
                        values,
                        parentUrl: getParentUrl(),
                    }),
                },
            );
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data.success) {
                setError(data.message || "Submission failed");
                return;
            }

            const info = data.data || {};
            if (info.redirectTarget === "top" && info.redirectUrl) {
                window.parent.postMessage(
                    { type: "JSA_FORM_REDIRECT", slug, url: info.redirectUrl },
                    "*",
                );
                setTimeout(() => setDone(true), 600);
            } else if (info.redirectTarget === "self" && info.redirectUrl) {
                window.location.href = info.redirectUrl;
            } else {
                setDone(true);
            }
        } catch (e: any) {
            setError(e?.message || "Network error while submitting");
        } finally {
            setSubmitting(false);
        }
    };

    const fieldInputClass =
        "w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-all hover:border-slate-300 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10";

    const categoryLabel = getCategoryLabel(form?.category);

    return (
        <div ref={containerRef} className="w-full bg-transparent p-2 sm:p-4">
            <div className="mx-auto max-w-xl overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white shadow-lg shadow-slate-900/[0.04]">
                <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600" />

                <div className="p-5 sm:p-7">
                    {loadingForm ? (
                        <div className="animate-pulse space-y-5 py-1">
                            <div className="space-y-2.5 border-b border-slate-100 pb-4">
                                <div className="h-5 w-20 rounded-full bg-slate-200/80" />
                                <div className="h-6 w-2/3 rounded-lg bg-slate-200/80" />
                                <div className="h-3.5 w-4/5 rounded-md bg-slate-100" />
                            </div>
                            <div className="space-y-4">
                                {[1, 2, 3].map((i) => (
                                    <div key={i} className="space-y-2">
                                        <div className="h-3 w-24 rounded bg-slate-200/70" />
                                        <div className="h-10 w-full rounded-xl bg-slate-100" />
                                    </div>
                                ))}
                            </div>
                            <div className="h-11 w-full rounded-xl bg-emerald-500/20" />
                        </div>
                    ) : error && !form ? (
                        <div className="py-6 text-center space-y-3">
                            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-200/70">
                                <AlertCircle size={22} />
                            </div>
                            <div className="space-y-1">
                                <h2 className="text-base font-bold text-slate-900">
                                    Unable to load form
                                </h2>
                                <p className="text-xs text-slate-500 max-w-xs mx-auto">{error}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => loadForm()}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                            >
                                <RotateCcw size={13} />
                                <span>Try Again</span>
                            </button>
                        </div>
                    ) : done ? (
                        <div className="flex flex-col items-center text-center py-8 px-3">
                            <div className="mb-3.5 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-600 ring-1 ring-emerald-500/25">
                                <CheckCircle2 size={28} />
                            </div>
                            <h2 className="text-lg font-bold tracking-tight text-slate-900">
                                Thank you!
                            </h2>
                            <p className="mt-1 text-sm text-slate-500 max-w-sm">
                                Your response has been submitted successfully. We’ll get back to
                                you shortly.
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    setValues({});
                                    setDone(false);
                                }}
                                className="mt-5 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors cursor-pointer"
                            >
                                <RotateCcw size={12} />
                                <span>Submit another response</span>
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div className="border-b border-slate-100 pb-4">
                                <span className="inline-flex items-center rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-emerald-700">
                                    {categoryLabel}
                                </span>
                                <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-900 leading-snug">
                                    {form.title}
                                </h2>
                                {form.description && (
                                    <p className="mt-1 text-xs sm:text-[13px] leading-relaxed text-slate-500">
                                        {form.description}
                                    </p>
                                )}
                            </div>

                            {error && (
                                <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                                    <AlertCircle size={15} className="mt-0.5 shrink-0 text-rose-600" />
                                    <span>{error}</span>
                                </div>
                            )}

                            <div className="space-y-4">
                                {(form.fields || []).map((f: any) => {
                                    const fieldId = `embed-field-${f.name}`;
                                    return (
                                        <div key={f.name} className="space-y-1.5">
                                            <label
                                                htmlFor={fieldId}
                                                className="block text-xs font-semibold text-slate-700"
                                            >
                                                {f.label}
                                                {f.required && (
                                                    <span className="ml-0.5 text-rose-500 font-bold">*</span>
                                                )}
                                            </label>

                                            {f.type === "textarea" ? (
                                                <textarea
                                                    id={fieldId}
                                                    rows={3}
                                                    required={f.required}
                                                    placeholder={getPlaceholder(f)}
                                                    className={`${fieldInputClass} resize-y min-h-[84px]`}
                                                    value={values[f.name] || ""}
                                                    onChange={(e) =>
                                                        setValues((p) => ({ ...p, [f.name]: e.target.value }))
                                                    }
                                                />
                                            ) : f.type === "select" ? (
                                                <div className="relative">
                                                    <select
                                                        id={fieldId}
                                                        required={f.required}
                                                        className={`${fieldInputClass} appearance-none pr-10 cursor-pointer`}
                                                        value={values[f.name] || ""}
                                                        onChange={(e) =>
                                                            setValues((p) => ({
                                                                ...p,
                                                                [f.name]: e.target.value,
                                                            }))
                                                        }
                                                    >
                                                        <option value="">Select an option...</option>
                                                        {(f.options || []).map((opt: string) => (
                                                            <option key={opt} value={opt}>
                                                                {opt}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    <ChevronDown
                                                        size={15}
                                                        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                                                    />
                                                </div>
                                            ) : f.type === "checkbox" ? (
                                                <label
                                                    htmlFor={fieldId}
                                                    className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm transition-all cursor-pointer ${values[f.name]
                                                        ? "border-emerald-500/50 bg-emerald-50/40 text-slate-900"
                                                        : "border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300"
                                                        }`}
                                                >
                                                    <input
                                                        id={fieldId}
                                                        type="checkbox"
                                                        required={f.required}
                                                        checked={Boolean(values[f.name])}
                                                        onChange={(e) =>
                                                            setValues((p) => ({
                                                                ...p,
                                                                [f.name]: e.target.checked,
                                                            }))
                                                        }
                                                        className="h-4 w-4 rounded border-slate-300 accent-emerald-600 focus:ring-emerald-500"
                                                    />
                                                    <span className="text-xs sm:text-sm font-medium">
                                                        I agree / Confirm
                                                    </span>
                                                </label>
                                            ) : (
                                                <input
                                                    id={fieldId}
                                                    type={f.type === "phone" ? "tel" : f.type}
                                                    required={f.required}
                                                    placeholder={getPlaceholder(f)}
                                                    className={fieldInputClass}
                                                    value={values[f.name] || ""}
                                                    onChange={(e) =>
                                                        setValues((p) => ({ ...p, [f.name]: e.target.value }))
                                                    }
                                                />
                                            )}
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="pt-1 space-y-2.5">
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-all hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2 size={16} className="animate-spin" />
                                            <span>Submitting...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Send size={15} />
                                            <span>Submit Form</span>
                                        </>
                                    )}
                                </button>

                                <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                                    <ShieldCheck size={12} className="text-emerald-500" />
                                    <span>Protected & encrypted submission</span>
                                </div>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};