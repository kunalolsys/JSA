import React, { useEffect, useState } from "react";
import { Eye, FilePlus2, MessageCircle, Upload } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { MOCK_LEADS } from "@/lib/mockData";
import { useToast } from "@/context/ToastContext";
import { PageHeader } from "@/components/PageHeader";
import { GridColumn, CommonDataGrid } from "@/components/CommonDataGrid";
import { CodePill } from "@/components/CodePill";
import { StatusPill } from "@/components/StatusPill";
import { LeadDetailDrawer } from "@/components/LeadDetailDrawer";
import { ImportModal } from "@/components/ImportModal";
import { COMMON_UI } from "@/theme/tokens";

export const LeadListPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [leads, setLeads] = useState<any[]>(MOCK_LEADS);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedLead, setSelectedLead] = useState<any | null>(null);
  const [importOpen, setImportOpen] = useState(false);

  const fetchLeads = async (q = search) => {
    setLoading(true);
    try {
      const res = await api.get("/leads", {
        params: { page: 1, limit: 100, search: q || undefined },
      });
      setLeads(res.data?.data || []);
    } catch {
      const query = q.trim().toLowerCase();
      setLeads(
        query
          ? MOCK_LEADS.filter(
            (l) =>
              l.businessOwnerName.toLowerCase().includes(query) ||
              l.email.toLowerCase().includes(query) ||
              l.whatsappNumber.toLowerCase().includes(query) ||
              l.companyName.toLowerCase().includes(query) ||
              l.code.toLowerCase().includes(query)
          )
          : MOCK_LEADS
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => fetchLeads(search), 220);
    return () => clearTimeout(t);
  }, [search]);

  const handleBulkDelete = (ids: string[]) => {
    setLeads((prev) => prev.filter((item) => !ids.includes(item._id)));
    toast.success(`Removed ${ids.length} selected lead(s).`);
  };

  const columns: GridColumn[] = [
    {
      key: "code",
      title: "Code",
      width: 135,
      pinned: true,
      locked: true,
      render: (row) => <CodePill code={row.code} />,
    },
    {
      key: "businessOwnerName",
      title: "Business Owner",
      width: 235,
      render: (row) => (
        <div
          onClick={() => setSelectedLead(row)}
          className="flex items-center gap-2.5 cursor-pointer group"
        >
          <div className="w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-[#059669] dark:text-[#34D399] font-bold text-xs flex items-center justify-center shrink-0">
            {(row.businessOwnerName || "U").charAt(0)}
          </div>
          <div>
            <div className="font-bold text-[13px] group-hover:text-[#10B981] transition-colors">
              {row.businessOwnerName}
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">
              {row.designation || "Owner"}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "whatsappNumber",
      title: "WhatsApp No",
      width: 165,
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#059669] dark:text-[#34D399]">
          <MessageCircle size={13} className="text-[#10B981]" />
          {row.whatsappNumber}
        </span>
      ),
    },
    { key: "email", title: "Email", width: 220 },
    { key: "mobileNumber", title: "Contact No2", width: 150 },
    {
      key: "companyName",
      title: "Company Name",
      width: 225,
      render: (row) => <span className="font-semibold">{row.companyName}</span>,
    },
    { key: "bor", title: "BOR", width: 100 },
    {
      key: "gstNumber",
      title: "GST Number",
      width: 165,
      render: (row) => <span className="font-mono text-xs">{row.gstNumber || "NA"}</span>,
    },
    { key: "address", title: "Address", width: 250 },
    { key: "city", title: "City", width: 145 },
    { key: "state", title: "State", width: 150 },
    { key: "country", title: "Country", width: 115 },
    {
      key: "source",
      title: "Source",
      width: 175,
      render: (row) => (
        <span className="rounded-full bg-[var(--bg-subtle)] border border-[var(--border-color)] px-2.5 py-1 text-[11px] font-semibold leading-none whitespace-nowrap">
          {row.source}
        </span>
      ),
    },
    {
      key: "leadType",
      title: "Lead Type",
      width: 120,
      render: (row) => <StatusPill status={row.leadType} />,
    },
    { key: "wsCode", title: "WS Code", width: 115 },
    { key: "payThr", title: "Pay Thr.", width: 115 },
    {
      key: "actions",
      title: "Inspect",
      width: 85,
      align: "center",
      locked: true,
      render: (row) => (
        <button
          type="button"
          onClick={() => setSelectedLead(row)}
          title="Quick View Account"
          aria-label="Quick View Account"
          className="group/view h-8 w-8 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[#10B981]/50 hover:bg-[#10B981]/10 text-[var(--text-secondary)] hover:text-[#059669] dark:hover:text-[#34D399] inline-flex items-center justify-center shadow-2xs transition-all duration-150 cursor-pointer active:scale-95"
        >
          <Eye
            size={14}
            strokeWidth={2.2}
            className="transition-transform duration-150 group-hover/view:scale-110"
          />
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Account Directory"
        title="CRM Lead List"
        description="Drag column headers to reorder, pin columns left, multi-select rows, or click any owner to inspect"
        actions={
          <>
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className={COMMON_UI.pillBtnGhost}
            >
              <Upload size={14} />
              <span>Import CSV/XLSX</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/leads/direct-entry")}
              className={COMMON_UI.pillBtnPrimary}
            >
              <FilePlus2 size={14} />
              <span>Direct Entry Form</span>
            </button>
          </>
        }
      />

      <div className={`${COMMON_UI.bentoCard} p-5`}>
        <CommonDataGrid
          gridId="jsa_lead_list"
          columns={columns}
          data={leads}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search owner, email, WhatsApp, company..."
          onRefresh={() => fetchLeads()}
          enableSelection
          onBulkDelete={handleBulkDelete}
        />
      </div>

      <LeadDetailDrawer
        lead={selectedLead}
        open={Boolean(selectedLead)}
        onClose={() => setSelectedLead(null)}
      />

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onSuccess={() => fetchLeads()}
      />
    </div>
  );
};
