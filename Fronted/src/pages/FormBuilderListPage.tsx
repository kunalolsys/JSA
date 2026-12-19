import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Check,
    Copy,
    ExternalLink,
    FileCode2,
    Pencil,
    Plus,
    RefreshCw,
    Trash2,
} from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { PageHeader } from "@/components/PageHeader";
import {
    GridColumn,
    CommonDataGrid,
    GridPaginationMeta,
} from "@/components/CommonDataGrid";
import { CommonSelect, SelectOption } from "@/components/CommonSelect";
import { CodePill } from "@/components/CodePill";
import { StatusPill } from "@/components/StatusPill";
import { COMMON_UI } from "@/theme/tokens";

const STATUS_FILTER_OPTIONS: SelectOption[] = [
    { label: "All Status", value: "" },
    { label: "Draft", value: "draft", badge: "Draft" },
    { label: "Published", value: "published", badge: "Live" },
];

export const FormBuilderListPage: React.FC = () => {
    const navigate = useNavigate();
    const toast = useToast();

    const [forms, setForms] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(20);
    const [meta, setMeta] = useState<GridPaginationMeta>({
        page: 1,
        limit: 20,
        totalRecords: 0,
        totalPages: 1,
    });

    const fetchForms = useCallback(
        async (
            targetPage = page,
            targetLimit = limit,
            q = search,
            st = statusFilter,
            isCancelled?: () => boolean,
        ) => {
            setLoading(true);
            try {
                const res = await api.get("/form-builder", {
                    params: {
                        page: targetPage,
                        limit: targetLimit,
                        search: q.trim() || undefined,
                        status: st || undefined,
                    },
                });
                if (isCancelled?.()) return;

                const list = res.data?.data || [];
                setForms(list);

                const rawMeta = res.data?.meta;
                if (rawMeta) {
                    const totalCount = rawMeta.totalRecords ?? rawMeta.total ?? list.length;
                    setMeta({
                        page: rawMeta.page ?? targetPage,
                        limit: rawMeta.limit ?? targetLimit,
                        totalRecords: totalCount,
                        totalPages:
                            rawMeta.totalPages ?? Math.max(1, Math.ceil(totalCount / targetLimit)),
                    });
                } else {
                    setMeta({
                        page: targetPage,
                        limit: targetLimit,
                        totalRecords: list.length,
                        totalPages: 1,
                    });
                }
            } catch (e: any) {
                if (isCancelled?.()) return;
                toast.error(e?.response?.data?.message || "Failed to load forms");
            } finally {
                if (!isCancelled?.()) setLoading(false);
            }
        },
        [limit, page, search, statusFilter, toast],
    );

    useEffect(() => {
        let cancelled = false;
        const t = setTimeout(() => {
            setPage(1);
            fetchForms(1, limit, search, statusFilter, () => cancelled);
        }, 220);
        return () => {
            cancelled = true;
            clearTimeout(t);
        };
    }, [search, statusFilter, limit, fetchForms]);

    const counts = useMemo(() => {
        const published = forms.filter((f) => f.status === "published").length;
        const draft = forms.filter((f) => (f.status || "draft") !== "published").length;
        return { total: meta.totalRecords || forms.length, published, draft };
    }, [forms, meta.totalRecords]);

    const togglePublish = async (form: any) => {
        setBusyId(form._id);
        try {
            const endpoint =
                form.status === "published"
                    ? `/form-builder/${form._id}/draft`
                    : `/form-builder/${form._id}/publish`;
            await api.patch(endpoint);
            toast.success(
                form.status === "published" ? "Form moved to draft" : "Form published",
            );
            await fetchForms(page, limit, search, statusFilter);
        } catch (e: any) {
            toast.error(e?.response?.data?.message || "Status update failed");
        } finally {
            setBusyId(null);
        }
    };

    const handleSoftDelete = async (id: string) => {
        if (!window.confirm("Move this form to trash (soft delete)?")) return;
        setBusyId(id);
        try {
            await api.delete(`/form-builder/${id}`);
            toast.success("Form moved to trash.");
            await fetchForms(page, limit, search, statusFilter);
        } catch (e: any) {
            toast.error(e?.response?.data?.message || "Delete failed");
        } finally {
            setBusyId(null);
        }
    };

    const handleBulkDelete = async (ids: string[]) => {
        try {
            await Promise.all(ids.map((itemId) => api.delete(`/form-builder/${itemId}`)));
            toast.success(`Removed ${ids.length} selected form(s).`);
            await fetchForms(page, limit, search, statusFilter);
        } catch (e: any) {
            toast.error(e?.response?.data?.message || "Bulk delete failed");
        }
    };

    const copyEmbedCode = async (form: any) => {
        const snippet = `<iframe\n  src="${window.location.origin}/embed/form/${form.slug}"\n  data-jsa-form="${form.slug}"\n  style="width:100%;min-height:540px;border:0;"\n  loading="lazy"\n></iframe>\n<script src="${window.location.origin}/embed.js" async></script>`;
        try {
            await navigator.clipboard.writeText(snippet);
            setCopiedId(form._id);
            toast.success("Embed snippet copied.");
            setTimeout(() => setCopiedId((prev) => (prev === form._id ? null : prev)), 1800);
        } catch {
            toast.error("Clipboard copy failed");
        }
    };

    const columns: GridColumn[] = [
        {
            key: "slug",
            title: "Slug",
            width: 170,
            pinned: true,
            locked: true,
            render: (row) => <CodePill code={row.slug} />,
        },
        {
            key: "title",
            title: "Form Title",
            width: 240,
            render: (row) => (
                <div
                    onClick={() => navigate(`/form-builder/${row._id}/edit`)}
                    className="flex items-center gap-2.5 cursor-pointer group min-w-0"
                >
                    <div className="w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-[#059669] dark:text-[#34D399] flex items-center justify-center shrink-0">
                        <FileCode2 size={14} />
                    </div>
                    <div className="min-w-0">
                        <div
                            title={row.title}
                            className="font-bold text-[13px] truncate max-w-[180px] group-hover:text-[#10B981] transition-colors"
                        >
                            {row.title || "Untitled Form"}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] truncate max-w-[180px]">
                            {(row.fields || []).length} field(s)
                        </div>
                    </div>
                </div>
            ),
        },
        {
            key: "category",
            title: "Category",
            width: 165,
            render: (row) => (
                <div className="flex flex-col items-start gap-1">
                    <StatusPill status={row.category || "LEAD"} />
                    {row.leadType && (
                        <span className="text-[10.5px] text-[var(--text-muted)]">
                            Type: {row.leadType}
                        </span>
                    )}
                </div>
            ),
        },
        {
            key: "status",
            title: "Status",
            width: 135,
            render: (row) => (
                <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border transition-colors ${
                        row.status === "published"
                            ? "bg-emerald-500/10 border-emerald-500/25 text-[#059669] dark:text-[#34D399]"
                            : "bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-300"
                    }`}
                >
                    <span
                        className={`h-1.5 w-1.5 rounded-full ${
                            row.status === "published" ? "bg-[#10B981]" : "bg-amber-500"
                        }`}
                    />
                    {row.status || "draft"}
                </span>
            ),
        },
        {
            key: "redirect",
            title: "Redirect Behavior",
            width: 240,
            render: (row) => (
                <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                        Target: {row.redirectTarget || "top"}
                    </span>
                    <span
                        title={row.redirectUrl || "None"}
                        className="text-[11px] font-mono text-[var(--text-muted)] truncate max-w-[215px]"
                    >
                        {row.redirectUrl || "No redirect URL"}
                    </span>
                </div>
            ),
        },
        {
            key: "actions",
            title: "Actions",
            width: 230,
            align: "right",
            locked: true,
            render: (row) => {
                const isBusy = busyId === row._id;
                return (
                    <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => navigate(`/form-builder/${row._id}/edit`)}
                            title="Edit Form"
                            className="h-8 px-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[#10B981]/50 hover:bg-[#10B981]/10 text-xs font-semibold text-[var(--text-secondary)] hover:text-[#059669] dark:hover:text-[#34D399] inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                        >
                            <Pencil size={12} />
                            <span>Edit</span>
                        </button>

                        <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => togglePublish(row)}
                            className="h-8 px-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[#10B981]/40 text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                        >
                            <RefreshCw size={12} />
                            <span>{row.status === "published" ? "Draft" : "Publish"}</span>
                        </button>

                        <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => copyEmbedCode(row)}
                            title="Copy Embed Snippet"
                            className="h-8 w-8 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[#10B981]/50 hover:bg-[#10B981]/10 text-[var(--text-secondary)] inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                        >
                            {copiedId === row._id ? (
                                <Check size={13} className="text-[#10B981]" />
                            ) : (
                                <Copy size={13} />
                            )}
                        </button>

                        {row.status === "published" && (
                            <a
                                href={`/embed/form/${row.slug}`}
                                target="_blank"
                                rel="noreferrer"
                                title="Preview Embed"
                                className="h-8 w-8 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[#10B981]/50 hover:bg-[#10B981]/10 text-[var(--text-secondary)] inline-flex items-center justify-center transition-colors"
                            >
                                <ExternalLink size={13} />
                            </a>
                        )}

                        <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSoftDelete(row._id)}
                            title="Soft Delete"
                            className="h-8 w-8 rounded-xl border border-rose-500/30 bg-rose-500/5 hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                        >
                            <Trash2 size={13} />
                        </button>
                    </div>
                );
            },
        },
    ];

    return (
        <div className="flex flex-col gap-4">
            <PageHeader
                eyebrow="Embed Engine"
                title="Form Builder"
                description="Create draft or published forms, map categories to CRM leads, and copy iframe + redirect scripts"
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="w-40">
                            <CommonSelect
                                value={statusFilter}
                                onChange={(val) => setStatusFilter(val)}
                                options={STATUS_FILTER_OPTIONS}
                                placeholder="All Status"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={() => navigate("/form-builder/new")}
                            className={COMMON_UI.pillBtnPrimary}
                        >
                            <Plus size={14} />
                            <span>New Form</span>
                        </button>
                    </div>
                }
            />

            <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                    <span>Total:</span>
                    <span className="font-mono font-bold text-[var(--text-primary)]">{counts.total}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-[#059669] dark:text-[#34D399]">
                    <span>Published:</span>
                    <span className="font-mono font-bold">{counts.published}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                    <span>Draft:</span>
                    <span className="font-mono font-bold">{counts.draft}</span>
                </span>
            </div>

            <div className={`${COMMON_UI.bentoCard} p-5`}>
                <CommonDataGrid
                    gridId="jsa_form_builder_list_v1"
                    columns={columns}
                    data={forms}
                    loading={loading}
                    searchValue={search}
                    onSearchChange={setSearch}
                    searchPlaceholder="Search form title, slug, category..."
                    onRefresh={() => fetchForms(page, limit, search, statusFilter)}
                    enableSelection
                    onBulkDelete={handleBulkDelete}
                    pagination={{
                        meta,
                        onPageChange: (newPage) => {
                            setPage(newPage);
                            fetchForms(newPage, limit, search, statusFilter);
                        },
                        onLimitChange: (newLimit) => {
                            setLimit(newLimit);
                            setPage(1);
                            fetchForms(1, newLimit, search, statusFilter);
                        },
                    }}
                />
            </div>
        </div>
    );
};