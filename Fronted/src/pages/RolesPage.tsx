import React, { useState } from "react";
import { Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { MOCK_PERMISSIONS, MOCK_ROLES } from "@/lib/mockData";
import { useToast } from "@/context/ToastContext";
import { PageHeader } from "@/components/PageHeader";
import { GridColumn, SyneticaDataGrid } from "@/components/SyneticaDataGrid";
import { SlideOverDrawer } from "@/components/SlideOverDrawer";
import { COMMON_UI } from "@/theme/tokens";

export const RolesPage: React.FC = () => {
  const toast = useToast();
  const [roles, setRoles] = useState<any[]>(MOCK_ROLES);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<any | null>(null);
  const [roleName, setRoleName] = useState("");
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);

  const openCreate = () => {
    setEditingRole(null);
    setRoleName("");
    setSelectedPerms([]);
    setDrawerOpen(true);
  };

  const openEdit = (r: any) => {
    setEditingRole(r);
    setRoleName(r.name);
    setSelectedPerms((r.permissions || []).map((p: any) => p._id || p));
    setDrawerOpen(true);
  };

  const togglePerm = (id: string) => {
    setSelectedPerms((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSave = () => {
    if (!roleName.trim()) {
      toast.error("Role Name is required.");
      return;
    }
    const permObjs = MOCK_PERMISSIONS.filter((p) => selectedPerms.includes(p._id));
    if (editingRole) {
      setRoles((prev) =>
        prev.map((r) =>
          r._id === editingRole._id
            ? { ...r, name: roleName.trim(), permissions: permObjs }
            : r
        )
      );
      toast.success("Role updated!");
    } else {
      setRoles((prev) => [
        ...prev,
        { _id: `r-${Date.now()}`, name: roleName.trim(), permissions: permObjs },
      ]);
      toast.success("Role created!");
    }
    setDrawerOpen(false);
  };

  const columns: GridColumn[] = [
    {
      key: "srNo",
      title: "#",
      width: 70,
      locked: true,
      accessor: (_, idx) => (
        <span className="font-mono text-xs text-[var(--text-muted)]">
          {String(idx + 1).padStart(2, "0")}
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
        r.name.toLowerCase() === "super admin" ? (
          <span className="rounded-full bg-emerald-500/15 border border-emerald-500/25 text-[#059669] dark:text-[#34D399] px-3 py-1 text-xs font-bold leading-none whitespace-nowrap">
            Full System Access
          </span>
        ) : (r.permissions || []).length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {r.permissions.map((p: any) => (
              <span
                key={p._id}
                className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-semibold leading-none whitespace-nowrap"
              >
                {p.name}
              </span>
            ))}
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
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => openEdit(r)}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={() => {
              setRoles((prev) => prev.filter((x) => x._id !== r._id));
              toast.success("Role deleted!");
            }}
            className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-500 cursor-pointer"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  const filtered = roles.filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader
        eyebrow="Access Control"
        title="Roles & RBAC Matrix"
        description="Define system roles and toggle permission pills"
        actions={
          <button type="button" onClick={openCreate} className={COMMON_UI.pillBtnPrimary}>
            <Plus size={15} />
            <span>Add Role</span>
          </button>
        }
      />

      <div className={`${COMMON_UI.bentoCard} p-5`}>
        <SyneticaDataGrid
          gridId="synetica_v3_roles"
          columns={columns}
          data={filtered}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search roles..."
        />
      </div>

      <SlideOverDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingRole ? "Edit Role" : "Create New Role"}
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
              onClick={handleSave}
              className={COMMON_UI.pillBtnPrimary}
            >
              Save Role
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-bold mb-1.5">Role Name *</label>
            <input
              type="text"
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              placeholder="e.g. Sales Manager"
              className={COMMON_UI.inputBase}
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-2">Assign Permissions</label>
            <div className="flex flex-wrap gap-2">
              {MOCK_PERMISSIONS.map((p) => {
                const active = selectedPerms.includes(p._id);
                return (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => togglePerm(p._id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold leading-none whitespace-nowrap cursor-pointer transition-all ${
                      active
                        ? "bg-[#10B981] text-white"
                        : "border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </SlideOverDrawer>
    </div>
  );
};
