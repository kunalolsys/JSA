import React, { useState } from "react";
import { ArrowLeft, CheckCircle2, Mail, Send } from "lucide-react";
import { Link } from "react-router-dom";
import { useToast } from "@/context/ToastContext";
import { AuthLayout } from "@/components/AuthLayout";
import { COMMON_UI } from "@/theme/tokens";
import { authService } from "@/services/auth.service";

export const ForgotPasswordPage: React.FC = () => {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [devResetToken, setDevResetToken] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Please enter a valid registered email.");
      return;
    }

    setLoading(true);
    try {
      const res = await authService.forgotPassword(email.trim());
      setSent(true);
      if (res?.data?.resetToken) {
        setDevResetToken(res.data.resetToken);
      }
      toast.success("Password reset instructions sent to your email!");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Unable to send reset link.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot Password?"
      subtitle="Enter your registered email and we'll send you a secure reset link"
      footer={
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 font-bold text-[#059669] dark:text-[#34D399] hover:underline"
        >
          <ArrowLeft size={14} />
          <span>Back to Sign In</span>
        </Link>
      }
    >
      {sent ? (
        <div className="flex flex-col items-center text-center gap-3 py-2">
          <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-[#10B981] flex items-center justify-center">
            <CheckCircle2 size={24} />
          </div>
          <h3 className="text-base font-bold m-0">Check Your Inbox</h3>
          <p className="text-xs text-[var(--text-secondary)] m-0">
            We sent a password reset link to <strong>{email}</strong>. It will expire in 15 minutes.
          </p>

          {/* Direct shortcut if backend returns token in dev mode */}
          {devResetToken && (
            <Link
              to={`/reset-password?token=${devResetToken}`}
              className={`${COMMON_UI.pillBtnPrimary} mt-2`}
            >
              Reset Password Now
            </Link>
          )}

          <button
            type="button"
            onClick={() => setSent(false)}
            className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] mt-2 cursor-pointer"
          >
            Didn&apos;t receive it? Try another email
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-bold mb-1.5">Registered Email *</label>
            <div className="relative">
              <Mail
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hemant@openlogicsys.com"
                className={`${COMMON_UI.inputBase} pl-10`}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`${COMMON_UI.pillBtnPrimary} w-full py-3 text-sm mt-1`}
          >
            <Send size={15} />
            <span>{loading ? "Sending Link..." : "Send Reset Link"}</span>
          </button>
        </form>
      )}
    </AuthLayout>
  );
};