import React, { useEffect, useState } from "react";
import { Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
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
import { COMMON_UI } from "@/theme/tokens";

export const RolesPage: React.FC = () => {
  const toast = useToast();

  const [roles, setRoles] = useState<any[]>([]);
  const [allPermissions, setAllPermissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<any | null>(null);
  const [roleName, setRoleName] = useState("");
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [nameError, setNameError] = useState("");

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

  const fetchPermissions = async () => {
    try {
      const list = await roleService.getPermissionsList();
      setAllPermissions(Array.isArray(list) ? list : []);
    } catch {
      setAllPermissions([]);
    }
  };

  useEffect(() => {
    fetchPermissions();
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
    setDrawerOpen(true);
  };

  const openEdit = (r: any) => {
    setEditingRole(r);
    setRoleName(r.name || "");
    setSelectedPerms(
      (r.permissions || []).map((p: any) => (typeof p === "object" ? p._id : String(p)))
    );
    setNameError("");
    setDrawerOpen(true);
  };

  const togglePerm = (id: string) => {
    setSelectedPerms((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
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
      title: "Mapped Permissions",
      render: (r) =>
        String(r.name || "").toLowerCase() === "super admin" ? (
          <span className="rounded-full bg-emerald-500/15 border border-emerald-500/25 text-[#059669] dark:text-[#34D399] px-3 py-1 text-xs font-bold leading-none whitespace-nowrap">
            Full System Access
          </span>
        ) : (r.permissions || []).length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {r.permissions.map((p: any, idx: number) => {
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
        <div className="inline-flex items-center justify-end gap-1">
          <PermissionGuard permission="role-edit" fallback={null}>
            <button
              type="button"
              onClick={() => openEdit(r)}
              title="Edit Role"
              className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[#10B981] cursor-pointer"
            >
              <Pencil size={14} />
            </button>
          </PermissionGuard>
          <PermissionGuard permission="role-delete" fallback={null}>
            <button
              type="button"
              onClick={() => setDeleteTarget(r)}
              title="Delete Role"
              className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-500 cursor-pointer"
            >
              <Trash2 size={14} />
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
        title="Roles & RBAC Matrix"
        description="Define system roles and toggle permission pills"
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
        title={editingRole ? "Edit Role" : "Create New Role"}
        subtitle="Configure role title and mapped RBAC permissions"
        icon={<ShieldCheck size={18} />}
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
              {saving ? "Saving..." : editingRole ? "Update Role" : "Save Role"}
            </button>
          </>
        }
      >
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-bold mb-1.5">Role Name *</label>
            <input
              type="text"
              value={roleName}
              onChange={(e) => {
                setRoleName(e.target.value);
                if (nameError) setNameError("");
              }}
              placeholder="e.g. Sales Manager"
              className={`${COMMON_UI.inputBase} ${nameError ? "!border-rose-500 focus:!ring-rose-500/20" : ""
                }`}
            />
            {nameError && (
              <p className="text-[11.5px] font-medium text-rose-500 mt-1 m-0">
                {nameError}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-bold">Assign Permissions</label>
              {allPermissions.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedPerms(
                      selectedPerms.length === allPermissions.length
                        ? []
                        : allPermissions.map((p) => p._id)
                    )
                  }
                  className="text-[11px] font-semibold text-[#059669] dark:text-[#34D399] hover:underline cursor-pointer"
                >
                  {selectedPerms.length === allPermissions.length
                    ? "Deselect All"
                    : "Select All"}
                </button>
              )}
            </div>

            {allPermissions.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] m-0">
                No permissions found. Create permissions first under Masters → Permissions.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {allPermissions.map((p) => {
                  const active = selectedPerms.includes(p._id);
                  return (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => togglePerm(p._id)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold leading-none whitespace-nowrap cursor-pointer transition-all ${active
                        ? "bg-[#10B981] text-white shadow-xs"
                        : "border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                        }`}
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>
            )}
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