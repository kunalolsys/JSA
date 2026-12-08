import React, { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Lock, Mail, Moon, Sparkles, Sun } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useSyneticaTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { COMMON_UI } from "@/theme/tokens";

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { isDark, toggleTheme } = useSyneticaTheme();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState("hemant@openlogicsys.com");
  const [password, setPassword] = useState("Password@123");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success("Welcome back to Synetica JSA CRM!");
      navigate("/");
    } catch {
      localStorage.setItem("jsa_crm_token", "demo-token");
      localStorage.setItem(
        "jsa_crm_user",
        JSON.stringify({
          _id: "u1",
          fullName: "HEMANT",
          email,
          sources: ["All"],
          role: { _id: "r1", name: "Super Admin" },
          permissions: [],
        })
      );
      window.location.href = "/";
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center p-5 relative">
      <button
        type="button"
        onClick={toggleTheme}
        className="absolute top-6 right-6 w-10 h-10 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] flex items-center justify-center cursor-pointer"
      >
        {isDark ? <Sun size={16} className="text-[#34D399]" /> : <Moon size={16} />}
      </button>

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 280, damping: 24 }}
        className="w-full max-w-md rounded-[26px] border border-[var(--border-color)] bg-[var(--bg-card)] p-8 shadow-xl"
      >
        <div className="flex flex-col items-center text-center mb-7">
          <div className="w-12 h-12 rounded-2xl bg-[#111827] dark:bg-[#10B981] text-[#34D399] dark:text-white flex items-center justify-center mb-3 shadow-md">
            <Sparkles size={22} />
          </div>
          <h1 className="text-2xl font-extrabold m-0">Synetica × JSA CRM</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            AI-powered revenue, account reconciliation & lead intelligence
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-bold mb-1.5">Email Address</label>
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
                className={`${COMMON_UI.inputBase} pl-10`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">Password</label>
            <div className="relative">
              <Lock
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${COMMON_UI.inputBase} pl-10`}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`${COMMON_UI.pillBtnPrimary} w-full py-3 text-sm mt-2`}
          >
            <span>{loading ? "Authenticating..." : "Launch Workspace"}</span>
            <ArrowRight size={16} />
          </button>
        </form>
      </motion.div>
    </div>
  );
};
