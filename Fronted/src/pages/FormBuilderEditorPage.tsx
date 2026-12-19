import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    AlignLeft,
    ArrowDown,
    ArrowLeft,
    ArrowUp,
    CheckCircle2,
    CheckSquare,
    ChevronDown,
    Code2,
    Copy,
    Eye,
    Files,
    Globe,
    Hash,
    Layers,
    ListFilter,
    Mail,
    Monitor,
    Phone,
    Plus,
    RotateCcw,
    Save,
    Send,
    Settings2,
    ShieldCheck,
    Smartphone,
    Sparkles,
    Trash2,
    Type,
    Wand2,
} from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { PageHeader } from "@/components/PageHeader";
import { CommonInput } from "@/components/CommonInput";
import { CommonSelect, SelectOption } from "@/components/CommonSelect";
import { CommonTextarea } from "@/components/CommonTextarea";
import { COMMON_UI } from "@/theme/tokens";

type FieldType = "text" | "email" | "phone" | "textarea" | "select" | "checkbox";

type BuilderField = {
    name: string;
    label: string;
    type: FieldType;
    required: boolean;
    options: string[];
    mapToLeadField: string;
};

type PreviewMode = "form" | "embed";
type StudioTab = "build" | "settings";

const REDIRECT_TARGET_OPTIONS: SelectOption[] = [
    { label: "Parent Page (postMessage)", value: "top", badge: "top" },
    { label: "Inside Iframe", value: "self", badge: "self" },
    { label: "Stay on Page", value: "none", badge: "none" },
];

const FIELD_TYPE_OPTIONS: SelectOption[] = [
    { label: "Text", value: "text" },
    { label: "Email", value: "email" },
    { label: "Phone", value: "phone" },
    { label: "Textarea", value: "textarea" },
    { label: "Select", value: "select" },
    { label: "Checkbox", value: "checkbox" },
];

const LEAD_MAP_OPTIONS: SelectOption[] = [
    { label: "No Mapping", value: "" },
    { label: "Business Owner Name", value: "businessOwnerName" },
    { label: "WhatsApp Number", value: "whatsappNumber" },
    { label: "Email", value: "email" },
    { label: "Mobile Number", value: "mobileNumber" },
    { label: "Company Name", value: "companyName" },
    { label: "Designation", value: "designation" },
    { label: "City", value: "city" },
    { label: "State", value: "state" },
    { label: "Business Description", value: "descriptionOfBusiness" },
];

const DEFAULT_FIELDS: BuilderField[] = [
    {
        name: "name",
        label: "Full Name",
        type: "text",
        required: true,
        options: [],
        mapToLeadField: "businessOwnerName",
    },
    {
        name: "phone",
        label: "WhatsApp / Phone",
        type: "phone",
        required: true,
        options: [],
        mapToLeadField: "whatsappNumber",
    },
    {
        name: "email",
        label: "Email Address",
        type: "email",
        required: false,
        options: [],
        mapToLeadField: "email",
    },
];

const FIELD_TYPE_ICON: Record<FieldType, React.ReactNode> = {
    text: <Type size={12} />,
    email: <Mail size={12} />,
    phone: <Phone size={12} />,
    textarea: <AlignLeft size={12} />,
    select: <ListFilter size={12} />,
    checkbox: <CheckSquare size={12} />,
};

const toSlug = (val: string) =>
    val
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+|-+$/g, "");

const toFieldKey = (val: string) =>
    val
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");

const extractCategoryId = (raw: any): string => {
    if (!raw) return "";
    if (typeof raw === "string") return raw;
    if (typeof raw === "object") return String(raw._id || raw.id || raw.value || "");
    return "";
};

const extractCategoryLabel = (raw: any): string => {
    if (!raw) return "";
    if (typeof raw === "string") return raw;
    if (typeof raw === "object") return String(raw.name || raw.label || raw.title || "");
    return "";
};

