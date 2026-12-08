import React, { createContext, useContext, useEffect, useState } from "react";
import { authService } from "@/services/auth.service";

export interface AuthUser {
  id: string;
  _id?: string;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  sources: string[];
  role: {
    _id: string;
    name: string;
    permissions?: Array<{ _id: string; name: string } | string>;
  };
}

interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem("jsa_crm_user");
    return raw ? JSON.parse(raw) : null;
  });

  const [accessToken, setAccessToken] = useState<string | null>(() =>
    localStorage.getItem("jsa_access_token")
  );

  useEffect(() => {
    if (!accessToken || accessToken === "demo-token") return;
    authService
      .getMe()
      .then((profile) => {
        if (profile) {
          setUser(profile);
          localStorage.setItem("jsa_crm_user", JSON.stringify(profile));
        }
      })
      .catch(() => { });
  }, [accessToken]);

  const login = async (email: string, password: string) => {
    const data = await authService.login(email, password);
    // Backend returns: { accessToken, refreshToken, user: safeUser(user) }
    localStorage.setItem("jsa_access_token", data.accessToken);
    localStorage.setItem("jsa_refresh_token", data.refreshToken);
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
    const perms = (user.role?.permissions || []).map((p) =>
      typeof p === "object" ? p.name : String(p)
    );
    return perms.includes(perm);
  };

  return (
    <AuthContext.Provider
      value={{ user, accessToken, login, logout, hasPermission }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};