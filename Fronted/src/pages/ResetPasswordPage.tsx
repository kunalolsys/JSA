import React, { useState } from "react";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Lock } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { authService } from "@/services/auth.service";
import { useToast } from "@/context/ToastContext";
import { AuthLayout } from "@/components/AuthLayout";
import { COMMON_UI } from "@/theme/tokens";

export const ResetPasswordPage: React.FC = () => {
    const [searchParams] = useSearchParams();
    const toast = useToast();
    const navigate = useNavigate();

    const [token, setToken] = useState(searchParams.get("token") || "");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPwd, setShowPwd] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token.trim()) {
            toast.error("Please paste the reset token sent to your email.");
            return;
        }
        if (password.length < 6) {
            toast.error("Password must be at least 6 characters.");
            return;
        }
        if (password !== confirmPassword) {
            toast.error("Passwords do not match.");
            return;
        }

        setLoading(true);
        try {
            await authService.resetPassword(token.trim(), password);
            toast.success("Password reset completed! Please sign in with your new password.");
            navigate("/login");
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Reset token is invalid or expired");
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Reset Password"
            subtitle="Paste the reset token from your email and choose a new password"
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
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div>
                    <label className="block text-xs font-bold mb-1.5">Email Reset Token *</label>
                    <div className="relative">
                        <KeyRound
                            size={15}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                        />
                        <input
                            type="text"
                            required
                            value={token}
                            onChange={(e) => setToken(e.target.value)}
                            placeholder="Paste token from email..."
                            className={`${COMMON_UI.inputBase} pl-10 font-mono text-xs`}
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold mb-1.5">New Password *</label>
                    <div className="relative">
                        <Lock
                            size={15}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                        />
                        <input
                            type={showPwd ? "text" : "password"}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Minimum 6 characters"
                            className={`${COMMON_UI.inputBase} pl-10 pr-10`}
                        />
                        <button
                            type="button"
                            onClick={() => setShowPwd((s) => !s)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] cursor-pointer"
                        >
                            {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold mb-1.5">Confirm New Password *</label>
                    <div className="relative">
                        <Lock
                            size={15}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                        />
                        <input
                            type="password"
                            required
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter new password"
                            className={`${COMMON_UI.inputBase} pl-10`}
                        />
                        {confirmPassword && password === confirmPassword && (
                            <CheckCircle2
                                size={15}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#10B981]"
                            />
                        )}
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className={`${COMMON_UI.pillBtnPrimary} w-full py-3 text-sm mt-1`}
                >
                    <span>{loading ? "Resetting..." : "Update Password"}</span>
                </button>
            </form>
        </AuthLayout>
    );
};