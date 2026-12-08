import React, { useState } from "react";
import { ArrowRight, CheckCircle2, Lock, Mail, Phone, User } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "@/context/ToastContext";
import { AuthLayout } from "@/components/AuthLayout";
import { COMMON_UI } from "@/theme/tokens";
import { authService } from "@/services/auth.service";

export const RegisterPage: React.FC = () => {
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const setField = (key: string, val: string) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const getStrength = (pwd: string) => {
    let score = 0;
    if (pwd.length >= 6) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    return score;
  };

  const strength = getStrength(form.password);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.fullName.trim()) errs.fullName = "Full name is required";
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      errs.email = "Valid email address is required";
    if (form.phoneNumber && !/^[0-9+\s-]{8,15}$/.test(form.phoneNumber.trim()))
      errs.phoneNumber = "Enter a valid mobile number";
    if (form.password.length < 6)
      errs.password = "Password must be at least 6 characters";
    if (form.password !== form.confirmPassword)
      errs.confirmPassword = "Passwords do not match";

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const res = await authService.register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim() || undefined,
        password: form.password,
        confirmPassword: form.confirmPassword,
      });

      if (res?.data?.token) {
        localStorage.setItem("jsa_crm_token", res.data.token);
        localStorage.setItem("jsa_crm_user", JSON.stringify(res.data.user));
        toast.success("Account registered! Welcome to JSA CRM.");
        window.location.href = "/";
      } else {
        toast.success("Account created! Please sign in.");
        navigate("/login");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create CRM Account"
      subtitle="Register as a sales team member to access leads & reports"
      footer={
        <span>
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-bold text-[#059669] dark:text-[#34D399] hover:underline"
          >
            Sign In
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <div>
          <label className="block text-xs font-bold mb-1">Full Name *</label>
          <div className="relative">
            <User
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => setField("fullName", e.target.value)}
              placeholder="Hemant Sharma"
              className={`${COMMON_UI.inputBase} pl-10`}
            />
            {form.fullName.trim().length > 2 && (
              <CheckCircle2
                size={15}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#10B981]"
              />
            )}
          </div>
          {errors.fullName && (
            <p className="text-xs text-rose-500 mt-1">{errors.fullName}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">Work Email *</label>
          <div className="relative">
            <Mail
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="email"
              value={form.email}
              onChange={(e) => setField("email", e.target.value)}
              placeholder="name@company.com"
              className={`${COMMON_UI.inputBase} pl-10`}
            />
          </div>
          {errors.email && <p className="text-xs text-rose-500 mt-1">{errors.email}</p>}
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">Mobile Number</label>
          <div className="relative">
            <Phone
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="text"
              value={form.phoneNumber}
              onChange={(e) => setField("phoneNumber", e.target.value)}
              placeholder="e.g. 9876543210"
              className={`${COMMON_UI.inputBase} pl-10`}
            />
          </div>
          {errors.phoneNumber && (
            <p className="text-xs text-rose-500 mt-1">{errors.phoneNumber}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">Password *</label>
          <div className="relative">
            <Lock
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="password"
              value={form.password}
              onChange={(e) => setField("password", e.target.value)}
              placeholder="Minimum 6 characters"
              className={`${COMMON_UI.inputBase} pl-10`}
            />
          </div>
          {form.password && (
            <div className="grid grid-cols-4 gap-1.5 mt-2">
              {[1, 2, 3, 4].map((lvl) => (
                <div
                  key={lvl}
                  className={`h-1 rounded-full transition-all ${
                    strength >= lvl ? "bg-[#10B981]" : "bg-[var(--border-color)]"
                  }`}
                />
              ))}
            </div>
          )}
          {errors.password && (
            <p className="text-xs text-rose-500 mt-1">{errors.password}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">Confirm Password *</label>
          <div className="relative">
            <Lock
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="password"
              value={form.confirmPassword}
              onChange={(e) => setField("confirmPassword", e.target.value)}
              placeholder="Re-enter password"
              className={`${COMMON_UI.inputBase} pl-10`}
            />
          </div>
          {errors.confirmPassword && (
            <p className="text-xs text-rose-500 mt-1">{errors.confirmPassword}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`${COMMON_UI.pillBtnPrimary} w-full py-3 text-sm mt-2`}
        >
          <span>{loading ? "Creating Account..." : "Register Account"}</span>
          <ArrowRight size={16} />
        </button>
      </form>
    </AuthLayout>
  );
};