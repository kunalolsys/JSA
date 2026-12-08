import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, FileSpreadsheet, UploadCloud, X } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { COMMON_UI } from "@/theme/tokens";

export const ImportModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}> = ({ open, onClose, onSuccess }) => {
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<any>(null);

  const handleTemplate = async () => {
    try {
      const res = await api.get("/leads/import/template", {
        responseType: "blob",
      });

      const contentType = res.headers["content-type"] || "text/csv;charset=utf-8;";
      const isExcel = contentType.includes("spreadsheetml") || contentType.includes("excel");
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
      const res = await api.post("/leads/import", fd);
      setSummary(res.data?.data);
      toast.success("Bulk import completed!");
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Import failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#111827]/45 backdrop-blur-[3px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            className="relative z-10 w-full max-w-md rounded-[22px] border border-[var(--border-color)] bg-[var(--bg-card)] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/12 text-[#10B981] flex items-center justify-center shrink-0">
                  <FileSpreadsheet size={18} />
                </div>
                <h3 className="text-base font-bold m-0">CRM Lead Bulk Import</h3>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full hover:bg-[var(--bg-subtle)] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--border-color)] hover:border-[#10B981] bg-[var(--bg-subtle)]/50 p-7 cursor-pointer transition-colors">
              <UploadCloud size={32} className="text-[#10B981]" />
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                {file ? file.name : "Click to select CSV or XLSX spreadsheet"}
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                Auto-assigns sequential JSA-XXXXX codes
              </span>
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                className="hidden"
                onChange={(e) => {
                  setFile(e.target.files?.[0] || null);
                  setSummary(null);
                }}
              />
            </label>

            {summary && (
              <div className="mt-3 rounded-xl bg-emerald-500/12 border border-emerald-500/20 p-3 text-xs font-semibold text-[#059669] dark:text-[#34D399]">
                Inserted: {summary.insertedCount} • Skipped: {summary.skippedCount} / Total:{" "}
                {summary.totalRows}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 mt-5">
              <button type="button" onClick={handleTemplate} className={COMMON_UI.pillBtnGhost}>
                <Download size={13} />
                Template
              </button>
              <div className="flex items-center gap-2">
                <button type="button" onClick={onClose} className={COMMON_UI.pillBtnGhost}>
                  Close
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleUpload}
                  className={COMMON_UI.pillBtnPrimary}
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
