import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Download,
  Filter,
  Hash,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Tag,
  X,
} from "lucide-react";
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
import { GridColumn, CommonDataGrid } from "@/components/CommonDataGrid";
import { CommonInput } from "@/components/CommonInput";
import { CommonSelect, SelectOption } from "@/components/CommonSelect";
import { CommonDateInput } from "@/components/CommonDateInput";
import { CodePill } from "@/components/CodePill";
import { StatusPill } from "@/components/StatusPill";
import { COMMON_UI } from "@/theme/tokens";

const INITIAL_FILTERS = {
  code: "",
  keyword: "",
  type: "",
  salesPerson: "",
  fromDate: "",
  toDate: "",
  dataSource: "",
  city: "",
  state: "",
  designation: "",
  annualTurnover: "",
  businessCategory: "",
  wsCode: "",
  payThr: "",
  tags: [] as string[],
  categories: [] as string[],
};

const TYPE_OPTIONS: SelectOption[] = [
  { label: "LEAD", value: "LEAD", badge: "Inbound" },
  { label: "DIRECT", value: "DIRECT", badge: "Manual" },
];

const TURNOVER_OPTIONS: SelectOption[] = [
  { label: "Below 1 Cr", value: "Below 1 Cr" },
  { label: "1 Cr - 5 Cr", value: "1 Cr - 5 Cr" },
  { label: "5 Cr - 10 Cr", value: "5 Cr - 10 Cr" },
  { label: "10 Cr - 25 Cr", value: "10 Cr - 25 Cr" },
  { label: "25 Cr+", value: "25 Cr+" },
];

const DESIGNATION_OPTIONS: SelectOption[] = [
  { label: "Proprietor", value: "Proprietor" },
  { label: "Director", value: "Director" },
  { label: "Partner", value: "Partner" },
  { label: "CEO / Founder", value: "CEO / Founder" },
  { label: "Manager", value: "Manager" },
];

