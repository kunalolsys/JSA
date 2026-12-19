import React, { useEffect, useState } from "react";
import {
  Building2,
  Eye,
  FilePlus2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Tag as TagIcon,
  Upload,
} from "lucide-react";
import { socket } from "@/lib/socket.ts";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { MOCK_LEADS } from "@/lib/mockData";
import { useToast } from "@/context/ToastContext";
import { PageHeader } from "@/components/PageHeader";
import {
  GridColumn,
  CommonDataGrid,
  GridPaginationMeta,
} from "@/components/CommonDataGrid";
import { CodePill } from "@/components/CodePill";
import { StatusPill } from "@/components/StatusPill";
import { LeadDetailDrawer } from "@/components/LeadDetailDrawer";
import { ImportModal } from "@/components/ImportModal";
import { COMMON_UI } from "@/theme/tokens";

const TagBadgeCell: React.FC<{ categoryName?: string; tags: any[] }> = ({
  categoryName,
  tags,
}) => {
  const [hovered, setHovered] = useState(false);

  const tagNames = tags
    .map((t) => (typeof t === "object" ? t.name : String(t)))
    .filter(Boolean);

  if (!categoryName && tagNames.length === 0) {
    return <span className="text-xs text-[var(--text-muted)]">—</span>;
  }

  return (
    <div className="flex flex-col gap-1 min-w-0">
      {categoryName && (
        <span
          title={categoryName}
          className="text-[11.5px] font-bold text-[var(--text-primary)] truncate max-w-[205px]"
        >
          {categoryName}
        </span>
      )}

      {tagNames.length > 0 && (
        <div className="flex items-center gap-1 flex-nowrap">
          <span
            title={tagNames[0]}
            className="rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#059669] dark:text-[#34D399] px-2 py-0.5 text-[10.5px] font-semibold leading-none truncate max-w-[135px]"
          >
            {tagNames[0]}
          </span>

          {tagNames.length > 1 && (
            <div
              className="relative inline-flex"
              onMouseEnter={() => setHovered(true)}
              onMouseLeave={() => setHovered(false)}
            >
              <span className="rounded-full bg-[var(--bg-subtle)] hover:bg-[#10B981]/15 border border-[var(--border-color)] hover:border-[#10B981]/40 text-[var(--text-secondary)] hover:text-[#059669] dark:hover:text-[#34D399] px-2 py-0.5 text-[10.5px] font-bold leading-none whitespace-nowrap cursor-pointer transition-colors">
                +{tagNames.length - 1} more
              </span>

              {hovered && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 w-64 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-3 shadow-2xl pointer-events-none">
                  <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                    <TagIcon size={11} className="text-[#10B981]" />
                    <span>All Assigned Tags ({tagNames.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {tagNames.map((name, idx) => (
                      <span
                        key={`${name}-${idx}`}
                        className="rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[#059669] dark:text-[#34D399] px-2.5 py-0.5 text-[10.5px] font-semibold leading-tight"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const LeadListPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [leads, setLeads] = useState<any[]>(MOCK_LEADS);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedLead, setSelectedLead] = useState<any | null>(null);
  const [importOpen, setImportOpen] = useState(false);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [meta, setMeta] = useState<GridPaginationMeta>({
    page: 1,
    limit: 20,
    totalRecords: 0,
    totalPages: 1,
  });

  const fetchLeads = async (
    targetPage = page,
    targetLimit = limit,
    q = search
  ) => {
    setLoading(true);
    try {
      const res = await api.get("/leads", {
        params: {
          page: targetPage,
          limit: targetLimit,
          search: q.trim() || undefined,
        },
      });
      const list = res.data?.data || [];
      setLeads(list);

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
        ? MOCK_LEADS.filter(
          (l) =>
            l.businessOwnerName.toLowerCase().includes(query) ||
            l.email.toLowerCase().includes(query) ||
            l.whatsappNumber.toLowerCase().includes(query) ||
            l.companyName.toLowerCase().includes(query) ||
            l.code.toLowerCase().includes(query)
        )
        : MOCK_LEADS;
      const start = (targetPage - 1) * targetLimit;
      setLeads(filtered.slice(start, start + targetLimit));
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
    const token = localStorage.getItem("token");
    if (token) {
      socket.auth = { token };
    }

    const handleLeadCreated = (newLead: any) => {
      if (!newLead?._id) return;

      // Agar search active hai toh filter match na hone par list bigaadne se bachein
      if (search.trim()) {
        toast.info(`New lead ${newLead.code || ""} received`);
        return;
      }

      if (page === 1) {
        setLeads((prev) => {
          if (prev.some((item) => item._id === newLead._id)) return prev;
          return [newLead, ...prev.slice(0, limit - 1)];
        });
        setMeta((prev) => {
          const nextTotal = prev.totalRecords + 1;
          return {
            ...prev,
            totalRecords: nextTotal,
            totalPages: Math.max(1, Math.ceil(nextTotal / prev.limit)),
          };
        });
      } else {
        setMeta((prev) => ({
          ...prev,
          totalRecords: prev.totalRecords + 1,
        }));
      }

      toast.success(`New lead: ${newLead.code || newLead.businessOwnerName || "Added"}`);
    };

    socket.connect();
    socket.on("lead:created", handleLeadCreated);

    return () => {
      socket.off("lead:created", handleLeadCreated);
      socket.disconnect();
    };
  }, [page, limit, search, toast]);
  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      fetchLeads(1, limit, search);
    }, 220);
    return () => clearTimeout(t);
  }, [search]);

  const handleBulkDelete = async (ids: string[]) => {
    try {
      await Promise.all(ids.map((id) => api.delete(`/leads/${id}`)));
      toast.success(`Removed ${ids.length} selected lead(s).`);
      fetchLeads(page, limit, search);
    } catch {
      setLeads((prev) => prev.filter((item) => !ids.includes(item._id)));
      toast.success(`Removed ${ids.length} selected lead(s).`);
    }
  };

  const columns: GridColumn[] = [
    {
      key: "code",
      title: "Code",
      width: 120,
      pinned: true,
      locked: true,
      render: (row) => <CodePill code={row.code} />,
    },
    {
      key: "businessOwnerName",
      title: "Business Owner",
      width: 220,
      render: (row) => {
        const owner = row.businessOwnerName || "N/A";
        const desig =
          row.designation && row.designation !== "N/A" ? row.designation : null;
        return (
          <div
            onClick={() => setSelectedLead(row)}
            className="flex items-center gap-2.5 cursor-pointer group min-w-0"
          >
            <div className="w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-[#059669] dark:text-[#34D399] font-bold text-xs flex items-center justify-center shrink-0">
              {owner.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div
                title={owner}
                className="font-bold text-[13px] truncate max-w-[160px] group-hover:text-[#10B981] transition-colors"
              >
                {owner}
              </div>
              <div
                title={desig || "Owner"}
                className="text-[11px] text-[var(--text-muted)] truncate max-w-[160px]"
              >
                {desig || "Owner"}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: "contactInfo",
      title: "Contact & Email",
      width: 220,
      render: (row) => (
        <div className="flex flex-col gap-0.5 min-w-0">
          <span
            title={row.whatsappNumber || "N/A"}
            className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#059669] dark:text-[#34D399]"
          >
            <MessageCircle size={12} className="text-[#10B981] shrink-0" />
            <span className="truncate">{row.whatsappNumber || "N/A"}</span>
          </span>
          {row.email ? (
            <span
              title={row.email}
              className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] truncate max-w-[195px]"
            >
              <Mail size={11} className="text-[var(--text-muted)] shrink-0" />
              <span className="truncate">{row.email}</span>
            </span>
          ) : row.mobileNumber ? (
            <span
              title={row.mobileNumber}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)]"
            >
              <Phone size={11} className="shrink-0" />
              <span>{row.mobileNumber}</span>
            </span>
          ) : (
            <span className="text-[11px] text-[var(--text-muted)]">—</span>
          )}
        </div>
      ),
    },
    {
      key: "companyName",
      title: "Company & Industry",
      width: 220,
      render: (row) => {
        const company = row.companyName || "—";
        const bizCat = row.businessCategory?.categoryName;
        return (
          <div className="flex flex-col gap-0.5 min-w-0">
            <span
              title={company}
              className="inline-flex items-center gap-1.5 font-semibold text-xs text-[var(--text-primary)] truncate max-w-[195px]"
            >
              {row.companyName && (
                <Building2
                  size={12}
                  className="text-[var(--text-muted)] shrink-0"
                />
              )}
              <span className="truncate">{company}</span>
            </span>
            {bizCat && (
              <span
                title={bizCat}
                className="text-[11px] text-[var(--text-muted)] truncate max-w-[195px]"
              >
                {bizCat}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "categoryAndTags",
      title: "Category & Tags",
      width: 235,
      render: (row) => (
        <TagBadgeCell
          categoryName={row.category?.name}
          tags={Array.isArray(row.tags) ? row.tags : []}
        />
      ),
    },
    {
      key: "location",
      title: "Location",
      width: 165,
      render: (row) => {
        const cityState = [row.city, row.state].filter(Boolean).join(", ");
        if (!cityState && !row.country) {
          return <span className="text-xs text-[var(--text-muted)]">—</span>;
        }
        return (
          <div className="flex flex-col gap-0.5 min-w-0">
            <span
              title={cityState || row.country}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-primary)] truncate max-w-[145px]"
            >
              <MapPin size={11} className="text-[#10B981] shrink-0" />
              <span className="truncate">{cityState || row.country}</span>
            </span>
            {cityState && row.country && (
              <span className="text-[10.5px] text-[var(--text-muted)] pl-3.5 truncate">
                {row.country}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "leadType",
      title: "Type & Source",
      width: 150,
      render: (row) => (
        <div className="flex flex-col items-start gap-1">
          <StatusPill status={row.leadType || "LEAD"} />
          {row.source && (
            <span
              title={row.source}
              className="text-[11px] text-[var(--text-muted)] truncate max-w-[130px]"
            >
              {row.source}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "assignedSalesPerson",
      title: "Dealing Person",
      width: 150,
      render: (row) =>
        row.assignedSalesPerson?.fullName ? (
          <span
            title={row.assignedSalesPerson.fullName}
            className="rounded-full bg-[var(--bg-subtle)] border border-[var(--border-color)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] truncate max-w-[135px] inline-block"
          >
            {row.assignedSalesPerson.fullName}
          </span>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">Unassigned</span>
        ),
    },
    // Secondary columns (hidden by default; toggleable via "Columns" popover)
    {
      key: "mobileNumber",
      title: "Contact No2",
      width: 145,
      defaultVisible: false,
      render: (row) => (
        <span className="font-mono text-xs">{row.mobileNumber || "—"}</span>
      ),
    },
    {
      key: "annualTurnover",
      title: "Annual Turnover",
      width: 145,
      defaultVisible: false,
    },
    {
      key: "gstNumber",
      title: "GST Number",
      width: 165,
      defaultVisible: false,
      render: (row) => (
        <span className="font-mono text-xs">{row.gstNumber || "—"}</span>
      ),
    },
    {
      key: "bor",
      title: "BOR",
      width: 120,
      defaultVisible: false,
    },
    {
      key: "wsCode",
      title: "WS Code",
      width: 115,
      defaultVisible: false,
    },
    {
      key: "payThr",
      title: "Pay Thr.",
      width: 115,
      defaultVisible: false,
    },
    {
      key: "address",
      title: "Address",
      width: 240,
      defaultVisible: false,
      render: (row) => (
        <span title={row.address} className="line-clamp-1 text-xs">
          {row.address || "—"}
        </span>
      ),
    },
    {
      key: "actions",
      title: "Inspect",
      width: 80,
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
        description="Hover on '+more' tags to preview all assigned tags, or click any owner to inspect complete details"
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
          gridId="jsa_lead_list_v2"
          columns={columns}
          data={leads}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search owner, email, WhatsApp, company..."
          onRefresh={() => fetchLeads(page, limit, search)}
          enableSelection
          onBulkDelete={handleBulkDelete}
          pagination={{
            meta,
            onPageChange: (newPage) => {
              setPage(newPage);
              fetchLeads(newPage, limit, search);
            },
            onLimitChange: (newLimit) => {
              setLimit(newLimit);
              setPage(1);
              fetchLeads(1, newLimit, search);
            },
          }}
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
        onSuccess={() => {
          setPage(1);
          fetchLeads(1, limit, search);
        }}
      />
    </div>
  );
};