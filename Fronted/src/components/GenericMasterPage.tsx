import React, { useEffect, useState } from "react";
import { Pencil, Plus, SquarePen, Trash, Trash2 } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { PageHeader } from "@/components/PageHeader";
import {
  GridColumn,
  CommonDataGrid,
  GridPaginationMeta,
} from "@/components/CommonDataGrid";
import { SlideOverDrawer } from "@/components/SlideOverDrawer";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { COMMON_UI } from "@/theme/tokens";
import { CommonInput } from "./CommonInput";

interface GenericMasterPageProps {
  gridId: string;
  eyebrow: string;
  title: string;
  description: string;
  endpoint: string;
  fieldKey: string;
  fieldLabel: string;
  placeholder: string;
  icon: React.ReactNode;
  fallbackData?: any[];
}

export const GenericMasterPage: React.FC<GenericMasterPageProps> = ({
  gridId,
  eyebrow,
  title,
  description,
  endpoint,
  fieldKey,
  fieldLabel,
  placeholder,
  icon,
  fallbackData = [],
}) => {
  const toast = useToast();
  const [items, setItems] = useState<any[]>(fallbackData);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [meta, setMeta] = useState<GridPaginationMeta>({
    page: 1,
    limit: 10,
    totalRecords: fallbackData.length,
    totalPages: Math.max(1, Math.ceil(fallbackData.length / 10)),
  });

  const fetchRecords = async (
    targetPage = page,
    targetLimit = limit,
    q = search
  ) => {
    setLoading(true);
    try {
      const res = await api.get(endpoint, {
        params: {
          page: targetPage,
          limit: targetLimit,
          search: q.trim() || undefined,
        },
      });
      const list = res.data?.data || [];
      setItems(list);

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
    } catch {
      const query = q.trim().toLowerCase();
      const filtered = query
        ? fallbackData.filter((i) =>
          String(i[fieldKey] || "").toLowerCase().includes(query)
        )
        : fallbackData;
      const start = (targetPage - 1) * targetLimit;
      setItems(filtered.slice(start, start + targetLimit));
      setMeta({
        page: targetPage,
        limit: targetLimit,
        totalRecords: filtered.length,
        totalPages: Math.max(1, Math.ceil(filtered.length / targetLimit)),
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      fetchRecords(1, limit, search);
    }, 220);
    return () => clearTimeout(t);
  }, [search, endpoint]);

  const openCreate = () => {
    setEditingItem(null);
    setInputValue("");
    setErrorMsg("");
    setDrawerOpen(true);
  };

  const openEdit = (row: any) => {
    setEditingItem(row);
    setInputValue(row[fieldKey] || "");
    setErrorMsg("");
    setDrawerOpen(true);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputValue.trim() || inputValue.trim().length < 2) {
      setErrorMsg(`${fieldLabel} must be at least 2 characters.`);
      return;
    }
    setSaving(true);
    try {
      if (editingItem) {
        await api.put(`${endpoint}/${editingItem._id}`, {
          [fieldKey]: inputValue.trim(),
        });
        toast.success(`${fieldLabel} updated!`);
      } else {
        await api.post(endpoint, { [fieldKey]: inputValue.trim() });
        toast.success(`${fieldLabel} created!`);
      }
      setDrawerOpen(false);
      fetchRecords(page, limit, search);
    } catch (err: any) {
      const msg = err.response?.data?.message || "Failed to save record.";
      if (msg.toLowerCase().includes("exist") || msg.toLowerCase().includes("duplicate")) {
        setErrorMsg(msg);
      } else {
        toast.error(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`${endpoint}/${deleteTarget._id}`);
      toast.success(`${fieldLabel} deleted!`);
      setDeleteTarget(null);
      const nextPage = items.length === 1 && page > 1 ? page - 1 : page;
      setPage(nextPage);
      fetchRecords(nextPage, limit, search);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to delete.");
    } finally {
      setDeleting(false);
    }
  };

  const columns: GridColumn[] = [
    {
      key: "srNo",
      title: "#",
      width: 70,
      locked: true,
      accessor: (_, idx) => (
        <span className="font-mono text-xs text-[var(--text-muted)]">
          {String((page - 1) * limit + idx + 1).padStart(2, "0")}
        </span>
      ),
    },
    {
      key: fieldKey,
      title: fieldLabel,
      render: (row) => (
        <span className="font-semibold text-[var(--text-primary)]">
          {row[fieldKey]}
        </span>
      ),
    },
    {
      key: "actions",
      title: "Actions",
      width: 110,
      align: "right",
      locked: true,
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => openEdit(row)}
            title={`Edit ${fieldLabel}`}
            aria-label={`Edit ${fieldLabel}`}
            className="group/edit h-8 w-8 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[#10B981]/50 hover:bg-[#10B981]/10 text-[var(--text-secondary)] hover:text-[#059669] dark:hover:text-[#34D399] inline-flex items-center justify-center shadow-2xs transition-all duration-150 cursor-pointer active:scale-95"
          >
            <SquarePen
              size={14}
              strokeWidth={2.2}
              className="transition-transform duration-150 group-hover/edit:scale-110"
            />
          </button>

          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            title={`Delete ${fieldLabel}`}
            aria-label={`Delete ${fieldLabel}`}
            className="group/del h-8 w-8 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-rose-500/40 hover:bg-rose-500/10 text-[var(--text-secondary)] hover:text-rose-500 inline-flex items-center justify-center shadow-2xs transition-all duration-150 cursor-pointer active:scale-95"
          >
            <Trash
              size={14}
              strokeWidth={2.2}
              className="transition-transform duration-150 group-hover/del:scale-110"
            />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={
          <button type="button" onClick={openCreate} className={COMMON_UI.pillBtnPrimary}>
            <Plus size={15} />
            Add {fieldLabel}
          </button>
        }
      />

      <div className={`${COMMON_UI.bentoCard} p-5`}>
        <CommonDataGrid
          gridId={gridId}
          columns={columns}
          data={items}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder={`Search ${fieldLabel.toLowerCase()}...`}
          onRefresh={() => fetchRecords(page, limit, search)}
          pagination={{
            meta,
            onPageChange: (newPage) => {
              setPage(newPage);
              fetchRecords(newPage, limit, search);
            },
            onLimitChange: (newLimit) => {
              setLimit(newLimit);
              setPage(1);
              fetchRecords(1, newLimit, search);
            },
          }}
        />
      </div>

      <SlideOverDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingItem ? `Edit ${fieldLabel}` : `Create ${fieldLabel}`}
        subtitle={`Master configuration for ${title}`}
        icon={icon}
        footer={
          <>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className={COMMON_UI.pillBtnGhost}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave()}
              className={COMMON_UI.pillBtnPrimary}
            >
              {saving ? "Saving..." : editingItem ? "Save Changes" : "Create"}
            </button>
          </>
        }
      >
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <CommonInput
            label={fieldLabel}
            required
            placeholder={placeholder}
            value={inputValue}
            clearable
            error={errorMsg}
            onChange={(e) => {
              setInputValue(e.target.value);
              if (errorMsg) setErrorMsg("");
            }}
          />
        </form>
      </SlideOverDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title={`Delete ${fieldLabel}?`}
        confirmText={`Yes, Delete ${fieldLabel}`}
        description={
          <>
            Are you sure you want to delete{" "}
            <strong className="font-bold text-[var(--text-primary)]">
              "{deleteTarget?.[fieldKey]}"
            </strong>
            ? This action cannot be undone.
          </>
        }
      />
    </div>
  );
};