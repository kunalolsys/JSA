import React, { useState } from "react";
import { Download, Filter, RotateCcw } from "lucide-react";
import * as XLSX from "xlsx";
import api from "@/lib/api";
import {
  MOCK_BUSINESS_CATEGORIES,
  MOCK_CATEGORIES,
  MOCK_LEADS,
  MOCK_SALES_AGENTS,
  MOCK_TAGS,
} from "@/lib/mockData";
import { useToast } from "@/context/ToastContext";
import { PageHeader } from "@/components/PageHeader";
import { GridColumn, SyneticaDataGrid } from "@/components/SyneticaDataGrid";
import { CodePill } from "@/components/CodePill";
import { StatusPill } from "@/components/StatusPill";
import { COMMON_UI } from "@/theme/tokens";

export const ReportFilterPage: React.FC = () => {
  const toast = useToast();
  const [results, setResults] = useState<any[]>(MOCK_LEADS);
  const [loading, setLoading] = useState(false);

  const [filters, setFilters] = useState({
    code: "",
    keyword: "",
    type: "All",
    workshop: "",
    leadStage: "All",
    salesPerson: "All",
    fromDate: "",
    toDate: "",
    dataSource: "",
    city: "",
    state: "",
    country: "",
    designation: "",
    annualTurnover: "",
    businessCategory: "",
    gm: "",
    te: "",
    wsCode: "",
    payThr: "",
    tag: "",
    category: "",
  });

  const updateFilter = (key: string, val: string) =>
    setFilters((prev) => ({ ...prev, [key]: val }));

  const handleFilter = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...filters,
        tags: filters.tag ? [filters.tag] : [],
        categories: filters.category ? [filters.category] : [],
      };
      const res = await api.post("/reports/filter", payload);
      setResults(res.data?.data || []);
      toast.success("Report filtered!");
    } catch {
      const filtered = MOCK_LEADS.filter((l) => {
        if (filters.code && !l.code.toLowerCase().includes(filters.code.toLowerCase()))
          return false;
        if (
          filters.keyword &&
          !`${l.businessOwnerName} ${l.email} ${l.whatsappNumber}`
            .toLowerCase()
            .includes(filters.keyword.toLowerCase())
        )
          return false;
        if (filters.type !== "All" && l.leadType !== filters.type) return false;
        if (filters.city && !l.city.toLowerCase().includes(filters.city.toLowerCase()))
          return false;
        return true;
      });
      setResults(filtered);
      toast.info(`Filtered ${filtered.length} matching records.`);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFilters({
      code: "",
      keyword: "",
      type: "All",
      workshop: "",
      leadStage: "All",
      salesPerson: "All",
      fromDate: "",
      toDate: "",
      dataSource: "",
      city: "",
      state: "",
      country: "",
      designation: "",
      annualTurnover: "",
      businessCategory: "",
      gm: "",
      te: "",
      wsCode: "",
      payThr: "",
      tag: "",
      category: "",
    });
    setResults(MOCK_LEADS);
  };

  const handleExport = () => {
    const rows = results.map((r, i) => ({
      "#": i + 1,
      Code: r.code,
      "Business Owner": r.businessOwnerName,
      Email: r.email,
      WhatsApp: r.whatsappNumber,
      Company: r.companyName,
      City: r.city,
      State: r.state,
      Source: r.source,
      Type: r.leadType,
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, "JSA_Report");
    XLSX.writeFile(wb, "synetica_jsa_leads_report.xlsx");
    toast.success("Exported report to Excel!");
  };

  const columns: GridColumn[] = [
    {
      key: "code",
      title: "Code",
      width: 130,
      pinned: true,
      locked: true,
      render: (r) => <CodePill code={r.code} />,
    },
    {
      key: "businessOwnerName",
      title: "Business Owner",
      width: 195,
      render: (r) => <span className="font-bold">{r.businessOwnerName}</span>,
    },
    { key: "email", title: "Email", width: 210 },
    { key: "whatsappNumber", title: "WhatsApp No", width: 145 },
    { key: "mobileNumber", title: "Contact No2", width: 145 },
    { key: "companyName", title: "Company Name", width: 215 },
    { key: "bor", title: "BOR", width: 95 },
    { key: "gstNumber", title: "GST Number", width: 155 },
    { key: "address", title: "Address", width: 230 },
    { key: "city", title: "City", width: 145 },
    { key: "state", title: "State", width: 145 },
    { key: "country", title: "Country", width: 115 },
    { key: "source", title: "Source", width: 165 },
    {
      key: "leadType",
      title: "Lead Type",
      width: 115,
      render: (r) => <StatusPill status={r.leadType} />,
    },
    { key: "wsCode", title: "WS Code", width: 115 },
    { key: "payThr", title: "Pay Thr.", width: 115 },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Intelligence & Export"
        title="Multi-Dimensional Report Filter"
        description="Query leads across 20+ attributes and export instant spreadsheets"
      />

      <form onSubmit={handleFilter} className={`${COMMON_UI.bentoCard} p-5 mb-5`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-[11.5px] font-bold mb-1">Code</label>
            <input
              type="text"
              value={filters.code}
              onChange={(e) => updateFilter("code", e.target.value)}
              placeholder="JSA-14415"
              className={COMMON_UI.inputBase}
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-bold mb-1">
              Name / Email / Contact
            </label>
            <input
              type="text"
              value={filters.keyword}
              onChange={(e) => updateFilter("keyword", e.target.value)}
              placeholder="Search keyword..."
              className={COMMON_UI.inputBase}
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-bold mb-1">Type</label>
            <select
              value={filters.type}
              onChange={(e) => updateFilter("type", e.target.value)}
              className={COMMON_UI.inputBase}
            >
              <option value="All">All</option>
              <option value="LEAD">LEAD</option>
              <option value="DIRECT">DIRECT</option>
            </select>
          </div>
          <div>
            <label className="block text-[11.5px] font-bold mb-1">Sales Person</label>
            <select
              value={filters.salesPerson}
              onChange={(e) => updateFilter("salesPerson", e.target.value)}
              className={COMMON_UI.inputBase}
            >
              <option value="All">All</option>
              {MOCK_SALES_AGENTS.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11.5px] font-bold mb-1">From Date</label>
            <input
              type="date"
              value={filters.fromDate}
              onChange={(e) => updateFilter("fromDate", e.target.value)}
              className={COMMON_UI.inputBase}
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-bold mb-1">To Date</label>
            <input
              type="date"
              value={filters.toDate}
              onChange={(e) => updateFilter("toDate", e.target.value)}
              className={COMMON_UI.inputBase}
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-bold mb-1">City</label>
            <input
              type="text"
              value={filters.city}
              onChange={(e) => updateFilter("city", e.target.value)}
              placeholder="City"
              className={COMMON_UI.inputBase}
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-bold mb-1">State</label>
            <input
              type="text"
              value={filters.state}
              onChange={(e) => updateFilter("state", e.target.value)}
              placeholder="State"
              className={COMMON_UI.inputBase}
            />
          </div>

          <div>
            <label className="block text-[11.5px] font-bold mb-1">Tag</label>
            <select
              value={filters.tag}
              onChange={(e) => updateFilter("tag", e.target.value)}
              className={COMMON_UI.inputBase}
            >
              <option value="">All Tags</option>
              {MOCK_TAGS.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11.5px] font-bold mb-1">Category</label>
            <select
              value={filters.category}
              onChange={(e) => updateFilter("category", e.target.value)}
              className={COMMON_UI.inputBase}
            >
              <option value="">All Categories</option>
              {MOCK_CATEGORIES.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11.5px] font-bold mb-1">
              Business Category
            </label>
            <select
              value={filters.businessCategory}
              onChange={(e) => updateFilter("businessCategory", e.target.value)}
              className={COMMON_UI.inputBase}
            >
              <option value="">All Business Categories</option>
              {MOCK_BUSINESS_CATEGORIES.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.categoryName}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <button type="submit" className={COMMON_UI.pillBtnPrimary}>
              <Filter size={14} />
              <span>Filter</span>
            </button>
            <button type="button" onClick={handleReset} className={COMMON_UI.pillBtnGhost}>
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
            <button type="button" onClick={handleExport} className={COMMON_UI.pillBtnInk}>
              <Download size={14} />
              <span>Excel</span>
            </button>
          </div>
        </div>
      </form>

      <div className={`${COMMON_UI.bentoCard} p-5`}>
        <SyneticaDataGrid
          gridId="synetica_v3_report_filter"
          columns={columns}
          data={results}
          loading={loading}
        />
      </div>
    </div>
  );
};
