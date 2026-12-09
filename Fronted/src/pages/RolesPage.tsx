import React, { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Search, Shield, ShieldCheck, SquarePen, Trash } from "lucide-react";
import api from "@/lib/api";
import { roleService } from "@/services/role.service";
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
import { CommonInput } from "@/components/CommonInput";
import { COMMON_UI } from "@/theme/tokens";

const ACTION_LABELS: Record<string, string> = {
  view: "View",
  list: "List",
  create: "Create",
  update: "Update",
  delete: "Delete",
  restore: "Restore",
  import: "Import",
  export: "Export",
};

const ModuleAllCheckbox: React.FC<{
  checked: boolean;
  indeterminate: boolean;
  onChange: () => void;
}> = ({ checked, indeterminate, onChange }) => {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={onChange}
      className="accent-[#10B981] w-3.5 h-3.5 rounded border-[var(--border-color)] cursor-pointer shrink-0"
    />
  );
};

export const RolesPage: React.FC = () => {
  const toast = useToast();

  const [roles, setRoles] = useState<any[]>([]);
  const [modules, setModules] = useState<any[]>([]);
  const [permIdByKey, setPermIdByKey] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<any | null>(null);
  const [roleName, setRoleName] = useState("");
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [nameError, setNameError] = useState("");
  const [moduleSearch, setModuleSearch] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [meta, setMeta] = useState<GridPaginationMeta>({
    page: 1,
    limit: 10,
    totalRecords: 0,
    totalPages: 1,
  });

  const fetchRoles = async (targetPage = page, targetLimit = limit, q = search) => {
    setLoading(true);
    try {
      const res = await roleService.list({
        page: targetPage,
        limit: targetLimit,
        search: q.trim() || undefined,
      });
      setRoles(res.data || []);
      if (res.meta) {
        const totalCount = res.meta.totalRecords ?? res.meta.total ?? 0;
        setMeta({
          page: res.meta.page ?? targetPage,
          limit: res.meta.limit ?? targetLimit,
          totalRecords: totalCount,
          totalPages:
            res.meta.totalPages ?? Math.max(1, Math.ceil(totalCount / targetLimit)),
        });
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to load roles.");
    } finally {
      setLoading(false);
    }
  };

  const fetchMatrix = async () => {
    try {
      const res = await api.get("/roles/matrix");
      const mods = res.data?.data?.modules || [];
      const perms = res.data?.data?.permissions || [];
      setModules(mods);
      const map: Record<string, string> = {};
      perms.forEach((p: any) => {
        const key = p.module && p.action ? `${p.module}:${p.action}` : p.name;
        map[key] = p._id;
      });
      setPermIdByKey(map);
    } catch {
      setModules([]);
    }
  };

  useEffect(() => {
    fetchMatrix();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      fetchRoles(1, limit, search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const openCreate = () => {
    setEditingRole(null);
    setRoleName("");
    setSelectedPerms([]);
    setNameError("");
    setModuleSearch("");
    setDrawerOpen(true);
  };

  const openEdit = (r: any) => {
    setEditingRole(r);
    setRoleName(r.name || "");
    setSelectedPerms(
      (r.permissions || []).map((p: any) => (typeof p === "object" ? p._id : String(p)))
    );
    setNameError("");
    setModuleSearch("");
    setDrawerOpen(true);
  };

  const togglePerm = (id?: string) => {
    if (!id) return;
    setSelectedPerms((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleModuleRow = (mod: any) => {
    const rowIds = mod.actions
      .map((act: string) => permIdByKey[`${mod.key}:${act}`])
      .filter(Boolean);
    const allChecked =
      rowIds.length > 0 && rowIds.every((id: string) => selectedPerms.includes(id));
    if (allChecked) {
      setSelectedPerms((prev) => prev.filter((id) => !rowIds.includes(id)));
    } else {
      setSelectedPerms((prev) => Array.from(new Set([...prev, ...rowIds])));
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!roleName.trim()) {
      setNameError("Role Name is required.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: roleName.trim(),
        permissions: selectedPerms,
      };

      if (editingRole) {
        await roleService.update(editingRole._id, payload);
        toast.success("Role updated successfully!");
      } else {
        await roleService.create(payload);
        toast.success("Role created successfully!");
      }

      setDrawerOpen(false);
      fetchRoles(page, limit, search);
    } catch (err: any) {
      const msg = err.response?.data?.message || "Failed to save role.";
      if (msg.toLowerCase().includes("exist") || msg.toLowerCase().includes("duplicate")) {
        setNameError(msg);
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
      await roleService.remove(deleteTarget._id);
      toast.success(`Role "${deleteTarget.name}" deleted successfully!`);
      setDeleteTarget(null);
      const nextPage = roles.length === 1 && page > 1 ? page - 1 : page;
      setPage(nextPage);
      fetchRoles(nextPage, limit, search);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to delete role.");
    } finally {
      setDeleting(false);
    }
  };

  const allPermIds = Object.values(permIdByKey);

  const filteredModules = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    if (!q) return modules;
    return modules.filter(
      (m: any) =>
        m.label.toLowerCase().includes(q) ||
        m.actions.some((act: string) => act.toLowerCase().includes(q))
    );
  }, [modules, moduleSearch]);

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
      key: "name",
      title: "Role Name",
      width: 210,
      render: (r) => <span className="font-bold">{r.name}</span>,
    },
    {
      key: "permissions",
      title: "Module Permissions",
      render: (r) =>
        String(r.name || "").toLowerCase() === "super admin" ? (
          <span className="rounded-full bg-emerald-500/15 border border-emerald-500/25 text-[#059669] dark:text-[#34D399] px-3 py-1 text-xs font-bold leading-none whitespace-nowrap">
            Full System Access (*)
          </span>
        ) : (r.permissions || []).length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {r.permissions.slice(0, 7).map((p: any, idx: number) => {
              const label = typeof p === "object" ? p.name : String(p);
              const key = typeof p === "object" ? p._id : `${p}-${idx}`;
              return (
                <span
                  key={key}
                  className="rounded-full bg-[var(--bg-subtle)] border border-[var(--border-color)] px-2.5 py-1 text-[11px] font-semibold leading-none whitespace-nowrap"
                >
                  {label}
                </span>
              );
            })}
            {r.permissions.length > 7 && (
              <span className="rounded-full bg-[#10B981]/15 text-[#059669] dark:text-[#34D399] px-2.5 py-1 text-[11px] font-bold leading-none whitespace-nowrap">
                +{r.permissions.length - 7} more
              </span>
            )}
          </div>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">No permissions mapped</span>
        ),
    },
    {
      key: "actions",
      title: "Actions",
      width: 110,
      align: "right",
      locked: true,
      render: (r) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <PermissionGuard permission="role-update" fallback={null}>
            <button
              type="button"
              onClick={() => openEdit(r)}
              title="Edit Role"
              aria-label="Edit Role"
              className="group/edit h-8 w-8 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[#10B981]/50 hover:bg-[#10B981]/10 text-[var(--text-secondary)] hover:text-[#059669] dark:hover:text-[#34D399] inline-flex items-center justify-center shadow-2xs transition-all duration-150 cursor-pointer active:scale-95"
            >
              <SquarePen
                size={14}
                strokeWidth={2.2}
                className="transition-transform duration-150 group-hover/edit:scale-110"
              />
            </button>
          </PermissionGuard>
          <PermissionGuard permission="role-delete" fallback={null}>
            <button
              type="button"
              onClick={() => setDeleteTarget(r)}
              title="Delete Role"
              aria-label="Delete Role"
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

  return (
    <div>
      <PageHeader
        eyebrow="Access Control"
        title="Roles & Module Permissions"
        description="Define system roles and assign module-level permissions"
        actions={
          <PermissionGuard permission="role-create" fallback={null}>
            <button
              type="button"
              onClick={openCreate}
              className={COMMON_UI.pillBtnPrimary}
            >
              <Plus size={15} />
              <span>Add Role</span>
            </button>
          </PermissionGuard>
        }
      />

      <div className={`${COMMON_UI.bentoCard} p-5`}>
        <CommonDataGrid
          gridId="jsa_roles"
          columns={columns}
          data={roles}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search roles..."
          onRefresh={() => fetchRoles(page, limit, search)}
          pagination={{
            meta,
            onPageChange: (newPage) => {
              setPage(newPage);
              fetchRoles(newPage, limit, search);
            },
            onLimitChange: (newLimit) => {
              setLimit(newLimit);
              setPage(1);
              fetchRoles(1, newLimit, search);
            },
          }}
        />
      </div>

      <SlideOverDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingRole ? `Edit Role — ${editingRole.name}` : "Create Role"}
        subtitle="Set role name and select module permissions"
        icon={<ShieldCheck size={18} />}
        widthClass="max-w-2xl"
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
              {saving ? "Saving..." : editingRole ? "Save Changes" : "Create Role"}
            </button>
          </>
        }
      >
        <form onSubmit={handleSave} noValidate className="flex flex-col gap-5">
          <CommonInput
            label="Role Name"
            required
            placeholder="e.g. Sales Manager"
            value={roleName}
            leftIcon={<Shield size={14} />}
            clearable
            error={nameError}
            onChange={(e) => {
              setRoleName(e.target.value);
              if (nameError) setNameError("");
            }}
          />

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-[var(--text-primary)] m-0">
                  Permissions
                </h4>
                <p className="text-[11.5px] text-[var(--text-muted)] mt-0.5 m-0">
                  {selectedPerms.length} of {allPermIds.length} permissions enabled
                </p>
              </div>

              {allPermIds.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedPerms(
                      selectedPerms.length === allPermIds.length ? [] : allPermIds
                    )
                  }
                  className="text-xs font-semibold text-[#059669] dark:text-[#34D399] hover:underline cursor-pointer"
                >
                  {selectedPerms.length === allPermIds.length
                    ? "Unselect all"
                    : "Select all"}
                </button>
              )}
            </div>

            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="text"
                value={moduleSearch}
                onChange={(e) => setModuleSearch(e.target.value)}
                placeholder="Search modules..."
                className="w-full h-9 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/50 focus:bg-[var(--bg-card)] pl-9 pr-3.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[#10B981] transition-colors"
              />
            </div>

            {/* Module Header + All + Nested Permissions */}
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] divide-y divide-[var(--border-color)] overflow-hidden">
              {filteredModules.length === 0 ? (
                <div className="py-10 text-center text-xs text-[var(--text-muted)]">
                  No matching modules found.
                </div>
              ) : (
                filteredModules.map((mod: any) => {
                  const rowIds = mod.actions
                    .map((act: string) => permIdByKey[`${mod.key}:${act}`])
                    .filter(Boolean);
                  const selectedCount = rowIds.filter((id: string) =>
                    selectedPerms.includes(id)
                  ).length;
                  const allRowChecked =
                    rowIds.length > 0 && selectedCount === rowIds.length;
                  const isIndeterminate =
                    selectedCount > 0 && selectedCount < rowIds.length;

                  return (
                    <div key={mod.key} className="p-4">
                      {/* Module Header + All Toggle */}
                      <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-[var(--border-color)]/60">
                        <span className="text-[13px] font-bold text-[var(--text-primary)]">
                          {mod.label}
                        </span>

                        <label className="inline-flex items-center gap-2 text-xs font-bold text-[#059669] dark:text-[#34D399] cursor-pointer select-none">
                          <ModuleAllCheckbox
                            checked={allRowChecked}
                            indeterminate={isIndeterminate}
                            onChange={() => toggleModuleRow(mod)}
                          />
                          <span>All</span>
                        </label>
                      </div>

                      {/* Nested Module Actions */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2.5">
                        {mod.actions.map((act: string) => {
                          const permId = permIdByKey[`${mod.key}:${act}`];
                          if (!permId) return null;
                          const checked = selectedPerms.includes(permId);
                          return (
                            <label
                              key={`${mod.key}-${act}`}
                              className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer select-none"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => togglePerm(permId)}
                                className="accent-[#10B981] w-3.5 h-3.5 rounded border-[var(--border-color)] cursor-pointer shrink-0"
                              />
                              <span
                                className={
                                  checked
                                    ? "font-semibold text-[var(--text-primary)]"
                                    : ""
                                }
                              >
                                {ACTION_LABELS[act] || act}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </form>
      </SlideOverDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete System Role?"
        confirmText="Yes, Delete Role"
        description={
          <>
            Are you sure you want to delete{" "}
            <strong className="font-bold text-[var(--text-primary)]">
              "{deleteTarget?.name}"
            </strong>
            ? Users assigned to this role may lose access permissions.
          </>
        }
      />
    </div>
  );
};
