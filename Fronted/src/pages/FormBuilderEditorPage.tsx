import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    ArrowDown,
    ArrowLeft,
    ArrowUp,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Code2,
    Copy,
    Eye,
    Globe,
    Hash,
    Monitor,
    Plus,
    RotateCcw,
    Save,
    Send,
    ShieldCheck,
    Smartphone,
    Sparkles,
    Trash2,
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

type BuilderTab = "setup" | "fields";
type PreviewMode = "form" | "embed";

const CATEGORY_OPTIONS: SelectOption[] = [
    { label: "LEAD — CRM Leads", value: "LEAD", badge: "CRM" },
    { label: "DEMO_BOOKING — CRM Leads", value: "DEMO_BOOKING", badge: "CRM" },
    { label: "SUPPORT — Tickets", value: "SUPPORT", badge: "Queue" },
    { label: "CAREER — Hiring", value: "CAREER", badge: "HR" },
    { label: "GENERAL — Archive", value: "GENERAL", badge: "Log" },
];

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

const toSlug = (val: string) =>
    val
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+|-+$/g, "");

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
    const [category, setCategory] = useState("LEAD");
    const [leadType, setLeadType] = useState("LEAD");
    const [redirectUrl, setRedirectUrl] = useState("/thank-you");
    const [redirectTarget, setRedirectTarget] = useState<"top" | "self" | "none">("top");
    const [allowedOrigins, setAllowedOrigins] = useState("");
    const [status, setStatus] = useState<"draft" | "published">("draft");
    const [fields, setFields] = useState<BuilderField[]>(DEFAULT_FIELDS);

    const [activeTab, setActiveTab] = useState<BuilderTab>("setup");
    const [expandedIdx, setExpandedIdx] = useState<number | null>(0);
    const [previewMode, setPreviewMode] = useState<PreviewMode>("form");
    const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
    const [previewSubmitted, setPreviewSubmitted] = useState(false);

    const [loadingForm, setLoadingForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [submitMode, setSubmitMode] = useState<"draft" | "published">("published");
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [copied, setCopied] = useState(false);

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
                setCategory(f.category || "LEAD");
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
            })
            .catch((e: any) => {
                toast.error(e?.response?.data?.message || "Failed to load form");
            })
            .finally(() => setLoadingForm(false));
    }, [id, toast]);

    const handleTitleChange = (val: string) => {
        setTitle(val);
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
            setExpandedIdx(updated.length - 1);
            return updated;
        });
        setActiveTab("fields");
    };

    const updateField = (idx: number, patch: Partial<BuilderField>) => {
        setFields((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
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
        setExpandedIdx(nextIdx);
    };

    const removeField = (idx: number) => {
        setFields((prev) => prev.filter((_, i) => i !== idx));
        setExpandedIdx(null);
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
        if (nextErrors.title || nextErrors.slug) setActiveTab("setup");
        else if (nextErrors.fields) setActiveTab("fields");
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
                category,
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
        setCategory("LEAD");
        setLeadType("LEAD");
        setRedirectUrl("/thank-you");
        setRedirectTarget("top");
        setAllowedOrigins("");
        setStatus("draft");
        setFields(DEFAULT_FIELDS);
        setErrors({});
        setPreviewSubmitted(false);
    };

    if (loadingForm) {
        return (
            <div className={`${COMMON_UI.bentoCard} p-6 text-sm text-[var(--text-muted)]`}>
                Loading form...
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            <PageHeader
                eyebrow="Embed Studio"
                title={isEdit ? "Edit Form" : "Form Builder"}
                description="Compact inspector with live iframe preview & embed code"
                actions={
                    <div className="flex items-center gap-2">
                        <span
                            className={`hidden sm:inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-bold ${status === "published"
                                    ? "border-emerald-500/30 bg-emerald-500/10 text-[#059669] dark:text-[#34D399]"
                                    : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                                }`}
                        >
                            <Sparkles size={12} />
                            <span className="capitalize">{status}</span>
                        </span>

                        <button
                            type="button"
                            onClick={() => navigate("/form-builder")}
                            className={COMMON_UI.pillBtnGhost}
                        >
                            <ArrowLeft size={14} />
                            <span>Forms</span>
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
                className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
            >
                {/* LEFT COMPACT INSPECTOR (7 cols) */}
                <div className="lg:col-span-7 flex flex-col gap-3.5">
                    {/* Segmented Tabs + Quick Save Bar */}
                    <div className={`${COMMON_UI.bentoCard} p-2.5 flex flex-wrap items-center justify-between gap-2`}>
                        <div className="inline-flex items-center rounded-xl bg-[var(--bg-subtle)] p-1 border border-[var(--border-color)]">
                            {(
                                [
                                    { id: "setup", label: "Setup" },
                                    { id: "fields", label: `Fields (${fields.length})` },
                                ] as { id: BuilderTab; label: string }[]
                            ).map((t) => (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => setActiveTab(t.id)}
                                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === t.id
                                            ? "bg-[var(--bg-card)] text-[#059669] dark:text-[#34D399] shadow-2xs"
                                            : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                        }`}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>

                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={resetForm}
                                title="Reset"
                                className="h-8 w-8 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] inline-flex items-center justify-center cursor-pointer"
                            >
                                <RotateCcw size={13} />
                            </button>
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => saveForm("draft")}
                                className="h-8 px-3 rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 text-xs font-bold text-[#059669] dark:text-[#34D399] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                                <Save size={13} />
                                <span>{saving && submitMode === "draft" ? "..." : "Draft"}</span>
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="h-8 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                                <Send size={13} />
                                <span>
                                    {saving && submitMode === "published"
                                        ? "..."
                                        : isEdit
                                            ? "Update"
                                            : "Publish"}
                                </span>
                            </button>
                        </div>
                    </div>

                    {/* TAB 1: SETUP (Identity + Redirect) */}
                    {activeTab === "setup" && (
                        <div className={`${COMMON_UI.bentoCard} p-4 space-y-4`}>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                                    label="Slug"
                                    required
                                    placeholder="website-enquiry"
                                    leftIcon={<Hash size={13} />}
                                    value={slug}
                                    onChange={(e) => {
                                        setSlugTouched(true);
                                        setSlug(e.target.value);
                                        if (errors.slug) setErrors((p) => ({ ...p, slug: "" }));
                                    }}
                                    error={errors.slug}
                                    className="font-mono"
                                />
                                <CommonSelect
                                    label="Category"
                                    value={category}
                                    onChange={(val) => setCategory(val)}
                                    options={CATEGORY_OPTIONS}
                                />
                                <CommonInput
                                    label="Lead Type"
                                    placeholder="LEAD"
                                    value={leadType}
                                    onChange={(e) => setLeadType(e.target.value)}
                                />
                                <div className="sm:col-span-2">
                                    <CommonTextarea
                                        label="Description"
                                        rows={1}
                                        maxLength={220}
                                        placeholder="Short subheading shown in iframe..."
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="border-t border-[var(--border-color)] pt-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <CommonInput
                                    label="Redirect URL / Path"
                                    placeholder="/thank-you"
                                    leftIcon={<Globe size={13} />}
                                    value={redirectUrl}
                                    onChange={(e) => setRedirectUrl(e.target.value)}
                                />
                                <CommonSelect
                                    label="Redirect Target"
                                    value={redirectTarget}
                                    onChange={(val) => setRedirectTarget(val as "top" | "self" | "none")}
                                    options={REDIRECT_TARGET_OPTIONS}
                                />
                                <CommonInput
                                    label="Allowed Origins"
                                    placeholder="https://site.com"
                                    value={allowedOrigins}
                                    onChange={(e) => setAllowedOrigins(e.target.value)}
                                />
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] pt-1">
                                <span className="inline-flex items-center gap-1">
                                    <ShieldCheck size={12} className="text-[#10B981]" />
                                    <span>Top-frame redirect uses postMessage + embed.js</span>
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab("fields")}
                                    className="font-bold text-[#059669] dark:text-[#34D399] hover:underline cursor-pointer"
                                >
                                    Next: Fields →
                                </button>
                            </div>
                        </div>
                    )}

                    {/* TAB 2: COMPACT ACCORDION FIELDS */}
                    {activeTab === "fields" && (
                        <div className={`${COMMON_UI.bentoCard} p-4 space-y-2.5`}>
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-[var(--text-primary)]">
                                    Form Fields
                                </span>
                                <button
                                    type="button"
                                    onClick={addField}
                                    className="h-8 px-3 rounded-full border border-[#10B981]/35 bg-[#10B981]/10 text-xs font-bold text-[#059669] dark:text-[#34D399] inline-flex items-center gap-1 cursor-pointer"
                                >
                                    <Plus size={13} />
                                    <span>Add</span>
                                </button>
                            </div>

                            {errors.fields && (
                                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600">
                                    {errors.fields}
                                </div>
                            )}

                            <div className="space-y-2">
                                {fields.map((field, idx) => {
                                    const isOpen = expandedIdx === idx;
                                    return (
                                        <div
                                            key={`${idx}-${field.name}`}
                                            className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/65 overflow-hidden"
                                        >
                                            <div
                                                onClick={() => setExpandedIdx(isOpen ? null : idx)}
                                                className="flex items-center justify-between gap-2 px-3.5 py-2.5 cursor-pointer hover:bg-[var(--bg-subtle)]"
                                            >
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <span className="text-[11px] font-mono text-[var(--text-muted)]">
                                                        #{idx + 1}
                                                    </span>
                                                    <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                                                        {field.label || "Untitled"}
                                                    </span>
                                                    <span className="rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] px-1.5 py-0.5 text-[10px] font-mono text-[var(--text-muted)]">
                                                        {field.type}
                                                    </span>
                                                    {field.required && (
                                                        <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-[#059669] dark:text-[#34D399]">
                                                            REQ
                                                        </span>
                                                    )}
                                                    {field.mapToLeadField && (
                                                        <span className="hidden sm:inline text-[10px] text-[var(--text-muted)] truncate">
                                                            → {field.mapToLeadField}
                                                        </span>
                                                    )}
                                                </div>

                                                <div
                                                    className="flex items-center gap-1 shrink-0"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <button
                                                        type="button"
                                                        disabled={idx === 0}
                                                        onClick={() => moveField(idx, -1)}
                                                        className="h-6 w-6 rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] disabled:opacity-30 inline-flex items-center justify-center cursor-pointer"
                                                    >
                                                        <ArrowUp size={11} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={idx === fields.length - 1}
                                                        onClick={() => moveField(idx, 1)}
                                                        className="h-6 w-6 rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] disabled:opacity-30 inline-flex items-center justify-center cursor-pointer"
                                                    >
                                                        <ArrowDown size={11} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeField(idx)}
                                                        className="h-6 w-6 rounded-md border border-rose-500/30 text-rose-600 inline-flex items-center justify-center cursor-pointer"
                                                    >
                                                        <Trash2 size={11} />
                                                    </button>
                                                    {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                                </div>
                                            </div>

                                            {isOpen && (
                                                <div className="border-t border-[var(--border-color)] bg-[var(--bg-card)] p-3.5 space-y-3">
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                        <CommonInput
                                                            label="Label"
                                                            value={field.label}
                                                            onChange={(e) => updateField(idx, { label: e.target.value })}
                                                        />
                                                        <CommonInput
                                                            label="Key"
                                                            value={field.name}
                                                            onChange={(e) => updateField(idx, { name: e.target.value })}
                                                            className="font-mono"
                                                        />
                                                        <CommonSelect
                                                            label="Type"
                                                            value={field.type}
                                                            onChange={(val) => updateField(idx, { type: val as FieldType })}
                                                            options={FIELD_TYPE_OPTIONS}
                                                        />
                                                        <CommonSelect
                                                            label="Lead Field Map"
                                                            value={field.mapToLeadField}
                                                            onChange={(val) => updateField(idx, { mapToLeadField: val })}
                                                            options={LEAD_MAP_OPTIONS}
                                                        />
                                                    </div>

                                                    <div className="flex flex-wrap items-center gap-3">
                                                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer">
                                                            <input
                                                                type="checkbox"
                                                                checked={field.required}
                                                                onChange={(e) => updateField(idx, { required: e.target.checked })}
                                                                className="h-4 w-4 rounded text-[#10B981]"
                                                            />
                                                            <span>Required field</span>
                                                        </label>

                                                        {field.type === "select" && (
                                                            <div className="flex-1 min-w-[220px]">
                                                                <CommonInput
                                                                    label="Options (comma separated)"
                                                                    placeholder="Sales, Support, Demo"
                                                                    value={field.options.join(", ")}
                                                                    onChange={(e) =>
                                                                        updateField(idx, {
                                                                            options: e.target.value
                                                                                .split(",")
                                                                                .map((opt) => opt.trim())
                                                                                .filter(Boolean),
                                                                        })
                                                                    }
                                                                />
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* RIGHT STICKY PREVIEW + EMBED DOCK (5 cols) */}
                <div className="lg:col-span-5 lg:sticky lg:top-4">
                    <div className={`${COMMON_UI.bentoCard} p-4 space-y-3`}>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-2.5">
                            <div className="inline-flex items-center rounded-xl bg-[var(--bg-subtle)] p-0.5 border border-[var(--border-color)]">
                                <button
                                    type="button"
                                    onClick={() => setPreviewMode("form")}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${previewMode === "form"
                                            ? "bg-[var(--bg-card)] text-[#059669] dark:text-[#34D399] shadow-2xs"
                                            : "text-[var(--text-muted)]"
                                        }`}
                                >
                                    <Eye size={12} />
                                    <span>Preview</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPreviewMode("embed")}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${previewMode === "embed"
                                            ? "bg-[var(--bg-card)] text-[#059669] dark:text-[#34D399] shadow-2xs"
                                            : "text-[var(--text-muted)]"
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
                                        className="h-7 px-2.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] text-[10.5px] font-bold text-[var(--text-secondary)] cursor-pointer"
                                    >
                                        {previewSubmitted ? "Show Form" : "Test Thank-You"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setPreviewDevice("desktop")}
                                        className={`h-7 w-7 rounded-lg border inline-flex items-center justify-center cursor-pointer ${previewDevice === "desktop"
                                                ? "border-[#10B981]/50 bg-[#10B981]/10 text-[#059669]"
                                                : "border-[var(--border-color)] text-[var(--text-muted)]"
                                            }`}
                                    >
                                        <Monitor size={12} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setPreviewDevice("mobile")}
                                        className={`h-7 w-7 rounded-lg border inline-flex items-center justify-center cursor-pointer ${previewDevice === "mobile"
                                                ? "border-[#10B981]/50 bg-[#10B981]/10 text-[#059669]"
                                                : "border-[var(--border-color)] text-[var(--text-muted)]"
                                            }`}
                                    >
                                        <Smartphone size={12} />
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={copyEmbed}
                                    className="h-7 px-2.5 rounded-full border border-[#10B981]/35 bg-[#10B981]/10 text-[11px] font-bold text-[#059669] dark:text-[#34D399] inline-flex items-center gap-1 cursor-pointer"
                                >
                                    {copied ? <CheckCircle2 size={12} /> : <Copy size={12} />}
                                    <span>{copied ? "Copied" : "Copy Code"}</span>
                                </button>
                            )}
                        </div>

                        {previewMode === "form" ? (
                            <div
                                className={`mx-auto rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-2xs transition-all ${previewDevice === "mobile" ? "max-w-[320px]" : "w-full"
                                    }`}
                            >
                                {previewSubmitted ? (
                                    <div className="py-8 text-center space-y-1.5">
                                        <CheckCircle2 size={26} className="mx-auto text-emerald-600" />
                                        <div className="text-sm font-bold">Submitted!</div>
                                        <div className="text-[11px] text-slate-500">
                                            {redirectTarget === "none"
                                                ? "Inline thank-you shown"
                                                : `${redirectTarget} → ${redirectUrl || "/"}`}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        <div className="border-b border-slate-100 pb-2.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                                    {category}
                                                </span>
                                                <span className="text-[10px] font-mono text-slate-400 truncate">
                                                    /{normalizedSlug || "slug"}
                                                </span>
                                            </div>
                                            <h3 className="mt-1.5 text-base font-bold text-slate-900">
                                                {title.trim() || "Untitled Form"}
                                            </h3>
                                            {description.trim() && (
                                                <p className="text-[11px] text-slate-500">{description.trim()}</p>
                                            )}
                                        </div>

                                        <div className="space-y-2.5">
                                            {fields.map((f, i) => (
                                                <div key={`${i}-${f.name}`} className="space-y-1">
                                                    <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-600">
                                                        {f.label || `Field ${i + 1}`}
                                                        {f.required && <span className="ml-0.5 text-emerald-600">*</span>}
                                                    </label>
                                                    {f.type === "textarea" ? (
                                                        <div className="h-12 rounded-xl border border-slate-200 bg-slate-50" />
                                                    ) : f.type === "checkbox" ? (
                                                        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600">
                                                            <span className="h-3.5 w-3.5 rounded border border-slate-300 bg-white inline-block" />
                                                            <span>Confirm</span>
                                                        </div>
                                                    ) : (
                                                        <div className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-2.5 flex items-center text-[11px] text-slate-400">
                                                            {f.type === "select" ? f.options.join(", ") || "Select..." : ""}
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>

                                        <div className="w-full rounded-full bg-emerald-600 py-2 text-center text-xs font-semibold text-white">
                                            Submit
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                <pre className="rounded-2xl border border-[var(--border-color)] bg-slate-950 p-3.5 font-mono text-[11.5px] text-emerald-300 overflow-x-auto leading-relaxed">
                                    {embedSnippet}
                                </pre>
                                <div className="text-[11px] text-[var(--text-muted)]">
                                    Target: <span className="font-mono font-semibold">{redirectTarget}</span>
                                    {redirectUrl ? ` → ${redirectUrl}` : ""}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </form>
        </div>
    );
};