import React, { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { COMMON_UI } from "@/theme/tokens";

interface ImportErrorItem {
  row: number;
  reason: string;
}

interface ImportSummary {
  totalRows: number;
  insertedCount: number;
  skippedCount: number;
  errors?: ImportErrorItem[];
}

export const ImportModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}> = ({ open, onClose, onSuccess }) => {
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleSelectFile = (selected?: File | null) => {
    if (!selected) return;
    const ext = selected.name.split(".").pop()?.toLowerCase();
    if (!ext || !["csv", "xlsx", "xls"].includes(ext)) {
      toast.error("Only .csv, .xlsx, or .xls files are supported.");
      return;
    }
    setFile(selected);
    setSummary(null);
    setShowErrors(false);
  };

  const handleTemplate = async () => {
    try {
      const res = await api.get("/leads/import/template", {
        responseType: "blob",
      });

      const contentType =
        res.headers["content-type"] || "text/csv;charset=utf-8;";
      const isExcel =
        contentType.includes("spreadsheetml") || contentType.includes("excel");
      const filename = isExcel
        ? "jsa_crm_lead_import_template.xlsx"
        : "jsa_crm_lead_import_template.csv";

      const blob = new Blob([res.data], { type: contentType });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to download sample template.");
    }
  };

  const handleUpload = async () => {
    if (!file) {
      toast.info("Please select a .csv or .xlsx file first.");
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post("/leads/import", fd, {
        timeout: 120000,
      });
      const result: ImportSummary = res.data?.data;
      setSummary(result);
      if (result.insertedCount > 0) {
        toast.success(
          `Successfully imported ${result.insertedCount.toLocaleString()} leads!`
        );
        onSuccess();
      } else {
        toast.info("No new records were inserted. Check skipped rows below.");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Import failed.");
    } finally {
      setLoading(false);
    }
  };

  const resetAndClose = () => {
    if (loading) return;
    setFile(null);
    setSummary(null);
    setShowErrors(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={resetAndClose}
            className="fixed inset-0 bg-[#111827]/50 backdrop-blur-[3px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="relative z-10 w-full max-w-lg rounded-[24px] border border-[var(--border-color)] bg-[var(--bg-card)] shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-color)] bg-[var(--bg-subtle)]/40">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#10B981]/12 border border-[#10B981]/25 text-[#10B981] flex items-center justify-center shrink-0">
                  <FileSpreadsheet size={19} />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[var(--text-primary)] m-0">
                    Bulk Lead Import
                  </h3>
                  <p className="text-[11.5px] text-[var(--text-muted)] m-0">
                    Upload CSV or Excel • Auto-maps categories, tags & JSA codes
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={resetAndClose}
                className="w-8 h-8 rounded-full hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] flex items-center justify-center cursor-pointer disabled:opacity-40 transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 flex flex-col gap-4">
              {/* Drag & Drop Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!loading) setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  if (!loading) handleSelectFile(e.dataTransfer.files?.[0]);
                }}
                onClick={() => !loading && inputRef.current?.click()}
                className={`group flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-7 text-center transition-all ${
                  loading
                    ? "opacity-60 cursor-not-allowed border-[var(--border-color)]"
                    : dragging
                      ? "border-[#10B981] bg-[#10B981]/10 cursor-pointer"
                      : "border-[var(--border-color)] hover:border-[#10B981] bg-[var(--bg-subtle)]/40 hover:bg-[var(--bg-subtle)]/70 cursor-pointer"
                }`}
              >
                <div className="w-11 h-11 rounded-2xl bg-[#10B981]/12 text-[#10B981] flex items-center justify-center group-hover:scale-105 transition-transform">
                  <UploadCloud size={22} />
                </div>
                <div className="text-xs font-bold text-[var(--text-primary)]">
                  Drag & drop your spreadsheet here, or{" "}
                  <span className="text-[#059669] dark:text-[#34D399] underline">
                    browse
                  </span>
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  Supports <strong>.CSV</strong>, <strong>.XLSX</strong>, and{" "}
                  <strong>.XLS</strong> spreadsheets
                </div>

                <input
                  ref={inputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  className="hidden"
                  onChange={(e) => {
                    handleSelectFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>

              {/* Selected File Pill */}
              {file && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/60 px-4 py-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileSpreadsheet
                      size={16}
                      className="text-[#10B981] shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {file.name}
                      </div>
                      <div className="text-[10.5px] font-mono text-[var(--text-muted)]">
                        {formatFileSize(file.size)}
                      </div>
                    </div>
                  </div>

                  {!loading && (
                    <button
                      type="button"
                      onClick={() => {
                        setFile(null);
                        setSummary(null);
                      }}
                      title="Remove file"
                      className="p-1.5 rounded-xl hover:bg-rose-500/10 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              )}

              {/* Loading Progress Banner */}
              {loading && (
                <div className="flex items-center gap-3 rounded-2xl border border-[#10B981]/30 bg-[#10B981]/10 px-4 py-3 text-xs font-semibold text-[#059669] dark:text-[#34D399]">
                  <Loader2 size={16} className="animate-spin shrink-0" />
                  <span>
                    Processing rows, resolving categories/tags & syncing records...
                  </span>
                </div>
              )}

              {/* 3-Card Summary Report */}
              {summary && (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/40 p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--text-primary)]">
                      <CheckCircle2 size={14} className="text-[#10B981]" />
                      <span>Import Summary</span>
                    </span>
                    {summary.errors && summary.errors.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowErrors((s) => !s)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                      >
                        <AlertTriangle size={12} />
                        <span>
                          {showErrors
                            ? "Hide Row Issues"
                            : `View Row Issues (${summary.skippedCount})`}
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-2.5">
                      <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                        Total Rows
                      </div>
                      <div className="text-base font-black text-[var(--text-primary)] mt-0.5 tabular-nums">
                        {(summary.totalRows ?? 0).toLocaleString()}
                      </div>
                    </div>

                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-2.5">
                      <div className="text-[10px] font-bold uppercase text-[#059669] dark:text-[#34D399]">
                        Imported
                      </div>
                      <div className="text-base font-black text-[#059669] dark:text-[#34D399] mt-0.5 tabular-nums">
                        {(summary.insertedCount ?? 0).toLocaleString()}
                      </div>
                    </div>

                    <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-2.5">
                      <div className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400">
                        Skipped
                      </div>
                      <div className="text-base font-black text-amber-600 dark:text-amber-400 mt-0.5 tabular-nums">
                        {(summary.skippedCount ?? 0).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {showErrors && summary.errors && summary.errors.length > 0 && (
                    <div className="max-h-36 overflow-y-auto rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] divide-y divide-[var(--border-color)] text-[11px]">
                      {summary.errors.map((err, idx) => (
                        <div
                          key={`${err.row}-${idx}`}
                          className="flex items-start justify-between gap-2 px-3 py-1.5"
                        >
                          <span className="font-mono font-bold text-rose-500 shrink-0">
                            Row {err.row}
                          </span>
                          <span className="text-[var(--text-secondary)] text-right">
                            {err.reason}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-2 px-6 py-4 border-t border-[var(--border-color)] bg-[var(--bg-subtle)]/30">
              <button
                type="button"
                disabled={loading}
                onClick={handleTemplate}
                className={COMMON_UI.pillBtnGhost}
              >
                <Download size={13} />
                <span>Sample Template</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={resetAndClose}
                  className={COMMON_UI.pillBtnGhost}
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={loading || !file}
                  onClick={handleUpload}
                  className={`${COMMON_UI.pillBtnPrimary} disabled:opacity-50`}
                >
                  {loading ? "Importing..." : "Start Import"}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};