export const FormBuilderEditorPage: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const toast = useToast();
    const formRef = useRef<HTMLFormElement>(null);
    const isEdit = Boolean(id);

    const [title, setTitle] = useState("");
    const [slug, setSlug] = useState("");
    const [slugTouched, setSlugTouched] = useState(false);
    const [description, setDescription] = useState("");
    const [categoryId, setCategoryId] = useState("");
    const [categoryLabel, setCategoryLabel] = useState("");
    const [leadType, setLeadType] = useState("LEAD");
    const [redirectUrl, setRedirectUrl] = useState("/thank-you");
    const [redirectTarget, setRedirectTarget] = useState<"top" | "self" | "none">("top");
    const [allowedOrigins, setAllowedOrigins] = useState("");
    const [status, setStatus] = useState<"draft" | "published">("draft");
    const [fields, setFields] = useState<BuilderField[]>(DEFAULT_FIELDS);
    const [isDirty, setIsDirty] = useState(false);

    const [activeTab, setActiveTab] = useState<StudioTab>("build");
    const [selectedIdx, setSelectedIdx] = useState<number>(0);
    const [previewMode, setPreviewMode] = useState<PreviewMode>("form");
    const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
    const [previewSubmitted, setPreviewSubmitted] = useState(false);

    const [loadingForm, setLoadingForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [submitMode, setSubmitMode] = useState<"draft" | "published">("published");
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [copied, setCopied] = useState(false);
    const [categoryOptions, setCategoryOptions] = useState<SelectOption[]>([]);

    useEffect(() => {
        let cancelled = false;
        api
            .get("/categories/dropdown")
            .then((res) => {
                if (cancelled) return;
                const raw = res.data?.data;
                if (!Array.isArray(raw) || raw.length === 0) return;

                const mapped: SelectOption[] = raw
                    .map((item: any) => {
                        const val =
                            typeof item === "string"
                                ? item
                                : item?._id || item?.id || item?.value || "";
                        const label =
                            typeof item === "string"
                                ? item
                                : item?.name || item?.label || val;
                        if (!val) return null;
                        return {
                            label: String(label),
                            value: String(val),
                            badge: item?.badge || undefined,
                        } as SelectOption;
                    })
                    .filter((x): x is SelectOption => Boolean(x));

                if (mapped.length > 0) setCategoryOptions(mapped);
            })
            .catch(() => {
                // Keep empty options if API fails
            });

        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        if (!categoryId || categoryOptions.length === 0) return;
        const found = categoryOptions.find((opt) => opt.value === categoryId);
        if (found) setCategoryLabel(found.label);
    }, [categoryId, categoryOptions]);

    useEffect(() => {
        if (!id) return;
        setLoadingForm(true);
        api
            .get(`/form-builder/${id}`)
            .then((res) => {
                const f = res.data?.data;
                if (!f) return;
                setTitle(f.title || "");
                setSlug(f.slug || "");
                setSlugTouched(true);
                setDescription(f.description || "");
                setCategoryId(extractCategoryId(f.category));
                setCategoryLabel(extractCategoryLabel(f.category));
                setLeadType(f.leadType || "LEAD");
                setRedirectUrl(f.redirectUrl || "");
                setRedirectTarget(f.redirectTarget || "top");
                setAllowedOrigins((f.allowedOrigins || []).join(", "));
                setStatus(f.status || "draft");
                setFields(
                    Array.isArray(f.fields) && f.fields.length > 0
                        ? f.fields.map((item: any) => ({
                            name: item.name || "",
                            label: item.label || "",
                            type: (item.type || "text") as FieldType,
                            required: Boolean(item.required),
                            options: Array.isArray(item.options) ? item.options : [],
                            mapToLeadField: item.mapToLeadField || "",
                        }))
                        : DEFAULT_FIELDS,
                );
                setSelectedIdx(0);
                setIsDirty(false);
            })
            .catch((e: any) => {
                toast.error(e?.response?.data?.message || "Failed to load form");
            })
            .finally(() => setLoadingForm(false));
    }, [id, toast]);

    const mergedCategoryOptions = useMemo(() => {
        if (!categoryId || categoryOptions.some((o) => o.value === categoryId)) {
            return categoryOptions;
        }
        return [
            { label: categoryLabel || categoryId, value: categoryId, badge: "Saved" },
            ...categoryOptions,
        ];
    }, [categoryId, categoryLabel, categoryOptions]);

    const displayCategory = categoryLabel || "Uncategorized";

    const activeField = fields[selectedIdx] ?? null;

    const handleTitleChange = (val: string) => {
        setTitle(val);
        setIsDirty(true);
        if (!slugTouched && !isEdit) setSlug(toSlug(val));
        if (errors.title) setErrors((p) => ({ ...p, title: "" }));
    };

    const addField = () => {
        const idx = fields.length + 1;
        const next: BuilderField = {
            name: `field_${idx}`,
            label: `Field ${idx}`,
            type: "text",
            required: false,
            options: [],
            mapToLeadField: "",
        };
        setFields((prev) => {
            const updated = [...prev, next];
            setSelectedIdx(updated.length - 1);
            return updated;
        });
        setActiveTab("build");
        setIsDirty(true);
        if (errors.fields) setErrors((p) => ({ ...p, fields: "" }));
    };

    const duplicateField = (idx: number) => {
        const target = fields[idx];
        if (!target) return;
        const copy: BuilderField = {
            ...target,
            name: `${toFieldKey(target.name || target.label || "field")}_copy`,
            label: `${target.label || "Field"} (Copy)`,
            options: [...target.options],
        };
        setFields((prev) => [...prev.slice(0, idx + 1), copy, ...prev.slice(idx + 1)]);
        setSelectedIdx(idx + 1);
        setIsDirty(true);
    };

    const updateField = (idx: number, patch: Partial<BuilderField>) => {
        setFields((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
        setIsDirty(true);
    };

    const moveField = (idx: number, dir: -1 | 1) => {
        const nextIdx = idx + dir;
        if (nextIdx < 0 || nextIdx >= fields.length) return;
        setFields((prev) => {
            const copy = [...prev];
            const [item] = copy.splice(idx, 1);
            copy.splice(nextIdx, 0, item);
            return copy;
        });
        setSelectedIdx(nextIdx);
        setIsDirty(true);
    };

    const removeField = (idx: number) => {
        setFields((prev) => {
            const next = prev.filter((_, i) => i !== idx);
            setSelectedIdx((cur) => {
                if (next.length === 0) return 0;
                if (cur === idx) return Math.min(idx, next.length - 1);
                return cur > idx ? cur - 1 : cur;
            });
            return next;
        });
        setIsDirty(true);
    };

    const normalizedSlug = useMemo(() => toSlug(slug || title), [slug, title]);

    const embedSnippet = useMemo(
        () =>
            `<iframe\n  src="${window.location.origin}/embed/form/${normalizedSlug || "your-form-slug"}"\n  data-jsa-form="${normalizedSlug || "your-form-slug"}"\n  style="width:100%;min-height:540px;border:0;"\n  loading="lazy"\n></iframe>\n<script src="${window.location.origin}/embed.js" async></script>`,
        [normalizedSlug],
    );

    const validate = () => {
        const nextErrors: Record<string, string> = {};
        if (!title.trim()) nextErrors.title = "Title required";
        if (!normalizedSlug) nextErrors.slug = "Valid slug required";
        if (fields.length === 0) nextErrors.fields = "Add at least one field";
        setErrors(nextErrors);
        if (nextErrors.title || nextErrors.slug || nextErrors.fields) {
            setActiveTab("build");
        }
        return Object.keys(nextErrors).length === 0;
    };

    const saveForm = async (nextStatus: "draft" | "published") => {
        if (!validate()) {
            toast.error("Please fix highlighted fields.");
            return;
        }

        setSubmitMode(nextStatus);
        setSaving(true);
        try {
            const payload = {
                title: title.trim(),
                slug: normalizedSlug,
                description: description.trim(),
                category: categoryId || null,
                leadType: leadType.trim() || "LEAD",
                status: nextStatus,
                redirectUrl: redirectUrl.trim(),
                redirectTarget,
                allowedOrigins: allowedOrigins
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                fields,
            };

            if (isEdit) await api.put(`/form-builder/${id}`, payload);
            else await api.post("/form-builder", payload);

            setStatus(nextStatus);
            setIsDirty(false);
            toast.success(nextStatus === "published" ? "Published!" : "Saved as draft.");
            navigate("/form-builder");
        } catch (e: any) {
            toast.error(e?.response?.data?.message || "Save failed");
        } finally {
            setSaving(false);
        }
    };

    const copyEmbed = async () => {
        try {
            await navigator.clipboard.writeText(embedSnippet);
            setCopied(true);
            toast.success("Embed code copied.");
            setTimeout(() => setCopied(false), 1800);
        } catch {
            toast.error("Copy failed.");
        }
    };

    const resetForm = () => {
        setTitle("");
        setSlug("");
        setSlugTouched(false);
        setDescription("");
        setCategoryId("");
        setCategoryLabel("");
        setLeadType("LEAD");
        setRedirectUrl("/thank-you");
        setRedirectTarget("top");
        setAllowedOrigins("");
        setStatus("draft");
        setFields(DEFAULT_FIELDS);
        setSelectedIdx(0);
        setErrors({});
        setPreviewSubmitted(false);
        setIsDirty(false);
    };
    const [checkingOrigins, setCheckingOrigins] = useState(false);
    const [originChecks, setOriginChecks] = useState<
        Array<{ input: string; origin: string | null; validFormat: boolean; dnsExists: boolean; warning?: string | null }>
    >([]);

    const verifyAllowedOrigins = async () => {
        const items = allowedOrigins
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
        if (items.length === 0) return;

        setCheckingOrigins(true);
        try {
            const res = await api.post("/form-builder/check-origins", { origins: items });
            setOriginChecks(res.data?.data || []);
        } catch (e: any) {
            toast.error(e?.response?.data?.message || "DNS check failed");
        } finally {
            setCheckingOrigins(false);
        }
    };
    if (loadingForm) {
        return (
            <div className={`${COMMON_UI.bentoCard} p-8 text-center text-sm text-[var(--text-muted)]`}>
                Loading form studio...
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-5 pb-8">
            <PageHeader
                eyebrow="Embed Studio"
                title={isEdit ? "Edit Form" : "Form Builder"}
                description="Configure fields & CRM mapping on the left, inspect live embed preview on the right."
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="hidden sm:flex items-center gap-1.5">
                            <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${status === "published"
                                    ? "border-emerald-500/30 bg-emerald-500/10 text-[#059669] dark:text-[#34D399]"
                                    : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                                    }`}
                            >
                                <Sparkles size={11} />
                                <span className="capitalize">{status}</span>
                            </span>

                            {isDirty && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-600 dark:text-rose-300">
                                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                                    Unsaved
                                </span>
                            )}
                        </div>

                        <div className="hidden sm:block h-5 w-px bg-[var(--border-color)] mx-0.5" />

                        <button
                            type="button"
                            onClick={() => navigate("/form-builder")}
                            className={COMMON_UI.pillBtnGhost}
                        >
                            <ArrowLeft size={14} />
                            <span>Forms</span>
                        </button>

                        <button
                            type="button"
                            onClick={resetForm}
                            title="Reset form"
                            className="h-9 w-9 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                            <RotateCcw size={14} />
                        </button>

                        <div className="h-5 w-px bg-[var(--border-color)] mx-0.5" />

                        <button
                            type="button"
                            disabled={saving}
                            onClick={() => saveForm("draft")}
                            className="h-9 px-3.5 rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 hover:bg-[#10B981]/15 text-xs font-bold text-[#059669] dark:text-[#34D399] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                        >
                            <Save size={13} />
                            <span>{saving && submitMode === "draft" ? "Saving..." : "Draft"}</span>
                        </button>

                        <button
                            type="button"
                            disabled={saving}
                            onClick={() => formRef.current?.requestSubmit()}
                            className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 shadow-sm shadow-emerald-600/20 text-xs font-bold text-white inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                        >
                            <Send size={13} />
                            <span>
                                {saving && submitMode === "published"
                                    ? "Publishing..."
                                    : isEdit
                                        ? "Update"
                                        : "Publish"}
                            </span>
                        </button>
                    </div>
                }
            />

            <form
                ref={formRef}
                noValidate
                onSubmit={(e) => {
                    e.preventDefault();
                    saveForm("published");
                }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
            >
                <div className="lg:col-span-7 flex flex-col gap-4 overflow-visible">
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-1.5">
                        <div className="grid grid-cols-2 gap-1 flex-1 sm:flex-none sm:inline-grid">
                            <button
                                type="button"
                                onClick={() => setActiveTab("build")}
                                className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${activeTab === "build"
                                    ? "bg-emerald-600 text-white shadow-xs"
                                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                                    }`}
                            >
                                <Layers size={14} />
                                <span>Build & Fields</span>
                                <span
                                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-mono ${activeTab === "build"
                                        ? "bg-white/20 text-white"
                                        : "bg-[var(--bg-subtle)] text-[var(--text-muted)]"
                                        }`}
                                >
                                    {fields.length}
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setActiveTab("settings")}
                                className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${activeTab === "settings"
                                    ? "bg-emerald-600 text-white shadow-xs"
                                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                                    }`}
                            >
                                <Settings2 size={14} />
                                <span>Settings & Redirect</span>
                            </button>
                        </div>

                        <span className="hidden sm:inline-flex items-center gap-1.5 pr-2 text-[11px] font-mono text-[var(--text-muted)] truncate">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            {displayCategory} · /{normalizedSlug || "slug"}
                        </span>
                    </div>

                    {activeTab === "build" ? (
                        <>
                            <div className={`${COMMON_UI.bentoCard} p-4 overflow-visible`}>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <CommonInput
                                        label="Form Title"
                                        required
                                        placeholder="Website Enquiry"
                                        value={title}
                                        onChange={(e) => handleTitleChange(e.target.value)}
                                        error={errors.title}
                                        rightElement={
                                            title.trim().length >= 2 && !errors.title ? (
                                                <CheckCircle2 size={14} className="text-[#10B981]" />
                                            ) : undefined
                                        }
                                    />
                                    <CommonInput
                                        label="URL Slug"
                                        required
                                        placeholder="website-enquiry"
                                        leftIcon={<Hash size={13} />}
                                        value={slug}
                                        onChange={(e) => {
                                            setSlugTouched(true);
                                            setSlug(e.target.value);
                                            setIsDirty(true);
                                            if (errors.slug) setErrors((p) => ({ ...p, slug: "" }));
                                        }}
                                        error={errors.slug}
                                        className="font-mono"
                                    />
                                </div>
                            </div>

                            <div className={`${COMMON_UI.bentoCard} p-4 space-y-4 overflow-visible relative z-20`}>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                                            Form Fields
                                        </h3>
                                        <p className="text-[11px] text-[var(--text-muted)]">
                                            Click any pill below or in the preview to edit its properties.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={addField}
                                        className="h-8 px-3.5 rounded-xl bg-emerald-600/10 hover:bg-emerald-600/15 border border-emerald-500/30 text-xs font-bold text-[#059669] dark:text-[#34D399] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                        <Plus size={14} />
                                        <span>Add Field</span>
                                    </button>
                                </div>

                                {errors.fields && (
                                    <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600">
                                        {errors.fields}
                                    </div>
                                )}

                                <div className="flex flex-wrap items-center gap-2">
                                    {fields.map((field, idx) => {
                                        const isSelected = idx === selectedIdx;
                                        return (
                                            <button
                                                key={`${idx}-${field.name}`}
                                                type="button"
                                                onClick={() => setSelectedIdx(idx)}
                                                className={`h-9 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 transition-all cursor-pointer ${isSelected
                                                    ? "border-emerald-500 bg-emerald-500/12 text-[#059669] dark:text-[#34D399] shadow-2xs ring-1 ring-emerald-500/25"
                                                    : "border-[var(--border-color)] bg-[var(--bg-subtle)]/70 text-[var(--text-secondary)] hover:border-[var(--text-muted)]/40 hover:text-[var(--text-primary)]"
                                                    }`}
                                            >
                                                <span className="opacity-75">{FIELD_TYPE_ICON[field.type]}</span>
                                                <span className="truncate max-w-[140px]">
                                                    {field.label || `Field ${idx + 1}`}
                                                </span>
                                                {field.required && (
                                                    <span className="text-rose-500 font-bold leading-none">*</span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>

                                {activeField ? (
                                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/50 p-4 space-y-4 overflow-visible">
                                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-3">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span className="h-6 w-6 rounded-lg bg-emerald-500/15 text-[#059669] dark:text-[#34D399] inline-flex items-center justify-center text-[11px] font-bold font-mono">
                                                    {selectedIdx + 1}
                                                </span>
                                                <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                                                    {activeField.label || "Untitled Field"}
                                                </span>
                                                {activeField.mapToLeadField && (
                                                    <span className="hidden sm:inline-flex items-center rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] px-2 py-0.5 text-[10px] font-mono text-[var(--text-muted)]">
                                                        → {activeField.mapToLeadField}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => duplicateField(selectedIdx)}
                                                    title="Duplicate field"
                                                    className="h-7 w-7 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] inline-flex items-center justify-center transition-colors cursor-pointer"
                                                >
                                                    <Files size={12} />
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={selectedIdx === 0}
                                                    onClick={() => moveField(selectedIdx, -1)}
                                                    title="Move up"
                                                    className="h-7 w-7 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] disabled:opacity-30 inline-flex items-center justify-center cursor-pointer"
                                                >
                                                    <ArrowUp size={12} />
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={selectedIdx === fields.length - 1}
                                                    onClick={() => moveField(selectedIdx, 1)}
                                                    title="Move down"
                                                    className="h-7 w-7 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] disabled:opacity-30 inline-flex items-center justify-center cursor-pointer"
                                                >
                                                    <ArrowDown size={12} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => removeField(selectedIdx)}
                                                    title="Delete field"
                                                    className="h-7 w-7 rounded-lg border border-rose-500/30 text-rose-600 hover:bg-rose-500/10 inline-flex items-center justify-center cursor-pointer ml-1"
                                                >
                                                    <Trash2 size={12} />
                                                </button>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                            <CommonInput
                                                label="Display Label"
                                                value={activeField.label}
                                                onChange={(e) => updateField(selectedIdx, { label: e.target.value })}
                                            />
                                            <div className="flex items-end gap-1.5">
                                                <div className="flex-1">
                                                    <CommonInput
                                                        label="Field Key"
                                                        value={activeField.name}
                                                        onChange={(e) => updateField(selectedIdx, { name: e.target.value })}
                                                        className="font-mono"
                                                    />
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        updateField(selectedIdx, {
                                                            name: toFieldKey(activeField.label || `field_${selectedIdx + 1}`),
                                                        })
                                                    }
                                                    title="Auto-generate key from label"
                                                    className="h-[42px] px-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                                                >
                                                    <Wand2 size={12} />
                                                    <span>Auto</span>
                                                </button>
                                            </div>

                                            <CommonSelect
                                                label="Input Type"
                                                value={activeField.type}
                                                onChange={(val) => updateField(selectedIdx, { type: val as FieldType })}
                                                options={FIELD_TYPE_OPTIONS}
                                            />
                                            <CommonSelect
                                                label="CRM Lead Mapping"
                                                value={activeField.mapToLeadField}
                                                onChange={(val) => updateField(selectedIdx, { mapToLeadField: val })}
                                                options={LEAD_MAP_OPTIONS}
                                            />
                                        </div>

                                        {activeField.type === "select" && (
                                            <CommonInput
                                                label="Dropdown Options (comma separated)"
                                                placeholder="Sales, Support, Demo"
                                                value={activeField.options.join(", ")}
                                                onChange={(e) =>
                                                    updateField(selectedIdx, {
                                                        options: e.target.value
                                                            .split(",")
                                                            .map((opt) => opt.trim())
                                                            .filter(Boolean),
                                                    })
                                                }
                                            />
                                        )}

                                        <div className="flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-3.5 py-2.5">
                                            <div>
                                                <div className="text-xs font-bold text-[var(--text-primary)]">
                                                    Required Field
                                                </div>
                                                <div className="text-[11px] text-[var(--text-muted)]">
                                                    Prevent submission if this field is left empty
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                role="switch"
                                                aria-checked={activeField.required}
                                                onClick={() =>
                                                    updateField(selectedIdx, { required: !activeField.required })
                                                }
                                                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${activeField.required ? "bg-rose-500" : "bg-[var(--border-color)]"
                                                    }`}
                                            >
                                                <span
                                                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${activeField.required ? "translate-x-5" : "translate-x-0"
                                                        }`}
                                                />
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="rounded-2xl border border-dashed border-[var(--border-color)] py-10 text-center space-y-2">
                                        <p className="text-xs text-[var(--text-muted)]">No fields added yet.</p>
                                        <button
                                            type="button"
                                            onClick={addField}
                                            className="text-xs font-bold text-emerald-600 hover:underline cursor-pointer"
                                        >
                                            + Add your first field
                                        </button>
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="space-y-4 overflow-visible">
                            <div className={`${COMMON_UI.bentoCard} p-5 space-y-4 overflow-visible`}>
                                <div>
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                                        Routing & Metadata
                                    </h3>
                                    <p className="text-[11px] text-[var(--text-muted)]">
                                        Control where submissions land in your CRM and what visitors see.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <CommonSelect
                                        label="Category"
                                        value={categoryId}
                                        placeholder="Select category"
                                        onChange={(val) => {
                                            setCategoryId(val);
                                            const found = mergedCategoryOptions.find((o) => o.value === val);
                                            setCategoryLabel(found?.label || "");
                                            setIsDirty(true);
                                        }}
                                        options={mergedCategoryOptions}
                                    />
                                    <CommonInput
                                        label="Lead Type"
                                        placeholder="LEAD"
                                        value={leadType}
                                        onChange={(e) => {
                                            setLeadType(e.target.value);
                                            setIsDirty(true);
                                        }}
                                    />
                                    <div className="sm:col-span-2">
                                        <CommonTextarea
                                            label="Form Subheading / Description"
                                            rows={2}
                                            maxLength={220}
                                            placeholder="Short subheading shown below the form title..."
                                            value={description}
                                            onChange={(e) => {
                                                setDescription(e.target.value);
                                                setIsDirty(true);
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className={`${COMMON_UI.bentoCard} p-5 space-y-4 overflow-visible`}>
                                <div>
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                                        Post-Submission & Security
                                    </h3>
                                    <p className="text-[11px] text-[var(--text-muted)]">
                                        Configure redirect behavior and allowed iframe host domains.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <CommonInput
                                        label="Redirect URL / Path"
                                        placeholder="/thank-you"
                                        leftIcon={<Globe size={13} />}
                                        value={redirectUrl}
                                        onChange={(e) => {
                                            setRedirectUrl(e.target.value);
                                            setIsDirty(true);
                                        }}
                                    />
                                    <CommonSelect
                                        label="Redirect Target"
                                        value={redirectTarget}
                                        onChange={(val) => {
                                            setRedirectTarget(val as "top" | "self" | "none");
                                            setIsDirty(true);
                                        }}
                                        options={REDIRECT_TARGET_OPTIONS}
                                    />
                                    <div className="sm:col-span-2 space-y-2">
                                        <div className="flex items-end gap-2">
                                            <div className="flex-1">
                                                <CommonInput
                                                    label="Allowed Origins (comma separated)"
                                                    placeholder="https://site.com, https://app.site.com"
                                                    value={allowedOrigins}
                                                    onChange={(e) => {
                                                        setAllowedOrigins(e.target.value);
                                                        setOriginChecks([]);
                                                        setIsDirty(true);
                                                    }}
                                                />
                                            </div>
                                            <button
                                                type="button"
                                                disabled={checkingOrigins || !allowedOrigins.trim()}
                                                onClick={verifyAllowedOrigins}
                                                className="h-[42px] px-3.5 rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 text-xs font-bold text-[#059669] dark:text-[#34D399] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                                            >
                                                {checkingOrigins ? (
                                                    <>
                                                        <span className="h-3.5 w-3.5 rounded-full border-2 border-emerald-600/30 border-t-emerald-600 animate-spin" />
                                                        <span>Checking</span>
                                                    </>
                                                ) : (
                                                    <span>Verify</span>
                                                )}
                                            </button>
                                        </div>

                                        {originChecks.length > 0 && (
                                            <div className="flex flex-wrap gap-1.5">
                                                {originChecks.map((item, idx) => {
                                                    const isVerified = item.validFormat && item.dnsExists && !item.warning;
                                                    const statusMessage = isVerified
                                                        ? "Verified"
                                                        : item.validFormat && item.dnsExists
                                                            ? item.warning || "Origin format notice"
                                                            : item.warning || "Domain could not be verified";

                                                    return (
                                                        <span
                                                            key={`${idx}-${item.input}`}
                                                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${isVerified
                                                                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
                                                                    : "border-rose-500/30 bg-rose-500/10 text-rose-600"
                                                                }`}
                                                        >
                                                            {item.origin || item.input}: {statusMessage}
                                                        </span>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 rounded-xl bg-emerald-500/8 border border-emerald-500/20 px-3 py-2 text-[11px] text-[#059669] dark:text-[#34D399]">
                                    <ShieldCheck size={14} className="shrink-0" />
                                    <span>Top-frame redirect uses secure postMessage via embed.js</span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="lg:col-span-5 lg:sticky lg:top-4">
                    <div className={`${COMMON_UI.bentoCard} overflow-hidden`}>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-3">
                            <div className="inline-flex items-center rounded-xl bg-[var(--bg-subtle)] p-0.5 border border-[var(--border-color)]">
                                <button
                                    type="button"
                                    onClick={() => setPreviewMode("form")}
                                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${previewMode === "form"
                                        ? "bg-[var(--bg-card)] text-[#059669] dark:text-[#34D399] shadow-2xs"
                                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                        }`}
                                >
                                    <Eye size={12} />
                                    <span>Preview</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPreviewMode("embed")}
                                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${previewMode === "embed"
                                        ? "bg-[var(--bg-card)] text-[#059669] dark:text-[#34D399] shadow-2xs"
                                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                        }`}
                                >
                                    <Code2 size={12} />
                                    <span>Embed</span>
                                </button>
                            </div>

                            {previewMode === "form" ? (
                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => setPreviewSubmitted((p) => !p)}
                                        className="h-7 px-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-card)] text-[10.5px] font-bold text-[var(--text-secondary)] transition-colors cursor-pointer"
                                    >
                                        {previewSubmitted ? "Show Form" : "Thank-You State"}
                                    </button>
                                    <div className="inline-flex rounded-lg border border-[var(--border-color)] bg-[var(--bg-subtle)] p-0.5">
                                        <button
                                            type="button"
                                            onClick={() => setPreviewDevice("desktop")}
                                            title="Desktop view"
                                            className={`h-6 w-6 rounded-md inline-flex items-center justify-center transition-colors cursor-pointer ${previewDevice === "desktop"
                                                ? "bg-[var(--bg-card)] text-[#059669] shadow-2xs"
                                                : "text-[var(--text-muted)]"
                                                }`}
                                        >
                                            <Monitor size={12} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setPreviewDevice("mobile")}
                                            title="Mobile view"
                                            className={`h-6 w-6 rounded-md inline-flex items-center justify-center transition-colors cursor-pointer ${previewDevice === "mobile"
                                                ? "bg-[var(--bg-card)] text-[#059669] shadow-2xs"
                                                : "text-[var(--text-muted)]"
                                                }`}
                                        >
                                            <Smartphone size={12} />
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={copyEmbed}
                                    className="h-7 px-3 rounded-lg border border-[#10B981]/35 bg-[#10B981]/10 hover:bg-[#10B981]/15 text-[11px] font-bold text-[#059669] dark:text-[#34D399] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                    {copied ? <CheckCircle2 size={12} /> : <Copy size={12} />}
                                    <span>{copied ? "Copied!" : "Copy Snippet"}</span>
                                </button>
                            )}
                        </div>

                        {previewMode === "form" ? (
                            <div
                                className="p-5 bg-[var(--bg-subtle)]/60"
                                style={{
                                    backgroundImage:
                                        "radial-gradient(rgba(148, 163, 184, 0.25) 1px, transparent 1px)",
                                    backgroundSize: "16px 16px",
                                }}
                            >
                                <div
                                    className={`mx-auto rounded-2xl border border-slate-200/90 bg-white text-slate-900 shadow-lg shadow-slate-900/5 overflow-hidden transition-all duration-300 ${previewDevice === "mobile" ? "max-w-[320px] rounded-[28px] border-4 border-slate-800/90" : "w-full"
                                        }`}
                                >
                                    {previewDevice === "desktop" ? (
                                        <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/90 px-3.5 py-2">
                                            <div className="flex items-center gap-1">
                                                <span className="h-2 w-2 rounded-full bg-rose-400/80" />
                                                <span className="h-2 w-2 rounded-full bg-amber-400/80" />
                                                <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
                                            </div>
                                            <div className="flex-1 rounded-md bg-white border border-slate-200/70 px-2 py-0.5 text-[10px] font-mono text-slate-400 truncate text-center">
                                                /embed/form/{normalizedSlug || "your-slug"}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex justify-center pt-2 pb-1 bg-white">
                                            <div className="h-1.5 w-14 rounded-full bg-slate-200" />
                                        </div>
                                    )}

                                    <div className="p-5">
                                        {previewSubmitted ? (
                                            <div className="py-10 text-center space-y-2">
                                                <div className="mx-auto h-11 w-11 rounded-full bg-emerald-50 flex items-center justify-center">
                                                    <CheckCircle2 size={24} className="text-emerald-600" />
                                                </div>
                                                <div className="text-sm font-bold text-slate-900">
                                                    Thank you! Submitted.
                                                </div>
                                                <div className="text-[11px] text-slate-500">
                                                    {redirectTarget === "none"
                                                        ? "Inline confirmation shown"
                                                        : `Redirects (${redirectTarget}) → ${redirectUrl || "/"}`}
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="space-y-4">
                                                <div className="space-y-1">
                                                    <span className="inline-block rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                                        {displayCategory}
                                                    </span>
                                                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                                                        {title.trim() || "Untitled Form"}
                                                    </h3>
                                                    {description.trim() && (
                                                        <p className="text-xs text-slate-500 leading-relaxed">
                                                            {description.trim()}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="space-y-2.5">
                                                    {fields.map((f, i) => {
                                                        const isSelected = i === selectedIdx && activeTab === "build";
                                                        return (
                                                            <div
                                                                key={`${i}-${f.name}`}
                                                                onClick={() => {
                                                                    setSelectedIdx(i);
                                                                    setActiveTab("build");
                                                                }}
                                                                className={`group space-y-1 rounded-xl p-1.5 -mx-1.5 cursor-pointer transition-all ${isSelected
                                                                    ? "ring-1 ring-emerald-500 bg-emerald-500/[0.04]"
                                                                    : "hover:bg-slate-50"
                                                                    }`}
                                                            >
                                                                <div className="flex items-center justify-between">
                                                                    <label className="block text-[11px] font-semibold text-slate-700">
                                                                        {f.label || `Field ${i + 1}`}
                                                                        {f.required && (
                                                                            <span className="ml-0.5 text-rose-500">*</span>
                                                                        )}
                                                                    </label>
                                                                    {isSelected && (
                                                                        <span className="text-[9.5px] font-bold text-emerald-600">
                                                                            Editing
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                {f.type === "textarea" ? (
                                                                    <div className="h-14 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-[11px] text-slate-400">
                                                                        Enter details...
                                                                    </div>
                                                                ) : f.type === "checkbox" ? (
                                                                    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-[11px] text-slate-600">
                                                                        <span className="h-3.5 w-3.5 rounded border border-slate-300 bg-white inline-block shrink-0" />
                                                                        <span>I agree / confirm</span>
                                                                    </div>
                                                                ) : (
                                                                    <div className="h-9 rounded-xl border border-slate-200 bg-slate-50/70 px-3 flex items-center justify-between text-[11px] text-slate-400">
                                                                        <span className="truncate">
                                                                            {f.type === "select"
                                                                                ? f.options[0] || "Select an option..."
                                                                                : f.type === "email"
                                                                                    ? "you@company.com"
                                                                                    : f.type === "phone"
                                                                                        ? "+91 98765 43210"
                                                                                        : `Enter ${f.label.toLowerCase() || "value"}...`}
                                                                        </span>
                                                                        {f.type === "select" && (
                                                                            <ChevronDown size={13} className="shrink-0 opacity-60" />
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>

                                                <div className="w-full rounded-xl bg-emerald-600 py-2.5 text-center text-xs font-bold text-white shadow-sm shadow-emerald-600/20">
                                                    Submit Form
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="p-4 space-y-3 bg-[var(--bg-card)]">
                                <pre className="rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-[11.5px] text-emerald-300 overflow-x-auto leading-relaxed">
                                    {embedSnippet}
                                </pre>
                                <div className="flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/60 px-3 py-2 text-[11px] text-[var(--text-muted)]">
                                    <span>
                                        Redirect: <strong className="font-mono text-[var(--text-primary)]">{redirectTarget}</strong>
                                    </span>
                                    {redirectUrl && (
                                        <span className="font-mono truncate max-w-[180px]">{redirectUrl}</span>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </form>
        </div>
    );
};