import React, { useEffect, useState } from "react";
import { KeyRound, Pencil, Trash2, UserPlus, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { PageHeader } from "@/components/PageHeader";
import { GridColumn, CommonDataGrid } from "@/components/CommonDataGrid";
import { SlideOverDrawer } from "@/components/SlideOverDrawer";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PermissionGuard } from "@/components/PermissionGuard";
import { COMMON_UI } from "@/theme/tokens";

const ACTION_COLUMNS = [
  { key: "view", label: "View" },
  { key: "list", label: "List" },
  { key: "create", label: "Create" },
  { key: "edit", label: "Edit" },
  { key: "delete", label: "Delete" },
  { key: "restore", label: "Restore" },
  { key: "import", label: "Import" },
  { key: "export", label: "Export" },
];

export const SalesAgentListPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [agents, setAgents] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [modules, setModules] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [editForm, setEditForm] = useState({
    role: "",
    fullName: "",
    email: "",
    phoneNumber: "",
    sources: ["All"] as string[],
    grantedPermissions: [] as string[],
    revokedPermissions: [] as string[],
  });

  const fetchData = async (q = search) => {
    setLoading(true);
    try {
      const [uRes, rRes, mRes] = await Promise.all([
        api.get("/sales-agents", { params: { page: 1, limit: 100, search: q || undefined } }),
        api.get("/roles", { params: { page: 1, limit: 100 } }),
        api.get("/roles/matrix"),
      ]);
      setAgents(uRes.data?.data || []);
      setRoles(rRes.data?.data || []);
      setModules(mRes.data?.data?.modules || []);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to load sales agents");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => fetchData(search), 220);
    return () => clearTimeout(t);
  }, [search]);

  const selectedRoleObj = roles.find((r) => r._id === editForm.role);
  const roleInheritedPerms = new Set(
    (selectedRoleObj?.permissions || []).map((p: any) => (typeof p === "object" ? p.name : String(p)))
  );
  const isSuperAdminRole = String(selectedRoleObj?.name || "").toLowerCase() === "super admin";

  const isEffectiveChecked = (permName: string) => {
    if (isSuperAdminRole) return true;
    if (editForm.revokedPermissions.includes(permName)) return false;
    if (editForm.grantedPermissions.includes(permName)) return true;
    return roleInheritedPerms.has(permName);
  };

  const toggleUserPerm = (permName: string) => {
    if (isSuperAdminRole) return;
    const inherited = roleInheritedPerms.has(permName);
    const active = isEffectiveChecked(permName);

    if (active) {
      if (inherited) {
        setEditForm((p) => ({
          ...p,
          revokedPermissions: Array.from(new Set([...p.revokedPermissions, permName])),
          grantedPermissions: p.grantedPermissions.filter((x) => x !== permName),
        }));
      } else {
        setEditForm((p) => ({
          ...p,
          grantedPermissions: p.grantedPermissions.filter((x) => x !== permName),
        }));
      }
    } else {
      if (inherited) {
        setEditForm((p) => ({
          ...p,
          revokedPermissions: p.revokedPermissions.filter((x) => x !== permName),
        }));
      } else {
        setEditForm((p) => ({
          ...p,
          grantedPermissions: Array.from(new Set([...p.grantedPermissions, permName])),
          revokedPermissions: p.revokedPermissions.filter((x) => x !== permName),
        }));
      }
    }
  };

  const toggleSource = (src: string) => {
    setEditForm((prev) => ({
      ...prev,
      sources: prev.sources.includes(src)
        ? prev.sources.filter((s) => s !== src)
        : [...prev.sources, src],
    }));
  };

  const openEdit = (row: any) => {
    setEditing(row);
    setEditForm({
      role: row.role?._id || row.role || "",
      fullName: row.fullName || "",
      email: row.email || "",
      phoneNumber: row.phoneNumber || "",
      sources: row.sources || ["All"],
      grantedPermissions: row.grantedPermissions || [],
      revokedPermissions: row.revokedPermissions || [],
    });
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await api.put(`/sales-agents/${editing._id}`, editForm);
      toast.success("User profile & custom permissions updated!");
      setEditing(null);
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to update user");
    } finally {
      setSaving(false);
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
          {String(idx + 1).padStart(2, "0")}
        </span>
      ),
    },
    {
      key: "fullName",
      title: "Agent",
      width: 220,
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#10B981] text-white font-bold text-xs flex items-center justify-center shrink-0">
            {r.fullName.charAt(0).toUpperCase()}
          </div>
          <span className="font-bold">{r.fullName}</span>
        </div>
      ),
    },
    {
      key: "role",
      title: "Role",
      width: 150,
      render: (r) => (
        <span className="rounded-full bg-[#111827] dark:bg-emerald-500/15 text-[#34D399] px-2.5 py-1 text-[11px] font-bold leading-none whitespace-nowrap">
          {r.role?.name || "Sales Person"}
        </span>
      ),
    },
    { key: "email", title: "Email", width: 225 },
    {
      key: "overrides",
      title: "User-Wise Permissions",
      width: 195,
      render: (r) => {
        const g = (r.grantedPermissions || []).length;
        const rev = (r.revokedPermissions || []).length;
        if (!g && !rev) return <span className="text-xs text-[var(--text-muted)]">Inherited from Role</span>;
        return (
          <div className="flex items-center gap-1.5 text-[11px] font-bold">
            {g > 0 && <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600">+{g} Extra</span>}
            {rev > 0 && <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600">-{rev} Restricted</span>}
          </div>
        );
      },
    },
    {
      key: "sources",
      title: "Sources",
      width: 180,
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          {(r.sources || ["All"]).map((s: string, i: number) => (
            <span
              key={`${s}-${i}`}
              className="rounded-full bg-[var(--bg-subtle)] border border-[var(--border-color)] px-2.5 py-1 text-[11px] font-semibold leading-none whitespace-nowrap"
            >
              {s}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: "actions",
      title: "Actions",
      width: 110,
      align: "right",
      locked: true,
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <PermissionGuard permission="user-edit" fallback={null}>
            <button
              type="button"
              onClick={() => openEdit(r)}
              title="Edit User & Module Permissions"
              className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] hover:text-[#10B981] cursor-pointer"
            >
              <Pencil size={14} />
            </button>
          </PermissionGuard>
          <PermissionGuard permission="user-delete" fallback={null}>
            <button
              type="button"
              onClick={() => setDeleteTarget(r)}
              title="Delete User"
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
        eyebrow="Team & User-Wise RBAC"
        title="Sales Agent Directory"
        description="Manage CRM team members, role assignments, lead sources, and user-wise module permissions"
        actions={
          <PermissionGuard permission="user-create" fallback={null}>
            <button
              type="button"
              onClick={() => navigate("/sales-agents/add")}
              className={COMMON_UI.pillBtnPrimary}
            >
              <UserPlus size={15} />
              <span>Add Sales Agent</span>
            </button>
          </PermissionGuard>
        }
      />

      <div className={`${COMMON_UI.bentoCard} p-5`}>
        <CommonDataGrid
          gridId="jsa_sales_agents"
          columns={columns}
          data={agents}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search agent name, email, mobile..."
          onRefresh={() => fetchData()}
        />
      </div>

      <SlideOverDrawer
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit Sales Agent & User Permissions"
        subtitle={editing?.fullName}
        icon={<Users size={18} />}
        widthClass="max-w-4xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className={COMMON_UI.pillBtnGhost}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveEdit}
              className={COMMON_UI.pillBtnPrimary}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">Role</label>
              <select
                value={editForm.role}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    role: e.target.value,
                    grantedPermissions: [],
                    revokedPermissions: [],
                  })
                }
                className={COMMON_UI.inputBase}
              >
                {roles.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">Full Name</label>
              <input
                type="text"
                value={editForm.fullName}
                onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                className={COMMON_UI.inputBase}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">Email</label>
              <input
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                className={COMMON_UI.inputBase}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">Mobile No</label>
              <input
                type="text"
                value={editForm.phoneNumber}
                onChange={(e) => setEditForm({ ...editForm, phoneNumber: e.target.value })}
                className={COMMON_UI.inputBase}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">Lead Sources</label>
            <div className="flex flex-wrap gap-2">
              {["Lead", "Paid", "Webinar", "All"].map((src) => {
                const active = editForm.sources.includes(src);
                return (
                  <button
                    key={src}
                    type="button"
                    onClick={() => toggleSource(src)}
                    className={`rounded-full px-3.5 py-1 text-xs font-bold cursor-pointer ${
                      active
                        ? "bg-[#10B981] text-white"
                        : "border border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {src}
                  </button>
                );
              })}
            </div>
          </div>

          {/* User-Wise Module Action Matrix */}
          <div className="border-t border-[var(--border-color)] pt-4">
            <div className="text-xs font-extrabold flex items-center gap-1.5 mb-1">
              <KeyRound size={14} className="text-[#10B981]" />
              <span>User-Wise Module Action Overrides</span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] mb-2.5">
              Pre-checked permissions come from <strong>{selectedRoleObj?.name || "Role"}</strong>. Toggle any action specifically for this user (amber highlight = user override).
            </p>

            <div className="overflow-x-auto rounded-2xl border border-[var(--border-color)] max-h-72">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-[var(--grid-header)] text-[#065F46] dark:text-[#A7F3D0]">
                  <tr>
                    <th className="p-2.5 font-bold">Module</th>
                    {ACTION_COLUMNS.map((col) => (
                      <th key={col.key} className="p-2 text-center font-bold uppercase text-[10px]">
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {modules.map((mod: any) => (
                    <tr key={mod.key} className="hover:bg-[var(--bg-subtle)]/50">
                      <td className="p-2.5 font-semibold whitespace-nowrap">{mod.label}</td>
                      {ACTION_COLUMNS.map((col) => {
                        const supported = mod.actions.includes(col.key);
                        const permName = `${mod.key}-${col.key}`;
                        const checked = supported ? isEffectiveChecked(permName) : false;
                        const isOverridden =
                          editForm.grantedPermissions.includes(permName) ||
                          editForm.revokedPermissions.includes(permName);
                        return (
                          <td
                            key={col.key}
                            className={`p-2 text-center ${isOverridden ? "bg-amber-500/12" : ""}`}
                          >
                            {supported ? (
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={isSuperAdminRole}
                                onChange={() => toggleUserPerm(permName)}
                                className="accent-[#10B981] w-3.5 h-3.5 rounded cursor-pointer"
                              />
                            ) : (
                              <span className="text-[var(--text-muted)] opacity-30">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </SlideOverDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeleting(true);
          try {
            await api.delete(`/sales-agents/${deleteTarget._id}`);
            toast.success("Sales Agent removed.");
            setDeleteTarget(null);
            fetchData();
          } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to delete");
          } finally {
            setDeleting(false);
          }
        }}
        loading={deleting}
        title="Delete Sales Agent?"
        confirmText="Yes, Remove User"
        description={
          <>
            Are you sure you want to remove{" "}
            <strong className="font-bold text-[var(--text-primary)]">
              {deleteTarget?.fullName}
            </strong>
            ?
          </>
        }
      />
    </div>
  );
};
