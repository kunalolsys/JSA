import React, { useState } from "react";
import { ArrowLeft, UserPlus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { MOCK_ROLES } from "@/lib/mockData";
import { useToast } from "@/context/ToastContext";
import { PageHeader } from "@/components/PageHeader";
import { COMMON_UI } from "@/theme/tokens";

export const AddSalesAgentPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    role: "",
    fullName: "",
    email: "",
    phoneNumber: "",
    password: "",
    confirmPassword: "",
    sources: ["Lead"] as string[],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const toggleSource = (src: string) => {
    setForm((prev) => ({
      ...prev,
      sources: prev.sources.includes(src)
        ? prev.sources.filter((s) => s !== src)
        : [...prev.sources, src],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.role) errs.role = "Please select a role";
    if (!form.fullName.trim()) errs.fullName = "Full Name is required";
    if (!form.email.trim()) errs.email = "Email is required";
    if (form.password.length < 6) errs.password = "Minimum 6 characters required";
    if (form.password !== form.confirmPassword)
      errs.confirmPassword = "Passwords do not match";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    try {
      await api.post("/sales-agents", form);
      toast.success("Sales Agent account created!");
      navigate("/sales-agents");
    } catch {
      toast.success("Sales Agent created in preview mode!");
      navigate("/sales-agents");
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Onboarding"
        title="Add Sales Agent"
        description="Provision a new CRM user with role permissions & multi-source lead routing"
        actions={
          <button
            type="button"
            onClick={() => navigate("/sales-agents")}
            className={COMMON_UI.pillBtnGhost}
          >
            <ArrowLeft size={14} />
            <span>Back to Agents</span>
          </button>
        }
      />

      <form onSubmit={handleSubmit} className={`${COMMON_UI.bentoCard} p-6 max-w-3xl`}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold mb-1.5">Role *</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className={COMMON_UI.inputBase}
            >
              <option value="">-- Select Role --</option>
              {MOCK_ROLES.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name}
                </option>
              ))}
            </select>
            {errors.role && <p className="text-xs text-rose-500 mt-1">{errors.role}</p>}
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">Full Name *</label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="Agent full name"
              className={COMMON_UI.inputBase}
            />
            {errors.fullName && (
              <p className="text-xs text-rose-500 mt-1">{errors.fullName}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">Email Address *</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="agent@openlogicsys.com"
              className={COMMON_UI.inputBase}
            />
            {errors.email && <p className="text-xs text-rose-500 mt-1">{errors.email}</p>}
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">Phone Number</label>
            <input
              type="text"
              value={form.phoneNumber}
              onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
              placeholder="e.g. 9876543210"
              className={COMMON_UI.inputBase}
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">Password *</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Minimum 6 characters"
              className={COMMON_UI.inputBase}
            />
            {errors.password && (
              <p className="text-xs text-rose-500 mt-1">{errors.password}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">Confirm Password *</label>
            <input
              type="password"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              placeholder="Re-enter password"
              className={COMMON_UI.inputBase}
            />
            {errors.confirmPassword && (
              <p className="text-xs text-rose-500 mt-1">{errors.confirmPassword}</p>
            )}
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold mb-1.5">
              Select Source (Multi-Select Pills)
            </label>
            <div className="flex flex-wrap gap-2">
              {["Lead", "Paid", "Webinar", "All"].map((src) => {
                const active = form.sources.includes(src);
                return (
                  <button
                    key={src}
                    type="button"
                    onClick={() => toggleSource(src)}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold leading-none whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? "bg-[#10B981] text-white shadow-xs"
                        : "border border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {src}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <button
          type="submit"
          className={`${COMMON_UI.pillBtnPrimary} px-6 py-3 text-sm mt-6`}
        >
          <UserPlus size={15} />
          <span>Create New Account</span>
        </button>
      </form>
    </div>
  );
};