export const ReportFilterPage: React.FC = () => {
  const toast = useToast();

  // Collapsed by default so the data grid stays front & center
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [results, setResults] = useState<any[]>(MOCK_LEADS);
  const [loading, setLoading] = useState(false);
  const [dateError, setDateError] = useState("");

  // Dynamic dropdown datasets
  const [agents, setAgents] = useState<any[]>(MOCK_SALES_AGENTS);
  const [bizCategories, setBizCategories] = useState<any[]>(MOCK_BUSINESS_CATEGORIES);
  const [categories, setCategories] = useState<any[]>(MOCK_CATEGORIES);
  const [tags, setTags] = useState<any[]>(MOCK_TAGS);

  const [filters, setFilters] = useState(INITIAL_FILTERS);

  useEffect(() => {
    Promise.allSettled([
      api.get("/users/dropdown"),
      api.get("/business-categories/dropdown"),
      api.get("/categories/dropdown"),
      api.get("/tags/dropdown"),
    ]).then(([agentRes, bcRes, catRes, tagRes]) => {
      if (agentRes.status === "fulfilled" && Array.isArray(agentRes.value.data?.data)) {
        setAgents(agentRes.value.data.data);
      }
      if (bcRes.status === "fulfilled" && Array.isArray(bcRes.value.data?.data)) {
        setBizCategories(bcRes.value.data.data);
      }
      if (catRes.status === "fulfilled" && Array.isArray(catRes.value.data?.data)) {
        setCategories(catRes.value.data.data);
      }
      if (tagRes.status === "fulfilled" && Array.isArray(tagRes.value.data?.data)) {
        setTags(tagRes.value.data.data);
      }
    });
  }, []);

  const updateFilter = <K extends keyof typeof INITIAL_FILTERS>(
    key: K,
    val: (typeof INITIAL_FILTERS)[K]
  ) => {
    setFilters((prev) => ({ ...prev, [key]: val }));
    if (key === "fromDate" || key === "toDate") setDateError("");
  };

  // Memoized Select Options
  const agentOptions: SelectOption[] = useMemo(
    () =>
      agents.map((a) => ({
        label: a.fullName || a.name,
        value: a._id,
        subLabel: a.email,
      })),
    [agents]
  );

  const bizCategoryOptions: SelectOption[] = useMemo(
    () =>
      bizCategories.map((b) => ({
        label: b.name || b.categoryName,
        value: b._id,
      })),
    [bizCategories]
  );

  const categoryOptions: SelectOption[] = useMemo(
    () =>
      categories.map((c) => ({
        label: c.name,
        value: c._id,
      })),
    [categories]
  );

  const tagOptions: SelectOption[] = useMemo(
    () =>
      tags.map((t) => ({
        label: t.name,
        value: t._id,
      })),
    [tags]
  );

  // Count & list active filter chips so user sees what's applied even when collapsed
  const activeFilterChips = useMemo(() => {
    const chips: Array<{ key: keyof typeof INITIAL_FILTERS; label: string }> = [];
    if (filters.code.trim()) chips.push({ key: "code", label: `Code: ${filters.code}` });
    if (filters.keyword.trim())
      chips.push({ key: "keyword", label: `Search: "${filters.keyword}"` });
    if (filters.type) chips.push({ key: "type", label: `Type: ${filters.type}` });
    if (filters.salesPerson) {
      const ag = agents.find((a) => a._id === filters.salesPerson);
      chips.push({
        key: "salesPerson",
        label: `Agent: ${ag?.fullName || filters.salesPerson}`,
      });
    }
    if (filters.fromDate)
      chips.push({ key: "fromDate", label: `From: ${filters.fromDate}` });
    if (filters.toDate) chips.push({ key: "toDate", label: `To: ${filters.toDate}` });
    if (filters.city.trim()) chips.push({ key: "city", label: `City: ${filters.city}` });
    if (filters.state.trim())
      chips.push({ key: "state", label: `State: ${filters.state}` });
    if (filters.designation)
      chips.push({ key: "designation", label: `Role: ${filters.designation}` });
    if (filters.annualTurnover)
      chips.push({ key: "annualTurnover", label: `Turnover: ${filters.annualTurnover}` });
    if (filters.businessCategory) {
      const bc = bizCategories.find((b) => b._id === filters.businessCategory);
      chips.push({
        key: "businessCategory",
        label: `Industry: ${bc?.name || bc?.categoryName || "Selected"}`,
      });
    }
    if (filters.wsCode.trim())
      chips.push({ key: "wsCode", label: `WS: ${filters.wsCode}` });
    if (filters.payThr.trim())
      chips.push({ key: "payThr", label: `Pay Thr: ${filters.payThr}` });
    if (filters.tags.length > 0)
      chips.push({ key: "tags", label: `Tags (${filters.tags.length})` });
    if (filters.categories.length > 0)
      chips.push({
        key: "categories",
        label: `Categories (${filters.categories.length})`,
      });
    return chips;
  }, [filters, agents, bizCategories]);

  const executeFilterQuery = async (targetFilters = filters) => {
    if (
      targetFilters.fromDate &&
      targetFilters.toDate &&
      targetFilters.fromDate > targetFilters.toDate
    ) {
      setDateError("To Date must be after From Date");
      setFiltersOpen(true);
      return;
    }

    setLoading(true);
    try {
      const payload = {
        code: targetFilters.code.trim() || undefined,
        keyword: targetFilters.keyword.trim() || undefined,
        type: targetFilters.type || "All",
        salesPerson: targetFilters.salesPerson || "All",
        fromDate: targetFilters.fromDate || undefined,
        toDate: targetFilters.toDate || undefined,
        city: targetFilters.city.trim() || undefined,
        state: targetFilters.state.trim() || undefined,
        designation: targetFilters.designation || undefined,
        annualTurnover: targetFilters.annualTurnover || undefined,
        businessCategory: targetFilters.businessCategory || undefined,
        wsCode: targetFilters.wsCode.trim() || undefined,
        payThr: targetFilters.payThr.trim() || undefined,
        tags: targetFilters.tags,
        categories: targetFilters.categories,
      };

      const res = await api.post("/reports/filter", payload);
      const rows = res.data?.data || [];
      setResults(rows);
      toast.success(`Found ${rows.length} matching records.`);
    } catch {
      const filtered = MOCK_LEADS.filter((l) => {
        if (
          targetFilters.code &&
          !l.code.toLowerCase().includes(targetFilters.code.toLowerCase())
        )
          return false;
        if (
          targetFilters.keyword &&
          !`${l.businessOwnerName} ${l.email} ${l.whatsappNumber}`
            .toLowerCase()
            .includes(targetFilters.keyword.toLowerCase())
        )
          return false;
        if (targetFilters.type && l.leadType !== targetFilters.type) return false;
        if (
          targetFilters.city &&
          !l.city?.toLowerCase().includes(targetFilters.city.toLowerCase())
        )
          return false;
        if (
          targetFilters.state &&
          !l.state?.toLowerCase().includes(targetFilters.state.toLowerCase())
        )
          return false;
        return true;
      });
      setResults(filtered);
      toast.info(`Filtered ${filtered.length} matching records.`);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeFilterQuery(filters);
  };

  const handleRemoveChip = (key: keyof typeof INITIAL_FILTERS) => {
    const resetVal = Array.isArray(INITIAL_FILTERS[key]) ? [] : "";
    const nextFilters = { ...filters, [key]: resetVal };
    setFilters(nextFilters);
    executeFilterQuery(nextFilters);
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    setDateError("");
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
      key: "srNo",
      title: "#",
      width: 65,
      locked: true,
    },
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
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Intelligence & Export"
        title="Multi-Dimensional Report Filter"
        description="Query leads across 15+ attributes and export instant spreadsheets"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {/* Collapsible Filter Toggle Button */}
            <button
              type="button"
              onClick={() => setFiltersOpen((o) => !o)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-all cursor-pointer ${filtersOpen || activeFilterChips.length > 0
                ? "border-[#10B981]/40 bg-[#10B981]/12 text-[#059669] dark:text-[#34D399]"
                : "border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                }`}
            >
              <SlidersHorizontal size={14} />
              <span>{filtersOpen ? "Hide Filters" : "Filter Criteria"}</span>
              {activeFilterChips.length > 0 && (
                <span className="flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[#10B981] px-1.5 text-[10px] font-extrabold text-white">
                  {activeFilterChips.length}
                </span>
              )}
              <ChevronDown
                size={14}
                className={`transition-transform duration-200 ${filtersOpen ? "rotate-180" : ""
                  }`}
              />
            </button>

            <button
              type="button"
              onClick={handleExport}
              className={COMMON_UI.pillBtnInk}
            >
              <Download size={14} />
              <span>Export Excel ({results.length})</span>
            </button>
          </div>
        }
      />

      {/* Active Filter Chips Strip (Visible even when filter panel is collapsed) */}
      <AnimatePresence>
        {activeFilterChips.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-2.5"
          >
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mr-1">
              Active Filters:
            </span>
            {activeFilterChips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1 text-[11px] font-bold text-[#059669] dark:text-[#34D399]"
              >
                <span>{chip.label}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveChip(chip.key)}
                  className="hover:text-rose-500 cursor-pointer"
                >
                  <X size={11} />
                </button>
              </span>
            ))}

            <button
              type="button"
              onClick={handleReset}
              className="ml-auto inline-flex items-center gap-1 text-[11px] font-bold text-rose-500 hover:underline cursor-pointer"
            >
              <RotateCcw size={11} />
              <span>Clear All</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collapsible Filter Drawer Card (Closed Initially) */}
      <AnimatePresence initial={false}>
        {filtersOpen && (
          <motion.div
            key="filter-panel"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-30 overflow-visible"
          >
            <form
              noValidate
              onKeyDown={(e) => {
                if (e.key === "Enter") e.preventDefault();
              }}
              onSubmit={handleFilterSubmit}
              className={`${COMMON_UI.bentoCard} relative overflow-visible p-6`}
            >
              <div className="flex items-center justify-between mb-4">
                <span className={COMMON_UI.sectionEyebrow}>
                  Query Parameters & Segmentation
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  Leave any field blank to include all values
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <CommonInput
                  size="sm"
                  label="Lead Code"
                  placeholder="e.g. JSA-14415"
                  leftIcon={<Hash size={13} />}
                  clearable
                  value={filters.code}
                  onChange={(e) => updateFilter("code", e.target.value)}
                />

                <CommonInput
                  size="sm"
                  label="Name / Email / Phone"
                  placeholder="Search keyword..."
                  leftIcon={<Search size={13} />}
                  clearable
                  value={filters.keyword}
                  onChange={(e) => updateFilter("keyword", e.target.value)}
                />

                <CommonSelect
                  size="sm"
                  label="Lead Type"
                  placeholder="All Types"
                  value={filters.type}
                  onChange={(val) => updateFilter("type", val)}
                  options={TYPE_OPTIONS}
                />

                <CommonSelect
                  size="sm"
                  label="Sales Agent"
                  placeholder="All Agents"
                  value={filters.salesPerson}
                  onChange={(val) => updateFilter("salesPerson", val)}
                  options={agentOptions}
                />

                <CommonDateInput
                  size="sm"
                  label="From Date"
                  value={filters.fromDate}
                  onChange={(val) => updateFilter("fromDate", val)}
                />

                <CommonDateInput
                  size="sm"
                  label="To Date"
                  min={filters.fromDate || undefined}
                  value={filters.toDate}
                  onChange={(val) => updateFilter("toDate", val)}
                  error={dateError}
                />

                <CommonInput
                  size="sm"
                  label="City"
                  placeholder="e.g. Mumbai"
                  leftIcon={<MapPin size={13} />}
                  clearable
                  value={filters.city}
                  onChange={(e) => updateFilter("city", e.target.value)}
                />

                <CommonInput
                  size="sm"
                  label="State"
                  placeholder="e.g. Maharashtra"
                  clearable
                  value={filters.state}
                  onChange={(e) => updateFilter("state", e.target.value)}
                />

                <CommonSelect
                  size="sm"
                  label="Designation"
                  placeholder="All Designations"
                  value={filters.designation}
                  onChange={(val) => updateFilter("designation", val)}
                  options={DESIGNATION_OPTIONS}
                />

                <CommonSelect
                  size="sm"
                  label="Annual Turnover"
                  placeholder="All Slabs"
                  value={filters.annualTurnover}
                  onChange={(val) => updateFilter("annualTurnover", val)}
                  options={TURNOVER_OPTIONS}
                />

                <CommonSelect
                  size="sm"
                  label="Business Category"
                  placeholder="All Industries"
                  value={filters.businessCategory}
                  onChange={(val) => updateFilter("businessCategory", val)}
                  options={bizCategoryOptions}
                />

                <CommonSelect
                  size="sm"
                  multiple
                  label="Program Categories"
                  placeholder="Select categories..."
                  maxTagCount={2}
                  value={filters.categories}
                  onChange={(vals) => updateFilter("categories", vals)}
                  options={categoryOptions}
                />

                <CommonSelect
                  size="sm"
                  multiple
                  label="Tags"
                  placeholder="Select tags..."
                  icon={<Tag size={13} />}
                  maxTagCount={2}
                  value={filters.tags}
                  onChange={(vals) => updateFilter("tags", vals)}
                  options={tagOptions}
                />

                <CommonInput
                  size="sm"
                  label="WS Code"
                  placeholder="Workshop code"
                  clearable
                  value={filters.wsCode}
                  onChange={(e) => updateFilter("wsCode", e.target.value)}
                />

                <CommonInput
                  size="sm"
                  label="Pay Thr."
                  placeholder="Payment threshold"
                  clearable
                  value={filters.payThr}
                  onChange={(e) => updateFilter("payThr", e.target.value)}
                />

                {/* Action Controls */}
                <div className="flex items-end justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className={`${COMMON_UI.pillBtnGhost} h-9 px-4 text-xs`}
                  >
                    <RotateCcw size={13} />
                    <span>Reset</span>
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className={`${COMMON_UI.pillBtnPrimary} h-9 px-5 text-xs`}
                  >
                    <Filter size={13} />
                    <span>{loading ? "Filtering..." : "Apply Filter"}</span>
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results Data Grid */}
      <div className={`${COMMON_UI.bentoCard} p-5`}>
        <CommonDataGrid
          gridId="jsa_report_filter"
          columns={columns}
          data={results}
          loading={loading}
          onRefresh={() => executeFilterQuery(filters)}
        />
      </div>
    </div>
  );
};