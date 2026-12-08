import React, { useState } from "react";
import { ArrowRight, Lock, Mail, Phone, User } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { AuthLayout } from "@/components/AuthLayout";
import { COMMON_UI } from "@/theme/tokens";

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
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.fullName.trim() || !form.email.trim()) {
            toast.error("Full Name and Email are required.");
            return;
        }
        if (form.password.length < 6) {
            toast.error("Password must be at least 6 characters.");
            return;
        }
        if (form.password !== form.confirmPassword) {
            toast.error("Passwords do not match.");
            return;
        }

        setLoading(true);
        try {
            await api.post("/auth/register", {
                fullName: form.fullName.trim(),
                email: form.email.trim(),
                phoneNumber: form.phoneNumber.trim() || undefined,
                password: form.password,
            });
            toast.success("Account registered successfully! Please sign in.");
            navigate("/login");
        } catch (err: any) {
            if (err.response?.status === 404) {
                toast.info(
                    "Self-registration is disabled. Ask Super Admin to add you via Sales Agents."
                );
            } else {
                toast.error(err.response?.data?.message || "Registration failed.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Create CRM Account"
            subtitle="Register a new sales team profile for JSA CRM"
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
                            required
                            value={form.fullName}
                            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                            placeholder="Full name"
                            className={`${COMMON_UI.inputBase} pl-10`}
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold mb-1">Email Address *</label>
                    <div className="relative">
                        <Mail
                            size={15}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                        />
                        <input
                            type="email"
                            required
                            value={form.email}
                            onChange={(e) => setForm({ ...form, email: e.target.value })}
                            placeholder="agent@openlogicsys.com"
                            className={`${COMMON_UI.inputBase} pl-10`}
                        />
                    </div>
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
                            onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                            placeholder="e.g. 9876543210"
                            className={`${COMMON_UI.inputBase} pl-10`}
                        />
                    </div>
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
                            required
                            value={form.password}
                            onChange={(e) => setForm({ ...form, password: e.target.value })}
                            placeholder="Minimum 6 characters"
                            className={`${COMMON_UI.inputBase} pl-10`}
                        />
                    </div>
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
                            required
                            value={form.confirmPassword}
                            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                            placeholder="Re-enter password"
                            className={`${COMMON_UI.inputBase} pl-10`}
                        />
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className={`${COMMON_UI.pillBtnPrimary} w-full py-3 text-sm mt-2`}
                >
                    <span>{loading ? "Submitting..." : "Create Account"}</span>
                    <ArrowRight size={16} />
                </button>
            </form>
        </AuthLayout>
    );
};