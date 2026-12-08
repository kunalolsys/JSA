import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart2,
  CheckCircle2,
  DollarSign,
  FilePlus2,
  Filter,
  LineChart as LineChartIcon,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { MOCK_DASHBOARD_STATS } from "@/lib/mockData";
import { PageHeader } from "@/components/PageHeader";
import { CodePill } from "@/components/CodePill";
import { StatusPill } from "@/components/StatusPill";
import { COMMON_UI } from "@/theme/tokens";

type TimeRange = "7d" | "30d" | "6m";
type ChartStyle = "area" | "bar" | "line";

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();

  // Interactive User Dashboard Controls
  const [timeRange, setTimeRange] = useState<TimeRange>("6m");
  const [chartStyle, setChartStyle] = useState<ChartStyle>("area");
  const [showReconciled, setShowReconciled] = useState<boolean>(true);
  const [customizeOpen, setCustomizeOpen] = useState<boolean>(false);
  const [widgets, setWidgets] = useState({
    aiBanner: true,
    kpis: true,
    velocityChart: true,
    channelChart: true,
    anomalyLog: true,
    errorBar: true,
  });

  const activeSeries = MOCK_DASHBOARD_STATS.byRange[timeRange];

  const kpis = [
    {
      label: "Synced CRM Records",
      value: timeRange === "7d" ? "763" : timeRange === "30d" ? "2,420" : "9,241",
      delta: "+14.2%",
      sub: "45% fewer manual checks",
      icon: <CheckCircle2 size={18} />,
      spark: [40, 52, 48, 66, 75, 84, 95],
      featured: true,
    },
    {
      label: "Active CFH Revenue",
      value: timeRange === "7d" ? "₹6.4L" : timeRange === "30d" ? "₹18.2L" : "₹48.6L",
      delta: "+18.4%",
      sub: "1,482 active accounts",
      icon: <TrendingUp size={18} />,
      spark: [22, 31, 29, 44, 52, 61, 74],
      featured: false,
    },
    {
      label: "Pending Receivables",
      value: timeRange === "7d" ? "₹40,000" : timeRange === "30d" ? "₹1,45,000" : "₹4,85,000",
      delta: "-32% anomalies",
      sub: "28 invoices tracked",
      icon: <DollarSign size={18} />,
      spark: [68, 61, 59, 51, 46, 41, 35],
      featured: false,
    },
    {
      label: "Active Sales Agents",
      value: "15",
      delta: "99.8% SLA",
      sub: "3 Managers • 12 Agents",
      icon: <Users size={18} />,
      spark: [10, 11, 12, 13, 14, 15, 15],
      featured: false,
    },
  ];

  const toggleWidget = (key: keyof typeof widgets) =>
    setWidgets((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <div>
      <PageHeader
        eyebrow="AI Finance & Lead Intelligence"
        title="Executive Command Overview"
        description="Customize your timeframe, chart visualization style, and active dashboard widgets"
        actions={
          <>
            {/* Interactive Timeframe Selector */}
            <div className="inline-flex items-center rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] p-1 text-xs">
              {(
                [
                  { id: "7d", label: "7 Days" },
                  { id: "30d", label: "30 Days" },
                  { id: "6m", label: "6 Months" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTimeRange(t.id)}
                  className={`px-3 py-1.5 rounded-full font-semibold leading-none whitespace-nowrap cursor-pointer transition-all ${
                    timeRange === t.id
                      ? "bg-[#10B981] text-white shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Customize Dashboard Widgets Action */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setCustomizeOpen((o) => !o)}
                className={COMMON_UI.pillBtnGhost}
              >
                <SlidersHorizontal size={14} className="text-[#10B981]" />
                <span>Customize View</span>
              </button>

              <AnimatePresence>
                {customizeOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    className="absolute right-0 mt-2 w-64 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 shadow-2xl z-40"
                  >
                    <div className="text-xs font-bold text-[var(--text-primary)] mb-2.5">
                      Toggle Dashboard Widgets
                    </div>
                    <div className="flex flex-col gap-2 text-xs">
                      {(
                        [
                          ["aiBanner", "AI Anomaly Guard Banner"],
                          ["kpis", "KPI Metric Cards"],
                          ["velocityChart", "Sync Velocity Chart"],
                          ["channelChart", "Channel Attribution Donut"],
                          ["anomalyLog", "Real-Time Anomaly Log"],
                          ["errorBar", "Error Reduction Bar"],
                        ] as const
                      ).map(([k, label]) => (
                        <label
                          key={k}
                          className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[var(--bg-subtle)]/70 cursor-pointer"
                        >
                          <span className="font-medium">{label}</span>
                          <input
                            type="checkbox"
                            checked={widgets[k]}
                            onChange={() => toggleWidget(k)}
                            className="accent-[#10B981] cursor-pointer"
                          />
                        </label>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => navigate("/reports/filter")}
              className={COMMON_UI.pillBtnGhost}
            >
              <Filter size={14} />
              <span>Report Filter</span>
            </button>

            <button
              type="button"
              onClick={() => navigate("/leads/direct-entry")}
              className={COMMON_UI.pillBtnPrimary}
            >
              <FilePlus2 size={14} />
              <span>Direct Entry</span>
            </button>
          </>
        }
      />

      {/* AI Insight Banner */}
      {widgets.aiBanner && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 280, damping: 24 }}
          className="rounded-[22px] bg-[#181C1B] text-white p-5 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border border-[#28302E] shadow-lg"
        >
          <div className="flex items-start md:items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-[#10B981] text-white flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(16,185,129,0.4)]">
              <Sparkles size={19} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#34D399]">
                  JSA AI Anomaly Guard
                </span>
                <span className="rounded-full bg-[#10B981]/20 border border-[#10B981]/30 text-[#6EE7B7] px-2.5 py-0.5 text-[10.5px] font-semibold leading-none">
                  2 Deviations Flagged
                </span>
              </div>
              <p className="text-xs text-[#A3B0AC] mt-1.5 m-0">
                AI reconciled <strong className="text-white">2,398 records</strong> and isolated{" "}
                <strong className="text-[#34D399]">₹40,000</strong> in overdue receivables for immediate follow-up.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate("/reports/due-payments")}
            className={COMMON_UI.pillBtnPrimary}
          >
            <span>Inspect Due Accounts</span>
            <ArrowUpRight size={14} />
          </button>
        </motion.div>
      )}

      {/* Bento KPI Row */}
      {widgets.kpis && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          {kpis.map((kpi, idx) => {
            const sparkSeries = kpi.spark.map((v, i) => ({ i, v }));
            return (
              <motion.div
                key={kpi.label}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 280, damping: 24, delay: idx * 0.06 }}
                whileHover={{ y: -4, transition: { duration: 0.18 } }}
                className={`rounded-[22px] p-5 border transition-all relative overflow-hidden ${
                  kpi.featured
                    ? "bg-gradient-to-br from-[#10B981] to-[#059669] text-white border-[#10B981] shadow-[0_12px_28px_-6px_rgba(16,185,129,0.42)]"
                    : "bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-color)] shadow-[0_4px_20px_-4px_rgba(17,24,39,0.04)]"
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider ${
                      kpi.featured ? "text-white/85" : "text-[var(--text-secondary)]"
                    }`}
                  >
                    {kpi.label}
                  </span>
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      kpi.featured
                        ? "bg-white/20 text-white"
                        : "bg-emerald-500/12 text-[#10B981]"
                    }`}
                  >
                    {kpi.icon}
                  </div>
                </div>

                <div className="flex items-end justify-between gap-2">
                  <div className="font-heading text-3xl font-extrabold tracking-tight">
                    {kpi.value}
                  </div>

                  <div className="w-20 h-9">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={sparkSeries}>
                        <Area
                          type="monotone"
                          dataKey="v"
                          stroke={kpi.featured ? "#FFFFFF" : "#10B981"}
                          strokeWidth={2}
                          fill={kpi.featured ? "#FFFFFF" : "#10B981"}
                          fillOpacity={kpi.featured ? 0.25 : 0.14}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-current/12 text-xs">
                  <span className="font-bold inline-flex items-center gap-1">
                    <ArrowUpRight size={13} />
                    {kpi.delta}
                  </span>
                  <span className={kpi.featured ? "text-white/80" : "text-[var(--text-muted)]"}>
                    {kpi.sub}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Main Charts Row with Interactive Chart Type Switcher (Area / Bar / Line) */}
      {(widgets.velocityChart || widgets.channelChart) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
          {widgets.velocityChart && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className={`${widgets.channelChart ? "lg:col-span-8" : "lg:col-span-12"} ${COMMON_UI.bentoCard} p-6`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <h3 className="text-base font-bold m-0">
                    Synced Records & Reconciliation Velocity
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] m-0 mt-0.5">
                    Switch chart visualization style or toggle reconciled comparison
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowReconciled((s) => !s)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold leading-none whitespace-nowrap border cursor-pointer transition-all ${
                      showReconciled
                        ? "border-emerald-500/30 bg-emerald-500/12 text-[#059669] dark:text-[#34D399]"
                        : "border-[var(--border-color)] text-[var(--text-muted)]"
                    }`}
                  >
                    {showReconciled ? "✓ Reconciled Line" : "+ Reconciled Line"}
                  </button>

                  {/* Chart Type Switcher */}
                  <div className="inline-flex items-center rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] p-0.5 text-xs">
                    {(
                      [
                        { id: "area", label: "Area", icon: <TrendingUp size={12} /> },
                        { id: "bar", label: "Bar", icon: <BarChart2 size={12} /> },
                        { id: "line", label: "Line", icon: <LineChartIcon size={12} /> },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setChartStyle(st.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold leading-none whitespace-nowrap cursor-pointer transition-all ${
                          chartStyle === st.id
                            ? "bg-[#10B981] text-white"
                            : "text-[var(--text-secondary)]"
                        }`}
                      >
                        {st.icon}
                        <span>{st.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="w-full h-72">
                <ResponsiveContainer>
                  {chartStyle === "area" ? (
                    <AreaChart data={activeSeries}>
                      <defs>
                        <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                      <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={12} />
                      <YAxis stroke="var(--text-muted)" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          background: "#181C1B",
                          border: "1px solid #28302E",
                          borderRadius: 14,
                          color: "#F3F6F5",
                          fontSize: 12,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="synced"
                        stroke="#10B981"
                        strokeWidth={2.5}
                        fill="url(#emeraldGrad)"
                        name="Synced Records"
                      />
                      {showReconciled && (
                        <Area
                          type="monotone"
                          dataKey="reconciled"
                          stroke="#64748B"
                          strokeWidth={2}
                          strokeDasharray="4 4"
                          fill="transparent"
                          name="Reconciled"
                        />
                      )}
                    </AreaChart>
                  ) : chartStyle === "bar" ? (
                    <BarChart data={activeSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                      <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={12} />
                      <YAxis stroke="var(--text-muted)" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          background: "#181C1B",
                          border: "1px solid #28302E",
                          borderRadius: 14,
                          color: "#F3F6F5",
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="synced" fill="#10B981" radius={[6, 6, 0, 0]} name="Synced Records" />
                      {showReconciled && (
                        <Bar dataKey="reconciled" fill="#475569" radius={[6, 6, 0, 0]} name="Reconciled" />
                      )}
                    </BarChart>
                  ) : (
                    <LineChart data={activeSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                      <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={12} />
                      <YAxis stroke="var(--text-muted)" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          background: "#181C1B",
                          border: "1px solid #28302E",
                          borderRadius: 14,
                          color: "#F3F6F5",
                          fontSize: 12,
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="synced"
                        stroke="#10B981"
                        strokeWidth={3}
                        dot={{ r: 4, fill: "#10B981" }}
                        name="Synced Records"
                      />
                      {showReconciled && (
                        <Line
                          type="monotone"
                          dataKey="reconciled"
                          stroke="#64748B"
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                          name="Reconciled"
                        />
                      )}
                    </LineChart>
                  )}
                </ResponsiveContainer>
              </div>
            </motion.div>
          )}

          {widgets.channelChart && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className={`${widgets.velocityChart ? "lg:col-span-4" : "lg:col-span-12"} ${COMMON_UI.bentoCard} p-6 flex flex-col justify-between`}
            >
              <div>
                <h3 className="text-base font-bold m-0">Channel Attribution</h3>
                <p className="text-xs text-[var(--text-secondary)] m-0 mt-0.5">
                  Lead acquisition distribution
                </p>
              </div>

              <div className="w-full h-52 my-2">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={MOCK_DASHBOARD_STATS.sourceHealth}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={56}
                      outerRadius={82}
                      paddingAngle={4}
                    >
                      {MOCK_DASHBOARD_STATS.sourceHealth.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="flex flex-col gap-2">
                {MOCK_DASHBOARD_STATS.sourceHealth.map((s) => (
                  <div
                    key={s.name}
                    className="flex items-center justify-between rounded-xl bg-[var(--bg-subtle)] px-3 py-2 text-xs"
                  >
                    <span className="inline-flex items-center gap-2 font-medium">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: s.color }}
                      />
                      {s.name}
                    </span>
                    <span className="font-mono font-bold">{s.value.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* Bottom Row */}
      {(widgets.anomalyLog || widgets.errorBar) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {widgets.anomalyLog && (
            <div className={`${widgets.errorBar ? "lg:col-span-7" : "lg:col-span-12"} ${COMMON_UI.bentoCard} p-6`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={17} className="text-[#10B981]" />
                  <h3 className="text-base font-bold m-0">Real-Time Anomaly & Sync Log</h3>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/leads")}
                  className="text-xs font-bold text-[#059669] dark:text-[#34D399] hover:underline cursor-pointer"
                >
                  View All Leads →
                </button>
              </div>

              <div className="flex flex-col gap-2.5">
                {MOCK_DASHBOARD_STATS.anomalies.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/55 p-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <CodePill code={item.code} />
                      <div>
                        <div className="text-xs font-bold">{item.company}</div>
                        <div className="text-xs text-[var(--text-secondary)]">{item.issue}</div>
                      </div>
                    </div>
                    <StatusPill status={item.severity} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {widgets.errorBar && (
            <div className={`${widgets.anomalyLog ? "lg:col-span-5" : "lg:col-span-12"} ${COMMON_UI.bentoCard} p-6`}>
              <h3 className="text-base font-bold m-0">Error & Anomaly Reduction</h3>
              <p className="text-xs text-[var(--text-secondary)] m-0 mt-0.5 mb-4">
                Detected discrepancies trending down by 32%
              </p>
              <div className="w-full h-52">
                <ResponsiveContainer>
                  <BarChart data={activeSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                    <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={12} />
                    <YAxis stroke="var(--text-muted)" fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="anomalies" fill="#10B981" radius={[8, 8, 0, 0]} name="Anomalies" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
