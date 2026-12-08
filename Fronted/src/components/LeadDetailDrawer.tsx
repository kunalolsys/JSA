import React from "react";
import { Mail, MapPin, Phone, Sparkles, User } from "lucide-react";
import { SlideOverDrawer } from "@/components/SlideOverDrawer";
import { CodePill } from "@/components/CodePill";
import { StatusPill } from "@/components/StatusPill";

export const LeadDetailDrawer: React.FC<{
  lead: any | null;
  open: boolean;
  onClose: () => void;
}> = ({ lead, open, onClose }) => {
  if (!lead) return null;

  return (
    <SlideOverDrawer
      open={open}
      onClose={onClose}
      title={lead.businessOwnerName || "Account Intelligence"}
      subtitle={`${lead.companyName || "Proprietor"} • ${lead.designation || "Owner"}`}
      icon={<Sparkles size={18} />}
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
          <div className="flex items-center justify-between mb-4">
            <CodePill code={lead.code} />
            <div className="flex items-center gap-2">
              {lead.aiScore && (
                <span className="rounded-full bg-[#111827] text-[#34D399] px-2.5 py-1 text-[11px] font-bold leading-none">
                  AI Fit {lead.aiScore}%
                </span>
              )}
              <StatusPill status={lead.paymentStatus || lead.leadType} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <Phone size={14} className="text-[#10B981]" />
              <span className="text-[var(--text-secondary)]">WhatsApp:</span>
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {lead.whatsappNumber}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail size={14} className="text-[#10B981]" />
              <span className="text-[var(--text-secondary)]">Email:</span>
              <span className="font-medium text-[var(--text-primary)]">
                {lead.email || "—"}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin size={14} className="text-[#10B981]" />
              <span className="text-[var(--text-secondary)]">Location:</span>
              <span className="font-medium text-[var(--text-primary)]">
                {[lead.city, lead.state, lead.country].filter(Boolean).join(", ")}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <User size={14} className="text-[#10B981]" />
              <span className="text-[var(--text-secondary)]">Assigned Agent:</span>
              <span className="font-semibold text-[var(--text-primary)]">
                {lead.assignedSalesPerson?.fullName || "Unassigned"}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3">
            Synced Account & Tax Metadata
          </div>
          <div className="grid grid-cols-2 gap-3.5 text-xs">
            <div>
              <div className="text-[var(--text-muted)]">Source</div>
              <div className="font-semibold mt-0.5">{lead.source || "—"}</div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Annual Turnover</div>
              <div className="font-semibold mt-0.5">{lead.annualTurnover || "—"}</div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">GST Number</div>
              <div className="font-mono font-semibold mt-0.5">{lead.gstNumber || "NA"}</div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">WS Code / Pay Thr</div>
              <div className="font-semibold mt-0.5">
                {lead.wsCode || "NA"} • {lead.payThr || "NA"}
              </div>
            </div>
            <div className="col-span-2">
              <div className="text-[var(--text-muted)]">Business Category</div>
              <div className="font-semibold mt-0.5">
                {lead.businessCategory?.categoryName || "—"}
              </div>
            </div>
            <div className="col-span-2">
              <div className="text-[var(--text-muted)] mb-1">Tags</div>
              <div className="flex flex-wrap gap-1.5">
                {(lead.tags || []).map((t: any) => (
                  <span
                    key={t._id}
                    className="rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#059669] dark:text-[#34D399] px-2.5 py-1 text-[11px] font-semibold leading-none"
                  >
                    {t.name}
                  </span>
                ))}
              </div>
            </div>
            <div className="col-span-2">
              <div className="text-[var(--text-muted)]">Registered Address</div>
              <div className="font-medium mt-0.5">{lead.address || "—"}</div>
            </div>
          </div>
        </div>
      </div>
    </SlideOverDrawer>
  );
};
