import React, { createContext, useContext, useEffect, useState } from "react";
import { authService } from "@/services/auth.service";

export interface AuthUser {
  id: string;
  _id?: string;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  sources: string[];
  grantedPermissions?: string[];
  revokedPermissions?: string[];
  effectivePermissions?: string[];
  role: {
    _id: string;
    name: string;
    permissions?: Array<{ _id: string; name: string } | string>;
  };
}

interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  initializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const normalizePermKey = (perm: string) => {
  const s = String(perm || "").trim().toLowerCase();
  const lastDash = s.lastIndexOf("-");
  if (lastDash === -1) return s;
  const mod = s.slice(0, lastDash);
  const act = s.slice(lastDash + 1);
  return `${mod}-${act === "edit" ? "update" : act}`;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    localStorage.getItem("jsa_access_token")
  );

  const [user, setUser] = useState<AuthUser | null>(() => {
    const token = localStorage.getItem("jsa_access_token");
    if (!token) return null;
    const raw = localStorage.getItem("jsa_crm_user");
    return raw ? JSON.parse(raw) : null;
  });

  const [initializing, setInitializing] = useState<boolean>(Boolean(accessToken));

  useEffect(() => {
    if (!accessToken) {
      setUser(null);
      setInitializing(false);
      return;
    }

    authService
      .getMe()
      .then((profile) => {
        if (profile) {
          setUser((prev) => ({ ...prev, ...profile }));
          localStorage.setItem("jsa_crm_user", JSON.stringify(profile));
        }
      })
      .catch((err) => {
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          localStorage.removeItem("jsa_access_token");
          localStorage.removeItem("jsa_crm_user");
          setAccessToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        setInitializing(false);
      });
  }, [accessToken]);

  useEffect(() => {
    const onAuthExpired = () => {
      setAccessToken(null);
      setUser(null);
    };
    window.addEventListener("jsa:auth-expired", onAuthExpired);
    return () => window.removeEventListener("jsa:auth-expired", onAuthExpired);
  }, []);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "jsa_access_token" && !e.newValue) {
        setAccessToken(null);
        setUser(null);
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const login = async (email: string, password: string) => {
    const data = await authService.login(email, password);
    localStorage.setItem("jsa_access_token", data.accessToken);
    localStorage.setItem("jsa_crm_user", JSON.stringify(data.user));
    setAccessToken(data.accessToken);
    setUser(data.user);
  };

  const logout = async () => {
    await authService.logout();
    localStorage.removeItem("jsa_access_token");
    localStorage.removeItem("jsa_refresh_token");
    localStorage.removeItem("jsa_crm_user");
    setAccessToken(null);
    setUser(null);
  };

  const hasPermission = (perm: string) => {
    if (!user) return false;
    const roleName = String(user.role?.name || "").toLowerCase();
    if (roleName === "super admin" || roleName === "superadmin") return true;

    const target = normalizePermKey(perm);

    if (Array.isArray(user.effectivePermissions)) {
      return (
        user.effectivePermissions.includes("*") ||
        user.effectivePermissions.map(normalizePermKey).includes(target)
      );
    }

    const granted = (user.grantedPermissions || []).map(normalizePermKey).filter(Boolean);
    const revoked = (user.revokedPermissions || []).map(normalizePermKey).filter(Boolean);

    if (granted.length > 0 || revoked.length > 0) {
      return granted.includes(target) && !revoked.includes(target);
    }

    const rolePerms = (user.role?.permissions || []).map((p) =>
      normalizePermKey(typeof p === "object" ? p.name : String(p))
    );
    return rolePerms.includes(target);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        isAuthenticated: Boolean(accessToken),
        initializing,
        login,
        logout,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
};
