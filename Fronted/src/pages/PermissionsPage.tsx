import React, { useEffect, useMemo, useState } from "react";
import {
  Filter,
  KeyRound,
  Layers,
  Plus,
  RotateCcw,
  SquarePen,
  Trash,
} from "lucide-react";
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
import { PermissionGuard } from "@/components/PermissionGuard";
import { CommonSelect, SelectOption } from "@/components/CommonSelect";
import { CommonInput } from "@/components/CommonInput";
import { COMMON_UI } from "@/theme/tokens";

const ACTION_BADGE_STYLES: Record<string, string> = {
  view: "bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-500/25",
  list: "bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25",
  create: "bg-emerald-500/12 text-[#059669] dark:text-[#34D399] border-emerald-500/25",
  update: "bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25",
  delete: "bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25",
  restore: "bg-violet-500/12 text-violet-600 dark:text-violet-400 border-violet-500/25",
  import: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 border-indigo-500/25",
  export: "bg-teal-500/12 text-teal-600 dark:text-teal-400 border-teal-500/25",
};

interface ModuleMeta {
  key: string;
  label: string;
  actions: string[];
}

interface ActionMeta {
  key: string;
  label: string;
}

export const PermissionsPage: React.FC = () => {
  const toast = useToast();

  const [items, setItems] = useState<any[]>([]);
  const [moduleList, setModuleList] = useState<ModuleMeta[]>([]);
  const [actionList, setActionList] = useState<ActionMeta[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("");

  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [selectedModule, setSelectedModule] = useState("");
  const [selectedActions, setSelectedActions] = useState<string[]>([]);
  const [singleAction, setSingleAction] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<{ module?: string; action?: string }>({});

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Pagination
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [meta, setMeta] = useState<GridPaginationMeta>({
    page: 1,
    limit: 15,
    totalRecords: 0,
    totalPages: 1,
  });

  const fetchMetaOptions = async () => {
    try {
      const res = await api.get("/permissions/meta");
      setModuleList(res.data?.data?.modules || []);
      setActionList(res.data?.data?.actions || []);
    } catch {
      // ignore
    }
  };

  const fetchRecords = async (
    targetPage = page,
    targetLimit = limit,
    q = search,
    mod = moduleFilter
  ) => {
    setLoading(true);
    try {
      const res = await api.get("/permissions", {
        params: {
          page: targetPage,
          limit: targetLimit,
          search: q.trim() || undefined,
          module: mod || undefined,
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
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to load permissions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetaOptions();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      fetchRecords(1, limit, search, moduleFilter);
    }, 220);
    return () => clearTimeout(t);
  }, [search, moduleFilter]);

  const moduleLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    moduleList.forEach((m) => {
      map[m.key] = m.label;
    });
    return map;
  }, [moduleList]);

  const actionLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    actionList.forEach((a) => {
      map[a.key] = a.label;
    });
    return map;
  }, [actionList]);

  const moduleOptions: SelectOption[] = useMemo(
    () =>
      moduleList.map((m) => ({
        label: m.label,
        value: m.key,
        subLabel: m.key,
      })),
    [moduleList]
  );

  const availableActionOptions: SelectOption[] = useMemo(() => {
    const selectedModObj = moduleList.find((m) => m.key === selectedModule);
    const allowedSet = selectedModObj
      ? new Set(selectedModObj.actions)
      : null;

    return actionList.map((a) => ({
      label: a.label,
      value: a.key,
      badge: allowedSet && allowedSet.has(a.key) ? "Recommended" : undefined,
    }));
  }, [actionList, moduleList, selectedModule]);

  const openCreate = () => {
    setEditingItem(null);
    setSelectedModule("");
    setSelectedActions([]);
    setSingleAction("");
    setDescription("");
    setErrors({});
    setDrawerOpen(true);
  };

  const openEdit = (row: any) => {
    setEditingItem(row);
    const modKey =
      row.module || String(row.name || "").split("-").slice(0, -1).join("-");
    const actKey =
      row.action || String(row.name || "").split("-").pop() || "";
    setSelectedModule(modKey);
    setSingleAction(actKey === "edit" ? "update" : actKey);
    setSelectedActions([]);
    setDescription(row.description || "");
    setErrors({});
    setDrawerOpen(true);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const nextErrors: { module?: string; action?: string } = {};

    if (!selectedModule) {
      nextErrors.module = "Please select a module.";
    }
    if (editingItem) {
      if (!singleAction) nextErrors.action = "Please select an action.";
    } else if (selectedActions.length === 0) {
      nextErrors.action = "Select at least one action (e.g. View, Create, Update).";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      if (editingItem) {
        await api.put(`/permissions/${editingItem._id}`, {
          module: selectedModule,
          action: singleAction,
          description: description.trim() || undefined,
        });
        toast.success("Permission updated successfully!");
      } else {
        await api.post("/permissions", {
          module: selectedModule,
          actions: selectedActions,
          description: description.trim() || undefined,
        });
        toast.success(
          `${selectedActions.length} permission(s) added for ${
            moduleLabelMap[selectedModule] || selectedModule
          }!`
        );
      }

      setDrawerOpen(false);
      fetchRecords(page, limit, search, moduleFilter);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to save permission.");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/permissions/${deleteTarget._id}`);
      toast.success(`Permission "${deleteTarget.name}" deleted!`);
      setDeleteTarget(null);
      const nextPage = items.length === 1 && page > 1 ? page - 1 : page;
      setPage(nextPage);
      fetchRecords(nextPage, limit, search, moduleFilter);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to delete permission.");
    } finally {
      setDeleting(false);
    }
  };

  const columns: GridColumn[] = [
    {
      key: "srNo",
      title: "#",
      width: 65,
      locked: true,
      accessor: (_, idx) => (
        <span className="font-mono text-xs text-[var(--text-muted)]">
          {String((page - 1) * limit + idx + 1).padStart(2, "0")}
        </span>
      ),
    },
    {
      key: "module",
      title: "Module Name",
      width: 240,
      render: (row) => {
        const modKey =
          row.module || String(row.name || "").split("-").slice(0, -1).join("-");
        return (
          <div className="flex flex-col">
            <span className="font-bold text-xs text-[var(--text-primary)]">
              {moduleLabelMap[modKey] || modKey}
            </span>
            <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
              {modKey}
            </span>
          </div>
        );
      },
    },
    {
      key: "action",
      title: "Action",
      width: 140,
      render: (row) => {
        const rawAct =
          row.action || String(row.name || "").split("-").pop() || "";
        const actKey = rawAct === "edit" ? "update" : rawAct;
        const badgeClass =
          ACTION_BADGE_STYLES[actKey] ||
          "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-color)]";
        return (
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-bold leading-none whitespace-nowrap ${badgeClass}`}
          >
            {actionLabelMap[actKey] || actKey}
          </span>
        );
      },
    },
    {
      key: "name",
      title: "Canonical Key",
      width: 200,
      render: (row) => (
        <code className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--text-primary)]">
          {row.name}
        </code>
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
          <PermissionGuard permission="permission-update" fallback={null}>
            <button
              type="button"
              onClick={() => openEdit(row)}
              title="Edit Permission"
              aria-label="Edit Permission"
              className="group/edit h-8 w-8 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[#10B981]/50 hover:bg-[#10B981]/10 text-[var(--text-secondary)] hover:text-[#059669] dark:hover:text-[#34D399] inline-flex items-center justify-center shadow-2xs transition-all duration-150 cursor-pointer active:scale-95"
            >
              <SquarePen
                size={14}
                strokeWidth={2.2}
                className="transition-transform duration-150 group-hover/edit:scale-110"
              />
            </button>
          </PermissionGuard>

          <PermissionGuard permission="permission-delete" fallback={null}>
            <button
              type="button"
              onClick={() => setDeleteTarget(row)}
              title="Delete Permission"
              aria-label="Delete Permission"
              className="group/del h-8 w-8 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-rose-500/40 hover:bg-rose-500/10 text-[var(--text-secondary)] hover:text-rose-500 inline-flex items-center justify-center shadow-2xs transition-all duration-150 cursor-pointer active:scale-95"
            >
              <Trash
                size={14}
                strokeWidth={2.2}
                className="transition-transform duration-150 group-hover/del:scale-110"
              />
            </button>
          </PermissionGuard>
        </div>
      ),
    },
  ];

  const previewKeys = useMemo(() => {
    if (!selectedModule) return [];
    if (editingItem) {
      return singleAction ? [`${selectedModule}-${singleAction}`] : [];
    }
    return selectedActions.map((a) => `${selectedModule}-${a}`);
  }, [selectedModule, editingItem, singleAction, selectedActions]);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="RBAC Master"
        title="Module & Action Permissions"
        description="Define structured module-wise actions (View, List, Create, Update, Delete, Export) without manual key typos"
        actions={
          <PermissionGuard permission="permission-create" fallback={null}>
            <button
              type="button"
              onClick={openCreate}
              className={COMMON_UI.pillBtnPrimary}
            >
              <Plus size={15} />
              <span>Add Permission</span>
            </button>
          </PermissionGuard>
        }
      />

      {/* Module Filter Bar */}
      <div className={`${COMMON_UI.bentoCard} p-4`}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--text-primary)]">
            <Filter size={13} className="text-[#10B981]" />
            <span>Filter by Module:</span>
          </div>

          <div className="w-72">
            <CommonSelect
              size="sm"
              variant="pill"
              placeholder="All Modules"
              options={moduleOptions}
              value={moduleFilter}
              icon={<Layers size={13} />}
              onChange={(val) => setModuleFilter(val || "")}
            />
          </div>

          {moduleFilter && (
            <button
              type="button"
              onClick={() => setModuleFilter("")}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/25 bg-rose-500/10 px-3 py-1 text-[11px] font-bold text-rose-500 hover:bg-rose-500/15 transition-colors cursor-pointer"
            >
              <RotateCcw size={11} />
              <span>Show All Modules</span>
            </button>
          )}
        </div>
      </div>

      <div className={`${COMMON_UI.bentoCard} p-5`}>
        <CommonDataGrid
          gridId="jsa_permissions"
          columns={columns}
          data={items}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search module or action..."
          onRefresh={() => fetchRecords(page, limit, search, moduleFilter)}
          pagination={{
            meta,
            onPageChange: (newPage) => {
              setPage(newPage);
              fetchRecords(newPage, limit, search, moduleFilter);
            },
            onLimitChange: (newLimit) => {
              setLimit(newLimit);
              setPage(1);
              fetchRecords(1, newLimit, search, moduleFilter);
            },
          }}
        />
      </div>

      {/* Add / Edit Structured Permission Drawer */}
      <SlideOverDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingItem ? "Edit Module Permission" : "Add Module Permissions"}
        subtitle="Select a Module and its allowed Actions (e.g. Reports -> View, Create, Update)"
        icon={<KeyRound size={18} />}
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
              {saving
                ? "Saving..."
                : editingItem
                  ? "Save Changes"
                  : "Create Permissions"}
            </button>
          </>
        }
      >
        <form onSubmit={handleSave} noValidate className="flex flex-col gap-4">
          <CommonSelect
            label="Module Name"
            required
            placeholder="Select Module (e.g. Reports & Due Payments)..."
            options={moduleOptions}
            value={selectedModule}
            icon={<Layers size={14} />}
            error={errors.module}
            onChange={(val) => {
              setSelectedModule(val || "");
              if (errors.module) setErrors((p) => ({ ...p, module: "" }));
            }}
          />

          {editingItem ? (
            <CommonSelect
              label="Action"
              required
              placeholder="Select Action (View, Create, Update...)..."
              options={availableActionOptions}
              value={singleAction}
              icon={<KeyRound size={14} />}
              error={errors.action}
              onChange={(val) => {
                setSingleAction(val || "");
                if (errors.action) setErrors((p) => ({ ...p, action: "" }));
              }}
            />
          ) : (
            <CommonSelect
              label="Actions (Multi-Select)"
              required
              multiple
              placeholder="Select one or more actions (View, Create, Update...)"
              options={availableActionOptions}
              value={selectedActions}
              icon={<KeyRound size={14} />}
              error={errors.action}
              onChange={(vals) => {
                setSelectedActions(vals);
                if (errors.action) setErrors((p) => ({ ...p, action: "" }));
              }}
            />
          )}

          <CommonInput
            label="Description (Optional)"
            placeholder="Auto-generated from Module & Action if left blank"
            value={description}
            clearable
            onChange={(e) => setDescription(e.target.value)}
          />

          {previewKeys.length > 0 && (
            <div className="rounded-2xl border border-[#10B981]/25 bg-[#10B981]/8 p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399] mb-2">
                Generated System Permission Keys
              </div>
              <div className="flex flex-wrap gap-1.5">
                {previewKeys.map((k) => (
                  <code
                    key={k}
                    className="rounded-lg border border-[#10B981]/30 bg-[var(--bg-card)] px-2.5 py-1 font-mono text-[11px] font-bold text-[var(--text-primary)]"
                  >
                    {k}
                  </code>
                ))}
              </div>
            </div>
          )}
        </form>
      </SlideOverDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete Permission?"
        confirmText="Yes, Delete Permission"
        description={
          <>
            Are you sure you want to remove{" "}
            <strong className="font-bold text-[var(--text-primary)]">
              "{deleteTarget?.name}"
            </strong>
            ? It will also be removed from the Role & Agent permission matrix.
          </>
        }
      />
    </div>
  );
};
