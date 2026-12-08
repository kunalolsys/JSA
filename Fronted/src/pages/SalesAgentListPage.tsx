import React, { useEffect, useState } from "react";
import { Pencil, Trash2, UserPlus, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { MOCK_ROLES, MOCK_SALES_AGENTS } from "@/lib/mockData";
import { useToast } from "@/context/ToastContext";
import { PageHeader } from "@/components/PageHeader";
import { GridColumn, SyneticaDataGrid } from "@/components/SyneticaDataGrid";
import { SlideOverDrawer } from "@/components/SlideOverDrawer";
import { COMMON_UI } from "@/theme/tokens";

export const SalesAgentListPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [agents, setAgents] = useState<any[]>(MOCK_SALES_AGENTS);
  const [roles] = useState<any[]>(MOCK_ROLES);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({
    role: "",
    fullName: "",
    email: "",
    phoneNumber: "",
    sources: ["All"] as string[],
  });

  const fetchAgents = async (q = search) => {
    setLoading(true);
    try {
      const res = await api.get("/sales-agents", {
        params: { page: 1, limit: 100, search: q || undefined },
      });
      setAgents(res.data?.data || []);
    } catch {
      const query = q.trim().toLowerCase();
      setAgents(
        query
          ? MOCK_SALES_AGENTS.filter(
              (a) =>
                a.fullName.toLowerCase().includes(query) ||
                a.email.toLowerCase().includes(query)
            )
          : MOCK_SALES_AGENTS
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => fetchAgents(search), 220);
    return () => clearTimeout(t);
  }, [search]);

  const openEdit = (row: any) => {
    setEditing(row);
    setEditForm({
      role: row.role?._id || row.role,
      fullName: row.fullName,
      email: row.email,
      phoneNumber: row.phoneNumber === "NA" ? "" : row.phoneNumber,
      sources: row.sources || ["All"],
    });
  };

  const handleSaveEdit = async () => {
    try {
      await api.put(`/sales-agents/${editing._id}`, editForm);
      toast.success("Sales Agent updated!");
      setEditing(null);
      fetchAgents();
    } catch {
      setAgents((prev) =>
        prev.map((a) =>
          a._id === editing._id
            ? {
                ...a,
                ...editForm,
                role: roles.find((r) => r._id === editForm.role) || a.role,
              }
            : a
        )
      );
      toast.success("Sales Agent updated!");
      setEditing(null);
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
      key: "phoneNumber",
      title: "Mobile No",
      width: 150,
      render: (r) => <span className="font-mono text-xs">{r.phoneNumber || "NA"}</span>,
    },
    {
      key: "sources",
      title: "Sources",
      width: 220,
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
              setAgents((prev) => prev.filter((x) => x._id !== r._id));
              toast.success("Sales Agent removed.");
            }}
            className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-500 cursor-pointer"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Team & Access"
        title="Sales Agent Directory"
        description="Manage CRM team members, role assignments, and lead channel visibility"
        actions={
          <button
            type="button"
            onClick={() => navigate("/sales-agents/add")}
            className={COMMON_UI.pillBtnPrimary}
          >
            <UserPlus size={15} />
            <span>Add Sales Agent</span>
          </button>
        }
      />

      <div className={`${COMMON_UI.bentoCard} p-5`}>
        <SyneticaDataGrid
          gridId="synetica_v3_sales_agents"
          columns={columns}
          data={agents}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search agent name, email, mobile..."
          onRefresh={() => fetchAgents()}
        />
      </div>

      <SlideOverDrawer
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit Sales Agent"
        subtitle={editing?.fullName}
        icon={<Users size={18} />}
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
              onClick={handleSaveEdit}
              className={COMMON_UI.pillBtnPrimary}
            >
              Save Changes
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-bold mb-1.5">Role</label>
            <select
              value={editForm.role}
              onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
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
      </SlideOverDrawer>
    </div>
  );
};
